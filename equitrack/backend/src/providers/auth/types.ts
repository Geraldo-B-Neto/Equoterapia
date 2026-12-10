import { Role } from '@prisma/client';

/** Usuário autenticado disponível em req.user */
export interface AuthUser {
    id: string;
    email: string;
    role: Role;
    equoterapeutaId: string | null;
}

/**
 * Contrato de um provedor de autenticação.
 * Hoje: "local" (JWT emitido por este backend).
 * Depois: "supabase" (o app autentica no Supabase Auth; o backend apenas valida o token).
 */
export interface AuthProvider {
    /** Valida o token Bearer e devolve o usuário do banco, ou null. */
    verify(token: string): Promise<AuthUser | null>;
}
