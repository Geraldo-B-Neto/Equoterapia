import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { TextAreaField, TextField } from '../../components/ui/Field';
import { PhotoPicker } from '../../components/ui/PhotoPicker';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { Loading } from '../../components/ui/States';
import { useRecord } from '../../hooks/useData';
import { remove, save } from '../../lib/repo';
import { formatTelefone, somenteDigitos } from '../../lib/format';
import { hoje, irParaPrimeiroErro, linhas, validarData, validarTelefone } from '../../lib/validacao';
import s from '../pages.module.css';

const vazio = { nome: '', dataNascimento: '', condicao: '', observacoes: '', alertasTexto: '', nomeResponsavel: '', telefoneResponsavel: '', fotoUrl: null as string | null };

export const PraticanteForm: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const existente = useRecord('praticantes', id);
    const [f, setF] = useState(vazio);
    const [erros, setErros] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (existente)
            setF({
                nome: existente.nome,
                dataNascimento: existente.dataNascimento,
                condicao: existente.condicao ?? '',
                observacoes: existente.observacoes ?? '',
                alertasTexto: (existente.alertas ?? []).join('\n'),
                nomeResponsavel: existente.nomeResponsavel ?? '',
                telefoneResponsavel: formatTelefone(existente.telefoneResponsavel),
                fotoUrl: existente.fotoUrl ?? null,
            });
    }, [existente]);

    if (id && existente === undefined) return <Loading />;

    const set = (k: keyof typeof vazio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const er: Record<string, string> = {};
        if (!f.fotoUrl) er.fotoUrl = 'Adicione uma foto do praticante.';
        if (!f.nome.trim()) er.nome = 'Informe o nome.';
        const eData = validarData(f.dataNascimento);
        if (eData) er.dataNascimento = eData;
        if (!f.condicao.trim()) er.condicao = 'Informe a condição / diagnóstico.';
        if (!f.observacoes.trim()) er.observacoes = 'Informe as observações.';
        if (!linhas(f.alertasTexto).length) er.alertasTexto = 'Informe ao menos um alerta médico (ou escreva "Nenhum").';
        if (!f.nomeResponsavel.trim()) er.nomeResponsavel = 'Informe o nome do responsável.';
        const eTel = validarTelefone(f.telefoneResponsavel);
        if (eTel) er.telefoneResponsavel = eTel;
        setErros(er);
        if (Object.keys(er).length) return irParaPrimeiroErro();
        const tel = somenteDigitos(f.telefoneResponsavel);

        setSaving(true);
        const rec = await save('praticantes', {
            ...(id ? { id } : {}),
            nome: f.nome.trim(),
            dataNascimento: f.dataNascimento,
            condicao: f.condicao.trim(),
            observacoes: f.observacoes.trim(),
            alertas: linhas(f.alertasTexto),
            nomeResponsavel: f.nomeResponsavel.trim(),
            telefoneResponsavel: tel,
            fotoUrl: f.fotoUrl,
            ativo: true,
        });
        navigate(`/praticantes/${rec.id}`, { replace: true });
    };

    const excluir = async () => {
        if (!id || !window.confirm('Excluir este praticante? O histórico de sessões é mantido.')) return;
        await remove('praticantes', id);
        navigate('/praticantes', { replace: true });
    };

    return (
        <AppShell title={id ? 'Editar Praticante' : 'Cadastro de Praticantes'} width="narrow">
            <form className={s.form} onSubmit={submit} noValidate>
                <SectionTitle>Dados do Praticante</SectionTitle>
                <p className={s.muted}>Todos os campos são obrigatórios.</p>
                <PhotoPicker value={f.fotoUrl} onChange={(v) => setF({ ...f, fotoUrl: v })} error={erros.fotoUrl} />
                <Divider variant="short" />
                <div className={s.formGrid}>
                    <TextField label="Nome:" className={s.span2} value={f.nome} onChange={set('nome')} placeholder="Digite o nome do praticante" error={erros.nome} autoComplete="off" />
                    <TextField label="Data de Nascimento:" type="date" value={f.dataNascimento} onChange={set('dataNascimento')} error={erros.dataNascimento} max={hoje()} />
                    <TextField label="Condição / Diagnóstico principal:" value={f.condicao} onChange={set('condicao')} placeholder="Ex.: Paralisia Cerebral Espástica" error={erros.condicao} />
                </div>
                <Divider variant="short" />
                <TextAreaField label="Observações:" value={f.observacoes} onChange={set('observacoes')} placeholder="Diagnóstico ou observações sobre o praticante" error={erros.observacoes} />
                <TextAreaField label="Alertas médicos:" value={f.alertasTexto} onChange={set('alertasTexto')} placeholder={'Um alerta por linha\nEx.: Utilizar manta macia'} hint="Um alerta por linha — aparecem em destaque no perfil." rows={3} error={erros.alertasTexto} />

                <Divider variant="short" />
                <SectionTitle>Dados do Responsável</SectionTitle>
                <div className={s.formGrid}>
                    <TextField label="Nome:" value={f.nomeResponsavel} onChange={set('nomeResponsavel')} placeholder="Digite o nome do responsável" error={erros.nomeResponsavel} />
                    <TextField
                        label="Telefone (WhatsApp):"
                        type="tel"
                        inputMode="tel"
                        value={f.telefoneResponsavel}
                        onChange={(e) => setF({ ...f, telefoneResponsavel: formatTelefone(e.target.value) })}
                        placeholder="(34) 99999-9999"
                        error={erros.telefoneResponsavel}
                    />
                </div>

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
