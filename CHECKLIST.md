# ✅ Checklist de Setup - War Room Semanal

## 🔧 Pré-requisitos

- [ ] Node.js 18+ instalado
- [ ] npm ou yarn disponível
- [ ] Acesso ao Supabase
- [ ] Git (opcional, mas recomendado)

## 📦 Instalação

- [ ] Pasta `relatórios-semanais` criada
- [ ] `npm install` executado com sucesso
- [ ] node_modules/ criado
- [ ] package-lock.json atualizado

## 🔑 Configuração Supabase

- [ ] Conta Supabase criada em https://supabase.com
- [ ] Projeto criado em: https://fbexoaqiafcdtlaghyhf.supabase.co
- [ ] URL do projeto copiada
- [ ] Chave anon copiada

## 📝 Variáveis de Ambiente

- [ ] Arquivo `.env.local` criado
- [ ] `NEXT_PUBLIC_SUPABASE_URL` configurada
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` configurada
- [ ] `NEXT_PUBLIC_SUPABASE_SCHEMA` = "setores_semanais"

## 🗄️ Schema do Banco de Dados

- [ ] Supabase SQL Editor aberto
- [ ] Nova query criada
- [ ] Conteúdo de `lib/supabase-schema.sql` copiado
- [ ] Query executada com sucesso
- [ ] Sem erros no resultado
- [ ] Schema `setores_semanais` criado
- [ ] Tabela `weekly_metrics` criada
- [ ] Trigger `trg_weekly_metrics_updated_at` criado
- [ ] RLS policies criadas

## 🚀 Desenvolvimento Local

- [ ] Terminal aberto na pasta raiz
- [ ] Comando `npm run dev` executado
- [ ] Sem erros no terminal
- [ ] Servidor started em http://localhost:3000
- [ ] Navegador aberto em http://localhost:3000

## 🖥️ UI Funcionando

- [ ] Página carrega sem erros
- [ ] Header "War Room Semanal" visível
- [ ] 3 cards de setores visíveis (PCP, Logística, Obras)
- [ ] Botões de navegação (← →) funcionam
- [ ] Cards são responsivos

## 💾 Banco de Dados Funcionando

- [ ] Dados carregam ao abrir página
- [ ] Valores aparecem nos cards
- [ ] Inputs podem ser editados
- [ ] Botão "Salvar semana" clicável
- [ ] Ao clicar salvar, status muda
- [ ] Dados persistem ao recarregar página

## 🔗 Links Externos

- [ ] Link "PCP" abre https://web-programao-final.vercel.app/
- [ ] Link "Logística" abre https://frota-web-2.vercel.app/dashboard
- [ ] Link "Obras" abre https://rdo-five.vercel.app/dashboard

## 📅 Navegação de Semanas

- [ ] Seta esquerda vai para semana anterior
- [ ] Seta direita vai para semana próxima
- [ ] Título atualiza corretamente
- [ ] Datas exibem range correto
- [ ] Histórico funciona (voltar a semana anterior carrega dados)

## 🔐 Segurança

- [ ] `.env.local` está em `.gitignore`
- [ ] Não há chaves hardcoded no código
- [ ] RLS está ativado no Supabase
- [ ] Apenas chave anon é pública

## 📱 Responsividade

- [ ] Desktop: 3 cards lado a lado ✅
- [ ] Tablet (768px): Adapta layout ✅
- [ ] Mobile (<480px): 1 card por linha ✅
- [ ] Todos os elementos legíveis

## 🧪 Testes Manuais

- [ ] Adicionar valores programados
- [ ] Adicionar valores realizados
- [ ] Percentual calcula corretamente
- [ ] Mudar semana e voltar
- [ ] Dados persistem
- [ ] Limpar dados (dev tools) e recarregar

## 📚 Documentação

- [ ] README.md lido e compreendido
- [ ] QUICK_START.md consultado
- [ ] INTEGRACAO.md revisado
- [ ] EXEMPLOS.md disponível para referência

## 🐛 Troubleshooting

Se algo não funciona:

- [ ] Verificar console do navegador (F12 → Console)
- [ ] Verificar terminal do Node
- [ ] Verificar `.env.local`
- [ ] Confirmar credenciais Supabase
- [ ] Limpar cache: Ctrl+Shift+Delete
- [ ] Reiniciar servidor Node: Ctrl+C e `npm run dev`

## 🎉 Pronto para Produção?

- [ ] Todos os pontos acima ✅
- [ ] Dados funcionando corretamente
- [ ] UI responsiva e agradável
- [ ] Documentação compreendida
- [ ] Pronto para deploy!

---

## 🚀 Próximos Passos

1. **Customizar**: Adicione seu logo/cores em `app/globals.css`
2. **Integrar**: Conecte cada setor aos seus dados
3. **Testar**: Use dados reais de uma semana
4. **Deploy**: Siga instruções em README.md
5. **Monitorar**: Acompanhe o uso e feedback

---

**Status Final:** ✅ **SISTEMA PRONTO**

Versão: 1.0.0 MVP
Data: 2026-04-20
Desenvolvido com ❤️ para os setores
