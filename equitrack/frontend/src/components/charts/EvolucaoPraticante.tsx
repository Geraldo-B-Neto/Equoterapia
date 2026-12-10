import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ICavalo, IPergunta, ISessao } from '../../types';
import { dataCurta, dataLonga } from '../../lib/format';
import { concluidasEmOrdem, ehEscala, NIVEL_TOM, nivelDe, pctPergunta, pontuacaoSessao, respostaTexto, resumoDesempenho } from '../../lib/avaliacao';
import { Chips } from '../ui/Chips';
import styles from './EvolucaoPraticante.module.css';

/**
 * Evolução do praticante (referência: card "Sessão 18 (Cavalo Lua)" do Figma).
 *  - Compara só sessões do MESMO formulário (perguntas iguais → comparação consistente).
 *  - Card de destaque da sessão selecionada: nota, nível, frase-resumo, barras por item e observação clínica.
 *  - Gráfico de linha: nota geral ou de um item, sessão a sessão. Tocar num ponto seleciona a sessão;
 *    tocar numa barra do card mostra a evolução daquele item.
 */
interface Ponto {
    s: ISessao;
    numero: number;
    v: number;
}

const GERAL = '__geral__';

export const EvolucaoPraticante: React.FC<{ sessoes: ISessao[]; cavalos?: Map<string, ICavalo> }> = ({ sessoes, cavalos }) => {
    const concluidas = useMemo(() => concluidasEmOrdem(sessoes), [sessoes]);
    const numero = useMemo(() => new Map(concluidas.map((s, i) => [s.id, i + 1])), [concluidas]);

    // Formulários com pelo menos uma sessão pontuável, do mais recente para o mais antigo
    const formularios = useMemo(() => {
        const m = new Map<string, { id: string; titulo: string; total: number; ultima: string }>();
        for (const s of concluidas) {
            if (pontuacaoSessao(s) === null) continue;
            const f = m.get(s.formularioId) ?? { id: s.formularioId, titulo: s.formularioSnapshot.titulo, total: 0, ultima: '' };
            f.total++;
            f.ultima = s.fim ?? s.inicio;
            f.titulo = s.formularioSnapshot.titulo;
            m.set(s.formularioId, f);
        }
        return [...m.values()].sort((a, b) => b.ultima.localeCompare(a.ultima));
    }, [concluidas]);

    const [formId, setFormId] = useState('');
    const [metrica, setMetrica] = useState(GERAL);
    const [selId, setSelId] = useState('');

    const formAtual = formularios.find((f) => f.id === formId) ?? formularios[0];
    const doForm = useMemo(() => concluidas.filter((s) => formAtual && s.formularioId === formAtual.id && pontuacaoSessao(s) !== null), [concluidas, formAtual]);

    // Itens de escala (pela versão mais recente do formulário)
    const itens: IPergunta[] = useMemo(() => (doForm.length ? doForm[doForm.length - 1].formularioSnapshot.perguntas.filter(ehEscala) : []), [doForm]);

    useEffect(() => {
        setMetrica(GERAL);
        setSelId('');
    }, [formAtual?.id]);

    const pontos: Ponto[] = useMemo(
        () =>
            doForm
                .map((s) => {
                    const p = metrica === GERAL ? null : s.formularioSnapshot.perguntas.find((x) => x.id === metrica);
                    const v = metrica === GERAL ? pontuacaoSessao(s) : p ? pctPergunta(p, s.respostas?.[p.id]) : null;
                    return v === null ? null : { s, numero: numero.get(s.id) ?? 0, v };
                })
                .filter((p): p is Ponto => p !== null)
                .slice(-15),
        [doForm, metrica, numero],
    );

    if (!formAtual) return <p className={styles.empty}>A evolução aparece depois da primeira sessão concluída com perguntas de escala.</p>;

    const sel = doForm.find((s) => s.id === selId) ?? doForm[doForm.length - 1];
    const idxSel = doForm.indexOf(sel);
    const anterior = idxSel > 0 ? doForm[idxSel - 1] : undefined;
    const nota = pontuacaoSessao(sel)!;
    const notaAnt = anterior ? pontuacaoSessao(anterior) : null;
    const melhor = doForm.every((s) => (pontuacaoSessao(s) ?? 0) <= nota);
    const nomeMetrica = metrica === GERAL ? 'Nota geral' : itens.find((p) => p.id === metrica)?.titulo ?? 'Item';

    return (
        <div className={styles.wrap}>
            {formularios.length > 1 && (
                <div className={styles.filtro}>
                    <span>Formulário:</span>
                    <Chips label="Formulário" value={formAtual.id} onChange={setFormId} options={formularios.map((f) => ({ value: f.id, label: f.titulo, count: f.total }))} />
                </div>
            )}

            <Destaque
                sessao={sel}
                numero={numero.get(sel.id) ?? 0}
                cavalo={cavalos?.get(sel.cavaloId)}
                nota={nota}
                resumo={resumoDesempenho(nota, notaAnt, melhor && doForm.length > 1)}
                anterior={anterior}
                metrica={metrica}
                onItem={(id) => setMetrica((m) => (m === id ? GERAL : id))}
            />

            <section className={styles.linhaBox} aria-label="Evolução ao longo das sessões">
                <div className={styles.linhaHead}>
                    <strong>Evolução · {formAtual.titulo}</strong>
                    <select value={metrica} onChange={(e) => setMetrica(e.target.value)} aria-label="O que mostrar no gráfico">
                        <option value={GERAL}>Nota geral</option>
                        {itens.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.titulo}
                            </option>
                        ))}
                    </select>
                </div>
                {pontos.length < 2 ? (
                    <p className={styles.empty}>A linha de evolução aparece a partir de 2 sessões com “{formAtual.titulo}”.</p>
                ) : (
                    <Linha pontos={pontos} selId={sel.id} onSelect={setSelId} nome={nomeMetrica} />
                )}
            </section>
        </div>
    );
};

