import { remote, isNetworkError, isAuthFailure, messageOf, NOME_PLURAL } from './remote';
import { db, getMeta, setMeta } from './db';
import { isOnline, onNetworkChange } from './network';
import { EntityName, ENTITY_NAMES } from '../types';

/**
 * Motor de sincronização offline-first.
 *  1. ENVIO (push): manda o que está na fila `dirty` para o servidor (Supabase ou API — ver lib/remote.ts)
 *  2. DOWNLOAD (pull): busca o que mudou no servidor desde a última vez
 *
 * Quando roda:
 *  - depois de cada gravação: SÓ o envio, agrupado (3 s) — não baixa nada, para não pesar durante a sessão;
 *  - completa (envio + download): ao abrir o app, ao voltar a internet, ao voltar para o app e a cada 2 min.
 * O progresso (barra + texto) fica em `state.progress`.
 */

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'error' | 'auth';
export interface SyncProgress {
    /** 0 a 100 */
    pct: number;
    /** O que está sendo feito agora, em português (ex.: "Enviando sessões (3 de 8)") */
    texto: string;
}
export interface SyncState {
    phase: SyncPhase;
    pending: number;
    errors: number;
    lastSyncAt?: string;
    message?: string;
    progress?: SyncProgress;
}

let state: SyncState = { phase: isOnline() ? 'idle' : 'offline', pending: 0, errors: 0 };
const listeners = new Set<(s: SyncState) => void>();
const setState = (patch: Partial<SyncState>) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l(state));
};
export const getSyncState = () => state;
export const subscribeSync = (l: (s: SyncState) => void) => {
    listeners.add(l);
    return () => {
        listeners.delete(l);
    };
};

async function refreshCounts() {
    const all = await db.dirty.toArray();
    setState({ pending: all.length, errors: all.filter((d) => d.error).length, lastSyncAt: await getMeta<string>('lastSyncAt') });
}

/** Faixa da barra de progresso reservada para cada etapa (ex.: envio de 0 a 30%). */
const progresso = (de: number, ate: number) => (feito: number, total: number, texto: string) =>
    setState({ progress: { pct: Math.round(de + (total ? Math.min(1, feito / total) : 1) * (ate - de)), texto } });

async function push(de: number, ate: number) {
    const dirty = await db.dirty.toArray();
    if (!dirty.length) return;
    const report = progresso(de, ate);
    report(0, dirty.length, `Preparando ${dirty.length} ${dirty.length === 1 ? 'item' : 'itens'} para envio`);

    const changes: Partial<Record<EntityName, unknown[]>> = {};
    for (const d of dirty) {
        const record = await db.entity(d.entity).get(d.id);
        if (!record) {
            await db.dirty.delete(d.key);
            continue;
        }
        (changes[d.entity] ??= []).push(record);
    }

    const results = await remote.push(changes, report);

    // Grava as confirmações em um único bloco por tabela (menos travas no banco local).
    const porTabela = new Map<EntityName, typeof results>();
    for (const r of results) porTabela.set(r.entity, [...(porTabela.get(r.entity) ?? []), r]);
    for (const [entity, rs] of porTabela) {
        await db.transaction('rw', db.entity(entity), db.dirty, async () => {
            for (const r of rs) {
                const key = `${r.entity}:${r.id}`;
                const entry = await db.dirty.get(key);
                if (r.status === 'error') {
                    if (entry) await db.dirty.put({ ...entry, attempts: entry.attempts + 1, error: r.error ?? 'Erro ao enviar' });
                    continue;
                }
                // Se o usuário editou de novo enquanto o envio acontecia, mantém a versão local e reenvia depois.
                const local = await db.entity(r.entity).get(r.id);
                if (local && entry && local.modifiedAt !== entry.modifiedAt) continue;
                if (r.record) await db.entity(r.entity).put(r.record);
                await db.dirty.delete(key);
            }
        });
    }
}

async function pull(de: number, ate: number) {
    const since = await getMeta<string>('lastPullAt');
    const meio = de + (ate - de) * 0.8;
    const baixar = progresso(de, meio);
    const data = await remote.pull(since, (f, t, texto) => baixar(f, t, since ? texto : `Primeira sincronização · ${texto}`));
    const dirtyKeys = new Set((await db.dirty.toArray()).map((d) => d.key));
    const gravar = progresso(meio, ate);

    let gravados = 0;
    for (const [i, name] of ENTITY_NAMES.entries()) {
        const recebidos = (data.changes[name] ?? []).filter((r) => !dirtyKeys.has(`${name}:${r.id}`));
        if (!recebidos.length) continue;
        // Só grava o que realmente mudou: regravar registros iguais fazia todas as telas recarregarem.
        const locais = await db.entity(name).bulkGet(recebidos.map((r) => r.id));
        const novos = recebidos.filter((r, j) => !locais[j] || locais[j]!.updatedAt !== r.updatedAt);
        if (!novos.length) continue;
        gravar(i, ENTITY_NAMES.length, `Salvando ${novos.length} ${NOME_PLURAL[name]} no aparelho`);
        await db.entity(name).bulkPut(novos);
        gravados += novos.length;
    }
    await setMeta('lastPullAt', data.serverTime);
    gravar(1, 1, gravados ? `${gravados} ${gravados === 1 ? 'registro atualizado' : 'registros atualizados'}` : 'Tudo em dia');
}

