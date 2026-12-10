import React from 'react';
import { Link } from 'react-router-dom';
import { ICavalo, IEquoterapeuta, IPraticante, ISessao } from '../../types';
import { dataHora } from '../../lib/format';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { StatusSessaoBadge } from './StatusSessaoBadge';
import styles from './SessaoCard.module.css';

interface Props {
    sessao: ISessao;
    praticante?: IPraticante;
    cavalo?: ICavalo;
    equoterapeuta?: IEquoterapeuta;
}

export const sessaoAberta = (s: ISessao) => s.status === 'PENDENTE' || s.status === 'EM_ANDAMENTO';

export const SessaoCard: React.FC<Props> = ({ sessao, praticante, cavalo, equoterapeuta }) => {
    const aberta = sessaoAberta(sessao);
    const snap = sessao.formularioSnapshot;
    return (
        <article className={styles.card}>
            <div className={styles.top}>
                <Avatar src={praticante?.fotoUrl} nome={praticante?.nome ?? '?'} shape="card" className={styles.photo} />
                <div className={styles.info}>
                    <StatusSessaoBadge status={sessao.status} />
                    <h3 className={styles.nome}>{praticante?.nome ?? 'Praticante removido'}</h3>
                    <p className={styles.row}>
                        <Icon name="horse" size={22} /> {cavalo?.nome ?? '—'}
                    </p>
                    <p className={styles.row}>
                        <span className={styles.rowIcon}>
                            <Icon name="form" size={18} />
                        </span>
                        {snap?.titulo} (v{snap?.versao})
                    </p>
                    <p className={styles.row}>
                        <Icon name="person" size={18} /> {equoterapeuta?.nome ?? 'Equoterapeuta não informado'}
                    </p>
                </div>
            </div>
            <div className={styles.bottom}>
                <span>{aberta ? `Início: ${dataHora(sessao.inicio)}` : `Término: ${dataHora(sessao.fim ?? sessao.inicio)}`}</span>
                {aberta ? (
                    <Link to={`/sessoes/${sessao.id}/aplicar`} className={styles.action}>
                        Finalizar Sessão <Icon name="chevron" size={18} />
                    </Link>
                ) : (
                    <span className={styles.actions}>
                        <Link to={`/sessoes/${sessao.id}`} className={styles.action}>
                            Avaliação
                        </Link>
                        <Link to={`/sessoes/${sessao.id}/relatorio`} className={styles.action}>
                            Relatório <Icon name="chevron" size={18} />
                        </Link>
                    </span>
                )}
            </div>
        </article>
    );
};

/** Versão compacta usada dentro de perfis (sem foto). */
export const SessaoMiniCard: React.FC<Props & { mostrar: ('praticante' | 'cavalo' | 'equoterapeuta')[] }> = ({ sessao, praticante, cavalo, equoterapeuta, mostrar }) => {
    const aberta = sessaoAberta(sessao);
    const snap = sessao.formularioSnapshot;
    return (
        <article className={styles.mini}>
            {aberta && <StatusSessaoBadge status={sessao.status} />}
            {mostrar.includes('praticante') && (
                <p className={styles.row}>
                    <Icon name="people" size={20} /> {praticante?.nome.split(' ').slice(0, 2).join(' ') ?? '—'}
                </p>
            )}
            {mostrar.includes('cavalo') && (
                <p className={styles.row}>
                    <Icon name="horse" size={20} /> {cavalo?.nome ?? '—'}
                </p>
            )}
            {mostrar.includes('equoterapeuta') && (
                <p className={styles.row}>
                    <Icon name="person" size={18} /> {equoterapeuta?.nome.split(' ').slice(0, 2).join(' ') ?? 'Não informado'}
                </p>
            )}
            <p className={styles.row}>
                <span className={styles.rowIcon}>
                    <Icon name="form" size={16} />
                </span>
                {snap?.titulo} (v{snap?.versao})
            </p>
            <p className={styles.miniDate}>{aberta ? `Início: ${dataHora(sessao.inicio)}` : `Término: ${dataHora(sessao.fim ?? sessao.inicio)}`}</p>
            <hr className={styles.miniLine} />
            {aberta ? (
                <Link to={`/sessoes/${sessao.id}/aplicar`} className={styles.miniBtn}>
                    Finalizar Sessão
                </Link>
            ) : (
                <>
                    <Link to={`/sessoes/${sessao.id}`} className={styles.miniBtn}>
                        Ver Avaliação
                    </Link>
                    <Link to={`/sessoes/${sessao.id}/relatorio`} className={styles.miniBtn}>
                        Relatório da Sessão
                    </Link>
                </>
            )}
        </article>
    );
};
