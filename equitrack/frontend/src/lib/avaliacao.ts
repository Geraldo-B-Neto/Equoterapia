import { IPergunta, ISessao, Resposta } from '../types';

/**
 * Regras de pontuação usadas no relatório, na avaliação e na evolução do praticante.
 * Só perguntas de ESCALA entram na nota: valor marcado ÷ maior valor da escala → 0–100%.
 */

export type Nivel = 'Excelente' | 'Bom' | 'Regular' | 'Atenção';

export const nivelDe = (pct: number): Nivel => (pct >= 85 ? 'Excelente' : pct >= 65 ? 'Bom' : pct >= 40 ? 'Regular' : 'Atenção');

export const NIVEL_TOM: Record<Nivel, string> = {
    Excelente: '#2D4A27',
    Bom: '#5B7F3A',
    Regular: '#A85A2A',
    Atenção: '#6E0B0B',
};

export const ehEscala = (p: IPergunta) => p.tipo === 'escala' && !!p.opcoesEscala?.length;

/** Percentual (0–100) de uma pergunta de escala, ou null se não respondida / não for escala. */
export function pctPergunta(p: IPergunta, v: Resposta | undefined): number | null {
    if (!ehEscala(p) || typeof v !== 'number') return null;
    const valores = p.opcoesEscala!.map((o) => o.valor);
    const min = Math.min(...valores, 0);
    const max = Math.max(...valores);
    if (max <= min) return null;
    return Math.round(((v - min) / (max - min)) * 100);
}

/** Texto legível da resposta (ex.: "3 - Com pouca ajuda", "Sim, Não", "12 min"). */
export function respostaTexto(p: IPergunta, v: Resposta | undefined): string {
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)) return '—';
    if (p.tipo === 'escala') {
        const o = p.opcoesEscala?.find((x) => x.valor === v);
        return o ? `${o.valor} - ${o.label}` : String(v);
    }
    if (Array.isArray(v)) return v.join(', ');
    if (p.tipo === 'contador') return `${v}${p.unidade ? ` ${p.unidade}` : ''}`;
    return String(v);
}

/** Nota geral da sessão (média das escalas respondidas), 0–100, ou null. */
export function pontuacaoSessao(s: ISessao): number | null {
    const notas = s.formularioSnapshot.perguntas.map((p) => pctPergunta(p, s.respostas?.[p.id])).filter((x): x is number => x !== null);
    return notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : null;
}

const quando = (s: ISessao) => s.fim ?? s.inicio;

/** Sessões concluídas do praticante, da mais antiga para a mais recente. */
export const concluidasEmOrdem = (sessoes: ISessao[]) => sessoes.filter((s) => s.status === 'CONCLUIDA').sort((a, b) => quando(a).localeCompare(quando(b)));

/** Sessão concluída anterior do mesmo praticante com o mesmo formulário (para comparar). */
export function sessaoAnterior(sessao: ISessao, todas: ISessao[]): ISessao | undefined {
    return concluidasEmOrdem(todas)
        .filter((s) => s.id !== sessao.id && s.praticanteId === sessao.praticanteId && s.formularioId === sessao.formularioId && quando(s) < quando(sessao))
        .pop();
}

/** Número da sessão na história do praticante (1ª, 2ª, …), contando só concluídas. */
export function numeroDaSessao(sessao: ISessao, todas: ISessao[]): number {
    const ord = concluidasEmOrdem(todas.filter((s) => s.praticanteId === sessao.praticanteId));
    const i = ord.findIndex((s) => s.id === sessao.id);
    return i >= 0 ? i + 1 : ord.length + 1;
}

/** Frase-resumo do desempenho (usada no card de destaque e no relatório). */
export function resumoDesempenho(pct: number, anterior: number | null, melhorDeTodas: boolean): string {
    const nivel = nivelDe(pct);
    if (melhorDeTodas && anterior !== null && pct > anterior) return `Melhor desempenho registrado até agora (${nivel.toLowerCase()}).`;
    if (anterior === null) return `Primeira sessão com este formulário — nível ${nivel.toLowerCase()}.`;
    const d = pct - anterior;
    if (d >= 5) return `Evolução de ${d} pontos em relação à sessão anterior.`;
    if (d <= -5) return `Queda de ${Math.abs(d)} pontos em relação à sessão anterior — vale observar.`;
    return `Desempenho estável em relação à sessão anterior (nível ${nivel.toLowerCase()}).`;
}
