import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button, ButtonLink } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';
import { Avatar } from '../../components/ui/Avatar';
import { Icon } from '../../components/ui/Icon';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { EmptyState, Loading } from '../../components/ui/States';
import { HistoricoSessoes } from '../../components/cards/HistoricoSessoes';
import { useList, useRecord } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { remote, messageOf } from '../../lib/remote';
import { db } from '../../lib/db';
import { syncNow } from '../../lib/sync';
import { nascimentoEIdade } from '../../lib/format';
import { metricasEquoterapeuta } from './metricas';
import s from '../pages.module.css';

/** Perfil do equoterapeuta. Em /perfil mostra o do usuário logado + Configurações de Conta. */
export const EquoterapeutaPerfil: React.FC<{ proprio?: boolean }> = ({ proprio }) => {
    const params = useParams();
    const { user, isAdmin } = useAuth();
    const id = proprio ? user?.equoterapeutaId ?? undefined : params.id;
    const e = useRecord('equoterapeutas', id);
    const sessoes = useList('sessoes');

    if (id && e === undefined) return <Loading />;

    if (!e) {
        if (proprio)
            return (
                <AppShell title="Meu Perfil" width="narrow">
                    <div className={s.stack}>
                        <div className={s.center}>
                            <Avatar src={user?.fotoUrl} nome={user?.nome ?? '?'} size={96} />
                            <strong>{user?.nome}</strong>
                            <span className={s.muted}>
                                {user?.email} · {isAdmin ? 'Administrador' : 'Equoterapeuta'}
                            </span>
                        </div>
                        <ConfiguracoesConta />
                    </div>
                </AppShell>
            );
        return (
            <AppShell title="Perfil do Equoterapeuta">
                <EmptyState title="Equoterapeuta não encontrado." />
            </AppShell>
        );
    }

    const m = metricasEquoterapeuta(e.id, sessoes ?? []);

    return (
        <AppShell
            title={proprio ? 'Meu Perfil' : 'Perfil do Equoterapeuta'}
            width="wide"
            actions={
                isAdmin ? (
                    <ButtonLink to={`/equoterapeutas/editar/${e.id}`} variant="ghost" icon={<Icon name="edit" size={16} />}>
                        Editar
                    </ButtonLink>
                ) : undefined
            }
        >
            <div className={s.profile}>
                <div className={s.profileAside}>
                    <div className={s.idCard}>
                        <div className={s.idTop}>
                            <Avatar src={e.fotoUrl} nome={e.nome} shape="card" />
                            <div className={s.idInfo}>
                                <h2>{e.nome}</h2>
                                <span className={s.idRow}>
                                    <Icon name="list" size={16} /> CREFITO : {e.crefito}
                                </span>
                                {e.dataNascimento && (
                                    <span className={s.idRow}>
                                        <Icon name="calendar" size={16} /> {nascimentoEIdade(e.dataNascimento)}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className={`${s.idFooter} ${s.idFooterCenter}`}>
                            <span className={s.pill} style={{ background: 'var(--corVerdeEscuro)' }}>
                                Especialidade: {e.especialidade}
                            </span>
                        </div>
                    </div>

                    <Divider variant="gold" />
                    <SectionTitle>Métricas de Produtividade Terapêutica</SectionTitle>
                    <SectionTitle as="h3" underline="none">
                        Resumo de Atividades
                    </SectionTitle>
                    <ul className={s.darkBox}>
                        <li className={s.darkRow}>
                            <Icon name="briefcase" size={30} />
                            {m.sessoesMes} {m.sessoesMes === 1 ? 'Sessão' : 'Sessões'} este mês
                        </li>
                        <li className={s.darkRow}>
                            <Icon name="briefcase" size={30} />
                            {m.praticantesAtivos} {m.praticantesAtivos === 1 ? 'Praticante Ativo' : 'Praticantes Ativos'}
                        </li>
                    </ul>

                    {isAdmin && !proprio && (
                        <ButtonLink to={`/equoterapeutas/editar/${e.id}`} variant="ghost" className="mobile-only" icon={<Icon name="edit" size={16} />}>
                            Editar cadastro
                        </ButtonLink>
                    )}
                </div>

                <div className={s.profileMain}>
                    <SectionTitle>Histórico de Sessões</SectionTitle>
                    <HistoricoSessoes sessoes={m.sessoes} mostrar={['praticante', 'cavalo']} />
                    {proprio && <ConfiguracoesConta />}
                </div>
            </div>
        </AppShell>
    );
};

const ConfiguracoesConta: React.FC = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const [senha, setSenha] = useState<{ open: boolean; atual: string; nova: string; msg: string; ok: boolean }>({ open: false, atual: '', nova: '', msg: '', ok: false });

    const alterarSenha = async (ev: React.FormEvent) => {
        ev.preventDefault();
        try {
            await remote.changePassword(user!.email, senha.atual, senha.nova);
            setSenha({ open: false, atual: '', nova: '', msg: 'Senha alterada com sucesso.', ok: true });
        } catch (err) {
            setSenha((v) => ({ ...v, msg: messageOf(err), ok: false }));
        }
    };

    const sair = async () => {
        await syncNow();
        const pendentes = await db.dirty.count();
        const msg = pendentes
            ? `Atenção: ${pendentes} item(ns) ainda não foram enviados ao servidor e serão PERDIDOS ao sair. Conecte-se à internet antes de sair. Sair mesmo assim?`
            : 'Sair da conta? Os dados serão removidos deste aparelho.';
        if (!window.confirm(msg)) return;
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <>
            <Divider />
            <SectionTitle>Configurações de Conta</SectionTitle>
            <div className={s.settingsRow}>
                <Button onClick={() => setSenha((v) => ({ ...v, open: !v.open, msg: '' }))}>Alterar Senha</Button>
                <ButtonLink to="/notificacoes" icon={<Icon name="bell" size={16} />}>
                    Notificações
                </ButtonLink>
            </div>
            {senha.open && (
                <form className={s.form} onSubmit={alterarSenha}>
                    <TextField label="Senha atual" type="password" value={senha.atual} onChange={(e) => setSenha({ ...senha, atual: e.target.value })} autoComplete="current-password" />
                    <TextField label="Nova senha" type="password" value={senha.nova} onChange={(e) => setSenha({ ...senha, nova: e.target.value })} hint="Mínimo de 6 caracteres. Requer internet." autoComplete="new-password" />
                    <Button type="submit" disabled={!senha.atual || senha.nova.length < 6}>
                        Salvar nova senha
                    </Button>
                </form>
            )}
            {senha.msg && <p className={senha.ok ? s.muted : s.errorBox}>{senha.msg}</p>}
            <Divider variant="gold" />
            <Button variant="danger" className={s.cta} onClick={sair} icon={<Icon name="logout" size={16} />}>
                Sair da Conta
            </Button>
        </>
    );
};
