# ⚡ Quick Start - War Room Semanal

Comece em 5 minutos!

## 1️⃣ Preparar Ambiente

```bash
# Abrir terminal na pasta do projeto
cd c:\Users\Projetos\Desktop\relatórios-semanais

# Instalar dependências
npm install
```

## 2️⃣ Configurar Supabase

### Obter Credenciais

1. Acesse: https://mdtjmvdtzkboohdzfdfz.supabase.co
2. Vá para **Settings** → **API**
3. Copie:
   - `Project URL` → `NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL`
   - `Anon Key` → `NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY`

### Criar Arquivo .env.local

Na raiz da pasta, crie ``.env.local``:

```
WAR_ROOM_DB_SCHEMA=war_room
NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL=https://mdtjmvdtzkboohdzfdfz.supabase.co
NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY=seu_anon_key_aqui
NEXT_PUBLIC_WAR_ROOM_DB_SCHEMA=war_room
```

## 3️⃣ Criar Tabela no Supabase

1. Vá para https://mdtjmvdtzkboohdzfdfz.supabase.co
2. Clique em **SQL Editor**
3. Clique em **New Query**
4. Copie o conteúdo de `lib/supabase-war-room.sql`
5. Cole e clique **Run**

Opcional para sincronizar novamente depois:

```sql
select war_room.sync_from_public();
```

## 4️⃣ Rodar Localmente

```bash
npm run dev
```

Abra: http://localhost:3000

## 5️⃣ Usar o Dashboard

1. **Ver dados**: Os cards mostram Programado/Realizado
2. **Navegar semanas**: Use as setas ← →
3. **Atualizar valores**: Clique nos inputs e edite
4. **Salvar**: Clique "Salvar semana"
5. **Ir para setor**: Clique no card para abrir o sistema

---

## 📊 Entendendo os Dados

Cada semana tem:
- **Programados**: Meta definida
- **Realizados**: O que foi executado
- **Percentual**: (Realizados ÷ Programados) × 100

Exemplo:
- Programados: 100
- Realizados: 85
- Percentual: 85%

---

## 🔴 Problemas Comuns

### Erro: "Failed to fetch"
- Verifique `.env.local`
- Confirme `NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL` está correto

### Não consegue salvar
- Verifique se schema `war_room` existe
- Verifique RLS policies no Supabase

### Dados vazios
- Verifique se é primeira vez (dados vazios é normal)
- Adicione valores e salve

---

## 🚀 Deploy em Produção

### Vercel

```bash
npm install -g vercel
vercel deploy
```

Adicione variáveis no Vercel Dashboard:
- `NEXT_PUBLIC_WAR_ROOM_SUPABASE_URL`
- `NEXT_PUBLIC_WAR_ROOM_SUPABASE_ANON_KEY`

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install && npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 📚 Documentação Completa

- [README.md](./README.md) - Documentação técnica completa
- [INTEGRACAO.md](./INTEGRACAO.md) - Guia de integração com setores

---

## 💡 Dicas

- Teste com dados fictícios primeiro
- Salve sempre antes de trocar semana
- Use Chrome/Firefox (Safari pode ter issues)
- Mantenha `.env.local` seguro (não commit no git)

---

**Pronto! 🎉 Seu War Room está rodando!**
