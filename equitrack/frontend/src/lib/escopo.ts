import { IUser, ISessao } from '../types';

/**
 * Quem vê quais sessões: o ADMIN vê todas; o equoterapeuta só as que ele conduz.
 * O banco (RLS) já só entrega as sessões permitidas; este filtro garante o mesmo
 * para dados que já estavam no aparelho antes da regra.
 */
let usuario: Pick<IUser, 'role' | 'equoterapeutaId'> | null = null;

export const definirEscopo = (u: Pick<IUser, 'role' | 'equoterapeutaId'> | null) => {
    usuario = u;
};

export const sessaoVisivel = (s: Pick<ISessao, 'equoterapeutaId'>) =>
    !usuario || usuario.role === 'ADMIN' || (!!usuario.equoterapeutaId && s.equoterapeutaId === usuario.equoterapeutaId);
