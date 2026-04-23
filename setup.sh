#!/bin/bash

# Script de setup do War Room Semanal

echo "🚀 Iniciando setup do War Room Semanal..."

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Instale de https://nodejs.org"
    exit 1
fi

echo "✅ Node.js encontrado: $(node --version)"

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

# Criar .env.local se não existir
if [ ! -f .env.local ]; then
    echo "📝 Criando .env.local..."
    cp .env.example .env.local
    echo "⚠️  Atualize .env.local com suas chaves do Supabase"
else
    echo "✅ .env.local já existe"
fi

# Compilar TypeScript
echo "🔨 Compilando TypeScript..."
npm run build

echo ""
echo "✅ Setup concluído!"
echo ""
echo "Próximos passos:"
echo "1. Atualize .env.local com suas variáveis do Supabase"
echo "2. Execute o SQL de schema.sql no Supabase Console"
echo "3. Execute 'npm run dev' para iniciar"
