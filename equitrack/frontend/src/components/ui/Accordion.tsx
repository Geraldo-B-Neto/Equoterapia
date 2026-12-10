import React, { useState } from 'react';
import styles from './Accordion.module.css';

export const Accordion: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, children, defaultOpen }) => {
    const [open, setOpen] = useState(!!defaultOpen);
    return (
        <div className={styles.item}>
            <button type="button" className={styles.head} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span>{title}</span>
                <span className={open ? styles.caretUp : styles.caret} aria-hidden>
                    ▼
                </span>
            </button>
            {open && <div className={styles.body}>{children}</div>}
        </div>
    );
};
