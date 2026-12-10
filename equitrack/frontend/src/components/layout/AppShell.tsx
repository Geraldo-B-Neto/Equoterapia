import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { NAV_ITEMS } from './navItems';
import { SyncStatus } from './SyncStatus';
import logo from '../../assets/img/logo.png';
import styles from './AppShell.module.css';

interface Props {
    title?: string;
    /** true = volta no histórico; string = rota fixa. Ignorado em `home`. */
    back?: boolean | string;
    /** Tela inicial: ☰ + logo no lugar do título */
    home?: boolean;
    /** Ações extras à direita do título (desktop) */
    actions?: React.ReactNode;
    children: React.ReactNode;
    /** Largura máxima do conteúdo no desktop */
    width?: 'narrow' | 'normal' | 'wide';
}

const NavList: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
    const { isAdmin } = useAuth();
    return (
        <ul className={styles.navList}>
            {NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin).map((i) => (
                <li key={i.to}>
                    <NavLink to={i.to} end={i.to === '/'} className={({ isActive }) => (isActive ? styles.navActive : styles.navLink)} onClick={onNavigate}>
                        <Icon name={i.icon} size={20} />
                        {i.label}
                    </NavLink>
                </li>
            ))}
        </ul>
    );
};

const UserBlock: React.FC = () => {
    const { user } = useAuth();
    if (!user) return null;
    return (
        <Link to="/perfil" className={styles.userBlock}>
            <Avatar src={user.fotoUrl} nome={user.nome} size={40} />
            <span>
                <strong>{user.nome}</strong>
                <small>{user.role === 'ADMIN' ? 'Administrador' : 'Equoterapeuta'}</small>
            </span>
        </Link>
    );
};

export const AppShell: React.FC<Props> = ({ title, back = true, home, actions, children, width = 'normal' }) => {
    const isDesktop = useIsDesktop();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const [drawer, setDrawer] = useState(false);

    useEffect(() => setDrawer(false), [location.pathname]);
    useEffect(() => {
        if (title) document.title = `${title} · EquiTrack`;
    }, [title]);

    const goBack = () => (typeof back === 'string' ? navigate(back) : window.history.length > 1 ? navigate(-1) : navigate('/'));

    return (
        <div className={styles.shell}>
            {isDesktop && (
                <aside className={`${styles.sidebar} no-print`}>
                    <Link to="/" className={styles.sideLogo}>
                        <img src={logo} alt="EquiTrack" />
                    </Link>
                    <NavList />
                    <div className={styles.sideBottom}>
                        <UserBlock />
                        <SyncStatus variant="sidebar" />
                    </div>
                </aside>
            )}

            <div className={styles.main}>
                <header className={`${styles.header} no-print`}>
                    {!isDesktop && home ? (
                        <button type="button" className={styles.iconBtn} onClick={() => setDrawer(true)} aria-label="Abrir menu">
                            <Icon name="list" size={34} />
                        </button>
                    ) : !home && back ? (
                        <button type="button" className={styles.iconBtn} onClick={goBack} aria-label="Voltar">
                            <Icon name="back" size={26} />
                        </button>
                    ) : (
                        <span className={styles.iconBtn} />
                    )}

                    {home && !isDesktop ? (
                        <img src={logo} alt="EquiTrack" className={styles.headerLogo} />
                    ) : (
                        <h1 className={styles.title}>{title}</h1>
                    )}

                    {isDesktop ? (
                        <div className={styles.headerActions}>{actions}</div>
                    ) : (
                        <Link to="/perfil" className={styles.avatarLink} aria-label="Meu perfil">
                            <Avatar src={user?.fotoUrl} nome={user?.nome ?? '?'} size={40} />
                        </Link>
                    )}
                </header>

                <main className={`${styles.content} ${styles[width]}`}>{children}</main>

                {!isDesktop && <SyncStatus variant="bar" />}
            </div>

            {!isDesktop && drawer && (
                <div className={styles.backdrop} onClick={() => setDrawer(false)}>
                    <nav className={styles.drawer} onClick={(e) => e.stopPropagation()} aria-label="Menu principal">
                        <div className={styles.drawerHead}>
                            <img src={logo} alt="EquiTrack" />
                            <button type="button" className={styles.closeBtn} onClick={() => setDrawer(false)} aria-label="Fechar menu">
                                <Icon name="close" size={22} />
                            </button>
                        </div>
                        <NavList onNavigate={() => setDrawer(false)} />
                        <div className={styles.sideBottom}>
                            <UserBlock />
                        </div>
                    </nav>
                </div>
            )}
        </div>
    );
};
