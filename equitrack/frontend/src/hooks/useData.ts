import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { isAlive } from '../lib/repo';
import { EntityMap, EntityName, ISessao } from '../types';
import { sessaoVisivel } from '../lib/escopo';

/** Sessões de outros equoterapeutas ficam invisíveis para quem não é admin. */
const permitido = (entity: EntityName, r: unknown) => entity !== 'sessoes' || sessaoVisivel(r as ISessao);

/** Lista viva (atualiza sozinha quando o banco local muda), sem excluídos. */
export function useList<K extends EntityName>(entity: K, deps: unknown[] = []): EntityMap[K][] | undefined {
    return useLiveQuery(async () => (await db.entity(entity).toArray()).filter((r) => isAlive(r) && permitido(entity, r)) as EntityMap[K][], [entity, ...deps]);
}

/** Registro vivo por id. `null` = não existe; `undefined` = carregando. */
export function useRecord<K extends EntityName>(entity: K, id?: string): EntityMap[K] | null | undefined {
    return useLiveQuery(async () => {
        if (!id) return null;
        const r = await db.entity(entity).get(id);
        return isAlive(r) && permitido(entity, r) ? (r as EntityMap[K]) : null;
    }, [entity, id]);
}

/** Mapa id → registro, útil para montar cards de sessão (praticante, cavalo...). */
export function useIndex<K extends EntityName>(entity: K): Map<string, EntityMap[K]> | undefined {
    return useLiveQuery(async () => new Map((await db.entity(entity).toArray()).filter((r) => permitido(entity, r)).map((r) => [r.id, r as EntityMap[K]])), [entity]);
}
