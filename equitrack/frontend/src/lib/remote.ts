import { createClient, SupabaseClient, isAuthError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { api, TOKEN_KEY, isNetworkError as axiosNetworkError, statusOf as axiosStatus, messageOf as axiosMessage } from './api';
import { SUPABASE_KEY, SUPABASE_URL, USE_SUPABASE } from './config';
import { EntityName, IUser, Role } from '../types';

/**
 * Servidor remoto do app. Duas implementações com a mesma interface:
 *  - Supabase (padrão quando VITE_SUPABASE_URL está definido): o app fala direto com o Supabase Auth + tabelas.
 *  - API Express (backend/): usada se o Supabase não estiver configurado.
 * O resto do app (telas, banco local, fila de sync) não sabe qual está em uso.
 */
export interface PushResult {
    entity: EntityName;
    id: string;
    status: 'ok' | 'conflict' | 'error';
    record?: any;
    error?: string;
}

/** Progresso informado durante envio/download: quantos itens de quantos, e o que está sendo feito. */
export type OnProgress = (feito: number, total: number, texto: string) => void;

export interface Remote {
    hasSession(): Promise<boolean>;
    login(email: string, senha: string): Promise<IUser>;
    logout(): Promise<void>;
    me(): Promise<IUser>;
    changePassword(email: string, atual: string, nova: string): Promise<void>;
    /** Admin libera o login de um equoterapeuta. */
    createAccess(input: { email: string; senha: string; role: Role; equoterapeutaId: string }): Promise<{ aviso?: string }>;
    push(changes: Partial<Record<EntityName, any[]>>, onProgress?: OnProgress): Promise<PushResult[]>;
    /** Versão atual de um registro no servidor (null se não existir ou não for visível). */
    fetchOne(entity: EntityName, id: string): Promise<any | null>;
    pull(since?: string, onProgress?: OnProgress): Promise<{ serverTime: string; changes: Partial<Record<EntityName, any[]>> }>;
}

export class RemoteError extends Error {
    constructor(message: string, public kind: 'network' | 'auth' | 'other' = 'other') {
        super(message);
    }
}

// ---------------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------------

/** Colunas de cada tabela (camelCase no app ↔ snake_case no banco). */
const COLUMNS: Record<EntityName, string[]> = {
    equoterapeutas: ['id', 'nome', 'especialidade', 'crefito', 'dataNascimento', 'telefone', 'fotoUrl', 'ativo'],
    praticantes: ['id', 'nome', 'dataNascimento', 'condicao', 'observacoes', 'alertas', 'nomeResponsavel', 'telefoneResponsavel', 'fotoUrl', 'ativo'],
    cavalos: ['id', 'nome', 'raca', 'dataNascimento', 'status', 'recomendacoes', 'fotoUrl', 'ativo'],
    formularios: ['id', 'titulo', 'versao', 'categoria', 'descricao', 'ativo', 'perguntas'],
    sessoes: ['id', 'praticanteId', 'cavaloId', 'formularioId', 'equoterapeutaId', 'status', 'inicio', 'fim', 'formularioSnapshot', 'respostas', 'observacoes', 'anexos'],
};
const SYNC_COLUMNS = ['modifiedAt', 'deletedAt'];
const ORDER: EntityName[] = ['equoterapeutas', 'praticantes', 'cavalos', 'formularios', 'sessoes'];

export const NOME_PLURAL: Record<EntityName, string> = {
    equoterapeutas: 'equoterapeutas',
    praticantes: 'praticantes',
    cavalos: 'cavalos',
    formularios: 'formulários',
    sessoes: 'sessões',
};

/**
 * fetch com limite de tempo. Sem isso, uma conexão "pendurada" (comum no 4G) deixava
 * a sincronização em "Sincronizando…" para sempre.
 */
const TIMEOUT_MS = 30_000;
const fetchComTimeout: typeof fetch = (input, init) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    init?.signal?.addEventListener('abort', () => ctrl.abort());
    return fetch(input, { ...init, signal: ctrl.signal })
        .catch((err) => {
            throw ctrl.signal.aborted ? new TypeError('Tempo esgotado: o servidor demorou para responder (network).') : err;
        })
        .finally(() => clearTimeout(t));
};

const toSnake = (k: string) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

