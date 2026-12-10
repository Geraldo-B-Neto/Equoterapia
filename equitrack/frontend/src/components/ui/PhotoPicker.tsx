import React, { useRef, useState } from 'react';
import { comprimirImagem } from '../../lib/format';
import styles from './PhotoPicker.module.css';

/** Foto circular; abre a câmera/galeria no celular. A imagem é comprimida e guardada offline. */
export const PhotoPicker: React.FC<{ value?: string | null; onChange: (dataUrl: string | null) => void }> = ({ value, onChange }) => {
    const ref = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);

    const pick = async (file?: File) => {
        if (!file) return;
        setBusy(true);
        try {
            onChange(await comprimirImagem(file));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className={styles.wrap}>
            <button type="button" className={styles.circle} onClick={() => ref.current?.click()} aria-label="Adicionar foto">
                {value ? <img src={value} alt="" /> : <span className={styles.plus}>+</span>}
            </button>
            <div className={styles.actions}>
                <button type="button" className={styles.link} onClick={() => ref.current?.click()} disabled={busy}>
                    {busy ? 'Processando…' : value ? 'Trocar foto' : 'Adicionar foto'}
                </button>
                {value && (
                    <button type="button" className={styles.remove} onClick={() => onChange(null)}>
                        Remover
                    </button>
                )}
            </div>
            <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
    );
};
