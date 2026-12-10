import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { TextAreaField } from '../../components/ui/Field';
import { Anexos } from '../../components/ui/Anexos';
import { SectionTitle } from '../../components/ui/Section';
import { Loading, EmptyState } from '../../components/ui/States';
import { PerguntaInput, respondida } from '../../components/perguntas/PerguntaInput';
import { useRecord } from '../../hooks/useData';
import { save } from '../../lib/repo';
import { duracao } from '../../lib/format';
import { IAnexo, ISessao, Resposta } from '../../types';
import { ParticipantesCard } from './ParticipantesCard';
import s from '../pages.module.css';
import styles from './Sessao.module.css';

/** "Sessão Iniciada" — aplicação do formulário. Tudo é salvo no aparelho automaticamente. */
export const SessaoAplicar: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const sessao = useRecord('sessoes', id);
    const praticante = useRecord('praticantes', sessao?.praticanteId);
    const cavalo = useRecord('cavalos', sessao?.cavaloId);
    const equoterapeuta = useRecord('equoterapeutas', sessao?.equoterapeutaId ?? undefined);

    const [respostas, setRespostas] = useState<Record<string, Resposta>>({});
    const [observacoes, setObservacoes] = useState('');
    const [erros, setErros] = useState<Record<string, string>>({});
    const [salvoEm, setSalvoEm] = useState<Date | null>(null);
    const [, tick] = useState(0);
    const loaded = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => {
        if (sessao && !loaded.current) {
            loaded.current = true;
            setRespostas(sessao.respostas ?? {});
            setObservacoes(sessao.observacoes ?? '');
        }
    }, [sessao]);

    // cronômetro
    useEffect(() => {
        const t = setInterval(() => tick((n) => n + 1), 30_000);
        return () => clearInterval(t);
    }, []);

    // Salva o rascunho automaticamente (debounce de 700 ms). Se o app for minimizado/fechado
    // antes disso, a gravação pendente é feita na hora (visibilitychange/pagehide).
    const pendente = useRef<Partial<ISessao> | null>(null);
    const gravarPendente = async () => {
        clearTimeout(timer.current);
        const patch = pendente.current;
        if (!patch || !id) return;
        pendente.current = null;
        await save('sessoes', { id, ...patch });
        setSalvoEm(new Date());
    };
    const persist = (patch: Partial<ISessao>) => {
        pendente.current = { ...(pendente.current ?? {}), ...patch };
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void gravarPendente(), 700);
    };
    useEffect(() => {
        const flush = () => void gravarPendente();
        const onVis = () => document.visibilityState === 'hidden' && flush();
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('pagehide', flush);
        return () => {
            document.removeEventListener('visibilitychange', onVis);
            window.removeEventListener('pagehide', flush);
            flush(); // saiu da tela: grava o que faltava
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    if (sessao === undefined) return <Loading />;
    if (sessao === null)
        return (
            <AppShell title="Sessão">
                <EmptyState title="Sessão não encontrada." />
            </AppShell>
        );
    if (sessao.status === 'CONCLUIDA' || sessao.status === 'CANCELADA') return <Navigate to={`/sessoes/${sessao.id}`} replace />;

    const perguntas = sessao.formularioSnapshot.perguntas;

    const onChange = (pid: string, v: Resposta) => {
        const next = { ...respostas, [pid]: v };
        setRespostas(next);
        if (erros[pid]) setErros((e) => ({ ...e, [pid]: '' }));
        persist({ respostas: next });
    };

    const onObservacoes = (v: string) => {
        setObservacoes(v);
        persist({ observacoes: v });
    };

    const onAnexos = async (v: IAnexo[]) => {
        await gravarPendente();
        await save('sessoes', { id: sessao.id, anexos: v });
        setSalvoEm(new Date());
    };

    const liberarCavalo = async () => {
        if (cavalo?.status === 'EM_SESSAO') await save('cavalos', { id: cavalo.id, status: 'DISPONIVEL' });
    };

    const salvarRascunho = async () => {
        pendente.current = null;
        clearTimeout(timer.current);
        await save('sessoes', { id: sessao.id, respostas, observacoes: observacoes.trim() || null, status: 'PENDENTE' });
        navigate('/sessoes?status=PENDENTE');
    };

    const finalizar = async () => {
        const faltando: Record<string, string> = {};
        perguntas.forEach((p) => {
            if (p.obrigatoria && !respondida(respostas[p.id])) faltando[p.id] = 'Resposta obrigatória.';
        });
        if (Object.keys(faltando).length) {
            setErros(faltando);
            document.getElementById(`q-${Object.keys(faltando)[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        const semResposta = perguntas.filter((p) => !respondida(respostas[p.id])).length;
        if (semResposta && !window.confirm(`${semResposta} pergunta(s) sem resposta. Finalizar mesmo assim?`)) return;
        pendente.current = null;
        clearTimeout(timer.current);
        await save('sessoes', { id: sessao.id, respostas, observacoes: observacoes.trim() || null, status: 'CONCLUIDA', fim: new Date().toISOString() });
        await liberarCavalo();
        navigate(`/sessoes/${sessao.id}`, { replace: true });
    };

    const cancelar = async () => {
        if (!window.confirm('Cancelar esta sessão? As respostas serão descartadas.')) return;
        pendente.current = null;
        clearTimeout(timer.current);
        await save('sessoes', { id: sessao.id, status: 'CANCELADA', fim: new Date().toISOString() });
        await liberarCavalo();
        navigate('/sessoes', { replace: true });
    };

    const respondidas = perguntas.filter((p) => respondida(respostas[p.id])).length;

    return (
        <AppShell title="Sessão Iniciada" width="wide">
            <div className={styles.layout}>
                <div className={styles.side}>
                    <SectionTitle>Participantes da Sessão</SectionTitle>
                    <ParticipantesCard sessao={sessao} praticante={praticante} cavalo={cavalo} equoterapeuta={equoterapeuta} />
                    <div className={styles.meta}>
                        <SectionTitle>{sessao.formularioSnapshot.titulo} v{sessao.formularioSnapshot.versao}</SectionTitle>
                        <span>Tempo de Sessão: {duracao(sessao.inicio)}</span>
                        <span>
                            {respondidas}/{perguntas.length} Perguntas respondidas
                        </span>
                    </div>
                </div>

                <div className={s.stack}>
                    <div className={styles.perguntas}>
                        {perguntas.map((p, i) => (
                            <div key={p.id} id={`q-${p.id}`}>
                                <PerguntaInput pergunta={p} numero={i + 1} value={respostas[p.id]} onChange={(v) => onChange(p.id, v)} error={erros[p.id]} />
                            </div>
                        ))}
                    </div>

                    <div className={styles.bloco}>
                        <SectionTitle as="h3">Observação clínica</SectionTitle>
                        <TextAreaField
                            label="Como foi a sessão? (aparece no relatório e na evolução)"
                            value={observacoes}
                            onChange={(e) => onObservacoes(e.target.value)}
                            rows={4}
                            placeholder="Ex.: boa resposta ao trote, manteve a postura com pouca ajuda…"
                        />
                    </div>

                    <div className={styles.bloco}>
                        <SectionTitle as="h3">Imagens da sessão</SectionTitle>
                        <Anexos value={sessao.anexos ?? []} onChange={onAnexos} />
                    </div>

                    <div className={`${styles.acoes} no-print`}>
                        <Button variant="accent" onClick={salvarRascunho}>
                            Salvar Rascunho
                        </Button>
                        <Button size="lg" onClick={finalizar}>
                            Finalizar Sessão
                        </Button>
                    </div>
                    <div className={s.center}>
                        <span className={styles.salvo} aria-live="polite">
                            {salvoEm ? `Rascunho salvo no aparelho às ${salvoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'As respostas são salvas automaticamente no aparelho.'}
                        </span>
                        <button type="button" className={styles.cancelar} onClick={cancelar}>
                            Cancelar sessão
                        </button>
                    </div>
                </div>
            </div>
        </AppShell>
    );
};
