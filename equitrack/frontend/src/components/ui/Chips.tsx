import styles from './Chips.module.css';

/** Melhoria D: filtro em chips, todas as opções visíveis. */
export function Chips<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
    return (
        <div className={styles.chips} role="radiogroup" aria-label={label}>
            {options.map((o) => (
                <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? styles.active : styles.chip} onClick={() => onChange(o.value)}>
                    {o.label}
                    {o.count !== undefined && <span className={styles.count}>{o.count}</span>}
                </button>
            ))}
        </div>
    );
}
