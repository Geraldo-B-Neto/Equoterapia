import { z } from 'zod';
import { Prisma, Role } from '@prisma/client';

/**
 * Registro das entidades sincronizáveis. Tanto as rotas REST (/api/<nome>)
 * quanto o motor de sincronização (/api/sync) usam estas definições.
 */

const uuid = z.uuid();
const optionalText = z.string().trim().nullish();
const isoDate = z.coerce.date();

const base = {
    id: uuid.optional(),
    modifiedAt: isoDate.optional(),
    deletedAt: isoDate.nullish(),
};

const tipoPergunta = z.enum(['escala', 'multipla_escolha', 'contador', 'texto']);
const pergunta = z.object({
    id: z.string(),
    numero: z.number().int().optional(),
    titulo: z.string().min(1),
    tipo: tipoPergunta,
    obrigatoria: z.boolean().optional(),
    opcoesEscala: z.array(z.object({ valor: z.number(), label: z.string() })).optional(),
    opcoesMultipla: z.array(z.string()).optional(),
    unidade: z.string().optional(),
    valorPadrao: z.number().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    passo: z.number().optional(),
    placeholder: z.string().optional(),
});

export const schemas = {
    equoterapeutas: z.object({
        ...base,
        nome: z.string().trim().min(1),
        especialidade: z.string().trim().min(1),
        crefito: z.string().trim().min(1),
        dataNascimento: optionalText,
        telefone: optionalText,
        fotoUrl: optionalText,
        ativo: z.boolean().optional(),
    }),
    praticantes: z.object({
        ...base,
        nome: z.string().trim().min(1),
        dataNascimento: z.string().trim().min(1),
        condicao: optionalText,
        observacoes: optionalText,
        alertas: z.array(z.string()).optional(),
        nomeResponsavel: optionalText,
        telefoneResponsavel: optionalText,
        fotoUrl: optionalText,
        ativo: z.boolean().optional(),
    }),
    cavalos: z.object({
        ...base,
        nome: z.string().trim().min(1),
        raca: z.string().trim().min(1),
        dataNascimento: optionalText,
        status: z.enum(['DISPONIVEL', 'EM_SESSAO', 'DESCANSO', 'INDISPONIVEL']).optional(),
        recomendacoes: z.array(z.string()).optional(),
        fotoUrl: optionalText,
        ativo: z.boolean().optional(),
    }),
    formularios: z.object({
        ...base,
        titulo: z.string().trim().min(1),
        versao: z.number().int().min(1).optional(),
        categoria: z.string().trim().optional(),
        descricao: optionalText,
        ativo: z.boolean().optional(),
        perguntas: z.array(pergunta),
    }),
    sessoes: z.object({
        ...base,
        praticanteId: uuid,
        cavaloId: uuid,
        formularioId: uuid,
        equoterapeutaId: uuid.nullish(),
        status: z.enum(['EM_ANDAMENTO', 'PENDENTE', 'CONCLUIDA', 'CANCELADA']).optional(),
        inicio: isoDate,
        fim: isoDate.nullish(),
        formularioSnapshot: z.record(z.string(), z.unknown()).optional(),
        respostas: z.record(z.string(), z.union([z.number(), z.string(), z.array(z.string()), z.null()])).optional(),
        observacoes: optionalText,
    }),
};

export type EntityName = keyof typeof schemas;

export interface EntityConfig {
    /** Delegate do Prisma (prisma.praticante, ...) */
    model: Prisma.ModelName;
    /** Campos usados no ?search= */
    searchFields: string[];
    /** Pasta onde fotos desta entidade são salvas (se tiver foto) */
    fotoFolder?: string;
    /** Papéis que podem criar/editar/excluir */
    writeRoles: Role[];
    orderBy: Record<string, 'asc' | 'desc'>;
}

export const entities: Record<EntityName, EntityConfig> = {
    equoterapeutas: { model: 'Equoterapeuta', searchFields: ['nome', 'crefito', 'especialidade'], fotoFolder: 'equoterapeutas', writeRoles: ['ADMIN'], orderBy: { nome: 'asc' } },
    praticantes: { model: 'Praticante', searchFields: ['nome', 'condicao', 'nomeResponsavel'], fotoFolder: 'praticantes', writeRoles: ['ADMIN', 'TERAPEUTA'], orderBy: { nome: 'asc' } },
    cavalos: { model: 'Cavalo', searchFields: ['nome', 'raca'], fotoFolder: 'cavalos', writeRoles: ['ADMIN', 'TERAPEUTA'], orderBy: { nome: 'asc' } },
    formularios: { model: 'Formulario', searchFields: ['titulo', 'categoria'], writeRoles: ['ADMIN'], orderBy: { titulo: 'asc' } },
    sessoes: { model: 'Sessao', searchFields: ['observacoes'], writeRoles: ['ADMIN', 'TERAPEUTA'], orderBy: { inicio: 'desc' } },
};

/** Ordem em que o push aplica as entidades (respeita chaves estrangeiras). */
export const SYNC_ORDER: EntityName[] = ['equoterapeutas', 'praticantes', 'cavalos', 'formularios', 'sessoes'];
