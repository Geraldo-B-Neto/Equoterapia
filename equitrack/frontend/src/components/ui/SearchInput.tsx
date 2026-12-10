import React from 'react';
import styles from './SearchInput.module.css';

export const SearchInput: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder }) => (
    <label className={styles.box}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className={styles.icon}>
            <path fill="currentColor" d="M10 2a8 8 0 0 1 6.32 12.9l5.39 5.4-1.41 1.4-5.4-5.38A8 8 0 1 1 10 2Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z" />
        </svg>
        <span className="visually-hidden">Buscar</span>
        <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={styles.input} />
    </label>
);
