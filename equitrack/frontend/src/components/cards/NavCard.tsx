import React from 'react';
import { Link } from 'react-router-dom';
import { Icon, IconName } from '../ui/Icon';
import styles from './NavCard.module.css';

export const NavCard: React.FC<{ to: string; label: string; icon: IconName; count?: number }> = ({ to, label, icon, count }) => (
    <Link to={to} className={styles.card}>
        <span className={styles.label}>{label}</span>
        <Icon name={icon} size={84} className={styles.icon} />
        {count !== undefined && <span className={styles.count}>{count}</span>}
    </Link>
);
