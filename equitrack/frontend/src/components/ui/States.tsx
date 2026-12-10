import React from 'react';
import styles from './States.module.css';

export const EmptyState: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
    <div className={styles.empty}>
        <p className={styles.title}>{title}</p>
        {children}
    </div>
);

export const Loading: React.FC = () => (
    <div className={styles.loading} role="status">
        <span className={styles.spinner} />
        Carregando…
    </div>
);

export const Badge: React.FC<{ tone?: 'red' | 'dark' | 'gold' | 'green' | 'gray'; children: React.ReactNode; className?: string }> = ({ tone = 'dark', children, className }) => (
    <span className={`${styles.badge} ${styles[tone]} ${className ?? ''}`}>{children}</span>
);
