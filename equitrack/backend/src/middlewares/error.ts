import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { HttpError } from '../lib/httpError';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message, details: err.details });
        return;
    }
    if (err instanceof ZodError) {
        res.status(400).json({ error: 'Dados inválidos', details: err.issues });
        return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2025') {
            res.status(404).json({ error: 'Registro não encontrado' });
            return;
        }
        if (err.code === 'P2002') {
            res.status(409).json({ error: 'Registro duplicado', details: err.meta });
            return;
        }
        if (err.code === 'P2003') {
            res.status(400).json({ error: 'Referência inválida', details: err.meta });
            return;
        }
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno do servidor' });
};
