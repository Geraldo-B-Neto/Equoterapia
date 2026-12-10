/**
 * Dados iniciais de desenvolvimento. Idempotente (usa upsert com IDs fixos).
 *   npm run db:seed
 * Logins: admin@equitrack.com / admin123   |   terapeuta@equitrack.com / terapeuta123
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const escala = (labels: string[]) => labels.map((label, i) => ({ valor: i + 1, label }));

const fisicoMotora = [
    { id: 'p1', numero: 1, titulo: 'Nível de Equilíbrio Motor', tipo: 'escala', obrigatoria: true, opcoesEscala: escala(['Péssimo', 'Regular', 'Bom', 'Excelente']) },
    { id: 'p2', numero: 2, titulo: 'Reações do Praticante durante a Montaria', tipo: 'multipla_escolha', opcoesMultipla: ['Busca de apoio posterior', 'Contração involuntária', 'Relaxamento muscular evidente', 'Ajuste dinâmico de tronco'] },
    { id: 'p3', numero: 3, titulo: 'Frequência Cardíaca Pós-Sessão', tipo: 'contador', unidade: 'BPM', valorPadrao: 90, min: 30, max: 220, passo: 1 },
    { id: 'p4', numero: 4, titulo: 'Observações de Desempenho e Comportamento', tipo: 'texto', placeholder: 'Diagnóstico ou observações sobre o praticante' },
    { id: 'p5', numero: 5, titulo: 'Postura e Alinhamento da Coluna', tipo: 'escala', opcoesEscala: escala(['Muito inclinado', 'Desalinhado', 'Bom', 'Excelente']) },
    { id: 'p6', numero: 6, titulo: 'Controle da Preensão e Rédeas', tipo: 'multipla_escolha', opcoesMultipla: ['Preensão com força excessiva', 'Pegada simétrica e estável', 'Perda de contato com a rédea', 'Ajuste fino de direção'] },
    { id: 'p7', numero: 7, titulo: 'Tempo Total de Estímulo / Montaria', tipo: 'contador', unidade: 'min', valorPadrao: 30, min: 0, max: 120, passo: 5 },
    { id: 'p8', numero: 8, titulo: 'Recomendações e Metas Terapêuticas', tipo: 'texto', placeholder: 'Orientações para as próximas sessões' },
];

const equilibrioEmocional = [
    { id: 'e1', numero: 1, titulo: 'Nível de Ansiedade na Chegada', tipo: 'escala', opcoesEscala: escala(['Muito alto', 'Alto', 'Moderado', 'Baixo']) },
    { id: 'e2', numero: 2, titulo: 'Interação com o Cavalo', tipo: 'multipla_escolha', opcoesMultipla: ['Toca espontaneamente', 'Conversa com o animal', 'Evita contato', 'Demonstra afeto'] },
    { id: 'e3', numero: 3, titulo: 'Observações Comportamentais', tipo: 'texto' },
];

async function main() {
    // Equoterapeutas
    const equo1 = await prisma.equoterapeuta.upsert({
        where: { id: id(1) },
        update: {},
        create: { id: id(1), nome: 'Ana Paula Ribeiro', especialidade: 'Fisioterapia', crefito: '123456-F', dataNascimento: '1990-09-27', telefone: '34999990001' },
    });
    await prisma.equoterapeuta.upsert({
        where: { id: id(2) },
        update: {},
        create: { id: id(2), nome: 'Carlos Eduardo Lima', especialidade: 'Psicologia', crefito: '654321-F', dataNascimento: '1985-03-14', telefone: '34999990002' },
    });

    // Usuários
    await prisma.usuario.upsert({
        where: { email: 'admin@equitrack.com' },
        update: {},
        create: { email: 'admin@equitrack.com', role: 'ADMIN', senhaHash: await bcrypt.hash('admin123', 10) },
    });
    await prisma.usuario.upsert({
        where: { email: 'terapeuta@equitrack.com' },
        update: {},
        create: { email: 'terapeuta@equitrack.com', role: 'TERAPEUTA', equoterapeutaId: equo1.id, senhaHash: await bcrypt.hash('terapeuta123', 10) },
    });

    // Praticantes
    await prisma.praticante.upsert({
        where: { id: id(11) },
        update: {},
        create: {
            id: id(11), nome: 'Mauro Henrique Gonçalves', dataNascimento: '2008-06-23', condicao: 'Paralisia Cerebral Espástica',
            alertas: ['Apresenta hipersensibilidade ao toque na região cervical', 'Utilizar manta macia'],
            nomeResponsavel: 'Helena Gonçalves', telefoneResponsavel: '34999991111',
        },
    });
    await prisma.praticante.upsert({
        where: { id: id(12) },
        update: {},
        create: { id: id(12), nome: 'João Gilberto da Silva', dataNascimento: '2012-02-10', condicao: 'Transtorno do Espectro Autista', alertas: [], nomeResponsavel: 'Marta da Silva', telefoneResponsavel: '34999992222' },
    });

    // Cavalos
    await prisma.cavalo.upsert({
        where: { id: id(21) },
        update: {},
        create: { id: id(21), nome: 'Marcelo Horse', raca: 'Frísio', dataNascimento: '2008-06-23', recomendacoes: ['Intervalo de 15 min entre sessões'] },
    });
    await prisma.cavalo.upsert({
        where: { id: id(22) },
        update: {},
        create: { id: id(22), nome: 'Lua', raca: 'Mangalarga Marchador', dataNascimento: '2014-01-05', status: 'DESCANSO' },
    });

    // Formulários
    await prisma.formulario.upsert({
        where: { id: id(31) },
        update: {},
        create: { id: id(31), titulo: 'Físico-Motora', versao: 2, categoria: 'Fisioterapia', descricao: 'Avaliação física e motora durante a montaria', perguntas: fisicoMotora },
    });
    await prisma.formulario.upsert({
        where: { id: id(32) },
        update: {},
        create: { id: id(32), titulo: 'Equilíbrio Emocional', versao: 2, categoria: 'Psicologia', ativo: false, perguntas: equilibrioEmocional },
    });

    // Sessões
    const snapshot = { titulo: 'Físico-Motora', versao: 2, perguntas: fisicoMotora };
    await prisma.sessao.upsert({
        where: { id: id(41) },
        update: {},
        create: {
            id: id(41), praticanteId: id(11), cavaloId: id(21), formularioId: id(31), equoterapeutaId: id(1), status: 'CONCLUIDA',
            inicio: new Date('2026-12-01T12:10:00Z'), fim: new Date('2026-12-01T12:55:00Z'), formularioSnapshot: snapshot,
            respostas: { p1: 3, p2: ['Relaxamento muscular evidente'], p3: 96, p4: 'Boa evolução de tronco.', p5: 3, p6: ['Pegada simétrica e estável'], p7: 35, p8: 'Manter estímulo.' },
        },
    });
    await prisma.sessao.upsert({
        where: { id: id(42) },
        update: {},
        create: {
            id: id(42), praticanteId: id(12), cavaloId: id(21), formularioId: id(31), equoterapeutaId: id(1), status: 'PENDENTE',
            inicio: new Date('2026-12-05T13:05:00Z'), formularioSnapshot: snapshot, respostas: { p1: 2 },
        },
    });

    console.log('🌱 Seed concluído');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
