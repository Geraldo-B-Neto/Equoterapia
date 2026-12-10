import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { ButtonLink } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { SectionTitle } from '../../components/ui/Section';
import { Badge, EmptyState, Loading } from '../../components/ui/States';
import { PerguntaInput } from '../../components/perguntas/PerguntaInput';
import { useRecord } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { dataLonga } from '../../lib/format';
import { Resposta } from '../../types';
import s from '../pages.module.css';
import styles from './Formularios.module.css';

/** "Ver Lista de Perguntas" — pré-visualização interativa (nada é salvo). */
export const FormularioPerguntas: React.FC = () => {
    const { id } = useParams();
    const { isAdmin } = useAuth();
    const f = useRecord('formularios', id);
    const [preview, setPreview] = useState<Record<string, Resposta>>({});

    if (f === undefined) return <Loading />;
    if (f === null)
        return (
            <AppShell title="Formulário">
                <EmptyState title="Formulário não encontrado." />
            </AppShell>
        );

    return (
        <AppShell
            title="Lista de Perguntas"
            width="narrow"
            actions={
                isAdmin ? (
                    <ButtonLink to={`/formularios/editar/${f.id}`} variant="ghost" icon={<Icon name="edit" size={16} />}>
                        Editar
                    </ButtonLink>
                ) : undefined
            }
        >
            <div className={s.stack}>
                <div className={s.center}>
                    <SectionTitle>
                        {f.titulo} (v{f.versao})
                    </SectionTitle>
                    <span className={s.muted}>
                        {f.perguntas.length} perguntas · {f.categoria} · atualizado em {dataLonga(f.updatedAt ?? f.modifiedAt)}
                    </span>
                    <Badge tone={f.ativo ? 'green' : 'gray'}>{f.ativo ? 'Ativo' : 'Inativo'}</Badge>
                    {f.descricao && <p className={s.muted}>{f.descricao}</p>}
                </div>
                <p className={styles.previewNote}>Pré-visualização: você pode testar as respostas, nada será salvo.</p>
                <div className={styles.perguntas}>
                    {f.perguntas.map((p, i) => (
                        <div key={p.id}>
                            <PerguntaInput pergunta={p} numero={i + 1} value={preview[p.id]} onChange={(v) => setPreview({ ...preview, [p.id]: v })} />
                        </div>
                    ))}
                </div>
                <div className={s.formActions}>
                    {isAdmin && (
                        <ButtonLink to={`/formularios/editar/${f.id}`} variant="ghost" className="mobile-only">
                            Editar
                        </ButtonLink>
                    )}
                    {f.ativo && (
                        <ButtonLink to={`/sessoes/nova?formulario=${f.id}`} size="lg">
                            Aplicar Formulário
                        </ButtonLink>
                    )}
                </div>
            </div>
        </AppShell>
    );
};
