import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth';
import { EntityName } from './entities';
import * as repo from './repository';

/** Rotas REST padrão: GET / , GET /:id , POST / , PUT /:id , DELETE /:id */
export function crudRouter(name: EntityName) {
    const router = Router();
    router.use(requireAuth);

    router.get('/', async (req, res) => {
        const { search, take, skip, ...filters } = req.query as Record<string, string>;
        const where: Record<string, unknown> = {};
        // filtros simples por igualdade: ?status=CONCLUIDA&praticanteId=...
        for (const [k, v] of Object.entries(filters)) where[k] = v === 'true' ? true : v === 'false' ? false : v;
        res.json(await repo.list(name, { search, where, take: take ? Number(take) : undefined, skip: skip ? Number(skip) : undefined }));
    });

    router.get('/:id', async (req, res) => {
        res.json(await repo.getById(name, req.params.id));
    });

    router.post('/', async (req, res) => {
        const result = await repo.upsert(name, req.body, req.user!);
        res.status(result.status === 'ok' ? 201 : 409).json(result.record);
    });

    router.put('/:id', async (req, res) => {
        const result = await repo.upsert(name, { ...req.body, id: req.params.id }, req.user!, { partial: true });
        res.status(result.status === 'ok' ? 200 : 409).json(result.record);
    });

    router.delete('/:id', async (req, res) => {
        await repo.softDelete(name, req.params.id, req.user!);
        res.status(204).send();
    });

    return router;
}
