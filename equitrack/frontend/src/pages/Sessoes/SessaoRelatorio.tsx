import React, { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Anexos } from '../../components/ui/Anexos';
import { EmptyState, Loading } from '../../components/ui/States';
import { useList, useRecord } from '../../hooks/useData';
import { dataHora, dataLonga, duracao, nascimentoEIdade } from '../../lib/format';
import { NIVEL_TOM, nivelDe, numeroDaSessao, pctPergunta, pontuacaoSessao, respostaTexto, resumoDesempenho, sessaoAnterior } from '../../lib/avaliacao';
import logo from '../../assets/img/logo.png';
import styles from './SessaoRelatorio.module.css';

/**
 * Relatório da Sessão: documento-resumo para imprimir / salvar em PDF / compartilhar.
 * (A "Avaliação" mostra as respostas pergunta a pergunta; aqui vai o resumo clínico.)
 */
export const SessaoRelatorio: React.FC = () => {
    const { id } = useParams();
    const sessao = useRecord('sessoes', id);
    const praticante = useRecord('praticantes', sessao?.praticanteId);
    const cavalo = useRecord('cavalos', sessao?.cavaloId);
    const equoterapeuta = useRecord('equoterapeutas', sessao?.equoterapeutaId ?? undefined);
    const todas = useList('sessoes');

    const dados = useMemo(() => {
        if (!sessao || !todas) return null;
        const doPraticante = todas.filter((x) => x.praticanteId === sessao.praticanteId);
        const anterior = sessaoAnterior(sessao, doPraticante);
        const nota = pontuacaoSessao(sessao);
        const notaAnterior = anterior ? pontuacaoSessao(anterior) : null;
        const mesmasForm = doPraticante.filter((x) => x.status === 'CONCLUIDA' && x.formularioId === sessao.formularioId).map(pontuacaoSessao);
        const melhor = nota !== null && mesmasForm.every((v) => v === null || v <= nota);
        return { anterior, nota, notaAnterior, melhor, numero: numeroDaSessao(sessao, doPraticante) };
    }, [sessao, todas]);

    if (sessao === undefined || todas === undefined) return <Loading />;
    if (sessao === null || !dados)
        return (
            <AppShell title="Relatório da Sessão">
                <EmptyState title="Sessão não encontrada." />
            </AppShell>
        );

    const { anterior, nota, notaAnterior, melhor, numero } = dados;
    const perguntas = sessao.formularioSnapshot.perguntas;

    return (
        <AppShell
            title="Relatório da Sessão"
            width="normal"
            actions={
                <Button variant="ghost" icon={<Icon name="print" size={18} />} onClick={() => window.print()}>
                    Imprimir / PDF
                </Button>
            }
        >
            <article className={styles.doc}>
                <header className={styles.head}>
                    <img src={logo} alt="EquiTrack" className={styles.logo} />
                    <div>
                        <h1>Relatório da Sessão {numero}</h1>
                        <p>
                            {sessao.formularioSnapshot.titulo} (v{sessao.formularioSnapshot.versao}) · {dataLonga(sessao.inicio)}
                        </p>
                    </div>
                </header>

                <section className={styles.dados}>
                    <div>
                        <small>Praticante</small>
                        <strong>{praticante?.nome ?? '—'}</strong>
                        {praticante && <span>{nascimentoEIdade(praticante.dataNascimento)}</span>}
                        {praticante?.condicao && <span>{praticante.condicao}</span>}
                    </div>
                    <div>
                        <small>Cavalo</small>
                        <strong>{cavalo?.nome ?? '—'}</strong>
                        {cavalo?.raca && <span>{cavalo.raca}</span>}
                    </div>
                    <div>
                        <small>Equoterapeuta responsável</small>
                        <strong>{equoterapeuta?.nome ?? 'Não informado'}</strong>
                        {equoterapeuta && (
                            <span>
                                {equoterapeuta.especialidade} · {equoterapeuta.crefito}
                            </span>
                        )}
                    </div>
                    <div>
                        <small>Horário</small>
                        <strong>{duracao(sessao.inicio, sessao.fim)}</strong>
                        <span>
                            {dataHora(sessao.inicio)} → {sessao.fim ? dataHora(sessao.fim) : 'em aberto'}
                        </span>
                    </div>
                </section>

                {sessao.status !== 'CONCLUIDA' && <p className={styles.aviso}>Sessão ainda não finalizada — o relatório pode mudar.</p>}

                <section className={styles.resultado}>
                    <h2>Resultado geral</h2>
                    {nota === null ? (
                        <p className={styles.muted}>Este formulário não tem perguntas de escala respondidas, então não há nota geral.</p>
                    ) : (
                        <div className={styles.nota}>
                            <span className={styles.notaValor} style={{ color: NIVEL_TOM[nivelDe(nota)] }}>
                                {nota}%
                            </span>
                            <div>
                                <strong style={{ color: NIVEL_TOM[nivelDe(nota)] }}>Nível {nivelDe(nota)}</strong>
                                <p>{resumoDesempenho(nota, notaAnterior, melhor)}</p>
                                {anterior && notaAnterior !== null && (
                                    <p className={styles.muted}>
                                        Sessão anterior ({dataLonga(anterior.inicio)}): {notaAnterior}%
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                <section>
                    <h2>Desempenho por item</h2>
                    <table className={styles.tabela}>
                        <thead>
                            <tr>
                                <th>Item avaliado</th>
                                <th>Resposta</th>
                                <th>Nível</th>
                                <th className={styles.num}>vs. anterior</th>
                            </tr>
                        </thead>
                        <tbody>
                            {perguntas.map((p, i) => {
                                const pct = pctPergunta(p, sessao.respostas?.[p.id]);
                                const ant = anterior ? pctPergunta(p, anterior.respostas?.[p.id]) : null;
                                const d = pct !== null && ant !== null ? pct - ant : null;
                                return (
                                    <tr key={p.id}>
                                        <td>
                                            {i + 1}. {p.titulo}
                                        </td>
                                        <td>{respostaTexto(p, sessao.respostas?.[p.id])}</td>
                                        <td>
                                            {pct !== null ? (
                                                <span className={styles.nivel} style={{ background: NIVEL_TOM[nivelDe(pct)] }}>
                                                    {nivelDe(pct)}
                                                </span>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td className={styles.num}>{d === null ? '—' : d === 0 ? '=' : `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}`}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </section>

                <section>
                    <h2>Observação clínica</h2>
                    <p className={sessao.observacoes ? styles.obs : styles.muted}>{sessao.observacoes || 'Nenhuma observação registrada nesta sessão.'}</p>
                </section>

                {!!sessao.anexos?.length && (
                    <section>
                        <h2>Imagens da sessão</h2>
                        <Anexos value={sessao.anexos} readOnly />
                    </section>
                )}

                <footer className={styles.assinatura}>
                    <span />
                    <p>{equoterapeuta?.nome ?? 'Equoterapeuta responsável'}</p>
                    {equoterapeuta && <small>{equoterapeuta.crefito}</small>}
                </footer>
            </article>

            <div className={`${styles.acoes} no-print`}>
                <Button size="lg" icon={<Icon name="print" size={18} />} onClick={() => window.print()}>
                    Imprimir / Salvar PDF
                </Button>
                <ButtonLink to={`/sessoes/${sessao.id}`} variant="ghost">
                    Ver avaliação completa
                </ButtonLink>
            </div>
        </AppShell>
    );
};
