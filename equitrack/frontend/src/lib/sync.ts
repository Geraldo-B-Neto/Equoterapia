import { remote, isNetworkError, isAuthFailure, messageOf } from './remote';
import { db, getMeta, setMeta } from './db';
import { isOnline, onNetworkChange } from './network';
import { EntityName, ENTITY_NAMES } from '../types';

/**
 * Motor de sincronização offline-first.
 *  1. PUSH: envia tudo que está em `dirty` para o servidor (Supabase ou API — ver lib/remote.ts)
 *  2. PULL: busca o que mudou no servidor desde a última vez
 * Roda ao abrir o app, ao voltar a internet, após cada gravação (com atraso curto) e a cada 60 s.
 */

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'error' | 'auth';
export interface SyncState {
    phase: SyncPhase;
    pending: number;
    errors: number;
    lastSyncAt?: string;
    message?: string;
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

async function push() {
    const dirty = await db.dirty.toArray();
    if (!dirty.length) return;

    const changes: Partial<Record<EntityName, unknown[]>> = {};
    for (const d of dirty) {
        const record = await db.entity(d.entity).get(d.id);
        if (!record) {
            await db.dirty.delete(d.key);
            continue;
        }
        (changes[d.entity] ??= []).push(record);
    }

    const results = await remote.push(changes);

    for (const r of results) {
        const key = `${r.entity}:${r.id}`;
        const entry = await db.dirty.get(key);
        await db.transaction('rw', db.entity(r.entity), db.dirty, async () => {
            if (r.status === 'error') {
                if (entry) await db.dirty.put({ ...entry, attempts: entry.attempts + 1, error: r.error ?? 'Erro ao enviar' });
                return;
            }
            // Se o usuário editou de novo enquanto o envio acontecia, mantém a versão local e reenvia depois.
            const local = await db.entity(r.entity).get(r.id);
            if (local && entry && local.modifiedAt !== entry.modifiedAt) return;
            if (r.record) await db.entity(r.entity).put(r.record);
            await db.dirty.delete(key);
        });
    }
}

async function pull() {
    const since = await getMeta<string>('lastPullAt');
    const data = await remote.pull(since);
    const dirtyKeys = new Set((await db.dirty.toArray()).map((d) => d.key));

    await db.transaction('rw', [...ENTITY_NAMES.map((n) => db.entity(n)), db.meta], async () => {
        for (const name of ENTITY_NAMES) {
            const rows = (data.changes[name] ?? []).filter((r) => !dirtyKeys.has(`${name}:${r.id}`));
            if (rows.length) await db.entity(name).bulkPut(rows);
        }
        await setMeta('lastPullAt', data.serverTime);
    });
}

let running: Promise<void> | null = null;
let again = false;

export function syncNow(): Promise<void> {
    if (running) {
        again = true;
        return running;
    }
    running = (async () => {
        try {
            if (!(await remote.hasSession())) {
                setState({ phase: 'auth', message: 'Sessão expirada — entre novamente para sincronizar.' });
                return;
            }
            if (!isOnline()) {
                setState({ phase: 'offline' });
                return;
            }
            setState({ phase: 'syncing', message: undefined });
            await push();
            await pull();
            const at = new Date().toISOString();
            await setMeta('lastSyncAt', at);
            setState({ phase: 'idle', lastSyncAt: at });
        } catch (err) {
            if (isNetworkError(err)) setState({ phase: 'offline' });
            else if (isAuthFailure(err)) setState({ phase: 'auth', message: 'Sessão expirada — entre novamente para sincronizar.' });
            else setState({ phase: 'error', message: messageOf(err) });
        } finally {
            await refreshCounts();
            running = null;
            if (again) {
                again = false;
                void syncNow();
            }
        }
    })();
    return running;
}

let debounce: ReturnType<typeof setTimeout> | undefined;
/** Agenda um sync em breve (agrupa várias gravações seguidas). */
export function requestSync(delay = 1500) {
    void refreshCounts();
    clearTimeout(debounce);
    debounce = setTimeout(() => void syncNow(), delay);
}

let started = false;
export function startSyncLoop() {
    if (started) return;
    started = true;
    void refreshCounts();
    void syncNow();
    onNetworkChange((online) => (online ? void syncNow() : setState({ phase: 'offline' })));
    setInterval(() => void syncNow(), 60_000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void syncNow());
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