// ---------------------------------------------------------------------------
// Card de destaque (Figma) com barras interativas por item
// ---------------------------------------------------------------------------
const Destaque: React.FC<{
    sessao: ISessao;
    numero: number;
    cavalo?: ICavalo;
    nota: number;
    resumo: string;
    anterior?: ISessao;
    metrica: string;
    onItem: (perguntaId: string) => void;
}> = ({ sessao, numero, cavalo, nota, resumo, anterior, metrica, onItem }) => {
    const [hover, setHover] = useState<string | null>(null);
    const itens = sessao.formularioSnapshot.perguntas
        .filter(ehEscala)
        .map((p) => ({ p, v: pctPergunta(p, sessao.respostas?.[p.id]), ant: anterior ? pctPergunta(p, anterior.respostas?.[p.id]) : null }))
        .filter((x): x is { p: IPergunta; v: number; ant: number | null } => x.v !== null);
    const nivel = nivelDe(nota);
    const ativo = itens.find((x) => x.p.id === (hover ?? metrica));

    return (
        <article className={styles.card}>
            <div className={styles.cardTexto}>
                <h3>
                    Sessão {numero}
                    <span>({cavalo ? `Cavalo ${cavalo.nome}` : dataLonga(sessao.inicio)})</span>
                </h3>
                <p className={styles.cardData}>{dataLonga(sessao.fim ?? sessao.inicio)}</p>
                <p className={styles.cardNota}>
                    <strong style={{ color: '#fff' }}>{nota}%</strong>
                    <span className={styles.nivelTag} style={{ background: NIVEL_TOM[nivel] }}>
                        {nivel}
                    </span>
                </p>
                <p className={styles.cardResumo}>{resumo}</p>
                {sessao.observacoes && (
                    <p className={styles.cardObs}>
                        <small>Observação clínica</small>
                        {sessao.observacoes}
                    </p>
                )}
                <Link to={`/sessoes/${sessao.id}/relatorio`} className={styles.cardLink}>
                    Ver relatório da sessão →
                </Link>
            </div>

            <div className={styles.barras}>
                <p className={styles.barrasTitulo}>{ativo ? ativo.p.titulo : 'Desempenho por item'}</p>
                <p className={styles.barrasValor}>
                    {ativo ? (
                        <>
                            {respostaTexto(ativo.p, sessao.respostas?.[ativo.p.id])} · <strong>{nivelDe(ativo.v)}</strong>
                            {ativo.ant !== null && ` · ${ativo.v - ativo.ant >= 0 ? '▲' : '▼'} ${Math.abs(ativo.v - ativo.ant)} vs. anterior`}
                        </>
                    ) : (
                        'Toque em uma barra para ver o item e a evolução dele.'
                    )}
                </p>
                <div className={styles.barrasPlot} role="list" onMouseLeave={() => setHover(null)}>
                    {itens.map(({ p, v }, i) => (
                        <button
                            key={p.id}
                            type="button"
                            role="listitem"
                            className={`${styles.barra} ${metrica === p.id ? styles.barraAtiva : ''}`}
                            onMouseEnter={() => setHover(p.id)}
                            onFocus={() => setHover(p.id)}
                            onBlur={() => setHover(null)}
                            onClick={() => onItem(p.id)}
                            aria-pressed={metrica === p.id}
                            aria-label={`${p.titulo}: ${v}%, nível ${nivelDe(v)}`}
                        >
                            <span className={styles.barraFill} style={{ height: `${Math.max(4, v)}%`, background: NIVEL_TOM[nivelDe(v)] }} />
                            <span className={styles.barraNum}>{i + 1}</span>
                        </button>
                    ))}
                </div>
            </div>
        </article>
    );
};

