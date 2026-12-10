import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { Icon, IconName } from '../ui/Icon';
import styles from './EntityCard.module.css';

interface Props {
    to: string;
    nome: string;
    fotoUrl?: string | null;
    linhas: { icon: IconName; text: React.ReactNode }[];
    /** Conteúdo da faixa inferior (ex.: métricas + WhatsApp) */
    footer?: React.ReactNode;
    badge?: React.ReactNode;
}

/** Card verde com foto (listas de praticantes, cavalos e equoterapeutas). */
export const EntityCard: React.FC<Props> = ({ to, nome, fotoUrl, linhas, footer, badge }) => (
    <article className={styles.card}>
        <Link to={to} className={styles.top}>
            <Avatar src={fotoUrl} nome={nome} shape="card" className={styles.photo} />
            <div className={styles.info}>
                {badge}
                <h3 className={styles.nome}>{nome}</h3>
                {linhas.map((l, i) => (
                    <p key={i} className={styles.row}>
                        <span className={styles.rowIcon}>
                            <Icon name={l.icon} size={16} />
                        </span>
                        {l.text}
                    </p>
                ))}
            </div>
        </Link>
        {footer && <div className={styles.footer}>{footer}</div>}
    </article>
);

export const WhatsAppButton: React.FC<{ href: string | null; label?: string }> = ({ href, label = 'WhatsApp' }) =>
    href ? (
        <a href={href} target="_blank" rel="noreferrer" className={styles.whats} onClick={(e) => e.stopPropagation()}>
            <Icon name="whatsapp" size={18} /> {label}
        </a>
    ) : null;
