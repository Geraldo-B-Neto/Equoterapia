import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { SectionTitle } from '../../components/ui/Section';
import { EmptyState } from '../../components/ui/States';
import { useIndex, useList } from '../../hooks/useData';
import { useSyncState } from '../../hooks/useSync';
import { db } from '../../lib/db';
import { descartarAlteracao, syncNow } from '../../lib/sync';
import { dataHora } from '../../lib/format';
import { sessaoAberta } from '../../components/cards/SessaoCard';
import s from '../pages.module.css';
import styles from './Notificacoes.module.css';

const NOMES: Record<string, string> = { sessoes: 'Sessão', praticantes: 'Praticante', cavalos: 'Cavalo', equoterapeutas: 'Equoterapeuta', formularios: 'Formulário' };

/** Central de avisos: sessões a finalizar + situação da sincronização. */
export const Notificacoes: React.FC = () => {
    const sync = useSyncState();
    const dirty = useLiveQuery(() => db.dirty.toArray(), []);
    const sessoes = useList('sessoes');
    const praticantes = useIndex('praticantes');
    const abertas = (sessoes ?? []).filter(sessaoAberta).sort((a, b) => a.inicio.localeCompare(b.inicio));
    const [descartando, setDescartando] = useState<string | null>(null);

    const descartar = async (key: string) => {
        if (!window.confirm('Descartar esta alteração? O registro volta a ficar como está no servidor (ou some do aparelho, se nunca chegou lá).')) return;
        setDescartando(key);
        try {
            await descartarAlteracao(key);
        } catch (err) {
            window.alert(err instanceof Error ? err.message : 'Não foi possível descartar.');
        } finally {
            setDescartando(null);
        }
    };

    return (
        <AppShell title="Notificações" width="narrow">
            <div className={s.stack}>
                <SectionTitle>Sessões aguardando finalização</SectionTitle>
                {abertas.length ? (
                    <ul className={styles.list}>
                        {abertas.map((x) => (
                            <li key={x.id}>
                                <Link to={`/sessoes/${x.id}/aplicar`} className={styles.item}>
                                    <strong>{praticantes?.get(x.praticanteId)?.nome ?? 'Praticante'}</strong>
                                    <span>
                                        {x.formularioSnapshot.titulo} · iniciada em {dataHora(x.inicio)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="Nenhuma sessão pendente." />
                )}

                <SectionTitle>Sincronização</SectionTitle>
                {sync.phase === 'syncing' && sync.progress && (
                    <div className={styles.progresso} aria-live="polite">
                        <div className={styles.progressoTexto}>
                            <span>{sync.progress.texto}…</span>
                            <strong>{sync.progress.pct}%</strong>
                        </div>
                        <div className={styles.progressoTrack} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sync.progress.pct}>
                            <span style={{ width: `${Math.max(3, sync.progress.pct)}%` }} />
                        </div>
                    </div>
                )}
                <p className={s.muted}>
                    {sync.lastSyncAt ? `Última sincronização: ${dataHora(sync.lastSyncAt)}` : 'Ainda não sincronizado com o servidor.'}
                    {sync.message && ` · ${sync.message}`}
                </p>
                {dirty?.length ? (
                    <ul className={styles.list}>
                        {dirty.map((d) => (
                            <li key={d.key} className={`${styles.item} ${d.error ? styles.error : ''}`}>
                                <strong>
                                    {NOMES[d.entity]} {d.error ? '— erro ao enviar' : '— aguardando envio'}
                                </strong>
                                <span>Alterado em {dataHora(d.modifiedAt)}</span>
                                {d.error && (
                                    <>
                                        <code>{d.error}</code>
                                        <span>O servidor recusou este item. Os demais continuam sincronizando normalmente.</span>
                                        <button type="button" className={styles.descartar} onClick={() => descartar(d.key)} disabled={descartando === d.key}>
                                            {descartando === d.key ? 'Descartando…' : 'Descartar alteração'}
                                        </button>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="Tudo sincronizado." />
                )}
                <Button className={s.cta} onClick={() => syncNow()} disabled={sync.phase === 'syncing'}>
                    {sync.phase === 'syncing' ? 'Sincronizando…' : 'Sincronizar agora'}
                </Button>
            </div>
        </AppShell>
    );
};