const toRow = (entity: EntityName, rec: Record<string, unknown>) => {
    const row: Record<string, unknown> = {};
    for (const k of [...COLUMNS[entity], ...SYNC_COLUMNS]) if (k in rec && rec[k] !== undefined) row[toSnake(k)] = rec[k] === '' ? null : rec[k];
    return row;
};
const fromRow = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([k, v]) => [toCamel(k), v]));

const isFetchFailure = (e: unknown) =>
    e instanceof TypeError || (e instanceof Error && (e.name === 'AbortError' || /fetch|network|Failed to fetch|Load failed|Tempo esgotado/i.test(e.message)));

function wrap(err: unknown): RemoteError {
    if (err instanceof RemoteError) return err;
    if (err instanceof AuthRetryableFetchError || isFetchFailure(err)) return new RemoteError('Sem conexão com o servidor.', 'network');
    if (isAuthError(err)) {
        const msg = /invalid login credentials/i.test(err.message)
            ? 'Usuário ou senha inválidos'
            : /email not confirmed/i.test(err.message)
              ? 'E-mail ainda não confirmado. Abra o link enviado para o seu e-mail.'
              : err.message;
        return new RemoteError(msg, err.status === 401 || err.status === 403 ? 'auth' : 'other');
    }
    const e = err as { message?: string; code?: string };
    // Token inválido/expirado → precisa entrar de novo.
    if (e?.code === 'PGRST301' || e?.code === 'PGRST302' || e?.code === 'PGRST303') return new RemoteError(e.message ?? 'Sessão expirada', 'auth');
    // Demais erros do banco são do REGISTRO (não da sessão de login): ficam marcados no item e o resto continua.
    return new RemoteError(mensagemDoBanco(e));
}

/** Traduz os erros mais comuns do banco para algo que o usuário entenda. */
function mensagemDoBanco(e: { message?: string; code?: string }): string {
    switch (e?.code) {
        case '42501':
            return 'Sem permissão para salvar este registro (regra de acesso do servidor).';
        case '23503':
            return 'Este registro aponta para outro que não existe mais no servidor (ex.: equoterapeuta, praticante ou cavalo excluído).';
        case '23514':
            return 'Registro incompleto: falta um dado obrigatório (ex.: equoterapeuta responsável).';
        case '23502':
            return 'Registro incompleto: falta um campo obrigatório.';
        case 'PGRST204':
            return 'O servidor ainda não tem um campo novo do app. Rode as migrations do Supabase.';
        default:
            return e?.message ?? 'Erro ao salvar no servidor';
    }
}

