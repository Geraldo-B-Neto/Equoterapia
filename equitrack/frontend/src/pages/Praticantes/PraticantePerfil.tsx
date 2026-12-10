import React, { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { ButtonLink } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Icon } from '../../components/ui/Icon';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { EmptyState, Loading } from '../../components/ui/States';
import { WhatsAppButton } from '../../components/cards/EntityCard';
import { HistoricoSessoes } from '../../components/cards/HistoricoSessoes';
import { EvolucaoPraticante } from '../../components/charts/EvolucaoPraticante';
import { useIndex, useList, useRecord } from '../../hooks/useData';
import { doisNomes, nascimentoEIdade, whatsappUrl } from '../../lib/format';
import s from '../pages.module.css';

export const PraticantePerfil: React.FC = () => {
    const { id } = useParams();
    const p = useRecord('praticantes', id);
    const todas = useList('sessoes');
    const cavalos = useIndex('cavalos');
    const sessoes = useMemo(() => (todas ?? []).filter((x) => x.praticanteId === id), [todas, id]);

    if (p === undefined) return <Loading />;
    if (p === null)
        return (
            <AppShell title="Perfil de Praticante">
                <EmptyState title="Praticante não encontrado." />
            </AppShell>
        );

    return (
        <AppShell
            title="Perfil de Praticante"
            width="wide"
            actions={
                <ButtonLink to={`/praticantes/editar/${p.id}`} variant="ghost" icon={<Icon name="edit" size={16} />}>
                    Editar
                </ButtonLink>
            }
        >
            <div className={s.profile}>
                <div className={s.profileAside}>
                    <div className={s.idCard}>
                        <div className={s.idTop}>
                            <Avatar src={p.fotoUrl} nome={p.nome} shape="card" />
                            <div className={s.idInfo}>
                                <h2>{p.nome}</h2>
                                <span className={s.idRow}>
                                    <Icon name="calendar" size={16} /> {nascimentoEIdade(p.dataNascimento)}
                                </span>
                                {p.nomeResponsavel && (
                                    <span className={s.idRow}>
                                        <Icon name="person" size={16} /> {p.nomeResponsavel}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className={s.idFooter}>
                            <span>Contato Responsável</span>
                            {whatsappUrl(p.telefoneResponsavel) ? <WhatsAppButton href={whatsappUrl(p.telefoneResponsavel)} /> : <span>Sem telefone</span>}
                        </div>
                    </div>

                    <ButtonLink to={`/sessoes/nova?praticante=${p.id}`} size="lg">
                        Iniciar Sessão com {doisNomes(p.nome)}
                    </ButtonLink>
                    <ButtonLink to={`/praticantes/editar/${p.id}`} variant="ghost" className="mobile-only" icon={<Icon name="edit" size={16} />}>
                        Editar cadastro
                    </ButtonLink>

                    <Divider variant="gold" />
                    <SectionTitle>Diagnóstico do Praticante</SectionTitle>
                    <div className={s.inlineInfo}>
                        <span>Condição</span>
                        <span className={s.pill}>{p.condicao || 'Não informada'}</span>
                    </div>
                    {p.observacoes && <p className={s.muted}>{p.observacoes}</p>}
                    {p.alertas?.length > 0 && (
                        <>
                            <SectionTitle as="h3" underline="none">
                                Observações/Alertas Médicos:
                            </SectionTitle>
                            <ul className={s.darkBox} aria-label="Alertas médicos">
                                {p.alertas.map((a) => (
                                    <li key={a} className={s.darkRow}>
                                        <Icon name="alert" size={30} />
                                        {a}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>

                <div className={s.profileMain}>
                    <SectionTitle>Histórico de Sessões</SectionTitle>
                    <HistoricoSessoes sessoes={sessoes} mostrar={['cavalo', 'equoterapeuta']} />
                    <Divider />
                    <SectionTitle>Evolução do Praticante</SectionTitle>
                    <EvolucaoPraticante sessoes={sessoes} cavalos={cavalos} />
                </div>
            </div>
        </AppShell>
    );
};