let running: Promise<void> | null = null;
let runningSince = 0;
let runId = 0;
let again: { pull: boolean } | null = null;

/**
 * Sincroniza agora. `pull: false` = só envia o que foi alterado no aparelho (rápido).
 * Se já houver uma sincronização rodando, esta é agendada para logo depois.
 */
export function syncNow(opts: { pull?: boolean } = {}): Promise<void> {
    const querPull = opts.pull ?? true;
    // Proteção: se algo ficou preso por mais de 2 min, libera uma nova tentativa.
    if (running && Date.now() - runningSince > 120_000) running = null;
    if (running) {
        again = { pull: (again?.pull ?? false) || querPull };
        return running;
    }
    runningSince = Date.now();
    const meuId = ++runId;
    running = (async () => {
        try {
            if (!(await remote.hasSession())) {
                setState({ phase: 'auth', message: 'Sessão expirada — entre novamente para sincronizar.', progress: undefined });
                return;
            }
            if (!isOnline()) {
                setState({ phase: 'offline', progress: undefined });
                return;
            }
            const temEnvio = (await db.dirty.count()) > 0;
            if (!temEnvio && !querPull) return;
            setState({ phase: 'syncing', message: undefined, progress: { pct: 0, texto: 'Conectando ao servidor' } });
            if (querPull) {
                await push(0, temEnvio ? 35 : 0);
                await pull(temEnvio ? 35 : 0, 100);
            } else {
                await push(0, 100);
            }
            const at = new Date().toISOString();
            await setMeta('lastSyncAt', at);
            setState({ phase: 'idle', lastSyncAt: at, progress: undefined });
        } catch (err) {
            if (isNetworkError(err)) setState({ phase: 'offline', progress: undefined, message: messageOf(err) });
            else if (isAuthFailure(err)) setState({ phase: 'auth', message: 'Sessão expirada — entre novamente para sincronizar.', progress: undefined });
            else setState({ phase: 'error', message: messageOf(err), progress: undefined });
        } finally {
            await refreshCounts();
            if (meuId !== runId) return; // uma execução mais nova já assumiu (proteção acima)
            running = null;
            if (again) {
                const next = again;
                again = null;
                void syncNow(next);
            }
        }
    })();
    return running;
}

let debounce: ReturnType<typeof setTimeout> | undefined;
/** Depois de uma gravação: agenda só o ENVIO, agrupando gravações seguidas (ex.: respostas da sessão). */
export function requestSync(delay = 3000) {
    void refreshCounts();
    clearTimeout(debounce);
    debounce = setTimeout(() => void syncNow({ pull: false }), delay);
}

let started = false;
export function startSyncLoop() {
    if (started) return;
    started = true;
    void refreshCounts();
    void syncNow();
    onNetworkChange((online) => (online ? void syncNow() : setState({ phase: 'offline' })));
    setInterval(() => void syncNow(), 120_000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void syncNow());
}

/**
 * Descarta uma alteração que o servidor recusou: tira da fila e volta o registro
 * para a versão do servidor (ou remove do aparelho, se ele não existir lá).
 */
export async function descartarAlteracao(key: string) {
    const entry = await db.dirty.get(key);
    if (!entry) return;
    let doServidor: unknown = null;
    try {
        doServidor = await remote.fetchOne(entry.entity, entry.id);
    } catch (err) {
        if (isNetworkError(err)) throw new Error('Sem conexão: conecte-se para descartar e recuperar a versão do servidor.');
        throw err;
    }
    const table = db.entity(entry.entity);
    await db.transaction('rw', table, db.dirty, async () => {
        if (doServidor) await table.put(doServidor as never);
        else await table.delete(entry.id);
        await db.dirty.delete(key);
    });
    await refreshCounts();
}

/** Apaga os dados locais (logout). */
export async function clearLocalData() {
    await db.transaction('rw', [...ENTITY_NAMES.map((n) => db.entity(n)), db.dirty, db.meta], async () => {
        for (const n of ENTITY_NAMES) await db.entity(n).clear();
        await db.dirty.clear();
        await db.meta.clear();
    });
    await refreshCounts();
}
