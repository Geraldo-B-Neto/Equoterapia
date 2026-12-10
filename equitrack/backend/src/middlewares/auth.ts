import { RequestHandler } from 'express';
import { Role } from '@prisma/client';
import { authProvider, AuthUser } from '../providers/auth';

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const user = token ? await authProvider.verify(token) : null;
    if (!user) {
        res.status(401).json({ error: 'Não autenticado' });
        return;
    }
    req.user = user;
    next();
};

export const requireRole =
    (...roles: Role[]): RequestHandler =>
    (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403).json({ error: 'Sem permissão' });
            return;
        }
        next();
    };
