import { randomUUID } from 'node:crypto';
import { prisma } from '../../lib/prisma';
import { HttpError } from '../../lib/httpError';
import { resolveFoto } from '../../providers/storage';
import { AuthUser } from '../../providers/auth';
import { entities, EntityName, schemas } from './entities';

// O Prisma não expõe um tipo genérico para "qualquer delegate"; usamos um tipo estrutural mínimo.
interface Delegate {
    findMany(args: unknown): Promise<any[]>;
    findUnique(args: unknown): Promise<any | null>;
    upsert(args: unknown): Promise<any>;
    update(args: unknown): Promise<any>;
}

export const delegateOf = (name: EntityName): Delegate => {
    const model = entities[name].model;
    return (prisma as any)[model.charAt(0).toLowerCase() + model.slice(1)] as Delegate;
};

export interface ListOptions {
    search?: string;
    includeDeleted?: boolean;
    updatedSince?: Date;
    where?: Record<string, unknown>;
    take?: number;
    skip?: number;
}

export async function list(name: EntityName, opts: ListOptions = {}) {
    const cfg = entities[name];
    const where: Record<string, unknown> = { ...(opts.where ?? {}) };
    if (!opts.includeDeleted) where.deletedAt = null;
    if (opts.updatedSince) where.updatedAt = { gt: opts.updatedSince };
    if (opts.search) {
        where.OR = cfg.searchFields.map((f) => ({ [f]: { contains: opts.search, mode: 'insensitive' } }));
    }
    return delegateOf(name).findMany({
        where,
        orderBy: opts.updatedSince ? { updatedAt: 'asc' } : cfg.orderBy,
        take: opts.take,
        skip: opts.skip,
    });
}

export async function getById(name: EntityName, id: string) {
    const record = await delegateOf(name).findUnique({ where: { id } });
    if (!record || record.deletedAt) throw new HttpError(404, 'Registro não encontrado');
    return record;
}

export type UpsertResult = { status: 'ok'; record: any } | { status: 'conflict'; record: any };

/**
 * Cria ou atualiza um registro com a regra "último a editar vence" (last-write-wins)
 * baseada em modifiedAt — o horário em que o usuário editou no aparelho.
 * Se o servidor já tiver uma versão mais nova, nada é gravado e a versão do servidor é devolvida.
 */
export async function upsert(name: EntityName, raw: unknown, user: AuthUser, opts: { partial?: boolean } = {}): Promise<UpsertResult> {
    const cfg = entities[name];
    if (!cfg.writeRoles.includes(user.role)) throw new HttpError(403, 'Sem permissão para alterar este registro');

    const schema = opts.partial ? (schemas[name] as any).partial() : schemas[name];
    const data = schema.parse(raw) as Record<string, any>;
    const id: string = data.id ?? randomUUID();
    const modifiedAt: Date = data.modifiedAt ?? new Date();

    const delegate = delegateOf(name);
    const existing = await delegate.findUnique({ where: { id } });
    if (existing && existing.modifiedAt > modifiedAt) return { status: 'conflict', record: existing };

    if (cfg.fotoFolder && 'fotoUrl' in data) data.fotoUrl = await resolveFoto(data.fotoUrl, cfg.fotoFolder);
    if (name === 'sessoes' && !existing && !data.equoterapeutaId) data.equoterapeutaId = user.equoterapeutaId;
    if (name === 'formularios' && existing && data.perguntas && JSON.stringify(existing.perguntas) !== JSON.stringify(data.perguntas) && data.versao === undefined) {
        data.versao = existing.versao + 1;
    }

    const payload = { ...data, id, modifiedAt };
    if (!existing && opts.partial) throw new HttpError(404, 'Registro não encontrado');
    const record = await delegate.upsert({ where: { id }, create: payload, update: payload });
    return { status: 'ok', record };
}

export async function softDelete(name: EntityName, id: string, user: AuthUser) {
    if (!entities[name].writeRoles.includes(user.role)) throw new HttpError(403, 'Sem permissão para excluir este registro');
    const now = new Date();
    return delegateOf(name).update({ where: { id }, data: { deletedAt: now, modifiedAt: now } });
}
