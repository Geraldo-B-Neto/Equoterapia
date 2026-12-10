import React, { useId } from 'react';
import styles from './Field.module.css';

interface Wrap {
    label: string;
    error?: string;
    hint?: string;
    inline?: boolean;
    className?: string;
}

const Wrapper: React.FC<Wrap & { id: string; children: React.ReactNode }> = ({ label, error, hint, inline, className, id, children }) => (
    <div className={[styles.field, inline ? styles.inline : '', className].filter(Boolean).join(' ')}>
        <label htmlFor={id} className={styles.label}>
            {label}
        </label>
        <div className={styles.control}>
            {children}
            {hint && !error && <small className={styles.hint}>{hint}</small>}
            {error && (
                <small className={styles.error} role="alert">
                    {error}
                </small>
            )}
        </div>
    </div>
);

export const TextField: React.FC<Wrap & React.InputHTMLAttributes<HTMLInputElement>> = ({ label, error, hint, inline, className, ...rest }) => {
    const id = useId();
    return (
        <Wrapper {...{ label, error, hint, inline, className, id }}>
            <input id={id} className={styles.input} aria-invalid={!!error} {...rest} />
        </Wrapper>
    );
};

export const TextAreaField: React.FC<Wrap & React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ label, error, hint, inline, className, rows = 4, ...rest }) => {
    const id = useId();
    return (
        <Wrapper {...{ label, error, hint, inline, className, id }}>
            <textarea id={id} rows={rows} className={`${styles.input} ${styles.textarea}`} aria-invalid={!!error} {...rest} />
        </Wrapper>
    );
};

export const SelectField: React.FC<Wrap & React.SelectHTMLAttributes<HTMLSelectElement>> = ({ label, error, hint, inline, className, children, ...rest }) => {
    const id = useId();
    return (
        <Wrapper {...{ label, error, hint, inline, className, id }}>
            <select id={id} className={`${styles.input} ${styles.select}`} aria-invalid={!!error} {...rest}>
                {children}
            </select>
        </Wrapper>
    );
};
