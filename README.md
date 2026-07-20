# Rádio Visil Lab

Protótipo pessoal 100% web de uma rádio automática (sem instalação) — playlists, chamadas intercaladas e sincronização entre dispositivos, como um laboratório antes do produto comercial "Rádio Visil".

## Stack

- **Frontend** (`apps/web`): Vue 3 + TypeScript + Vite + Tailwind CSS + Pinia
- **Backend** (`apps/api`): Node.js + Fastify + TypeScript + Prisma + MySQL
- **Auth**: JWT em cookie httpOnly

## Rodando localmente

Pré-requisito: MySQL rodando localmente, com um banco criado (ver `apps/api/.env.example`).

```bash
# Backend
cd apps/api
npm install
npm run db:seed   # cria o admin inicial (ADMIN_USERNAME/ADMIN_PASSWORD do .env)
npm run dev        # http://localhost:3333

# Frontend (outro terminal)
cd apps/web
npm install
npm run dev        # http://localhost:5173
```

Copie `apps/api/.env.example` e `apps/web/.env.example` para `.env` em cada pasta e ajuste os valores antes de rodar.
