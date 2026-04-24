# War Room Semanal 📊

Dashboard centralizado para monitorar o desempenho semanal de cada setor da empresa.

## 🎯 Funcionalidades

- 📈 **Dashboard Consolidado**: Visualize programado vs. realizado de PCP, Logística e Obras em uma única tela
- 🗓️ **Navegação por Semanas**: Alterne entre semanas para visualizar histórico
- 🔗 **Acesso Direto**: Clique em um setor para acessar seu dashboard específico
- 💾 **Persistência**: Dados salvos automaticamente no Supabase
- 📱 **Responsivo**: Funciona em desktop, tablet e mobile

## 🏗️ Arquitetura

```
├── app/                      # Next.js App Router
│   ├── page.tsx             # Página principal
│   ├── layout.tsx           # Layout global
│   └── globals.css          # Estilos globais
├── components/              # Componentes React
│   ├── sector-card.tsx      # Card de cada setor
│   └── week-navigator.tsx   # Navegação de semanas
├── lib/                     # Utilitários
│   ├── date.ts              # Funções de data
│   ├── default-data.ts      # Configuração dos setores
│   ├── storage.ts           # Integração Supabase
│   └── supabase.ts          # Cliente Supabase
└── types/                   # TypeScript types
    └── dashboard.ts         # Interfaces principais
```

## 🚀 Setup

### 1. Pré-requisitos

- Node.js 18+
- npm ou yarn
- Conta no Supabase

### 2. Instalação

```bash
# Clone ou acesse a pasta do projeto
cd relatórios-semanais

# Instale as dependências
npm install
```

### 3. Configurar Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```bash
# URL e chave do Supabase (banco de dados centralizado)
WAR_ROOM_SUPABASE_URL=https://mdtjmvdtzkboohdzfdfz.supabase.co
WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key_aqui
WAR_ROOM_DB_SCHEMA=war_room
NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL=https://mdtjmvdtzkboohdzfdfz.supabase.co
NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY=seu_anon_key_aqui
NEXT_PUBLIC_WAR_ROOM_DB_SCHEMA=war_room
```

### 4. Configurar Banco de Dados no Supabase

Execute o SQL do arquivo `lib/supabase-war-room.sql` na sua instância Supabase:

1. Acesse [Supabase Console](https://supabase.com)
2. Vá para **SQL Editor**
3. Crie uma nova query
4. Copie e cole o conteúdo de `lib/supabase-war-room.sql`
5. Execute

Isso criará:
- Schema: `war_room`
- Tabelas: `war_room_week_summary`, `war_room_month_summary`, `war_room_daily_snapshot`, `war_room_programacao_snapshot`
- Função de sincronização: `war_room.sync_from_public()` (espelha dados do `public` para `war_room`)
- Políticas de segurança RLS

Para re-sincronizar manualmente depois:

```sql
select war_room.sync_from_public();
```

### 5. Rodando Localmente

```bash
npm run dev
```

Acesse: `http://localhost:3000`

## 📊 Como Usar

1. **Visualizar dados**: Os dados dos setores aparecem nos cards principais
2. **Navegar semanas**: Use as setas para trocar entre semanas
3. **Atualizar dados**: Clique em "Salvar semana" para persistir mudanças
4. **Acessar sistemas**: Clique em qualquer card de setor para abrir seu sistema específico

## 🔌 Integrações com Setores

| Setor | URL | Banco de Dados |
|-------|-----|--------|
| **PCP** | https://web-programao-final.vercel.app/ | https://yvinqxbyuhmhamigsawz.supabase.co |
| **Logística** | https://frota-web-2.vercel.app/dashboard | https://ykyegzutlxhosmbfcmfd.supabase.co |
| **Obras** | https://rdo-five.vercel.app/dashboard | https://gvhzssnnmtidxlhqrshk.supabase.co |

### Estrutura dos Setores

**PCP** - Frentes:
- Concretagem Formas/Pista/Painel
- Acabamento

**Logística** - Frentes:
- Manutenção
- Expedição
- Escoamento

**Obras** - Frentes:
- Montagem

## 📋 Estrutura de Dados

A tabela principal `war_room_week_summary` armazena:

```sql
{
  week_start: DATE (PK)
  week_end: DATE
  total_programado: NUMERIC
  total_realizado: NUMERIC
  total_programado_pecas: NUMERIC
  total_realizado_pecas: NUMERIC
  payload: JSONB (dados consolidados da semana)
  created_at: TIMESTAMPTZ
  updated_at: TIMESTAMPTZ
}
```

## 🎨 Customização

### Adicionar novo setor

1. Atualize `lib/default-data.ts`:

```typescript
export const sectorConfigs: SectorConfig[] = [
  // ... setores existentes
  {
    key: "novo_setor",
    title: "Novo Setor",
    siteUrl: "https://seu-url.com",
    frentes: ["Frente 1", "Frente 2"],
  },
];
```

2. Atualize `types/dashboard.ts`:

```typescript
export type SectorKey = "pcp" | "logistica" | "obras" | "novo_setor";
```

## 🔒 Segurança

- Row Level Security (RLS) ativado no Supabase
- Apenas usuários autenticados podem ler/escrever
- Dados isolados por semana e setor

## 📱 Deployment

### Vercel (Recomendado)

```bash
npm run build
vercel deploy
```

### Variáveis de Ambiente no Vercel

Adicione no Vercel Dashboard:
- `WAR_ROOM_SUPABASE_URL` (server)
- `WAR_ROOM_SUPABASE_SERVICE_ROLE_KEY` (server)
- `WAR_ROOM_DB_SCHEMA` (server)
- `NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL` (client)
- `NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY` (client)

## 🐛 Troubleshooting

### "Erro ao carregar dados"
- Verifique se `NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL` está correto
- Confirme se a chave anon está válida
- Verifique RLS policies no Supabase

### "Dados não salvam"
- Confirme se o schema `war_room` existe
- Verifique se a tabela `war_room_week_summary` existe
- Confirme políticas RLS permitem INSERT

## 📞 Suporte

Para problemas:
1. Verifique `.env.local`
2. Confirme configurações Supabase
3. Verifique console do navegador para erros

## 📄 Licença

Proprietary - Uso interno apenas
