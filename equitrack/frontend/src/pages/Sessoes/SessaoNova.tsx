import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/Field';
import { SectionTitle } from '../../components/ui/Section';
import { Avatar } from '../../components/ui/Avatar';
import { Loading } from '../../components/ui/States';
import { useList } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { save } from '../../lib/repo';
import { CAVALO_BLOQUEADO, STATUS_CAVALO_LABEL } from '../Cavalos/statusCavalo';
import s from '../pages.module.css';
import styles from './Sessao.module.css';

/** Escolha de praticante, cavalo e formulário antes de iniciar a sessão. */
export const SessaoNova: React.FC = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const { user, isAdmin } = useAuth();
    const praticantes = useList('praticantes');
    const cavalos = useList('cavalos');
    const formularios = useList('formularios');
    const equoterapeutas = useList('equoterapeutas');

    const [praticanteId, setPraticanteId] = useState(params.get('praticante') ?? '');
    const [cavaloId, setCavaloId] = useState(params.get('cavalo') ?? '');
    const [formularioId, setFormularioId] = useState(params.get('formulario') ?? '');
    const [equoterapeutaId, setEquoterapeutaId] = useState(user?.equoterapeutaId ?? '');
    const [saving, setSaving] = useState(false);

    const ativos = useMemo(() => (formularios ?? []).filter((f) => f.ativo).sort((a, b) => a.titulo.localeCompare(b.titulo)), [formularios]);
    const pratOrd = useMemo(() => [...(praticantes ?? [])].filter((p) => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome)), [praticantes]);
    const eqOrd = useMemo(() => [...(equoterapeutas ?? [])].filter((e) => e.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome)), [equoterapeutas]);
    const cavOrd = useMemo(() => [...(cavalos ?? [])].filter((c) => c.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome)), [cavalos]);

    useEffect(() => {
        if (!formularioId && ativos.length === 1) setFormularioId(ativos[0].id);
    }, [ativos, formularioId]);

    const praticante = pratOrd.find((p) => p.id === praticanteId);
    const cavalo = cavOrd.find((c) => c.id === cavaloId);
    const formulario = ativos.find((f) => f.id === formularioId);
    const cavaloBloqueado = !!cavalo && CAVALO_BLOQUEADO.includes(cavalo.status);
    const cavaloEmSessao = cavalo?.status === 'EM_SESSAO';
    // Terapeuta: sempre ele mesmo. Admin: escolhe quem conduz a sessão.
    const responsavelId = isAdmin ? equoterapeutaId : user?.equoterapeutaId ?? '';
    const responsavel = (equoterapeutas ?? []).find((e) => e.id === responsavelId);
    const podeIniciar = !!praticante && !!cavalo && !!formulario && !cavaloBloqueado && !!responsavelId && !saving;

    if (!praticantes || !cavalos || !formularios || !equoterapeutas) return <Loading />;

    const iniciar = async () => {
        if (!praticante || !cavalo || !formulario || !podeIniciar) return;
        setSaving(true);
        const sessao = await save('sessoes', {
            praticanteId: praticante.id,
            cavaloId: cavalo.id,
            formularioId: formulario.id,
            equoterapeutaId: responsavelId,
            status: 'PENDENTE',
            inicio: new Date().toISOString(),
            fim: null,
            formularioSnapshot: { titulo: formulario.titulo, versao: formulario.versao, perguntas: formulario.perguntas },
            respostas: {},
        });
        if (cavalo.status === 'DISPONIVEL') await save('cavalos', { id: cavalo.id, status: 'EM_SESSAO' });
        navigate(`/sessoes/${sessao.id}/aplicar`, { replace: true });
    };

    return (
        <AppShell title="Iniciar Sessão" width="narrow">
            <div className={s.stack}>
                <SectionTitle>Participantes da Sessão</SectionTitle>

                <div className={styles.participantes}>
                    <div className={styles.participante}>
                        <span>{praticante?.nome ?? 'Praticante'}</span>
                        <Avatar src={praticante?.fotoUrl} nome={praticante?.nome ?? '?'} shape="square" size={84} />
                    </div>
                    <div className={styles.participante}>
                        <span>{cavalo?.nome ?? 'Cavalo'}</span>
                        <Avatar src={cavalo?.fotoUrl} nome={cavalo?.nome ?? '?'} shape="square" size={84} />
                    </div>
                </div>

                <div className={s.form}>
                    <SelectField label="Praticante" value={praticanteId} onChange={(e) => setPraticanteId(e.target.value)} hint={!pratOrd.length ? 'Cadastre um praticante primeiro.' : undefined}>
                        <option value="">Selecione…</option>
                        {pratOrd.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.nome}
                            </option>
                        ))}
                    </SelectField>

                    <SelectField
                        label="Cavalo"
                        value={cavaloId}
                        onChange={(e) => setCavaloId(e.target.value)}
                        error={cavaloBloqueado ? `${cavalo!.nome} está em "${STATUS_CAVALO_LABEL[cavalo!.status]}" e não pode realizar sessões.` : undefined}
                        hint={cavaloEmSessao ? `Atenção: ${cavalo!.nome} já está em outra sessão.` : undefined}
                    >
                        <option value="">Selecione…</option>
                        {cavOrd.map((c) => (
                            <option key={c.id} value={c.id} disabled={CAVALO_BLOQUEADO.includes(c.status)}>
                                {c.nome} — {STATUS_CAVALO_LABEL[c.status]}
                                {CAVALO_BLOQUEADO.includes(c.status) ? ' (indisponível para sessão)' : ''}
                            </option>
                        ))}
                    </SelectField>

                    {isAdmin ? (
                        <SelectField
                            label="Equoterapeuta responsável"
                            value={equoterapeutaId}
                            onChange={(e) => setEquoterapeutaId(e.target.value)}
                            hint={!eqOrd.length ? 'Cadastre um equoterapeuta primeiro.' : undefined}
                        >
                            <option value="">Selecione…</option>
                            {eqOrd.map((e) => (
                                <option key={e.id} value={e.id}>
                                    {e.nome} — {e.especialidade}
                                </option>
                            ))}
                        </SelectField>
                    ) : (
                        <p className={s.muted}>
                            Equoterapeuta responsável: <strong>{responsavel?.nome ?? user?.nome}</strong>
                            {!responsavelId && ' — seu usuário não está ligado a um cadastro de equoterapeuta. Peça ao administrador.'}
                        </p>
                    )}

                    <SelectField label="Formulário" value={formularioId} onChange={(e) => setFormularioId(e.target.value)} hint={!ativos.length ? 'Nenhum formulário ativo.' : undefined}>
                        <option value="">Selecione…</option>
                        {ativos.map((f) => (
                            <option key={f.id} value={f.id}>
                                {f.titulo} (v{f.versao}) — {f.perguntas.length} perguntas
                            </option>
                        ))}
                    </SelectField>

                    <div className={s.formActions}>
                        <Button size="lg" onClick={iniciar} disabled={!podeIniciar}>
                            {saving ? 'Iniciando…' : 'Iniciar Sessão'}
                        </Button>
                    </div>
                </div>
            </div>
        </AppShell>
    );
};