class SupabaseRemote implements Remote {
    sb: SupabaseClient;
    constructor() {
        this.sb = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
            auth: { persistSession: true, autoRefreshToken: true, storageKey: '@EquiTrack:sb-auth' },
            global: { fetch: fetchComTimeout },
        });
    }

    async hasSession() {
        const { data } = await this.sb.auth.getSession();
        return !!data.session;
    }

    async login(email: string, senha: string) {
        const { error } = await this.sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
        if (error) throw wrap(error);
        try {
            return await this.me();
        } catch (err) {
            await this.sb.auth.signOut({ scope: 'local' });
            throw err;
        }
    }

    async logout() {
        await this.sb.auth.signOut({ scope: 'local' }).catch(() => {});
    }

    async me(): Promise<IUser> {
        const { data: s } = await this.sb.auth.getSession();
        const uid = s.session?.user.id;
        if (!uid) throw new RemoteError('Sessão expirada', 'auth');
        const { data, error } = await this.sb.from('usuarios').select('id, email, role, ativo, equoterapeuta_id').eq('id', uid).maybeSingle();
        if (error) throw wrap(error);
        if (!data || !data.ativo) throw new RemoteError('Seu acesso ainda não foi liberado pelo administrador.', 'other');
        let nome = data.role === 'ADMIN' ? 'Administrador' : data.email;
        let fotoUrl: string | null = null;
        if (data.equoterapeuta_id) {
            const { data: eq } = await this.sb.from('equoterapeutas').select('nome, foto_url').eq('id', data.equoterapeuta_id).maybeSingle();
            if (eq) {
                nome = eq.nome;
                fotoUrl = eq.foto_url;
            }
        }
        return { id: data.id, email: data.email, role: data.role, equoterapeutaId: data.equoterapeuta_id, nome, fotoUrl };
    }

    async changePassword(email: string, atual: string, nova: string) {
        const check = await this.sb.auth.signInWithPassword({ email, password: atual });
        if (check.error) throw new RemoteError(/invalid login/i.test(check.error.message) ? 'Senha atual incorreta' : wrap(check.error).message);
        const { error } = await this.sb.auth.updateUser({ password: nova });
        if (error) throw wrap(error);
    }

    async createAccess(input: { email: string; senha: string; role: Role; equoterapeutaId: string }) {
        const email = input.email.trim().toLowerCase();
        // 1) libera o e-mail (só o admin consegue — RLS)
        const { error } = await this.sb.from('acessos').upsert({ email, role: input.role, equoterapeuta_id: input.equoterapeutaId });
        if (error) throw wrap(error);
        // 2) cria a conta no Auth com um cliente separado, sem trocar a sessão do admin
        const temp = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
            auth: { persistSession: false, autoRefreshToken: false, storageKey: '@EquiTrack:sb-signup' },
        });
        const { data, error: signErr } = await temp.auth.signUp({ email, password: input.senha });
        if (signErr) {
            if (/already registered|already exists/i.test(signErr.message)) return { aviso: 'Este e-mail já tinha conta — o acesso foi liberado com a senha que a pessoa já usa.' };
            throw wrap(signErr);
        }
        if (!data.session) return { aviso: 'Acesso criado. A pessoa precisa confirmar o e-mail (link enviado pelo Supabase) antes do primeiro login.' };
        return {};
    }

    async push(changes: Partial<Record<EntityName, any[]>>, onProgress?: OnProgress): Promise<PushResult[]> {
        const results: PushResult[] = [];
        const total = ORDER.reduce((n, e) => n + (changes[e]?.length ?? 0), 0);
        const LOTE = 20; // lotes pequenos: progresso visível e requisições leves (sessões podem ter imagens)
        for (const entity of ORDER) {
            const todos = changes[entity];
            if (!todos?.length) continue;
            for (let i = 0; i < todos.length; i += LOTE) {
                const recs = todos.slice(i, i + LOTE);
                onProgress?.(results.length, total, `Enviando ${NOME_PLURAL[entity]} (${Math.min(i + LOTE, todos.length)} de ${todos.length})`);
                const rows = recs.map((r) => toRow(entity, r));
                const { data, error } = await this.sb.from(entity).upsert(rows, { onConflict: 'id' }).select();
                if (!error) {
                    const byId = new Map((data ?? []).map((d) => [d.id as string, d]));
                    for (const r of recs) {
                        const srv = byId.get(r.id);
                        // Servidor tinha versão mais nova: o trigger manteve a dele e devolveu-a.
                        const status = srv && srv.modified_at && new Date(srv.modified_at).getTime() > new Date(r.modifiedAt).getTime() ? 'conflict' : 'ok';
                        results.push({ entity, id: r.id, status, record: srv ? fromRow(srv) : undefined });
                    }
                    continue;
                }
                const w = wrap(error);
                if (w.kind !== 'other') throw w;
                // Falha no lote: tenta um por um para isolar o registro com problema.
                for (let j = 0; j < recs.length; j++) {
                    const one = await this.sb.from(entity).upsert(rows[j], { onConflict: 'id' }).select().maybeSingle();
                    if (one.error) {
                    const ew = wrap(one.error);
                    if (ew.kind !== 'other') throw ew;
                    results.push({ entity, id: recs[j].id, status: 'error', error: ew.message });
                }
                    else results.push({ entity, id: recs[j].id, status: 'ok', record: one.data ? fromRow(one.data) : undefined });
                }
            }
        }
        onProgress?.(total, total, 'Envio concluído');
        return results;
    }

    async fetchOne(entity: EntityName, id: string) {
        const { data, error } = await this.sb.from(entity).select('*').eq('id', id).maybeSingle();
        if (error) throw wrap(error);
        return data ? fromRow(data) : null;
    }

    async pull(since?: string, onProgress?: OnProgress) {
        const changes: Partial<Record<EntityName, any[]>> = {};
        let maxSeen = since ? new Date(since).getTime() : 0;
        // Pequena sobreposição (15 s) para não perder registros de transações que terminaram
        // logo depois do último download. Registros repetidos são ignorados no aparelho.
        const from = since ? new Date(new Date(since).getTime() - 15_000).toISOString() : undefined;
        const PAGE = 200;
        const baixados: Record<string, number> = {};
        const pendentes = new Set<EntityName>(ORDER);
        const avisar = () => {
            const qtd = Object.values(baixados).reduce((a, b) => a + b, 0);
            const faltam = ORDER.filter((e) => pendentes.has(e)).map((e) => NOME_PLURAL[e]);
            onProgress?.(ORDER.length - pendentes.size, ORDER.length, faltam.length ? `Baixando ${faltam.join(', ')}${qtd ? ` · ${qtd} registros recebidos` : ''}` : `${qtd} registros recebidos`);
        };
        avisar();
        // As 5 tabelas são baixadas ao mesmo tempo, em páginas.
        await Promise.all(
            ORDER.map(async (entity) => {
                const all: any[] = [];
                for (let offset = 0; ; offset += PAGE) {
                    let q = this.sb.from(entity).select('*').order('updated_at', { ascending: true }).order('id').range(offset, offset + PAGE - 1);
                    q = from ? q.gt('updated_at', from) : q.is('deleted_at', null);
                    const { data, error } = await q;
                    if (error) throw wrap(error);
                    all.push(...data);
                    baixados[entity] = all.length;
                    avisar();
                    if (data.length < PAGE) break;
                }
                for (const r of all) maxSeen = Math.max(maxSeen, new Date(r.updated_at).getTime());
                changes[entity] = all.map(fromRow);
                pendentes.delete(entity);
                avisar();
            }),
        );
        return { serverTime: new Date(maxSeen).toISOString(), changes };
    }
}

