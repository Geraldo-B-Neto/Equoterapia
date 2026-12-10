import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { AuthProvider } from './types';

/**
 * Valida o access_token emitido pelo Supabase Auth (HS256 assinado com o JWT Secret do projeto).
 * O usuário é localizado pelo authProviderId (auth.users.id) ou, no primeiro acesso, pelo e-mail —
 * nesse caso o vínculo é gravado. O cadastro do Usuario (role, equoterapeuta) continua neste banco.
 */
export const supabaseAuthProvider: AuthProvider = {
    async verify(token) {
        if (!env.supabaseJwtSecret) throw new Error('SUPABASE_JWT_SECRET não configurado');
        try {
            const payload = jwt.verify(token, env.supabaseJwtSecret) as jwt.JwtPayload;
            const authId = String(payload.sub);
            const email = String(payload.email ?? '').toLowerCase();

            let user = await prisma.usuario.findUnique({ where: { authProviderId: authId } });
            if (!user && email) {
                user = await prisma.usuario.findUnique({ where: { email } });
                if (user) user = await prisma.usuario.update({ where: { id: user.id }, data: { authProviderId: authId } });
            }
            if (!user || !user.ativo) return null;
            return { id: user.id, email: user.email, role: user.role, equoterapeutaId: user.equoterapeutaId };
        } catch {
            return null;
        }
    },
};
