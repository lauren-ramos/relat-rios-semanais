# 🛣️ Roadmap e Melhorias Futuras

## ✅ Versão 1.0 - MVP (Atual)

- [x] Dashboard consolidado dos 3 setores
- [x] Navegação por semanas
- [x] Entrada manual de dados
- [x] Salvamento em Supabase
- [x] Links para dashboards dos setores
- [x] Cálculo automático de percentuais
- [x] Responsividade mobile

## 🎯 Versão 1.1 - Melhorias UX (Próximas)

- [ ] Dark mode
- [ ] Gráficos de histórico semanal
- [ ] Exportar dados em Excel
- [ ] Alertas para baixo desempenho
- [ ] Comentários por setor
- [ ] Histórico de mudanças

## 🔗 Versão 2.0 - Integrações (Médio Prazo)

- [ ] API automatizada do PCP
- [ ] API automatizada da Logística
- [ ] API automatizada de Obras
- [ ] Webhook para atualizações em tempo real
- [ ] Sincronização bidirecional

## 📊 Versão 2.1 - Analytics (Médio Prazo)

- [ ] Gráficos de tendência por setor
- [ ] Comparação entre semanas
- [ ] Relatórios mensais/anuais
- [ ] Métricas de eficiência
- [ ] Dashboard executivo

## 👥 Versão 3.0 - Multi-usuário (Longo Prazo)

- [ ] Autenticação de usuários
- [ ] Roles e permissões (Admin, Gerente, Operacional)
- [ ] Notificações por email
- [ ] Histórico de edições por usuário
- [ ] Auditoria completa

## 🤖 Backlog Técnico

- [ ] Testes automatizados (Jest)
- [ ] CI/CD com GitHub Actions
- [ ] Caching com Redis
- [ ] Rate limiting da API
- [ ] Monitoramento com Sentry

---

## 🚀 Como Contribuir

Queremos adicionar uma nova funcionalidade?

1. **Crie uma branch**: `git checkout -b feature/nova-funcionalidade`
2. **Desenvolva**: Seguindo os padrões do projeto
3. **Teste**: Rode `npm test`
4. **Commit**: `git commit -m "feat: descrição"`
5. **Push**: `git push origin feature/nova-funcionalidade`
6. **Pull Request**: Descreva as mudanças

---

## 🐛 Bugs Conhecidos

- [ ] Navegação de semanas pode ter off-by-one em março (ano bissexto)
- [ ] localStorage não funciona em modo incógnito

---

## 📝 Notas

- Prioridade: Features > Performance > Polish
- Testar com dados reais antes de deploy
- Comunicar mudanças com cada setor responsável
