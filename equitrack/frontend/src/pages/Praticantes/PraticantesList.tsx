import React, { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState, Loading } from '../../components/ui/States';
import { EntityCard, WhatsAppButton } from '../../components/cards/EntityCard';
import { sessaoAberta } from '../../components/cards/SessaoCard';
import { useList } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { usePaged } from '../../hooks/usePaged';
import { inicioDoMes, nascimentoEIdade, normalizar, whatsappUrl } from '../../lib/format';
import s from '../pages.module.css';

export const PraticantesList: React.FC = () => {
    const { isAdmin } = useAuth(); // só o admin cadastra praticantes
    const praticantes = useList('praticantes');
    const sessoes = useList('sessoes');
    const [busca, setBusca] = useState('');

    const filtrados = useMemo(() => {
        if (!praticantes) return undefined;
        const q = normalizar(busca.trim());
        return [...praticantes]
            .filter((p) => !q || normalizar(`${p.nome} ${p.condicao ?? ''} ${p.nomeResponsavel ?? ''}`).includes(q))
            .sort((a, b) => a.nome.localeCompare(b.nome));
    }, [praticantes, busca]);
    const { visible, hasMore, more } = usePaged(filtrados, 6, busca);

    const mes = inicioDoMes();
    const stats = (id: string) => {
        const doPraticante = (sessoes ?? []).filter((x) => x.praticanteId === id);
        return { mes: doPraticante.filter((x) => x.status === 'CONCLUIDA' && (x.fim ?? x.inicio) >= mes).length, abertas: doPraticante.filter(sessaoAberta).length };
    };

    return (
        <AppShell title="Gestão de Praticantes" back="/" actions={isAdmin ? <ButtonLink to="/praticantes/novo">Adicionar Praticante</ButtonLink> : undefined}>
            <div className={s.stack}>
                <SectionTitle>Praticantes</SectionTitle>
                <div className={s.toolbar}>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Busque por nome, condição, responsável…" />
                    {isAdmin && (
                        <ButtonLink to="/praticantes/novo" className="mobile-only">
                            Adicionar Praticante
                        </ButtonLink>
                    )}
                </div>
                <Divider variant="gold" />

                {!filtrados ? (
                    <Loading />
                ) : visible.length ? (
                    <div className={`${s.list} ${s.listSeparated}`}>
                        {visible.map((p) => {
                            const st = stats(p.id);
                            return (
                                <EntityCard
                                    key={p.id}
                                    to={`/praticantes/${p.id}`}
                                    nome={p.nome}
                                    fotoUrl={p.fotoUrl}
                                    linhas={[
                                        { icon: 'calendar', text: nascimentoEIdade(p.dataNascimento) },
                                        ...(p.condicao ? [{ icon: 'list' as const, text: p.condicao }] : []),
                                        ...(p.nomeResponsavel ? [{ icon: 'person' as const, text: `Resp.: ${p.nomeResponsavel}` }] : []),
                                    ]}
                                    footer={
                                        <>
                                            <span>
                                                {st.mes} {st.mes === 1 ? 'Sessão' : 'Sessões'} nesse mês
                                                {st.abertas > 0 && (
                                                    <>
                                                        <br />
                                                        {st.abertas} pendente{st.abertas > 1 ? 's' : ''}
                                                    </>
                                                )}
                                            </span>
                                            <WhatsAppButton href={whatsappUrl(p.telefoneResponsavel)} />
                                        </>
                                    }
                                />
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title={busca ? 'Nenhum praticante encontrado.' : 'Nenhum praticante cadastrado.'}>
                        {isAdmin && !busca && <ButtonLink to="/praticantes/novo">Cadastrar o primeiro</ButtonLink>}
                    </EmptyState>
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
