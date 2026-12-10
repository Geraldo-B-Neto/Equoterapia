import React, { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { SearchInput } from '../../components/ui/SearchInput';
import { Chips } from '../../components/ui/Chips';
import { Badge, EmptyState, Loading } from '../../components/ui/States';
import { EntityCard } from '../../components/cards/EntityCard';
import { useList } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { usePaged } from '../../hooks/usePaged';
import { inicioDoMes, nascimentoEIdade, normalizar } from '../../lib/format';
import { StatusCavalo } from '../../types';
import { STATUS_CAVALO_LABEL, STATUS_CAVALO_TONE } from './statusCavalo';
import s from '../pages.module.css';

export const CavalosList: React.FC = () => {
    const { isAdmin } = useAuth(); // só o admin cadastra cavalos
    const cavalos = useList('cavalos');
    const sessoes = useList('sessoes');
    const [busca, setBusca] = useState('');
    const [status, setStatus] = useState<'TODOS' | StatusCavalo>('TODOS');

    const filtrados = useMemo(() => {
        if (!cavalos) return undefined;
        const q = normalizar(busca.trim());
        return [...cavalos]
            .filter((c) => status === 'TODOS' || c.status === status)
            .filter((c) => !q || normalizar(`${c.nome} ${c.raca}`).includes(q))
            .sort((a, b) => a.nome.localeCompare(b.nome));
    }, [cavalos, busca, status]);
    const { visible, hasMore, more } = usePaged(filtrados, 6, `${busca}|${status}`);
    const mes = inicioDoMes();

    return (
        <AppShell title="Gestão de Cavalos" back="/" actions={isAdmin ? <ButtonLink to="/cavalos/novo">Adicionar Cavalo</ButtonLink> : undefined}>
            <div className={s.stack}>
                <SectionTitle>Cavalos</SectionTitle>
                <div className={s.toolbar}>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Busque por nome ou raça…" />
                    {isAdmin && (
                        <ButtonLink to="/cavalos/novo" className="mobile-only">
                            Adicionar Cavalo
                        </ButtonLink>
                    )}
                </div>
                <Chips
                    label="Disponibilidade"
                    value={status}
                    onChange={setStatus}
                    options={[
                        { value: 'TODOS', label: 'Todos' },
                        { value: 'DISPONIVEL', label: 'Disponíveis' },
                        { value: 'EM_SESSAO', label: 'Em sessão' },
                        { value: 'DESCANSO', label: 'Descanso' },
                    ]}
                />
                <Divider variant="gold" />

                {!filtrados ? (
                    <Loading />
                ) : visible.length ? (
                    <div className={`${s.list} ${s.listSeparated}`}>
                        {visible.map((c) => {
                            const n = (sessoes ?? []).filter((x) => x.cavaloId === c.id && x.status === 'CONCLUIDA' && (x.fim ?? x.inicio) >= mes).length;
                            return (
                                <EntityCard
                                    key={c.id}
                                    to={`/cavalos/${c.id}`}
                                    nome={c.nome}
                                    fotoUrl={c.fotoUrl}
                                    badge={<Badge tone={STATUS_CAVALO_TONE[c.status]}>{STATUS_CAVALO_LABEL[c.status]}</Badge>}
                                    linhas={[{ icon: 'list', text: c.raca }, ...(c.dataNascimento ? [{ icon: 'calendar' as const, text: nascimentoEIdade(c.dataNascimento) }] : [])]}
                                    footer={
                                        <span>
                                            {n} {n === 1 ? 'Sessão realizada' : 'Sessões realizadas'} nesse mês
                                        </span>
                                    }
                                />
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState title={busca || status !== 'TODOS' ? 'Nenhum cavalo encontrado.' : 'Nenhum cavalo cadastrado.'}>
                        {isAdmin && !busca && status === 'TODOS' && <ButtonLink to="/cavalos/novo">Cadastrar o primeiro</ButtonLink>}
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
