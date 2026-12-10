import React, { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { isNetworkError, messageOf } from '../../lib/remote';
import { Button } from '../../components/ui/Button';
import logo from '../../assets/img/logo.png';
import styles from './Login.module.css';

export const Login: React.FC = () => {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const reauth = params.get('reauth') === '1';
    const [email, setEmail] = useState(reauth ? user?.email ?? '' : '');
    const [senha, setSenha] = useState('');
    const [erro, setErro] = useState('');
    const [loading, setLoading] = useState(false);

    if (user && !reauth) return <Navigate to="/" replace />;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErro('');
        setLoading(true);
        try {
            await login(email, senha);
            navigate('/', { replace: true });
        } catch (err) {
            setErro(isNetworkError(err) ? 'Sem conexão. O primeiro acesso precisa de internet.' : messageOf(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.page}>
            <form className={styles.card} onSubmit={submit} noValidate>
                <img src={logo} alt="EquiTrack — desempenho em cada passo" className={styles.logo} />
                {reauth && <p className={styles.info}>Sua sessão expirou. Entre novamente — os dados salvos no aparelho serão mantidos e enviados.</p>}
                <label className={styles.field}>
                    <span>Usuário</span>
                    <input type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
                </label>
                <label className={styles.field}>
                    <span>Senha</span>
                    <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
                </label>
                {erro && (
                    <p className={styles.erro} role="alert">
                        {erro}
                    </p>
                )}
                <Button type="submit" size="lg" className={styles.btn} disabled={loading || !email || !senha}>
                    {loading ? 'Entrando…' : 'Entrar'}
                </Button>
            </form>
        </div>
    );
};
