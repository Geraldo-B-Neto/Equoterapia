import React, { useRef, useState } from 'react';
import { comprimirImagem } from '../../lib/format';
import styles from './PhotoPicker.module.css';

/**
 * Seletor de imagem com duas origens: câmera ou galeria do aparelho.
 * (O atributo `capture` abre direto a câmera; sem ele o Android mostra a galeria/arquivos.)
 */
export function useImageInputs(onFiles: (files: File[]) => void, multiple = false) {
    const camera = useRef<HTMLInputElement>(null);
    const galeria = useRef<HTMLInputElement>(null);
    const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = ''; // permite escolher a mesma imagem de novo
        if (files.length) onFiles(files);
    };
    const inputs = (
        <>
            <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={handle} />
            <input ref={galeria} type="file" accept="image/*" multiple={multiple} hidden onChange={handle} />
        </>
    );
    return { inputs, abrirCamera: () => camera.current?.click(), abrirGaleria: () => galeria.current?.click() };
}

/** Foto circular dos cadastros. A imagem é comprimida e guardada offline. */
export const PhotoPicker: React.FC<{ value?: string | null; onChange: (dataUrl: string | null) => void; error?: string }> = ({ value, onChange, error }) => {
    const [busy, setBusy] = useState(false);
    const { inputs, abrirCamera, abrirGaleria } = useImageInputs(async ([file]) => {
        setBusy(true);
        try {
            onChange(await comprimirImagem(file));
        } finally {
            setBusy(false);
        }
    });

    return (
        <div className={styles.wrap}>
            <button type="button" className={`${styles.circle} ${error ? styles.circleErro : ''}`} onClick={abrirGaleria} aria-label="Escolher foto da galeria" aria-invalid={!!error}>
                {value ? <img src={value} alt="" /> : <span className={styles.plus}>+</span>}
            </button>
            <div className={styles.actions}>
                {busy ? (
                    <span className={styles.link}>Processando…</span>
                ) : (
                    <>
                        <button type="button" className={styles.link} onClick={abrirCamera}>
                            Tirar foto
                        </button>
                        <button type="button" className={styles.link} onClick={abrirGaleria}>
                            Galeria
                        </button>
                    </>
                )}
                {value && !busy && (
                    <button type="button" className={styles.remove} onClick={() => onChange(null)}>
                        Remover
                    </button>
                )}
            </div>
            {error && (
                <small className={styles.erro} role="alert">
                    {error}
                </small>
            )}
            {inputs}
        </div>
    );
};
