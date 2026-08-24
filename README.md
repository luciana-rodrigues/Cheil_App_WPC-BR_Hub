# WPC-BR Hub

Sistema integrado da equipe WPC Brasil — Wiki, Gestão de Projetos, Tutoriais, Glossário e muito mais.

## Stack

- **Frontend**: React 19 + TypeScript (Vite)
- **Backend**: Node.js + Express + TypeScript
- **Banco de dados**: SQLite (arquivo local `wpc_hub.db`, sem necessidade de Docker ou servidores externos)
- **ORM**: Prisma
- **Auth**: JWT (Access + Refresh tokens) com RBAC

---

## 🚀 Início Rápido

### Pré-requisitos
- Node.js 20+

### Opção 1: Inicialização em 1 Clique (Windows)
Dê dois cliques ou execute via PowerShell:
```powershell
.\start.ps1
```

### Opção 2: Inicialização Manual

#### 1. Iniciar o servidor (backend)
```bash
cd server
npm install
npm run dev               # Inicia em http://localhost:3001
```

#### 2. Iniciar o frontend
```bash
cd client
npm install
npm run dev               # Inicia em http://localhost:5173
```

### 3. Acessar o sistema
Abra **http://localhost:5173** e faça login com:
- **Email**: `admin@wpc-hub.com`
- **Senha**: `admin123`

---

## 📁 Estrutura do Projeto

```
WPC Hub/
├── client/          # Frontend React (Vite)
│   ├── src/
│   │   ├── components/layout/   # Sidebar, Topbar, MainLayout
│   │   ├── features/            # Wiki, Glossário, Guides, Tutoriais, Links, IA, TO-DO, Equipe, Admin, Backup, Repositórios
│   │   ├── lib/                 # Axios client com interceptors de JWT
│   │   └── styles/              # Design System CSS (Glassmorphism + Dark Mode)
├── server/          # Backend Node.js (Express + Prisma)
│   ├── prisma/      # Schema SQLite e seed
│   ├── src/
│   │   ├── config/              # Database connection
│   │   ├── middleware/          # JWT auth & RBAC permissions
│   │   ├── modules/             # 12 módulos REST completos
│   │   └── utils/               # SQLite JSON helpers
│   └── uploads/     # Armazenamento de arquivos e anexos
├── start.ps1        # Script de inicialização automática
└── README.md
```

---

## 🔧 Comandos Úteis

### Banco de dados (SQLite)
```bash
# Ver interface visual do banco
cd server && npx prisma studio

# Resetar banco e recriar dados de teste
cd server && npx prisma db push --force-reset && npx tsx prisma/seed.ts
```

### Desenvolvimento
```bash
# Backend com hot-reload
cd server && npm run dev

# Frontend com hot-reload
cd client && npm run dev
```

---

## 👤 Usuários e Permissões

O sistema possui controle de acesso por níveis:
- **ADMIN** — Acesso total a todos os módulos + painel de administração
- **EDITOR** — Pode visualizar e editar conteúdo
- **VIEWER** — Apenas visualização

Permissões granulares (Ver / Editar / Deletar) por módulo podem ser ajustadas no **Painel Admin** (`/admin`).

---

## 💾 Backup & Restore

Administradores podem criar e restaurar backups instantâneos em `/backup`.
O backup é realizado nativamente sobre o arquivo do banco SQLite, sem dependência de ferramentas externas.

---

## 📦 Módulos

| Módulo | Status |
|--------|--------|
| 📝 Wiki (BlockNote + Excalidraw) | ✅ Implementado |
| 📚 Glossário (Enciclopédia com busca) | ✅ Implementado |
| 📄 Guides (Upload & visualização) | ✅ Implementado |
| 🎥 Tutoriais em Vídeo (Estilo plataforma de curso) | ✅ Implementado |
| 🔗 Links Úteis (Cards organizados por categoria) | ✅ Implementado |
| 🤖 Projetos de IA (Kanban estilo Trello + editor) | ✅ Implementado |
| ✅ TO-DO Pessoal (Kanban pessoal com lembretes) | ✅ Implementado |
| 👥 Equipe (Membros, aniversários, férias, folgas) | ✅ Implementado |
| 📦 Repositórios (S.com / Shop App com assets) | ✅ Implementado |
| 📋 Jira Monitor | 🔄 Em breve |
| 🔍 QA | 🔄 Em breve |
| 📊 Relatórios | 🔄 Em breve |
| ⚙️ Painel Admin & Permissões | ✅ Implementado |
| 💾 Backup & Restore | ✅ Implementado |
