import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { env } from '../../config/env';
import { HttpError } from '../../lib/httpError';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { signLocalToken } from '../../providers/auth/localAuth';

export const authRouter = Router();

const publicUser = async (id: string) => {
    const u = await prisma.usuario.findUniqueOrThrow({ where: { id }, include: { equoterapeuta: true } });
    return {
        id: u.id,
        email: u.email,
        role: u.role,
        equoterapeutaId: u.equoterapeutaId,
        nome: u.equoterapeuta?.nome ?? (u.role === 'ADMIN' ? 'Administrador' : u.email),
        fotoUrl: u.equoterapeuta?.fotoUrl ?? null,
    };
};

/** Login local (AUTH_PROVIDER=local). Com Supabase, o app usa supabase.auth.signInWithPassword. */
authRouter.post('/login', async (req, res) => {
    if (env.authProvider !== 'local') throw new HttpError(400, 'Login é feito pelo Supabase Auth');
    const { email, senha } = z.object({ email: z.string().trim().toLowerCase(), senha: z.string().min(1) }).parse(req.body);
    const user = await prisma.usuario.findUnique({ where: { email } });
    if (!user || !user.ativo || !user.senhaHash || !(await bcrypt.compare(senha, user.senhaHash))) {
        throw new HttpError(401, 'Usuário ou senha inválidos');
    }
    res.json({ token: signLocalToken(user.id), user: await publicUser(user.id) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
    res.json(await publicUser(req.user!.id));
});

authRouter.post('/alterar-senha', requireAuth, async (req, res) => {
    if (env.authProvider !== 'local') throw new HttpError(400, 'Senha é gerenciada pelo Supabase Auth');
    const { senhaAtual, novaSenha } = z.object({ senhaAtual: z.string(), novaSenha: z.string().min(6) }).parse(req.body);
    const user = await prisma.usuario.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (!user.senhaHash || !(await bcrypt.compare(senhaAtual, user.senhaHash))) throw new HttpError(400, 'Senha atual incorreta');
    await prisma.usuario.update({ where: { id: user.id }, data: { senhaHash: await bcrypt.hash(novaSenha, 10) } });
    res.status(204).send();
});

/** Admin cria o acesso (login) de um equoterapeuta. */
authRouter.post('/usuarios', requireAuth, requireRole('ADMIN'), async (req, res) => {
    const body = z
        .object({
            email: z.string().trim().toLowerCase().pipe(z.email()),
            senha: z.string().min(6).optional(),
            role: z.enum(['ADMIN', 'TERAPEUTA']).default('TERAPEUTA'),
            equoterapeutaId: z.uuid().optional(),
        })
        .parse(req.body);
    const user = await prisma.usuario.create({
        data: {
            email: body.email,
            role: body.role,
            equoterapeutaId: body.equoterapeutaId,
            senhaHash: body.senha ? await bcrypt.hash(body.senha, 10) : null,
        },
    });
    res.status(201).json(await publicUser(user.id));
});
