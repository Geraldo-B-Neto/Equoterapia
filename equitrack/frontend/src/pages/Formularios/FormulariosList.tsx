import React, { useMemo, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { SearchInput } from '../../components/ui/SearchInput';
import { Chips } from '../../components/ui/Chips';
import { EmptyState, Loading } from '../../components/ui/States';
import { FormularioCard } from '../../components/cards/FormularioCard';
import { useList } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { usePaged } from '../../hooks/usePaged';
import { normalizar } from '../../lib/format';
import s from '../pages.module.css';

export const FormulariosList: React.FC = () => {
    const { isAdmin } = useAuth();
    const formularios = useList('formularios');
    const [busca, setBusca] = useState('');
    const [categoria, setCategoria] = useState('TODAS');
    const [somenteAtivos, setSomenteAtivos] = useState(true);

    const categorias = useMemo(() => [...new Set((formularios ?? []).map((f) => f.categoria))].sort(), [formularios]);
    const filtrados = useMemo(() => {
        if (!formularios) return undefined;
        const q = normalizar(busca.trim());
        return formularios
            .filter((f) => (categoria === 'TODAS' ? true : f.categoria === categoria))
            .filter((f) => (somenteAtivos ? f.ativo : true))
            .filter((f) => !q || normalizar(f.titulo).includes(q))
            .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.titulo.localeCompare(b.titulo));
    }, [formularios, busca, categoria, somenteAtivos]);
    const { visible, hasMore, more } = usePaged(filtrados, 6, `${busca}|${categoria}|${somenteAtivos}`);

    return (
        <AppShell title="Gestão de Formulários" back="/" actions={isAdmin ? <ButtonLink to="/formularios/novo">Criar Formulário</ButtonLink> : undefined}>
            <div className={s.stack}>
                {isAdmin && (
                    <ButtonLink to="/formularios/novo" size="lg" className={`${s.cta} mobile-only`}>
                        Criar Formulário
                    </ButtonLink>
                )}
                <Divider variant="gold" />
                <SectionTitle underline="gold">Formulários Prontos</SectionTitle>

                <div className={s.toolbar}>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Busque por nome" />
                    <div className={s.filterRow}>
                        <span>Filtro de Pesquisa:</span>
                        <Chips label="Categoria" value={categoria} onChange={setCategoria} options={[{ value: 'TODAS', label: 'Todas' }, ...categorias.map((c) => ({ value: c, label: c }))]} />
                        <select className={s.sortSelect} value={somenteAtivos ? 'ativos' : 'todos'} onChange={(e) => setSomenteAtivos(e.target.value === 'ativos')} aria-label="Situação">
                            <option value="ativos">Somente ativos</option>
                            <option value="todos">Ativos e inativos</option>
                        </select>
                    </div>
                </div>
                <Divider />

                {!filtrados ? (
                    <Loading />
                ) : visible.length ? (
                    <div className={`${s.list} ${s.listSeparated}`}>
                        {visible.map((f) => (
                            <FormularioCard key={f.id} formulario={f} podeEditar={isAdmin} />
                        ))}
                    </div>
                ) : (
                    <EmptyState title="Nenhum formulário encontrado." />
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
