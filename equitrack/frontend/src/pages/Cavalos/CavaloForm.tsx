import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { SelectField, TextAreaField, TextField } from '../../components/ui/Field';
import { PhotoPicker } from '../../components/ui/PhotoPicker';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { Loading } from '../../components/ui/States';
import { useRecord } from '../../hooks/useData';
import { remove, save } from '../../lib/repo';
import { StatusCavalo } from '../../types';
import { STATUS_CAVALO_LABEL } from './statusCavalo';
import { hoje, irParaPrimeiroErro, linhas, validarData } from '../../lib/validacao';
import s from '../pages.module.css';

const vazio = { nome: '', raca: '', dataNascimento: '', status: 'DISPONIVEL' as StatusCavalo, recomendacoesTexto: '', fotoUrl: null as string | null };

export const CavaloForm: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const existente = useRecord('cavalos', id);
    const [f, setF] = useState(vazio);
    const [erros, setErros] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (existente)
            setF({
                nome: existente.nome,
                raca: existente.raca,
                dataNascimento: existente.dataNascimento ?? '',
                status: existente.status,
                recomendacoesTexto: (existente.recomendacoes ?? []).join('\n'),
                fotoUrl: existente.fotoUrl ?? null,
            });
    }, [existente]);

    if (id && existente === undefined) return <Loading />;

    const set = (k: keyof typeof vazio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const er: Record<string, string> = {};
        if (!f.fotoUrl) er.fotoUrl = 'Adicione uma foto do cavalo.';
        if (!f.nome.trim()) er.nome = 'Informe o nome.';
        const eData = validarData(f.dataNascimento);
        if (eData) er.dataNascimento = eData;
        if (!f.raca.trim()) er.raca = 'Informe a raça.';
        if (!f.status) er.status = 'Informe o status.';
        if (!linhas(f.recomendacoesTexto).length) er.recomendacoesTexto = 'Informe ao menos uma recomendação (ou escreva "Nenhuma").';
        setErros(er);
        if (Object.keys(er).length) return irParaPrimeiroErro();
        setSaving(true);
        const rec = await save('cavalos', {
            ...(id ? { id } : {}),
            nome: f.nome.trim(),
            raca: f.raca.trim(),
            dataNascimento: f.dataNascimento,
            status: f.status,
            recomendacoes: linhas(f.recomendacoesTexto),
            fotoUrl: f.fotoUrl,
            ativo: true,
        });
        navigate(`/cavalos/${rec.id}`, { replace: true });
    };

    const excluir = async () => {
        if (!id || !window.confirm('Excluir este cavalo? O histórico de sessões é mantido.')) return;
        await remove('cavalos', id);
        navigate('/cavalos', { replace: true });
    };

    return (
        <AppShell title={id ? 'Editar Cavalo' : 'Cadastro de Cavalos'} width="narrow">
            <form className={s.form} onSubmit={submit} noValidate>
                <SectionTitle>Dados do Cavalo</SectionTitle>
                <p className={s.muted}>Todos os campos são obrigatórios.</p>
                <PhotoPicker value={f.fotoUrl} onChange={(v) => setF({ ...f, fotoUrl: v })} error={erros.fotoUrl} />
                <Divider variant="short" />
                <div className={s.formGrid}>
                    <TextField label="Nome:" className={s.span2} value={f.nome} onChange={set('nome')} placeholder="Digite o nome do cavalo" error={erros.nome} autoComplete="off" />
                    <TextField label="Data de Nascimento:" type="date" value={f.dataNascimento} onChange={set('dataNascimento')} max={hoje()} error={erros.dataNascimento} />
                    <TextField label="Raça:" value={f.raca} onChange={set('raca')} placeholder="Digite a raça do cavalo" error={erros.raca} />
                    <SelectField label="Status:" value={f.status} onChange={set('status')} error={erros.status}>
                        {(Object.keys(STATUS_CAVALO_LABEL) as StatusCavalo[]).map((k) => (
                            <option key={k} value={k}>
                                {STATUS_CAVALO_LABEL[k]}
                            </option>
                        ))}
                    </SelectField>
                </div>
                <TextAreaField
                    label="Recomendações / Saúde terapêutica:"
                    value={f.recomendacoesTexto}
                    onChange={set('recomendacoesTexto')}
                    placeholder={'Uma por linha\nEx.: Utilizar manta macia'}
                    rows={3}
                    error={erros.recomendacoesTexto}
                />
                <div className={s.formActions}>
                    {id && (
                        <Button variant="ghost" onClick={excluir}>
                            Excluir
                        </Button>
                    )}
                    <Button type="submit" size="lg" disabled={saving}>
                        Salvar Cadastro
                    </Button>
                </div>
            </form>
        </AppShell>
    );
};
