import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { SectionTitle } from '../../components/ui/Section';
import { Loading, EmptyState } from '../../components/ui/States';
import { PerguntaInput, respondida } from '../../components/perguntas/PerguntaInput';
import { useRecord } from '../../hooks/useData';
import { save } from '../../lib/repo';
import { duracao } from '../../lib/format';
import { Resposta } from '../../types';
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

    const [respostas, setRespostas] = useState<Record<string, Resposta>>({});
    const [erros, setErros] = useState<Record<string, string>>({});
    const [salvoEm, setSalvoEm] = useState<Date | null>(null);
    const [, tick] = useState(0);
    const loaded = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout>>();

    useEffect(() => {
        if (sessao && !loaded.current) {
            loaded.current = true;
            setRespostas(sessao.respostas ?? {});
        }
    }, [sessao]);

    // cronômetro
    useEffect(() => {
        const t = setInterval(() => tick((n) => n + 1), 30_000);
        return () => clearInterval(t);
    }, []);

    // salva rascunho automaticamente (debounce) — nada se perde se o app fechar
    const persist = (next: Record<string, Resposta>) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(async () => {
            await save('sessoes', { id, respostas: next });
            setSalvoEm(new Date());
        }, 700);
    };
    useEffect(() => () => clearTimeout(timer.current), []);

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
        persist(next);
    };

    const liberarCavalo = async () => {
        if (cavalo?.status === 'EM_SESSAO') await save('cavalos', { id: cavalo.id, status: 'DISPONIVEL' });
    };

    const salvarRascunho = async () => {
        clearTimeout(timer.current);
        await save('sessoes', { id: sessao.id, respostas, status: 'PENDENTE' });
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
        clearTimeout(timer.current);
        await save('sessoes', { id: sessao.id, respostas, status: 'CONCLUIDA', fim: new Date().toISOString() });
        await liberarCavalo();
        navigate(`/sessoes/${sessao.id}`, { replace: true });
    };

    const cancelar = async () => {
        if (!window.confirm('Cancelar esta sessão? As respostas serão descartadas.')) return;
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
                    <ParticipantesCard sessao={sessao} praticante={praticante} cavalo={cavalo} />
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
