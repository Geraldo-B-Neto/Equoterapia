-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'TERAPEUTA');

-- CreateEnum
CREATE TYPE "StatusCavalo" AS ENUM ('DISPONIVEL', 'EM_SESSAO', 'DESCANSO', 'INDISPONIVEL');

-- CreateEnum
CREATE TYPE "StatusSessao" AS ENUM ('EM_ANDAMENTO', 'PENDENTE', 'CONCLUIDA', 'CANCELADA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT,
    "role" "Role" NOT NULL DEFAULT 'TERAPEUTA',
    "authProviderId" TEXT,
    "equoterapeutaId" UUID,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Equoterapeuta" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "especialidade" TEXT NOT NULL,
    "crefito" TEXT NOT NULL,
    "dataNascimento" TEXT,
    "telefone" TEXT,
    "fotoUrl" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Equoterapeuta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Praticante" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "dataNascimento" TEXT NOT NULL,
    "condicao" TEXT,
    "observacoes" TEXT,
    "alertas" JSONB NOT NULL DEFAULT '[]',
    "nomeResponsavel" TEXT,
    "telefoneResponsavel" TEXT,
    "fotoUrl" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Praticante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cavalo" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "raca" TEXT NOT NULL,
    "dataNascimento" TEXT,
    "status" "StatusCavalo" NOT NULL DEFAULT 'DISPONIVEL',
    "recomendacoes" JSONB NOT NULL DEFAULT '[]',
    "fotoUrl" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Cavalo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Formulario" (
    "id" UUID NOT NULL,
    "titulo" TEXT NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "categoria" TEXT NOT NULL DEFAULT 'Fisioterapia',
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "perguntas" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Formulario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "id" UUID NOT NULL,
    "praticanteId" UUID NOT NULL,
    "cavaloId" UUID NOT NULL,
    "formularioId" UUID NOT NULL,
    "equoterapeutaId" UUID,
    "status" "StatusSessao" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3),
    "formularioSnapshot" JSONB NOT NULL DEFAULT '{}',
    "respostas" JSONB NOT NULL DEFAULT '{}',
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_authProviderId_key" ON "Usuario"("authProviderId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_equoterapeutaId_key" ON "Usuario"("equoterapeutaId");

-- CreateIndex
CREATE INDEX "Equoterapeuta_updatedAt_idx" ON "Equoterapeuta"("updatedAt");

-- CreateIndex
CREATE INDEX "Praticante_updatedAt_idx" ON "Praticante"("updatedAt");

-- CreateIndex
CREATE INDEX "Cavalo_updatedAt_idx" ON "Cavalo"("updatedAt");

-- CreateIndex
CREATE INDEX "Formulario_updatedAt_idx" ON "Formulario"("updatedAt");

-- CreateIndex
CREATE INDEX "Sessao_updatedAt_idx" ON "Sessao"("updatedAt");

-- CreateIndex
CREATE INDEX "Sessao_praticanteId_idx" ON "Sessao"("praticanteId");

-- CreateIndex
CREATE INDEX "Sessao_cavaloId_idx" ON "Sessao"("cavaloId");

-- CreateIndex
CREATE INDEX "Sessao_equoterapeutaId_idx" ON "Sessao"("equoterapeutaId");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_equoterapeutaId_fkey" FOREIGN KEY ("equoterapeutaId") REFERENCES "Equoterapeuta"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_praticanteId_fkey" FOREIGN KEY ("praticanteId") REFERENCES "Praticante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_cavaloId_fkey" FOREIGN KEY ("cavaloId") REFERENCES "Cavalo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_formularioId_fkey" FOREIGN KEY ("formularioId") REFERENCES "Formulario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_equoterapeutaId_fkey" FOREIGN KEY ("equoterapeutaId") REFERENCES "Equoterapeuta"("id") ON DELETE SET NULL ON UPDATE CASCADE;
