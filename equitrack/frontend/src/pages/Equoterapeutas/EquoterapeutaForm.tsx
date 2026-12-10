import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';
import { PhotoPicker } from '../../components/ui/PhotoPicker';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { Loading } from '../../components/ui/States';
import { useRecord } from '../../hooks/useData';
import { remove, save } from '../../lib/repo';
import { syncNow } from '../../lib/sync';
import { db } from '../../lib/db';
import { remote, messageOf } from '../../lib/remote';
import { isOnline } from '../../lib/network';
import { formatTelefone, somenteDigitos } from '../../lib/format';
import { hoje, irParaPrimeiroErro, validarData, validarTelefone } from '../../lib/validacao';
import s from '../pages.module.css';

const vazio = { nome: '', especialidade: 'Fisioterapia', crefito: '', dataNascimento: '', telefone: '', fotoUrl: null as string | null, email: '', senha: '' };

export const EquoterapeutaForm: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const existente = useRecord('equoterapeutas', id);
    const [f, setF] = useState(vazio);
    const [erros, setErros] = useState<Record<string, string>>({});
    const [aviso, setAviso] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (existente)
            setF((v) => ({
                ...v,
                nome: existente.nome,
                especialidade: existente.especialidade,
                crefito: existente.crefito,
                dataNascimento: existente.dataNascimento ?? '',
                telefone: formatTelefone(existente.telefone),
                fotoUrl: existente.fotoUrl ?? null,
            }));
    }, [existente]);

    if (id && existente === undefined) return <Loading />;

    const set = (k: keyof typeof vazio) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const er: Record<string, string> = {};
        if (!f.fotoUrl) er.fotoUrl = 'Adicione uma foto do equoterapeuta.';
        if (!f.nome.trim()) er.nome = 'Informe o nome.';
        const eData = validarData(f.dataNascimento);
        if (eData) er.dataNascimento = eData;
        const eTel = validarTelefone(f.telefone);
        if (eTel) er.telefone = eTel;
        if (!f.crefito.trim()) er.crefito = 'Informe o CREFITO / registro.';
        if (!f.especialidade.trim()) er.especialidade = 'Informe a especialidade.';
        // Todo equoterapeuta novo precisa de login no sistema.
        if (!id) {
            if (!f.email.trim()) er.email = 'Informe o e-mail de login.';
            else if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) er.email = 'E-mail inválido.';
            if (f.senha.length < 6) er.senha = 'Mínimo de 6 caracteres.';
        }
        setErros(er);
        setAviso('');
        if (Object.keys(er).length) return irParaPrimeiroErro();
        if (!id && !isOnline()) {
            setAviso('Sem internet. O cadastro de equoterapeuta cria o login no servidor — conecte-se e tente novamente.');
            return;
        }

        setSaving(true);
        const rec = await save('equoterapeutas', {
            ...(id ? { id } : {}),
            nome: f.nome.trim(),
            especialidade: f.especialidade.trim(),
            crefito: f.crefito.trim(),
            dataNascimento: f.dataNascimento,
            telefone: somenteDigitos(f.telefone),
            fotoUrl: f.fotoUrl,
            ativo: true,
        });

        // Equoterapeuta novo: envia o cadastro e cria o login. Se o login falhar, o cadastro é desfeito.
        if (!id) {
            try {
                await syncNow();
                const pendente = await db.dirty.get(`equoterapeutas:${rec.id}`);
                if (pendente) throw new Error(pendente.error ?? 'Não foi possível enviar o cadastro ao servidor.');
                const { aviso: avisoAcesso } = await remote.createAccess({ email: f.email.trim(), senha: f.senha, role: 'TERAPEUTA', equoterapeutaId: rec.id });
                if (avisoAcesso) window.alert(avisoAcesso);
            } catch (err) {
                await remove('equoterapeutas', rec.id);
                setAviso(`O equoterapeuta não foi cadastrado porque o login não pôde ser criado: ${messageOf(err)}`);
                setSaving(false);
                return;
            }
        }
        navigate(`/equoterapeutas/${rec.id}`, { replace: true });
    };

    const excluir = async () => {
        if (!id || !window.confirm('Excluir este equoterapeuta?')) return;
        await remove('equoterapeutas', id);
        navigate('/equoterapeutas', { replace: true });
    };

    return (
        <AppShell title={id ? 'Editar Equoterapeuta' : 'Cadastro de Equoterapeuta'} width="narrow">
            <form className={s.form} onSubmit={submit} noValidate>
                <SectionTitle>Dados do Equoterapeuta</SectionTitle>
                <p className={s.muted}>Todos os campos são obrigatórios.</p>
                <PhotoPicker value={f.fotoUrl} onChange={(v) => setF({ ...f, fotoUrl: v })} error={erros.fotoUrl} />
                <Divider variant="short" />
                <div className={s.formGrid}>
                    <TextField label="Nome:" className={s.span2} value={f.nome} onChange={set('nome')} placeholder="Nome completo" error={erros.nome} />
                    <TextField label="CREFITO / Registro:" value={f.crefito} onChange={set('crefito')} placeholder="123456-F" error={erros.crefito} />
                    <TextField label="Especialidade:" value={f.especialidade} onChange={set('especialidade')} error={erros.especialidade} />
                    <TextField label="Data de Nascimento:" type="date" value={f.dataNascimento} onChange={set('dataNascimento')} max={hoje()} error={erros.dataNascimento} />
                    <TextField
                        label="Telefone (WhatsApp):"
                        type="tel"
                        value={f.telefone}
                        onChange={(e) => setF({ ...f, telefone: formatTelefone(e.target.value) })}
                        placeholder="(34) 99999-9999"
                        error={erros.telefone}
                    />
                </div>

                {!id && (
                    <>
                        <Divider variant="short" />
                        <SectionTitle as="h3">Acesso ao aplicativo</SectionTitle>
                        <div className={s.formGrid}>
                            <TextField label="E-mail de login:" type="email" value={f.email} onChange={set('email')} error={erros.email} autoComplete="off" />
                            <TextField label="Senha inicial:" type="password" value={f.senha} onChange={set('senha')} error={erros.senha} autoComplete="new-password" />
                        </div>
                    </>
                )}

                {aviso && <p className={s.errorBox}>{aviso}</p>}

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
