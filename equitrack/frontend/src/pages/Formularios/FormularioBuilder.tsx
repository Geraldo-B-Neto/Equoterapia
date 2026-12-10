import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { TextAreaField, TextField } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { Divider, SectionTitle } from '../../components/ui/Section';
import { EmptyState, Loading } from '../../components/ui/States';
import { PerguntaInput } from '../../components/perguntas/PerguntaInput';
import { useRecord } from '../../hooks/useData';
import { useAuth } from '../../hooks/useAuth';
import { newId, remove, save } from '../../lib/repo';
import { IOpcaoEscala, IPergunta, Resposta, TipoPergunta } from '../../types';
import s from '../pages.module.css';
import styles from './Formularios.module.css';

const TIPOS: { tipo: TipoPergunta; titulo: string; desc: string }[] = [
    { tipo: 'escala', titulo: 'Escala / Nível', desc: '1 a 4 com rótulos' },
    { tipo: 'multipla_escolha', titulo: 'Múltipla escolha', desc: 'Caixas de seleção' },
    { tipo: 'contador', titulo: 'Contador numérico', desc: 'Botões − e + com unidade' },
    { tipo: 'texto', titulo: 'Observações / Texto', desc: 'Campo livre' },
];

const escalaPadrao = (): IOpcaoEscala[] => [
    { valor: 1, label: 'Péssimo' },
    { valor: 2, label: 'Regular' },
    { valor: 3, label: 'Bom' },
    { valor: 4, label: 'Excelente' },
];

