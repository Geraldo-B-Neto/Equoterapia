import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSyncState } from '../../hooks/useSync';
import { syncNow } from '../../lib/sync';
import { isOnline, onNetworkChange } from '../../lib/network';
import { Icon } from '../ui/Icon';
import styles from './SyncStatus.module.css';

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/**
 * true quando o aparelho está numa rede há pelo menos 2 s, mas o app ainda não conseguiu
 * falar com o servidor — aí aparece o botão "Tentar reconectar".
 */
function useReconectarVisivel(semServidor: boolean) {
    const [online, setOnline] = useState(isOnline());
    const [desde, setDesde] = useState(Date.now());
    const [, tick] = useState(0);
    useEffect(
        () =>
            onNetworkChange((v) => {
                setOnline(v);
                setDesde(Date.now());
            }),
        [],
    );
    const passou = Date.now() - desde >= 2000;
    useEffect(() => {
        if (!online || !semServidor || passou) return;
        const t = setTimeout(() => tick((n) => n + 1), 2000 - (Date.now() - desde) + 50);
        return () => clearTimeout(t);
    }, [online, semServidor, passou, desde]);
    return online && semServidor && passou;
}

/** Melhoria B: status de conexão + itens aguardando envio. */
export const SyncStatus: React.FC<{ variant: 'bar' | 'sidebar' }> = ({ variant }) => {
    const s = useSyncState();
    const navigate = useNavigate();
    const reconectar = useReconectarVisivel(s.phase === 'offline' || s.phase === 'error');
    const [tentando, setTentando] = useState(false);

    if (reconectar) {
        const tentar = async () => {
            setTentando(true);
            await syncNow();
            setTentando(false);
        };
        return (
            <div className={`${styles[variant]} ${styles.offline} ${styles.reconectar} no-print`} role="status" aria-live="polite">
                <Icon name="cloudOff" size={16} />
                <span className={styles.text}>{s.pending ? `Sem servidor · ${plural(s.pending, 'item', 'itens')} no aparelho` : 'Sem conexão com o servidor'}</span>
                <button type="button" className={styles.reconectarBtn} onClick={tentar} disabled={tentando}>
                    {tentando ? 'Conectando…' : 'Tentar reconectar'}
                </button>
            </div>
        );
    }

    let tone = styles.ok;
    let text = 'Conectado';
    let icon: 'cloud' | 'cloudOff' = 'cloud';
    let action: () => void = () => void syncNow();

    if (s.phase === 'syncing') text = s.progress ? `${s.progress.texto}… ${s.progress.pct}%` : 'Sincronizando…';
    else if (s.phase === 'offline') {
        tone = styles.offline;
        icon = 'cloudOff';
        text = s.pending ? `Offline · ${plural(s.pending, 'item salvo', 'itens salvos')} no aparelho` : 'Offline · trabalhando no aparelho';
    } else if (s.phase === 'auth') {
        tone = styles.error;
        text = 'Sessão expirada · toque para entrar';
        action = () => navigate('/login?reauth=1');
    } else if (s.phase === 'error' || s.errors) {
        tone = styles.error;
        text = s.errors ? `${plural(s.errors, 'item', 'itens')} com erro · ver detalhes` : 'Erro ao sincronizar · tentar de novo';
        if (s.errors) action = () => navigate('/notificacoes');
    } else if (s.pending) text = `Conectado · ${plural(s.pending, 'item', 'itens')} aguardando envio`;

    const progresso = s.phase === 'syncing' ? s.progress : undefined;

    return (
        <button type="button" className={`${styles[variant]} ${tone} no-print`} onClick={action} aria-live="polite" title={text}>
            {progresso && (
                <span className={styles.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progresso.pct} aria-label="Progresso da sincronização">
                    <span className={styles.fill} style={{ width: `${Math.max(3, progresso.pct)}%` }} />
                </span>
            )}
            <Icon name={icon} size={16} />
            <span className={styles.text}>{text}</span>
            {s.phase === 'syncing' && <span className={styles.dot} />}
        </button>
    );
};
