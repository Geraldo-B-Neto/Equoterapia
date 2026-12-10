import React from 'react';
import { IPergunta, Resposta } from '../../types';
import styles from './PerguntaInput.module.css';

interface Props {
    pergunta: IPergunta;
    numero: number;
    value: Resposta | undefined;
    onChange?: (v: Resposta) => void;
    readOnly?: boolean;
    error?: string;
}

/** Renderiza uma pergunta de formulário (usado na sessão, na pré-visualização e na avaliação). */
export const PerguntaInput: React.FC<Props> = ({ pergunta: p, numero, value, onChange, readOnly, error }) => {
    const set = (v: Resposta) => !readOnly && onChange?.(v);
    const name = `q-${p.id}`;

    return (
        <fieldset className={styles.pergunta} aria-invalid={!!error}>
            <legend className={styles.titulo}>
                {numero} - {p.titulo}
                {p.obrigatoria && <span className={styles.req}> *</span>}
            </legend>

            {p.tipo === 'escala' && (
                <div className={styles.escala} role="radiogroup" aria-label={p.titulo}>
                    {(p.opcoesEscala ?? []).map((o) => {
                        const checked = value === o.valor;
                        return (
                            <label key={o.valor} className={`${styles.escalaCol} ${checked ? styles.checked : ''}`}>
                                <span className={styles.escalaLabel}>
                                    <strong>{o.valor}</strong>
                                    {o.label}
                                </span>
                                <input type="radio" name={name} className="visually-hidden" checked={checked} onChange={() => set(o.valor)} disabled={readOnly} />
                                <span className={styles.radio} aria-hidden />
                            </label>
                        );
                    })}
                </div>
            )}

            {p.tipo === 'multipla_escolha' && (
                <div className={styles.multipla}>
                    {(p.opcoesMultipla ?? []).map((opt) => {
                        const arr = Array.isArray(value) ? value : [];
                        const checked = arr.includes(opt);
                        return (
                            <label key={opt} className={styles.multiplaRow}>
                                <input
                                    type="checkbox"
                                    className="visually-hidden"
                                    checked={checked}
                                    disabled={readOnly}
                                    onChange={() => set(checked ? arr.filter((x) => x !== opt) : [...arr, opt])}
                                />
                                <span className={`${styles.box} ${checked ? styles.boxOn : ''}`} aria-hidden>
                                    {checked && '✓'}
                                </span>
                                <span>{opt}</span>
                            </label>
                        );
                    })}
                </div>
            )}

            {p.tipo === 'contador' && (
                <Contador pergunta={p} value={typeof value === 'number' ? value : undefined} onChange={set} readOnly={readOnly} />
            )}

            {p.tipo === 'texto' &&
                (readOnly ? (
                    <p className={styles.textoRO}>{(value as string) || '—'}</p>
                ) : (
                    <textarea
                        className={styles.texto}
                        rows={5}
                        value={(value as string) ?? ''}
                        placeholder={p.placeholder ?? 'Digite aqui…'}
                        onChange={(e) => set(e.target.value)}
                        aria-label={p.titulo}
                    />
                ))}

            {error && (
                <p className={styles.error} role="alert">
                    {error}
                </p>
            )}
        </fieldset>
    );
};

const Contador: React.FC<{ pergunta: IPergunta; value?: number; onChange: (v: number) => void; readOnly?: boolean }> = ({ pergunta: p, value, onChange, readOnly }) => {
    const passo = p.passo ?? 1;
    const atual = value ?? p.valorPadrao ?? 0;
    const clamp = (n: number) => Math.min(p.max ?? Infinity, Math.max(p.min ?? 0, n));
    return (
        <div className={styles.contador}>
            {!readOnly && (
                <button type="button" onClick={() => onChange(clamp(atual - passo))} aria-label="Diminuir">
                    −
                </button>
            )}
            <label className={styles.contadorValor}>
                <input
                    type="number"
                    inputMode="numeric"
                    value={value ?? ''}
                    placeholder={String(p.valorPadrao ?? 0)}
                    readOnly={readOnly}
                    onChange={(e) => e.target.value !== '' && onChange(clamp(Number(e.target.value)))}
                    aria-label={p.titulo}
                />
                <span>{p.unidade}</span>
            </label>
            {!readOnly && (
                <button type="button" onClick={() => onChange(clamp(atual + passo))} aria-label="Aumentar">
                    +
                </button>
            )}
        </div>
    );
};

/** Verifica se a resposta está preenchida. */
export const respondida = (v: Resposta | undefined) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== '');
