import { ISessao } from '../../types';
import { inicioDoMes } from '../../lib/format';

/** Praticantes ativos = atendidos nos últimos 30 dias. */
export function metricasEquoterapeuta(id: string, sessoes: ISessao[]) {
    const mes = inicioDoMes();
    const trintaDias = new Date(Date.now() - 30 * 86400000).toISOString();
    const minhas = sessoes.filter((s) => s.equoterapeutaId === id && s.status !== 'CANCELADA');
    return {
        sessoesMes: minhas.filter((s) => s.status === 'CONCLUIDA' && (s.fim ?? s.inicio) >= mes).length,
        praticantesAtivos: new Set(minhas.filter((s) => s.inicio >= trintaDias).map((s) => s.praticanteId)).size,
        sessoes: minhas,
    };
}
