# Guia — Offline, Supabase e APK (EquiTrack)

Este guia explica como o EquiTrack funciona sem internet, como trocar o banco local pelo
Supabase e como gerar o APK Android.

---

## 1. Visão geral

```
 Celular / navegador                                   Servidor
┌───────────────────────────────┐                ┌─────────────────────────┐
│ Telas React                   │                │ API Express (backend)   │
│   │ lê e grava                │                │   /api/auth  /api/sync  │
│   ▼                           │   push / pull  │   /api/<entidades>      │
│ IndexedDB (Dexie)  ───────────┼───────────────►│   Prisma                │
│  praticantes, cavalos, ...    │◄───────────────┼──        │              │
│  dirty = fila de envio        │                │          ▼              │
└───────────────────────────────┘                │ PostgreSQL / Supabase   │
                                                 └─────────────────────────┘
```

* **As telas nunca esperam a internet.** Elas leem e gravam no banco local do aparelho (IndexedDB).
* Cada gravação entra na fila `dirty`. O motor de sincronização (`frontend/src/lib/sync.ts`) envia a fila e
  depois baixa o que mudou no servidor.
* A sincronização roda: ao abrir o app, ao voltar a internet, ~1,5 s após cada gravação, a cada 60 s e
  quando o app volta para o primeiro plano.
* A barra inferior mostra o estado: **Conectado**, **Sincronizando…**, **Offline · N itens salvos no aparelho**
  ou **N itens com erro** (toque para ver os detalhes em *Notificações*).

### O que funciona offline

| Ação | Offline? |
|---|---|
| Iniciar, responder, salvar rascunho e finalizar sessão | ✅ |
| Cadastrar/editar praticantes e cavalos (com foto) | ✅ |
| Ver perfis, históricos, evolução e avaliações | ✅ |
| Criar/editar formulários e equoterapeutas (admin) | ✅ |
| **Primeiro login** no aparelho | ❌ precisa de internet |
| Criar o login de um equoterapeuta, alterar senha | ❌ precisa de internet |

> ⚠️ **Sair da conta apaga os dados do aparelho.** Se houver itens ainda não enviados, o app avisa antes.

---

## 2. Como a sincronização evita perdas e duplicações

1. **IDs gerados no aparelho (UUID).** Um registro criado offline já tem o ID definitivo, então reenviar
   o mesmo registro não cria duplicata (é idempotente).
2. **Conflitos: vence quem editou por último.** Cada registro carrega `modifiedAt` (hora da edição no
   aparelho). O servidor só aceita a versão se ela for mais nova que a que já tem; se não, devolve
   `conflict` com a versão do servidor, que substitui a local.
3. **Exclusão lógica (`deletedAt`).** Excluir não apaga a linha; a exclusão é sincronizada para os outros
   aparelhos.
4. **Snapshot do formulário na sessão.** A sessão guarda uma cópia das perguntas aplicadas
   (`formularioSnapshot`), então editar o formulário depois não altera sessões antigas. Mudar as perguntas
   gera uma nova versão (v2, v3…).
5. **Rascunho automático.** As respostas da sessão são salvas no aparelho enquanto o terapeuta responde.
   Fechar o app no meio não perde nada.

### Endpoints de sync

```
GET  /api/sync/pull?since=<ISO>
  → { serverTime, changes: { equoterapeutas: [], praticantes: [], cavalos: [], formularios: [], sessoes: [] } }

POST /api/sync/push
  { changes: { sessoes: [ {...registro completo com id e modifiedAt} ], ... } }
  → { results: [ { entity, id, status: "ok" | "conflict" | "error", record?, error? } ] }
```

Fotos tiradas offline viajam como `data:image/jpeg;base64,...` no campo `fotoUrl`. O servidor salva o
arquivo (disco local ou Supabase Storage) e devolve a URL pública.

---

## 3. Backend

```
backend/
├── prisma/schema.prisma        # PostgreSQL — modelos com id UUID, modifiedAt, deletedAt
├── prisma/seed.ts              # dados de exemplo
├── scripts/db-local.ts         # Postgres embutido para desenvolvimento (sem Docker)
└── src/
    ├── app.ts / server.ts
    ├── config/env.ts           # todas as variáveis de ambiente
    ├── providers/
    │   ├── auth/               # local (JWT próprio) | supabase (valida token do Supabase Auth)
    │   └── storage/            # local (./uploads)   | supabase (Supabase Storage)
    ├── middlewares/            # auth, tratamento de erros
    └── modules/
        ├── auth/               # login, /me, alterar senha, criar acesso (admin)
        ├── crud/               # entidades + REST genérico + regra de conflito
        ├── sync/               # pull / push
        └── uploads/
```