// ---------------------------------------------------------------------------
// Gráfico de linha interativo
// ---------------------------------------------------------------------------
const W = 600;
const H = 220;
const PAD = { top: 22, right: 44, bottom: 34, left: 40 };

const Linha: React.FC<{ pontos: Ponto[]; selId: string; onSelect: (id: string) => void; nome: string }> = ({ pontos, selId, onSelect, nome }) => {
    const [hover, setHover] = useState<number | null>(null);
    const iw = W - PAD.left - PAD.right;
    const ih = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (i * iw) / (pontos.length - 1);
    const y = (v: number) => PAD.top + ih - (v / 100) * ih;
    const path = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' ');
    const area = `${path} L${x(pontos.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
    const first = pontos[0];
    const last = pontos[pontos.length - 1];
    const delta = last.v - first.v;
    const foco = hover ?? pontos.findIndex((p) => p.s.id === selId);
    const larg = iw / Math.max(1, pontos.length - 1);

    return (
        <figure className={styles.figure}>
            <figcaption className={styles.caption}>
                {nome}: <strong>{last.v}%</strong> na última sessão
                <span className={delta >= 0 ? styles.up : styles.down}>
                    {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} pontos desde a sessão {first.numero}
                </span>
            </figcaption>
            <div className={styles.plot}>
                <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nome}: de ${first.v}% a ${last.v}% em ${pontos.length} sessões`} onMouseLeave={() => setHover(null)}>
                    {[0, 50, 100].map((g) => (
                        <g key={g}>
                            <line x1={PAD.left} x2={W - PAD.right} y1={y(g)} y2={y(g)} className={styles.grid} />
                            <text x={PAD.left - 8} y={y(g)} className={styles.axis} textAnchor="end" dominantBaseline="middle">
                                {g}%
                            </text>
                        </g>
                    ))}
                    {/* faixas de nível */}
                    <line x1={PAD.left} x2={W - PAD.right} y1={y(85)} y2={y(85)} className={styles.faixa} />
                    <text x={W - PAD.right + 4} y={y(85)} className={styles.faixaTxt} dominantBaseline="middle">
                        Exc.
                    </text>
                    <path d={area} className={styles.area} />
                    <path d={path} className={styles.line} />
                    {pontos.map((p, i) =>
                        i === 0 || i === pontos.length - 1 || pontos.length <= 7 || i === foco ? (
                            <text key={`t${p.s.id}`} x={x(i)} y={H - 10} className={styles.axis} textAnchor="middle">
                                {p.numero}ª · {dataCurta(p.s.inicio).slice(0, 5)}
                            </text>
                        ) : null,
                    )}
                    {foco >= 0 && <line x1={x(foco)} x2={x(foco)} y1={PAD.top} y2={PAD.top + ih} className={styles.crosshair} />}
                    {pontos.map((p, i) => (
                        <g key={p.s.id}>
                            <circle cx={x(i)} cy={y(p.v)} r={p.s.id === selId ? 7 : hover === i ? 6 : 4.5} className={p.s.id === selId ? styles.dotSel : styles.dot} />
                            <rect
                                x={x(i) - larg / 2}
                                y={PAD.top}
                                width={larg}
                                height={ih}
                                fill="transparent"
                                style={{ cursor: 'pointer' }}
                                onMouseEnter={() => setHover(i)}
                                onClick={() => onSelect(p.s.id)}
                            >
                                <title>
                                    Sessão {p.numero} — {p.v}%
                                </title>
                            </rect>
                        </g>
                    ))}
                </svg>
                {foco >= 0 && (
                    <div className={styles.tooltip} style={{ left: `${(x(foco) / W) * 100}%`, top: `${(y(pontos[foco].v) / H) * 100}%` }}>
                        <strong>{pontos[foco].v}%</strong>
                        <span>
                            Sessão {pontos[foco].numero} · {dataCurta(pontos[foco].s.inicio)}
                        </span>
                        <span>{nivelDe(pontos[foco].v)}</span>
                    </div>
                )}
            </div>
            <p className={styles.note}>Toque em um ponto para ver aquela sessão no card acima.</p>
        </figure>
    );
};
