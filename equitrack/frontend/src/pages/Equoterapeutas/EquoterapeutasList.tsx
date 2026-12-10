import React, { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState, Loading } from '../../components/ui/States';
import { EntityCard, WhatsAppButton } from '../../components/cards/EntityCard';
import { useList } from '../../hooks/useData';
import { usePaged } from '../../hooks/usePaged';
import { nascimentoEIdade, normalizar, whatsappUrl } from '../../lib/format';
import { metricasEquoterapeuta } from './metricas';
import s from '../pages.module.css';

export const EquoterapeutasList: React.FC = () => {
    const equos = useList('equoterapeutas');
    const sessoes = useList('sessoes');
    const [busca, setBusca] = useState('');

    const filtrados = useMemo(() => {
        if (!equos) return undefined;
        const q = normalizar(busca.trim());
        return [...equos].filter((e) => !q || normalizar(`${e.nome} ${e.crefito} ${e.especialidade}`).includes(q)).sort((a, b) => a.nome.localeCompare(b.nome));
    }, [equos, busca]);
    const { visible, hasMore, more } = usePaged(filtrados, 6, busca);

    return (
        <AppShell title="Gestão de Equoterapeutas" back="/" actions={<ButtonLink to="/equoterapeutas/novo">Adicionar Equoterapeuta</ButtonLink>}>
            <div className={s.stack}>
                <SectionTitle>Equoterapeutas</SectionTitle>
                <div className={s.toolbar}>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Busque por nome, CREFITO…" />
                    <ButtonLink to="/equoterapeutas/novo" className="mobile-only">
                        Adicionar Equoterapeuta
                    </ButtonLink>
                </div>
                <Divider variant="gold" />

                {!filtrados ? (
                    <Loading />
                ) : visible.length ? (
                    <div className={`${s.list} ${s.listSeparated}`}>
                        {visible.map((e) => {
                            const m = metricasEquoterapeuta(e.id, sessoes ?? []);
                            return (
                                <EntityCard
                                    key={e.id}
                                    to={`/equoterapeutas/${e.id}`}
                                    nome={e.nome}
                                    fotoUrl={e.fotoUrl}
                                    linhas={[
                                        { icon: 'list', text: `CREFITO : ${e.crefito}` },
                                        ...(e.dataNascimento ? [{ icon: 'calendar' as const, text: nascimentoEIdade(e.dataNascimento) }] : []),
                                        { icon: 'briefcase', text: e.especialidade },
                                    ]}
                                    footer={
                                        <>
                                            <span>
                                                {m.praticantesAtivos} {m.praticantesAtivos === 1 ? 'Praticante Ativo' : 'Praticantes Ativos'}
                                                <br />
                                                {m.sessoesMes} {m.sessoesMes === 1 ? 'Sessão realizada' : 'Sessões realizadas'} nesse mês
                                            </span>
                                            <WhatsAppButton href={whatsappUrl(e.telefone)} />
                                        </>
                                    }
                                />
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title={busca ? 'Nenhum equoterapeuta encontrado.' : 'Nenhum equoterapeuta cadastrado.'} />
                )}

                {hasMore && (
                    <Button onClick={more} className={s.cta}>
                        Ver mais
                    </Button>
                )}
            </div>
        </AppShell>
    );
};
