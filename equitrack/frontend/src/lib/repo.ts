import { db } from './db';
import { EntityMap, EntityName } from '../types';
import { requestSync } from './sync';

const now = () => new Date().toISOString();
export const newId = (): string =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : // fallback para contextos não seguros (http na rede local)
          'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
              const r = (Math.random() * 16) | 0;
              return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
          });

/**
 * Grava no banco local e marca para sincronizar. Funciona offline.
 * O registro recebe um UUID no aparelho — o mesmo id é usado no servidor.
 */
export async function save<K extends EntityName>(entity: K, data: Partial<EntityMap[K]> & Record<string, unknown>): Promise<EntityMap[K]> {
    const table = db.entity(entity);
    const id = (data.id as string) || newId();
    const existing = await table.get(id);
    const modifiedAt = now();
    const record = { ...(existing ?? { createdAt: modifiedAt }), ...data, id, modifiedAt } as EntityMap[K];

    await db.transaction('rw', table, db.dirty, async () => {
        await table.put(record);
        await db.dirty.put({ key: `${entity}:${id}`, entity, id, modifiedAt, attempts: 0 });
    });
    requestSync();
    return record;
}

/** Exclusão lógica (sincroniza a exclusão para os outros aparelhos). */
export async function remove(entity: EntityName, id: string) {
    await save(entity, { id, deletedAt: now() } as never);
}

export const isAlive = <T extends { deletedAt?: string | null }>(r: T | undefined): r is T => !!r && !r.deletedAt;
