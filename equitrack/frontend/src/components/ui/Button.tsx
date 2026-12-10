import React from 'react';
import { Link, LinkProps } from 'react-router-dom';
import styles from './Button.module.css';

type Variant = 'primary' | 'dark' | 'danger' | 'accent' | 'ghost' | 'light';
type Size = 'sm' | 'md' | 'lg';

interface Common {
    variant?: Variant;
    size?: Size;
    fullWidth?: boolean;
    icon?: React.ReactNode;
}

const cls = ({ variant = 'primary', size = 'md', fullWidth }: Common, extra?: string) =>
    [styles.btn, styles[variant], styles[size], fullWidth ? styles.full : '', extra].filter(Boolean).join(' ');

export const Button: React.FC<Common & React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ variant, size, fullWidth, icon, className, children, type = 'button', ...rest }) => (
    <button type={type} className={cls({ variant, size, fullWidth }, className)} {...rest}>
        {icon}
        {children}
    </button>
);

export const ButtonLink: React.FC<Common & LinkProps> = ({ variant, size, fullWidth, icon, className, children, ...rest }) => (
    <Link className={cls({ variant, size, fullWidth }, className)} {...rest}>
        {icon}
        {children}
    </Link>
);
