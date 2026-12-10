import React from 'react';
import styles from './Section.module.css';

/** Título de seção centralizado com linhas, como no Figma. */
export const SectionTitle: React.FC<{ children: React.ReactNode; as?: 'h2' | 'h3'; underline?: 'green' | 'gold' | 'none' }> = ({ children, as: Tag = 'h2', underline = 'green' }) => (
    <div className={styles.titleWrap}>
        <Tag className={styles.title}>{children}</Tag>
        {underline !== 'none' && <span className={underline === 'gold' ? styles.lineGold : styles.lineGreen} />}
    </div>
);

export const Divider: React.FC<{ variant?: 'green' | 'gold' | 'short' }> = ({ variant = 'green' }) => <hr className={styles[variant]} />;

export const Stack: React.FC<{ children: React.ReactNode; gap?: number; className?: string }> = ({ children, gap = 20, className }) => (
    <div className={`${styles.stack} ${className ?? ''}`} style={{ gap }}>
        {children}
    </div>
);
