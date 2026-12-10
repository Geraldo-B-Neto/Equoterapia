import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { SearchInput } from '../../components/ui/SearchInput';
import { Chips } from '../../components/ui/Chips';
import { EmptyState, Loading } from '../../components/ui/States';
import { SessaoCard, sessaoAberta } from '../../components/cards/SessaoCard';
import { useIndex, useList } from '../../hooks/useData';
import { usePaged } from '../../hooks/usePaged';
import { normalizar } from '../../lib/format';
import s from '../pages.module.css';

type Filtro = 'TODAS' | 'PENDENTE' | 'CONCLUIDA';

export const SessoesList: React.FC = () => {
    const [params, setParams] = useSearchParams();
    const filtro = (params.get('status') as Filtro) || 'TODAS';
    const [busca, setBusca] = useState('');
    const [ordem, setOrdem] = useState<'recentes' | 'antigas'>('recentes');

    const sessoes = useList('sessoes');
    const praticantes = useIndex('praticantes');
    const cavalos = useIndex('cavalos');
    const equoterapeutas = useIndex('equoterapeutas');

    const filtradas = useMemo(() => {
        if (!sessoes) return undefined;
        const q = normalizar(busca.trim());
        return sessoes
            .filter((x) => x.status !== 'CANCELADA')
            .filter((x) => (filtro === 'TODAS' ? true : filtro === 'PENDENTE' ? sessaoAberta(x) : x.status === 'CONCLUIDA'))
            .filter((x) => {
                if (!q) return true;
                const alvo = [praticantes?.get(x.praticanteId)?.nome, cavalos?.get(x.cavaloId)?.nome, x.equoterapeutaId ? equoterapeutas?.get(x.equoterapeutaId)?.nome : '', x.formularioSnapshot?.titulo].join(' ');
                return normalizar(alvo).includes(q);
            })
            .sort((a, b) => (ordem === 'recentes' ? -1 : 1) * (a.fim ?? a.inicio).localeCompare(b.fim ?? b.inicio));
    }, [sessoes, praticantes, cavalos, equoterapeutas, filtro, busca, ordem]);

    const counts = useMemo(() => {
        const v = (sessoes ?? []).filter((x) => x.status !== 'CANCELADA');
        return { TODAS: v.length, PENDENTE: v.filter(sessaoAberta).length, CONCLUIDA: v.filter((x) => x.status === 'CONCLUIDA').length };
    }, [sessoes]);

    const { visible, hasMore, more } = usePaged(filtradas, 6, `${filtro}|${busca}|${ordem}`);

    return (
        <AppShell title="Gestão de Sessões" back="/" actions={<ButtonLink to="/sessoes/nova">Iniciar Sessão</ButtonLink>}>
            <div className={s.stack}>
                <ButtonLink to="/sessoes/nova" size="lg" className={`${s.cta} mobile-only`}>
                    Iniciar Sessão
                </ButtonLink>
                <Divider variant="gold" />
                <SectionTitle underline="gold">Histórico de Sessões</SectionTitle>

                <div className={s.toolbar}>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Busque por praticantes, cavalos, equoterapeutas…" />
                    <div className={s.filterRow}>
                        <span>Filtro de Pesquisa:</span>
                        <Chips
                            label="Status da sessão"
                            value={filtro}
                            onChange={(v) => setParams(v === 'TODAS' ? {} : { status: v }, { replace: true })}
                            options={[
                                { value: 'TODAS', label: 'Todas', count: counts.TODAS },
                                { value: 'PENDENTE', label: 'Pendentes', count: counts.PENDENTE },
                                { value: 'CONCLUIDA', label: 'Concluídas', count: counts.CONCLUIDA },
                            ]}
                        />
                        <select className={s.sortSelect} value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)} aria-label="Ordenação">
                            <option value="recentes">Mais recentes</option>
                            <option value="antigas">Mais antigas</option>
                        </select>
                    </div>
                </div>

                <Divider />

                {!filtradas ? (
                    <Loading />
                ) : visible.length ? (
                    <div className={`${s.list} ${s.listSeparated}`}>
                        {visible.map((x) => (
                            <SessaoCard
                                key={x.id}
                                sessao={x}
                                praticante={praticantes?.get(x.praticanteId)}
                                cavalo={cavalos?.get(x.cavaloId)}
                                equoterapeuta={x.equoterapeutaId ? equoterapeutas?.get(x.equoterapeutaId) : undefined}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState title={busca ? 'Nenhuma sessão encontrada para a busca.' : 'Nenhuma sessão por aqui.'} />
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
