import React, { useMemo } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { ButtonLink } from '../../components/ui/Button';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { NavCard } from '../../components/cards/NavCard';
import { SessaoCard, sessaoAberta } from '../../components/cards/SessaoCard';
import { EmptyState } from '../../components/ui/States';
import { useIndex, useList } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import s from '../pages.module.css';
import styles from './Home.module.css';

export const Home: React.FC = () => {
    const { isAdmin } = useAuth();
    const isDesktop = useIsDesktop();
    const sessoes = useList('sessoes');
    const praticantes = useIndex('praticantes');
    const cavalos = useIndex('cavalos');
    const formularios = useList('formularios');

    const ordenadas = useMemo(() => [...(sessoes ?? [])].sort((a, b) => (b.fim ?? b.inicio).localeCompare(a.fim ?? a.inicio)), [sessoes]);
    const ultimaConcluida = ordenadas.find((x) => x.status === 'CONCLUIDA');
    const abertas = ordenadas.filter(sessaoAberta);
    const recentes = isDesktop ? ordenadas.slice(0, 3) : ultimaConcluida ? [ultimaConcluida] : [];

    return (
        <AppShell home title="Início">
            <div className={s.stack}>
                <ButtonLink to="/sessoes/nova" size="lg" className={styles.start}>
                    Iniciar Sessão
                </ButtonLink>

                {abertas.length > 0 && (
                    <ButtonLink to="/sessoes?status=PENDENTE" variant="ghost" className={styles.pendingAlert}>
                        {abertas.length === 1 ? '1 sessão pendente de finalização' : `${abertas.length} sessões pendentes de finalização`}
                    </ButtonLink>
                )}

                <Divider />

                <nav className={styles.grid} aria-label="Atalhos">
                    <NavCard to="/praticantes" label="Praticantes" icon="people" count={isDesktop ? praticantes?.size : undefined} />
                    <NavCard to="/cavalos" label="Cavalos" icon="horse" count={isDesktop ? cavalos?.size : undefined} />
                    <NavCard to="/sessoes" label="Sessões" icon="clipboard" count={isDesktop ? sessoes?.length : undefined} />
                    <NavCard to="/formularios" label="Formulários" icon="form" count={isDesktop ? formularios?.length : undefined} />
                    {isAdmin && isDesktop && <NavCard to="/equoterapeutas" label="Equoterapeutas" icon="briefcase" />}
                </nav>

                <Divider />

                <SectionTitle underline="none">{isDesktop ? 'Últimas Sessões Registradas' : 'Última Sessão Registrada'}</SectionTitle>
                {recentes.length ? (
                    <div className={styles.recentes}>
                        {recentes.map((x) => (
                            <SessaoCard key={x.id} sessao={x} praticante={praticantes?.get(x.praticanteId)} cavalo={cavalos?.get(x.cavaloId)} />
                        ))}
                    </div>
                ) : (
                    <EmptyState title="Nenhuma sessão registrada ainda." />
                )}
            </div>
        </AppShell>
    );
};
