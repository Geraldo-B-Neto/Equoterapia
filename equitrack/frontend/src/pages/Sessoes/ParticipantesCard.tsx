import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { ICavalo, IEquoterapeuta, IPraticante, ISessao } from '../../types';
import styles from './Sessao.module.css';

export const ParticipantesCard: React.FC<{
    sessao: ISessao;
    praticante?: IPraticante | null;
    cavalo?: ICavalo | null;
    equoterapeuta?: IEquoterapeuta | null;
    label?: string;
}> = ({ sessao, praticante, cavalo, equoterapeuta, label = 'Aplicando Formulário' }) => (
    <div className={styles.participantesCard}>
        <div className={styles.participantes}>
            <Link to={praticante ? `/praticantes/${praticante.id}` : '#'} className={styles.participante}>
                <span>{praticante?.nome ?? '—'}</span>
                <Avatar src={praticante?.fotoUrl} nome={praticante?.nome ?? '?'} shape="square" size={84} />
            </Link>
            <Link to={cavalo ? `/cavalos/${cavalo.id}` : '#'} className={styles.participante}>
                <span>{cavalo?.nome ?? '—'}</span>
                <Avatar src={cavalo?.fotoUrl} nome={cavalo?.nome ?? '?'} shape="square" size={84} />
            </Link>
        </div>
        <div className={styles.responsavel}>
            <small>Equoterapeuta responsável</small>
            <strong>{equoterapeuta?.nome ?? 'Não informado'}</strong>
        </div>
        <div className={styles.aplicando}>
            {label}:
            <br />
            {sessao.formularioSnapshot.titulo} v{sessao.formularioSnapshot.versao}
        </div>
    </div>
);
