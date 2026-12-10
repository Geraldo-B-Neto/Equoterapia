import React from 'react';
import { IFormulario } from '../../types';
import { dataLonga } from '../../lib/format';
import { ButtonLink } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/States';
import styles from './FormularioCard.module.css';

export const FormularioCard: React.FC<{ formulario: IFormulario; podeEditar: boolean }> = ({ formulario: f, podeEditar }) => (
    <article className={styles.card}>
        <h3 className={styles.titulo}>
            {f.titulo} (v{f.versao})
        </h3>
        <p className={styles.row}>
            <Icon name="clipboard" size={20} /> {f.perguntas.length} {f.perguntas.length === 1 ? 'Pergunta' : 'Perguntas'}
        </p>
        <p className={styles.row}>
            <Icon name="list" size={20} /> Última atualização - {dataLonga(f.updatedAt ?? f.modifiedAt)}
        </p>
        <p className={styles.row}>
            <Icon name="list" size={20} /> {f.ativo ? 'Formulário ativo e apto para aplicação' : 'Formulário inativo, não está apto'}
        </p>
        <Badge tone="red" className={styles.badge}>
            Eficaz em: {f.categoria}
        </Badge>
        <div className={styles.actions}>
            <ButtonLink to={`/formularios/${f.id}/perguntas`} variant="dark">
                Ver Lista de Perguntas
            </ButtonLink>
            {f.ativo ? (
                <ButtonLink to={`/sessoes/nova?formulario=${f.id}`} variant="dark">
                    Aplicar Formulário
                </ButtonLink>
            ) : podeEditar ? (
                <ButtonLink to={`/formularios/editar/${f.id}`} variant="dark">
                    Atualizar Formulário
                </ButtonLink>
            ) : null}
        </div>
    </article>
);
