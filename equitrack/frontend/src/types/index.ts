// Tipos compartilhados — espelham o schema do backend (backend/prisma/schema.prisma)

export type ID = string; // UUID

export interface SyncFields {
    id: ID;
    createdAt?: string;
    updatedAt?: string;
    /** Horário (do aparelho) da última edição — usado para resolver conflitos */
    modifiedAt: string;
    deletedAt?: string | null;
}

export interface IEquoterapeuta extends SyncFields {
    nome: string;
    especialidade: string;
    crefito: string;
    dataNascimento?: string | null;
    telefone?: string | null;
    fotoUrl?: string | null;
    ativo?: boolean;
}

export interface IPraticante extends SyncFields {
    nome: string;
    dataNascimento: string;
    condicao?: string | null;
    observacoes?: string | null;
    alertas: string[];
    nomeResponsavel?: string | null;
    telefoneResponsavel?: string | null;
    fotoUrl?: string | null;
    ativo?: boolean;
}

export type StatusCavalo = 'DISPONIVEL' | 'EM_SESSAO' | 'DESCANSO' | 'INDISPONIVEL';

export interface ICavalo extends SyncFields {
    nome: string;
    raca: string;
    dataNascimento?: string | null;
    status: StatusCavalo;
    recomendacoes: string[];
    fotoUrl?: string | null;
    ativo?: boolean;
}

export type TipoPergunta = 'escala' | 'multipla_escolha' | 'contador' | 'texto';

export interface IOpcaoEscala {
    valor: number;
    label: string;
}

export interface IPergunta {
    id: string;
    numero?: number;
    titulo: string;
    tipo: TipoPergunta;
    obrigatoria?: boolean;
    opcoesEscala?: IOpcaoEscala[];
    opcoesMultipla?: string[];
    unidade?: string;
    valorPadrao?: number;
    min?: number;
    max?: number;
    passo?: number;
    placeholder?: string;
}

export interface IFormulario extends SyncFields {
    titulo: string;
    versao: number;
    categoria: string;
    descricao?: string | null;
    ativo: boolean;
    perguntas: IPergunta[];
}

export type StatusSessao = 'EM_ANDAMENTO' | 'PENDENTE' | 'CONCLUIDA' | 'CANCELADA';
export type Resposta = number | string | string[] | null;

export interface IFormularioSnapshot {
    titulo: string;
    versao: number;
    perguntas: IPergunta[];
}

export interface ISessao extends SyncFields {
    praticanteId: ID;
    cavaloId: ID;
    formularioId: ID;
    equoterapeutaId?: ID | null;
    status: StatusSessao;
    inicio: string;
    fim?: string | null;
    formularioSnapshot: IFormularioSnapshot;
    respostas: Record<string, Resposta>;
    /** Observação clínica escrita pelo equoterapeuta (aparece no relatório e na evolução). */
    observacoes?: string | null;
    /** Imagens anexadas à sessão (câmera ou galeria), comprimidas. */
    anexos?: IAnexo[];
}

export interface IAnexo {
    id: string;
    dataUrl: string;
    criadoEm: string;
}

export interface EntityMap {
    equoterapeutas: IEquoterapeuta;
    praticantes: IPraticante;
    cavalos: ICavalo;
    formularios: IFormulario;
    sessoes: ISessao;
}
export type EntityName = keyof EntityMap;
export const ENTITY_NAMES: EntityName[] = ['equoterapeutas', 'praticantes', 'cavalos', 'formularios', 'sessoes'];

export type Role = 'ADMIN' | 'TERAPEUTA';

export interface IUser {
    id: string;
    email: string;
    role: Role;
    nome: string;
    equoterapeutaId: string | null;
    fotoUrl?: string | null;
}