// ---------------------------------------------------------------------------
// API Express (backend/)
// ---------------------------------------------------------------------------

const wrapAxios = (err: unknown) =>
    axiosNetworkError(err)
        ? new RemoteError('Sem conexão com o servidor.', 'network')
        : new RemoteError(axiosMessage(err), axiosStatus(err) === 401 ? 'auth' : 'other');

class ApiRemote implements Remote {
    async hasSession() {
        return !!localStorage.getItem(TOKEN_KEY);
    }
    async login(email: string, senha: string) {
        try {
            const { data } = await api.post<{ token: string; user: IUser }>('/auth/login', { email, senha });
            localStorage.setItem(TOKEN_KEY, data.token);
            return data.user;
        } catch (err) {
            throw wrapAxios(err);
        }
    }
    async logout() {
        localStorage.removeItem(TOKEN_KEY);
    }
    async me() {
        try {
            return (await api.get<IUser>('/auth/me')).data;
        } catch (err) {
            throw wrapAxios(err);
        }
    }
    async changePassword(_email: string, atual: string, nova: string) {
        try {
            await api.post('/auth/alterar-senha', { senhaAtual: atual, novaSenha: nova });
        } catch (err) {
            throw wrapAxios(err);
        }
    }
    async createAccess(input: { email: string; senha: string; role: Role; equoterapeutaId: string }) {
        try {
            await api.post('/auth/usuarios', input);
            return {};
        } catch (err) {
            throw wrapAxios(err);
        }
    }
    async push(changes: Partial<Record<EntityName, any[]>>) {
        try {
            const { data } = await api.post<{ results: Array<PushResult & { error?: unknown }> }>('/sync/push', { changes });
            return data.results.map((r) => ({ ...r, error: r.error === undefined ? undefined : typeof r.error === 'string' ? r.error : JSON.stringify(r.error) }));
        } catch (err) {
            throw wrapAxios(err);
        }
    }
    async fetchOne(entity: EntityName, id: string) {
        try {
            return (await api.get(`/${entity}/${id}`)).data;
        } catch (err) {
            if (axiosStatus(err) === 404) return null;
            throw wrapAxios(err);
        }
    }
    async pull(since?: string) {
        try {
            const { data } = await api.get('/sync/pull', { params: since ? { since } : {} });
            return data;
        } catch (err) {
            throw wrapAxios(err);
        }
    }
}

export const remote: Remote = USE_SUPABASE ? new SupabaseRemote() : new ApiRemote();

export const isNetworkError = (err: unknown) => (err instanceof RemoteError ? err.kind === 'network' : isFetchFailure(err));
export const isAuthFailure = (err: unknown) => err instanceof RemoteError && err.kind === 'auth';
export const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Erro inesperado');
