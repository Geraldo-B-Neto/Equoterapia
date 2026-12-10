import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { AuthProvider, AuthUser } from './types';

export const signLocalToken = (userId: string) =>
    jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });

export const localAuthProvider: AuthProvider = {
    async verify(token) {
        try {
            const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
            const user = await prisma.usuario.findUnique({ where: { id: String(payload.sub) } });
            if (!user || !user.ativo) return null;
            return { id: user.id, email: user.email, role: user.role, equoterapeutaId: user.equoterapeutaId } satisfies AuthUser;
        } catch {
            return null;
        }
    },
};