/** Criar / editar formulário (somente administradores). */
export const FormularioBuilder: React.FC = () => {
    const { id } = useParams();
    const { isAdmin } = useAuth();
    const navigate = useNavigate();
    const existente = useRecord('formularios', id);

    const [titulo, setTitulo] = useState('');
    const [categoria, setCategoria] = useState('Fisioterapia');
    const [descricao, setDescricao] = useState('');
    const [ativo, setAtivo] = useState(true);
    const [perguntas, setPerguntas] = useState<IPergunta[]>([]);
    const [erro, setErro] = useState('');
    const [preview, setPreview] = useState<Record<string, Resposta>>({});

    // nova pergunta
    const [nTitulo, setNTitulo] = useState('');
    const [nTipo, setNTipo] = useState<TipoPergunta>('escala');
    const [nObrig, setNObrig] = useState(false);
    const [nEscala, setNEscala] = useState(escalaPadrao());
    const [nOpcoes, setNOpcoes] = useState<string[]>([]);
    const [nOpcaoTexto, setNOpcaoTexto] = useState('');
    const [nUnidade, setNUnidade] = useState('BPM');
    const [nPadrao, setNPadrao] = useState(90);
    const [nPlaceholder, setNPlaceholder] = useState('');

    useEffect(() => {
        if (existente) {
            setTitulo(existente.titulo);
            setCategoria(existente.categoria);
            setDescricao(existente.descricao ?? '');
            setAtivo(existente.ativo);
            setPerguntas(existente.perguntas);
        }
    }, [existente]);

    if (!isAdmin) return <Navigate to="/formularios" replace />;
    if (id && existente === undefined) return <Loading />;
    if (id && existente === null)
        return (
            <AppShell title="Formulário">
                <EmptyState title="Formulário não encontrado." />
            </AppShell>
        );

    const addOpcao = () => {
        const t = nOpcaoTexto.trim();
        if (t && !nOpcoes.includes(t)) setNOpcoes([...nOpcoes, t]);
        setNOpcaoTexto('');
    };

    const addPergunta = (e: React.FormEvent) => {
        e.preventDefault();
        if (!nTitulo.trim()) return setErro('Digite o texto da pergunta.');
        if (nTipo === 'multipla_escolha' && nOpcoes.length < 2) return setErro('Adicione ao menos 2 opções.');
        if (nTipo === 'escala' && nEscala.some((o) => !o.label.trim())) return setErro('Preencha todos os rótulos da escala.');
        setErro('');
        const p: IPergunta = {
            id: newId(),
            titulo: nTitulo.trim(),
            tipo: nTipo,
            obrigatoria: nObrig || undefined,
            ...(nTipo === 'escala' && { opcoesEscala: nEscala.map((o) => ({ ...o, label: o.label.trim() })) }),
            ...(nTipo === 'multipla_escolha' && { opcoesMultipla: nOpcoes }),
            ...(nTipo === 'contador' && { unidade: nUnidade.trim(), valorPadrao: nPadrao, min: 0, passo: 1 }),
            ...(nTipo === 'texto' && nPlaceholder.trim() && { placeholder: nPlaceholder.trim() }),
        };
        setPerguntas([...perguntas, p]);
        setNTitulo('');
        setNOpcoes([]);
        setNObrig(false);
    };

    const mover = (i: number, d: -1 | 1) => {
        const arr = [...perguntas];
        [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
        setPerguntas(arr);
    };

    const salvar = async () => {
        if (!titulo.trim()) return setErro('Informe o nome do formulário.');
        if (!perguntas.length) return setErro('Adicione pelo menos uma pergunta.');
        const numeradas = perguntas.map((p, i) => ({ ...p, numero: i + 1 }));
        const mudouPerguntas = existente && JSON.stringify(existente.perguntas) !== JSON.stringify(numeradas);
        const f = await save('formularios', {
            ...(id ? { id } : {}),
            titulo: titulo.trim(),
            categoria: categoria.trim() || 'Geral',
            descricao: descricao.trim() || null,
            ativo,
            perguntas: numeradas,
            // nova versão quando as perguntas mudam (sessões antigas guardam a versão aplicada)
            versao: existente ? existente.versao + (mudouPerguntas ? 1 : 0) : 1,
        });
        navigate(`/formularios/${f.id}/perguntas`, { replace: true });
    };

    const excluir = async () => {
        if (!id || !window.confirm('Excluir este formulário? Sessões já realizadas não são afetadas.')) return;
        await remove('formularios', id);
        navigate('/formularios', { replace: true });
    };

    return (
        <AppShell title={id ? 'Editar Formulário' : 'Criar Formulário'} width="wide">
            <div className={styles.builderLayout}>
                <div className={`${styles.builderSide} ${s.form}`}>
                    <SectionTitle>Dados do Formulário</SectionTitle>
                    <TextField label="Nome do formulário" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Físico-Motora" />
                    <TextField label="Categoria (eficaz em)" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ex.: Fisioterapia" />
                    <TextAreaField label="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={2} />
                    <label className={styles.check}>
                        <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
                        Formulário ativo (apto para aplicação)
                    </label>

                    <Divider variant="short" />
                    <form className={styles.builder} onSubmit={addPergunta}>
                        <SectionTitle as="h3">Nova Pergunta</SectionTitle>
                        <TextField label="Texto da pergunta" value={nTitulo} onChange={(e) => setNTitulo(e.target.value)} placeholder="Ex.: Nível de equilíbrio motor" />
                        <div className={styles.tipos} role="radiogroup" aria-label="Tipo de pergunta">
                            {TIPOS.map((t) => (
                                <button key={t.tipo} type="button" role="radio" aria-checked={nTipo === t.tipo} className={nTipo === t.tipo ? styles.tipoOn : styles.tipo} onClick={() => setNTipo(t.tipo)}>
                                    {t.titulo}
                                    <small>{t.desc}</small>
                                </button>
                            ))}
                        </div>

                        <div className={styles.config}>
                            {nTipo === 'escala' &&
                                nEscala.map((o, i) => (
                                    <TextField
                                        key={o.valor}
                                        label={`Rótulo do nível ${o.valor}`}
                                        value={o.label}
                                        inline
                                        onChange={(e) => setNEscala(nEscala.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                                    />
                                ))}
                            {nTipo === 'multipla_escolha' && (
                                <>
                                    <div className={styles.opcoes}>
                                        {nOpcoes.map((o) => (
                                            <div key={o} className={styles.opcao}>
                                                <span>{o}</span>
                                                <button type="button" className={styles.iconBtn} onClick={() => setNOpcoes(nOpcoes.filter((x) => x !== o))} aria-label={`Remover ${o}`}>
                                                    <Icon name="close" size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className={styles.row}>
                                        <TextField
                                            label="Nova opção"
                                            value={nOpcaoTexto}
                                            onChange={(e) => setNOpcaoTexto(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addOpcao();
                                                }
                                            }}
                                        />
                                        <Button variant="ghost" onClick={addOpcao}>
                                            Adicionar
                                        </Button>
                                    </div>
                                </>
                            )}
                            {nTipo === 'contador' && (
                                <>
                                    <TextField label="Unidade" value={nUnidade} onChange={(e) => setNUnidade(e.target.value)} placeholder="BPM, min…" />
                                    <TextField label="Valor inicial" type="number" value={nPadrao} onChange={(e) => setNPadrao(Number(e.target.value))} />
                                </>
                            )}
                            {nTipo === 'texto' && <TextField label="Texto de ajuda (placeholder)" value={nPlaceholder} onChange={(e) => setNPlaceholder(e.target.value)} />}
                            <label className={styles.check}>
                                <input type="checkbox" checked={nObrig} onChange={(e) => setNObrig(e.target.checked)} />
                                Resposta obrigatória
                            </label>
                        </div>
                        <Button type="submit" variant="dark" icon={<Icon name="plus" size={16} />}>
                            Adicionar pergunta
                        </Button>
                    </form>
                    {erro && <p className={s.errorBox}>{erro}</p>}
                </div>

                <div className={s.stack}>
                    <SectionTitle>Pré-visualização ({perguntas.length} perguntas)</SectionTitle>
                    {perguntas.length ? (
                        <div className={styles.perguntas}>
                            {perguntas.map((p, i) => (
                                <div key={p.id}>
                                    <div className={styles.itemHead}>
                                        <button type="button" className={styles.iconBtn} onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Mover para cima">
                                            ▲
                                        </button>
                                        <button type="button" className={styles.iconBtn} onClick={() => mover(i, 1)} disabled={i === perguntas.length - 1} aria-label="Mover para baixo">
                                            ▼
                                        </button>
                                        <button type="button" className={styles.iconBtn} onClick={() => setPerguntas(perguntas.filter((x) => x.id !== p.id))} aria-label="Remover pergunta">
                                            <Icon name="close" size={16} />
                                        </button>
                                    </div>
                                    <PerguntaInput pergunta={p} numero={i + 1} value={preview[p.id]} onChange={(v) => setPreview({ ...preview, [p.id]: v })} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState title="Adicione perguntas ao lado para montar o formulário." />
                    )}
                    <div className={s.formActions}>
                        {id && (
                            <Button variant="ghost" onClick={excluir}>
                                Excluir
                            </Button>
                        )}
                        <Button size="lg" onClick={salvar}>
                            Salvar Formulário
                        </Button>
                    </div>
                </div>
            </div>
        </AppShell>
    );
};
