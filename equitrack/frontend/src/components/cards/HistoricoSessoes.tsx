import React, { useMemo } from 'react';
import { ISessao } from '../../types';
import { useIndex } from '../../hooks/useData';
import { usePaged } from '../../hooks/usePaged';
import { dataCurta } from '../../lib/format';
import { Accordion } from '../ui/Accordion';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/States';
import { SessaoMiniCard, sessaoAberta } from './SessaoCard';
import styles from './HistoricoSessoes.module.css';

/** Histórico usado nos perfis: sessões pendentes em destaque + concluídas em sanfona. */
export const HistoricoSessoes: React.FC<{ sessoes: ISessao[]; mostrar: ('praticante' | 'cavalo' | 'equoterapeuta')[] }> = ({ sessoes, mostrar }) => {
    const praticantes = useIndex('praticantes');
    const cavalos = useIndex('cavalos');
    const equoterapeutas = useIndex('equoterapeutas');

    const { abertas, concluidas } = useMemo(() => {
        const ord = [...sessoes].filter((s) => s.status !== 'CANCELADA').sort((a, b) => (b.fim ?? b.inicio).localeCompare(a.fim ?? a.inicio));
        return { abertas: ord.filter(sessaoAberta), concluidas: ord.filter((s) => s.status === 'CONCLUIDA') };
    }, [sessoes]);
    const { visible, hasMore, more } = usePaged(concluidas, 3);

    if (!abertas.length && !concluidas.length) return <EmptyState title="Nenhuma sessão registrada." />;

    const card = (s: ISessao) => (
        <SessaoMiniCard
            sessao={s}
            praticante={praticantes?.get(s.praticanteId)}
            cavalo={cavalos?.get(s.cavaloId)}
            equoterapeuta={s.equoterapeutaId ? equoterapeutas?.get(s.equoterapeutaId) : undefined}
            mostrar={mostrar}
        />
    );

    return (
        <div className={styles.wrap}>
            {abertas.map((s) => (
                <div key={s.id} className={styles.center}>
                    {card(s)}
                </div>
            ))}
            {visible.map((s, i) => (
                <Accordion key={s.id} title={`Histórico da Sessão - ${dataCurta(s.fim ?? s.inicio)}`} defaultOpen={i === 0 && !abertas.length}>
                    {card(s)}
                </Accordion>
            ))}
            {hasMore && (
                <Button onClick={more} className={styles.more}>
                    Ver mais
                </Button>
            )}
        </div>
    );
};
