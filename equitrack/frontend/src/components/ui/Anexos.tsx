import React, { useState } from 'react';
import { IAnexo } from '../../types';
import { comprimirImagem } from '../../lib/format';
import { newId } from '../../lib/repo';
import { useImageInputs } from './PhotoPicker';
import { Icon } from './Icon';
import styles from './Anexos.module.css';

const MAX_ANEXOS = 10;

/** Imagens anexadas à sessão: câmera ou galeria, com ampliação ao tocar. */
export const Anexos: React.FC<{ value: IAnexo[]; onChange?: (v: IAnexo[]) => void; readOnly?: boolean }> = ({ value, onChange, readOnly }) => {
    const [busy, setBusy] = useState(false);
    const [aberta, setAberta] = useState<IAnexo | null>(null);

    const { inputs, abrirCamera, abrirGaleria } = useImageInputs(async (files) => {
        setBusy(true);
        try {
            const livres = Math.max(0, MAX_ANEXOS - value.length);
            const novos: IAnexo[] = [];
            for (const f of files.slice(0, livres)) {
                novos.push({ id: newId(), dataUrl: await comprimirImagem(f, 1280, 0.72), criadoEm: new Date().toISOString() });
            }
            if (files.length > livres) window.alert(`Limite de ${MAX_ANEXOS} imagens por sessão.`);
            onChange?.([...value, ...novos]);
        } finally {
            setBusy(false);
        }
    }, true);

    const remover = (a: IAnexo) => {
        if (window.confirm('Remover esta imagem da sessão?')) onChange?.(value.filter((x) => x.id !== a.id));
    };

    if (readOnly && !value.length) return null;

    return (
        <div className={styles.wrap}>
            {value.length > 0 && (
                <ul className={styles.grid}>
                    {value.map((a, i) => (
                        <li key={a.id} className={styles.thumb}>
                            <button type="button" onClick={() => setAberta(a)} aria-label={`Ampliar imagem ${i + 1}`}>
                                <img src={a.dataUrl} alt={`Anexo ${i + 1}`} />
                            </button>
                            {!readOnly && (
                                <button type="button" className={`${styles.remove} no-print`} onClick={() => remover(a)} aria-label={`Remover imagem ${i + 1}`}>
                                    <Icon name="close" size={14} />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {!readOnly && (
                <div className={`${styles.actions} no-print`}>
                    {busy ? (
                        <span>Processando imagens…</span>
                    ) : (
                        <>
                            <button type="button" onClick={abrirCamera} disabled={value.length >= MAX_ANEXOS}>
                                Tirar foto
                            </button>
                            <button type="button" onClick={abrirGaleria} disabled={value.length >= MAX_ANEXOS}>
                                Escolher da galeria
                            </button>
                        </>
                    )}
                </div>
            )}
            {inputs}

            {aberta && (
                <div className={styles.lightbox} role="dialog" aria-label="Imagem ampliada" onClick={() => setAberta(null)}>
                    <img src={aberta.dataUrl} alt="" />
                    <button type="button" className={styles.fechar} aria-label="Fechar">
                        <Icon name="close" size={22} />
                    </button>
                </div>
            )}
        </div>
    );
};
