import React from 'react';
import styles from './Avatar.module.css';

const iniciais = (nome: string) =>
    nome
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0])
        .join('')
        .toUpperCase();

/** Foto ou iniciais. shape="card" = retrato retangular dos cards. */
export const Avatar: React.FC<{ src?: string | null; nome: string; size?: number; shape?: 'circle' | 'card' | 'square'; className?: string }> = ({ src, nome, size = 40, shape = 'circle', className }) => {
    const style = shape === 'card' ? undefined : { width: size, height: size, fontSize: size * 0.38 };
    return src ? (
        <img src={src} alt={nome} className={`${styles[shape]} ${className ?? ''}`} style={style} loading="lazy" />
    ) : (
        <span className={`${styles[shape]} ${styles.fallback} ${className ?? ''}`} style={style} aria-label={nome} role="img">
            {iniciais(nome)}
        </span>
    );
};
