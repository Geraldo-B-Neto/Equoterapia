import React, { useMemo, useState } from 'react';
import { ISessao } from '../../types';
import { dataCurta } from '../../lib/format';
import styles from './EvolucaoChart.module.css';

/**
 * Evolução do praticante: média das perguntas de escala de cada sessão concluída,
 * normalizada para 0–100% (valor / maior valor da escala).
 * Série única → sem legenda; rótulo direto no último ponto; tooltip por ponto; tabela acessível.
 */
export function pontuacaoSessao(s: ISessao): number | null {
    const notas = s.formularioSnapshot.perguntas
        .filter((p) => p.tipo === 'escala' && p.opcoesEscala?.length)
        .map((p) => {
            const v = s.respostas?.[p.id];
            const max = Math.max(...p.opcoesEscala!.map((o) => o.valor));
            return typeof v === 'number' && max > 0 ? v / max : null;
        })
        .filter((x): x is number => x !== null);
    return notas.length ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 100) : null;
}

const W = 600;
const H = 240;
const PAD = { top: 20, right: 48, bottom: 34, left: 40 };

export const EvolucaoChart: React.FC<{ sessoes: ISessao[] }> = ({ sessoes }) => {
    const [hover, setHover] = useState<number | null>(null);

    const pontos = useMemo(
        () =>
            sessoes
                .filter((s) => s.status === 'CONCLUIDA')
                .map((s) => ({ s, v: pontuacaoSessao(s) }))
                .filter((p): p is { s: ISessao; v: number } => p.v !== null)
                .sort((a, b) => (a.s.fim ?? a.s.inicio).localeCompare(b.s.fim ?? b.s.inicio))
                .slice(-12),
        [sessoes],
    );

    if (pontos.length < 2)
        return <p className={styles.empty}>A evolução aparece após 2 sessões concluídas com perguntas de escala.</p>;

    const iw = W - PAD.left - PAD.right;
    const ih = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (pontos.length === 1 ? iw / 2 : (i * iw) / (pontos.length - 1));
    const y = (v: number) => PAD.top + ih - (v / 100) * ih;
    const path = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ');
    const last = pontos[pontos.length - 1];
    const delta = last.v - pontos[0].v;

    return (
        <figure className={styles.figure}>
            <figcaption className={styles.caption}>
                <strong>{last.v}%</strong> na última sessão
                <span className={delta >= 0 ? styles.up : styles.down}>
                    {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} p.p. desde {dataCurta(pontos[0].s.inicio)}
                </span>
            </figcaption>
            <div className={styles.plot}>
                <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Desempenho médio nas escalas, de ${pontos[0].v}% a ${last.v}%`} onMouseLeave={() => setHover(null)}>
                    {[0, 50, 100].map((g) => (
                        <g key={g}>
                            <line x1={PAD.left} x2={W - PAD.right} y1={y(g)} y2={y(g)} className={styles.grid} />
                            <text x={PAD.left - 8} y={y(g)} className={styles.axis} textAnchor="end" dominantBaseline="middle">
                                {g}%
                            </text>
                        </g>
                    ))}
                    {pontos.map((p, i) =>
                        i === 0 || i === pontos.length - 1 || pontos.length <= 6 ? (
                            <text key={p.s.id} x={x(i)} y={H - 10} className={styles.axis} textAnchor="middle">
                                {dataCurta(p.s.inicio)}
                            </text>
                        ) : null,
                    )}
                    {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} className={styles.crosshair} />}
                    <path d={path} className={styles.line} />
                    {pontos.map((p, i) => (
                        <g key={p.s.id}>
                            <circle cx={x(i)} cy={y(p.v)} r={hover === i ? 6 : 4.5} className={styles.dot} />
                            {/* área de toque maior que o marcador */}
                            <rect
                                x={x(i) - iw / Math.max(2, pontos.length - 1) / 2}
                                y={PAD.top}
                                width={iw / Math.max(2, pontos.length - 1)}
                                height={ih}
                                fill="transparent"
                                onMouseEnter={() => setHover(i)}
                                onClick={() => setHover(i)}
                            />
                        </g>
                    ))}
                    <text x={x(pontos.length - 1) + 10} y={y(last.v)} className={styles.label} dominantBaseline="middle">
                        {last.v}%
                    </text>
                </svg>
                {hover !== null && (
                    <div className={styles.tooltip} style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(pontos[hover].v) / H) * 100}%` }}>
                        <strong>{pontos[hover].v}%</strong>
                        <span>{dataCurta(pontos[hover].s.inicio)}</span>
                        <span>{pontos[hover].s.formularioSnapshot.titulo}</span>
                    </div>
                )}
            </div>
            <details className={styles.table}>
                <summary>Ver dados em tabela</summary>
                <table>
                    <thead>
                        <tr>
                            <th>Data</th>
                            <th>Formulário</th>
                            <th>Desempenho</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pontos.map((p) => (
                            <tr key={p.s.id}>
                                <td>{dataCurta(p.s.inicio)}</td>
                                <td>{p.s.formularioSnapshot.titulo}</td>
                                <td>{p.v}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
            <p className={styles.note}>Média das perguntas de escala (1 a 4) de cada sessão concluída.</p>
        </figure>
    );
};
