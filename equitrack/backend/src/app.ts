import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler } from './middlewares/error';
import { UPLOAD_DIR } from './providers/storage';
import { authRouter } from './modules/auth/routes';
import { crudRouter } from './modules/crud/routes';
import { syncRouter } from './modules/sync/routes';
import { uploadsRouter } from './modules/uploads/routes';

export const app = express();

app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',') }));
app.use(express.json({ limit: '20mb' })); // fotos em base64 vindas do sync
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/sync', syncRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/praticantes', crudRouter('praticantes'));
app.use('/api/cavalos', crudRouter('cavalos'));
app.use('/api/equoterapeutas', crudRouter('equoterapeutas'));
app.use('/api/formularios', crudRouter('formularios'));
app.use('/api/sessoes', crudRouter('sessoes'));

app.use((_req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
});
app.use(errorHandler);
