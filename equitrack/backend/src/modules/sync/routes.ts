import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middlewares/auth';
import { SYNC_ORDER, EntityName } from '../crud/entities';
import * as repo from '../crud/repository';

/**
 * Sincronização offline-first.
 *
 * PULL  GET  /api/sync/pull?since=<ISO>
 *   → { serverTime, changes: { praticantes: [...], ... } }   (inclui excluídos, com deletedAt)
 *   O app guarda serverTime e envia como `since` na próxima vez.
 *
 * PUSH  POST /api/sync/push  { changes: { sessoes: [...], praticantes: [...] } }
 *   → { results: [{ entity, id, status: 'ok' | 'conflict' | 'error', record?, error? }] }
 *   Cada registro carrega o id (UUID gerado no aparelho) e modifiedAt. Reenviar o mesmo
 *   registro é seguro (idempotente).
 */
export const syncRouter = Router();
syncRouter.use(requireAuth);

syncRouter.get('/pull', async (req, res) => {
    const since = req.query.since ? new Date(String(req.query.since)) : undefined;
    const serverTime = new Date();
    const changes: Partial<Record<EntityName, unknown[]>> = {};
    for (const name of SYNC_ORDER) {
        changes[name] = await repo.list(name, { includeDeleted: !!since, updatedSince: since && !isNaN(since.getTime()) ? since : undefined });
    }
    res.json({ serverTime: serverTime.toISOString(), changes });
});

const pushBody = z.object({ changes: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))) });

syncRouter.post('/push', async (req, res) => {
    const { changes } = pushBody.parse(req.body);
    const results: Array<{ entity: EntityName; id: unknown; status: string; record?: unknown; error?: unknown }> = [];

    for (const name of SYNC_ORDER) {
        for (const item of changes[name] ?? []) {
            try {
                const r = await repo.upsert(name, item, req.user!);
                results.push({ entity: name, id: r.record.id, status: r.status, record: r.record });
            } catch (err: any) {
                results.push({ entity: name, id: item.id, status: 'error', error: err?.issues ?? err?.message ?? String(err) });
            }
        }
    }
    res.json({ serverTime: new Date().toISOString(), results });
});
