
# 🐴 EquiTrack - Sistema de Gestão de Equoterapia

Gestão de praticantes, cavalos, equoterapeutas, formulários de avaliação e sessões.
Funciona no navegador (celular e desktop) e como **APK Android com modo offline**: as sessões
são registradas no aparelho sem internet e enviadas ao banco assim que a conexão volta.

> Detalhes de arquitetura, sincronização offline, migração para o Supabase e geração do APK:
> **[docs/GUIA_OFFLINE_SUPABASE_APK.md](docs/GUIA_OFFLINE_SUPABASE_APK.md)**

---

## 🚀 Pré-requisitos

* [Node.js](https://nodejs.org/) 20 ou superior
* [Git](https://git-scm.com/)
* Para o APK: [Android Studio](https://developer.android.com/studio) (traz o JDK e o SDK Android)

---

## 💻 Executando em desenvolvimento

Abra **três terminais**:

**1. Banco de dados (PostgreSQL local, sem Docker)**
```bash
cd equitrack/backend
npm install
cp .env.example .env
npm run db:local          # deixa este terminal aberto
```

**2. API**
```bash
cd equitrack/backend
npx prisma migrate deploy  # cria as tabelas (só na primeira vez ou após mudanças)
npm run db:seed            # dados de exemplo (opcional)
npm run dev                # http://localhost:3000
```

**3. Frontend**
```bash
cd equitrack/frontend
npm install
npm run dev                # http://localhost:5173
```

Logins do seed:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@equitrack.com | admin123 |
| Equoterapeuta | terapeuta@equitrack.com | terapeuta123 |

---

## 📱 Gerando o APK

```bash
cd equitrack/frontend
# defina no .env a URL da API acessível pelo celular, ex.: VITE_API_URL=http://192.168.0.10:3000/api
npm run cap:sync           # build + copia para o projeto Android
npm run android:open       # abre no Android Studio (Build > Build APK)
```

Ou direto pelo terminal: `npm run android:apk` → `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## 📦 Stack

* **Frontend:** React 18, TypeScript, Vite, React Router, Dexie (IndexedDB), Capacitor (Android)
* **Backend:** Node.js, Express 5, Prisma, PostgreSQL (pronto para Supabase), Zod, JWT
