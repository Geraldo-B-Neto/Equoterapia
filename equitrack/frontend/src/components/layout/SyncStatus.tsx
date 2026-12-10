import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSyncState } from '../../hooks/useSync';
import { syncNow } from '../../lib/sync';
import { Icon } from '../ui/Icon';
import styles from './SyncStatus.module.css';

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/** Melhoria B: status de conexão + itens aguardando envio. */
export const SyncStatus: React.FC<{ variant: 'bar' | 'sidebar' }> = ({ variant }) => {
    const s = useSyncState();
    const navigate = useNavigate();

    let tone = styles.ok;
    let text = 'Conectado';
    let icon: 'cloud' | 'cloudOff' = 'cloud';
    let action: () => void = () => void syncNow();

    if (s.phase === 'syncing') text = s.pending ? `Sincronizando ${plural(s.pending, 'item', 'itens')}…` : 'Sincronizando…';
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

    return (
        <button type="button" className={`${styles[variant]} ${tone} no-print`} onClick={action} aria-live="polite">
            <Icon name={icon} size={16} />
            <span>{text}</span>
            {s.phase === 'syncing' && <span className={styles.dot} />}
        </button>
    );
};
