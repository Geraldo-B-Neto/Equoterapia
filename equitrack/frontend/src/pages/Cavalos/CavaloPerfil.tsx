import React, { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { ButtonLink } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Field';
import { Avatar } from '../../components/ui/Avatar';
import { Icon } from '../../components/ui/Icon';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { Badge, EmptyState, Loading } from '../../components/ui/States';
import { HistoricoSessoes } from '../../components/cards/HistoricoSessoes';
import { useList, useRecord } from '../../hooks/useData';
import { save } from '../../lib/repo';
import { inicioDoMes, nascimentoEIdade } from '../../lib/format';
import { StatusCavalo } from '../../types';
import { STATUS_CAVALO_LABEL, STATUS_CAVALO_TONE } from './statusCavalo';
import s from '../pages.module.css';

export const CavaloPerfil: React.FC = () => {
    const { id } = useParams();
    const c = useRecord('cavalos', id);
    const todas = useList('sessoes');
    const sessoes = useMemo(() => (todas ?? []).filter((x) => x.cavaloId === id), [todas, id]);
    const mes = inicioDoMes();
    const noMes = sessoes.filter((x) => x.status === 'CONCLUIDA' && (x.fim ?? x.inicio) >= mes).length;

    if (c === undefined) return <Loading />;
    if (c === null)
        return (
            <AppShell title="Perfil do Cavalo">
                <EmptyState title="Cavalo não encontrado." />
            </AppShell>
        );

    return (
        <AppShell
            title="Perfil do Cavalo"
            width="wide"
            actions={
                <ButtonLink to={`/cavalos/editar/${c.id}`} variant="ghost" icon={<Icon name="edit" size={16} />}>
                    Editar
                </ButtonLink>
            }
        >
            <div className={s.profile}>
                <div className={s.profileAside}>
                    <div className={s.idCard}>
                        <div className={s.idTop}>
                            <Avatar src={c.fotoUrl} nome={c.nome} shape="card" />
                            <div className={s.idInfo}>
                                <h2>{c.nome}</h2>
                                <span className={s.idRow}>
                                    <Icon name="list" size={16} /> {c.raca}
                                </span>
                                {c.dataNascimento && (
                                    <span className={s.idRow}>
                                        <Icon name="calendar" size={16} /> {nascimentoEIdade(c.dataNascimento)}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className={`${s.idFooter} ${s.idFooterCenter}`}>
                            <Badge tone={STATUS_CAVALO_TONE[c.status]}>Disponibilidade: {STATUS_CAVALO_LABEL[c.status]}</Badge>
                        </div>
                    </div>

                    {c.status === 'DISPONIVEL' && (
                        <ButtonLink to={`/sessoes/nova?cavalo=${c.id}`} size="lg">
                            Iniciar Sessão com {c.nome}
                        </ButtonLink>
                    )}
                    <ButtonLink to={`/cavalos/editar/${c.id}`} variant="ghost" className="mobile-only" icon={<Icon name="edit" size={16} />}>
                        Editar cadastro
                    </ButtonLink>

                    <Divider variant="gold" />
                    <SectionTitle>Saúde Terapêutica</SectionTitle>
                    <SectionTitle as="h3" underline="none">
                        Métricas e Recomendações
                    </SectionTitle>
                    <ul className={s.darkBox}>
                        <li className={s.darkRow}>
                            <Icon name="briefcase" size={28} />
                            {noMes} {noMes === 1 ? 'Sessão' : 'Sessões'} este mês
                        </li>
                        {c.recomendacoes?.map((r) => (
                            <li key={r} className={s.darkRow}>
                                <Icon name="plus" size={28} />
                                {r}
                            </li>
                        ))}
                    </ul>

                    {/* "Alterar Disponibilidade" do Figma — troca direta, sem abrir o formulário */}
                    <SelectField label="Alterar Disponibilidade" value={c.status} onChange={(e) => save('cavalos', { id: c.id, status: e.target.value as StatusCavalo })}>
                        {(Object.keys(STATUS_CAVALO_LABEL) as StatusCavalo[]).map((k) => (
                            <option key={k} value={k}>
                                {STATUS_CAVALO_LABEL[k]}
                            </option>
                        ))}
                    </SelectField>
                </div>

                <div className={s.profileMain}>
                    <SectionTitle>Histórico de Sessões</SectionTitle>
                    <HistoricoSessoes sessoes={sessoes} mostrar={['praticante', 'equoterapeuta']} />
                </div>
            </div>
        </AppShell>
    );
};