Permissões: **equoterapeutas** e **formulários** só podem ser alterados por ADMIN. Praticantes, cavalos e
sessões podem ser alterados por qualquer usuário logado.

---

## 4. Migrando para o Supabase

O Supabase é um PostgreSQL, então o Prisma conecta direto. Passo a passo:

1. Crie o projeto no Supabase.
2. **Banco:** em *Project Settings → Database → Connection string*, copie as URLs e preencha o `.env`
   do backend:
   ```env
   DATABASE_URL="postgresql://postgres.<ref>:<senha>@aws-0-<regiao>.pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://postgres.<ref>:<senha>@aws-0-<regiao>.pooler.supabase.com:5432/postgres"
   ```
3. Crie as tabelas: `npx prisma migrate deploy` (e `npm run db:seed` se quiser os dados de exemplo).
4. **Fotos (opcional):** crie um bucket **público** `fotos` em *Storage* e configure:
   ```env
   STORAGE_PROVIDER=supabase
   SUPABASE_URL="https://<ref>.supabase.co"
   SUPABASE_SERVICE_ROLE_KEY="<service_role>"
   SUPABASE_STORAGE_BUCKET="fotos"
   ```
5. **Login pelo Supabase Auth (opcional):** pode continuar com o login próprio (`AUTH_PROVIDER=local`).
   Para usar o Supabase Auth:
   * backend: `AUTH_PROVIDER=supabase` e `SUPABASE_JWT_SECRET=<Project Settings → API → JWT Secret>`;
   * crie os usuários no Supabase Auth com o **mesmo e-mail** cadastrado na tabela `Usuario`. No primeiro
     acesso o vínculo (`authProviderId`) é gravado automaticamente;
   * frontend: em `src/contexts/AuthContext.tsx`, troque o corpo de `login` por
     `supabase.auth.signInWithPassword(...)` e salve o `access_token` em `TOKEN_KEY`. O resto do app não muda.

O script `npm run db:local` só serve para desenvolvimento e não é usado com o Supabase.

---

## 5. Gerando o APK

Pré-requisito: Android Studio instalado (fornece JDK 21 e SDK).

```bash
cd equitrack/frontend
# 1. URL da API que o CELULAR consegue acessar
#    mesma rede Wi-Fi: http://IP-DO-PC:3000/api   |   produção: https://sua-api.com/api
echo VITE_API_URL=http://192.168.0.10:3000/api > .env

# 2. build web + cópia para o projeto Android
npm run cap:sync

# 3a. pelo Android Studio
npm run android:open        # Build > Build App Bundle(s) / APK(s) > Build APK(s)

# 3b. ou pelo terminal (Windows, usando o JDK do Android Studio)
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
cd android && gradlew.bat assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

Para publicar na Play Store, gere um **release assinado** (*Build → Generate Signed Bundle / APK*) e use
uma API em **https**. Nesse caso, `allowMixedContent` (capacitor.config.ts) e `usesCleartextTraffic`
(AndroidManifest.xml) podem ser desligados.

> O APK abre e funciona sem internet porque os arquivos do app ficam dentro dele. Só os dados dependem
> do sync.

---

## 6. Telas e rotas

| Rota | Tela |
|---|---|
| `/login` | Login |
| `/` | Início (atalhos + última sessão) |
| `/sessoes` · `/sessoes/nova` · `/sessoes/:id/aplicar` · `/sessoes/:id` | Gestão de sessões · escolher participantes · Sessão iniciada · Avaliação/Relatório (`?relatorio=1` imprime/gera PDF) |
| `/praticantes` · `/praticantes/novo` · `/praticantes/:id` | Lista · Cadastro · Perfil (alertas, histórico, evolução) |
| `/cavalos` · `/cavalos/novo` · `/cavalos/:id` | Lista · Cadastro · Perfil (disponibilidade) |
| `/formularios` · `/formularios/:id/perguntas` · `/formularios/novo` | Lista · Perguntas (pré-visualização) · Criar/editar (admin) |
| `/equoterapeutas` · `/equoterapeutas/:id` | Gestão e perfil (admin) |
| `/perfil` · `/notificacoes` | Meu perfil + configurações · Sessões pendentes e fila de sincronização |

No **celular** o menu fica no ☰ da tela inicial. No **desktop** (≥ 1024 px) há um menu lateral fixo, as
listas viram grade e os perfis ficam em duas colunas.
