import { StatusCavalo } from '../../types';

export const STATUS_CAVALO_LABEL: Record<StatusCavalo, string> = {
    DISPONIVEL: 'Disponível',
    EM_SESSAO: 'Em sessão',
    DESCANSO: 'Descanso',
    INDISPONIVEL: 'Indisponível',
};
export const STATUS_CAVALO_TONE: Record<StatusCavalo, 'green' | 'red' | 'gold' | 'gray'> = {
    DISPONIVEL: 'green',
    EM_SESSAO: 'red',
    DESCANSO: 'gold',
    INDISPONIVEL: 'gray',
};

/** Cavalos nesses estados não podem realizar sessões. */
export const CAVALO_BLOQUEADO: StatusCavalo[] = ['DESCANSO', 'INDISPONIVEL'];
