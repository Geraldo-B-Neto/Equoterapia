import React, { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { SectionTitle } from '../../components/ui/Section';
import { Icon } from '../../components/ui/Icon';
import { EmptyState, Loading } from '../../components/ui/States';
import { PerguntaInput } from '../../components/perguntas/PerguntaInput';
import { StatusSessaoBadge } from '../../components/cards/StatusSessaoBadge';
import { useRecord } from '../../hooks/useData';
import { dataHora, duracao } from '../../lib/format';
import { ParticipantesCard } from './ParticipantesCard';
import s from '../pages.module.css';
import styles from './Sessao.module.css';

/** "Ver avaliação" e "Relatório da Sessão" (?relatorio=1 abre a impressão / PDF). */
export const SessaoDetalhe: React.FC = () => {
    const { id } = useParams();
    const [params] = useSearchParams();
    const relatorio = params.get('relatorio') === '1';
    const sessao = useRecord('sessoes', id);
    const praticante = useRecord('praticantes', sessao?.praticanteId);
    const cavalo = useRecord('cavalos', sessao?.cavaloId);
    const equoterapeuta = useRecord('equoterapeutas', sessao?.equoterapeutaId ?? undefined);

    useEffect(() => {
        if (relatorio && sessao) {
            const t = setTimeout(() => window.print(), 400);
            return () => clearTimeout(t);
        }
    }, [relatorio, sessao]);

    if (sessao === undefined) return <Loading />;
    if (sessao === null)
        return (
            <AppShell title="Avaliação">
                <EmptyState title="Sessão não encontrada." />
            </AppShell>
        );

    const aberta = sessao.status === 'PENDENTE' || sessao.status === 'EM_ANDAMENTO';

    return (
        <AppShell
            title={relatorio ? 'Relatório da Sessão' : 'Avaliação da Sessão'}
            width="wide"
            actions={
                <Button variant="ghost" icon={<Icon name="print" size={18} />} onClick={() => window.print()}>
                    Imprimir / PDF
                </Button>
            }
        >
            <div className={styles.layout}>
                <div className={styles.side}>
                    <ParticipantesCard sessao={sessao} praticante={praticante} cavalo={cavalo} label="Formulário aplicado" />
                    <div className={s.center}>
                        <StatusSessaoBadge status={sessao.status} />
                    </div>
                    {aberta && (
                        <ButtonLink to={`/sessoes/${sessao.id}/aplicar`} size="lg" className="no-print">
                            Continuar / Finalizar Sessão
                        </ButtonLink>
                    )}
                    <Button variant="ghost" className="no-print mobile-only" icon={<Icon name="print" size={18} />} onClick={() => window.print()}>
                        Imprimir / Salvar PDF
                    </Button>
                </div>

                <div className={s.stack}>
                    <div className={styles.resumo}>
                        <div>
                            <small>Início</small>
                            {dataHora(sessao.inicio)}
                        </div>
                        <div>
                            <small>Término</small>
                            {sessao.fim ? dataHora(sessao.fim) : '—'}
                        </div>
                        <div>
                            <small>Duração</small>
                            {duracao(sessao.inicio, sessao.fim)}
                        </div>
                        <div>
                            <small>Equoterapeuta</small>
                            {equoterapeuta?.nome ?? '—'}
                        </div>
                    </div>

                    <SectionTitle>Respostas</SectionTitle>
                    <div className={styles.perguntas}>
                        {sessao.formularioSnapshot.perguntas.map((p, i) => (
                            <div key={p.id}>
                                <PerguntaInput pergunta={p} numero={i + 1} value={sessao.respostas?.[p.id]} readOnly />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppShell>
    );
};
