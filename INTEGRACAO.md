# 🔗 Guia de Integração com Setores

## Visão Geral

O War Room Semanal consolida dados de 3 setores principais em um dashboard centralizado. Este guia explica como os dados são puxados e sincronizados.

## 📦 Dados por Setor

### 1️⃣ PCP (Planejamento e Controle da Produção)

**Dashboard:** https://web-programao-final.vercel.app/
**Banco de Dados:** https://yvinqxbyuhmhamigsawz.supabase.co

**Frentes Monitoradas:**
- Concretagem Formas/Pista/Painel
- Acabamento

**Dados Coletados:**
- Quantidade programada por frente
- Quantidade realizada por frente
- Percentual de execução

**Como funciona:**
1. O War Room exibe dados do PCP de forma consolidada
2. Clique no card "PCP" para acessar o dashboard completo
3. Atualize os dados e salve no War Room

---

### 2️⃣ LOGÍSTICA

**Dashboard:** https://frota-web-2.vercel.app/dashboard
**Banco de Dados:** https://ykyegzutlxhosmbfcmfd.supabase.co

**Frentes Monitoradas:**
- Manutenção
- Expedição
- Escoamento

**Dados Coletados:**
- Quantidade programada por atividade
- Quantidade realizada por atividade
- Percentual de execução

**Como funciona:**
1. O War Room exibe dados de cada atividade de logística
2. Clique no card "Logística" para acessar o sistema completo
3. Sincronize os dados semanalmente

---

### 3️⃣ OBRAS

**Dashboard:** https://rdo-five.vercel.app/dashboard
**Banco de Dados:** https://gvhzssnnmtidxlhqrshk.supabase.co

**Frentes Monitoradas:**
- Montagem

**Dados Coletados:**
- Número de montagens programadas
- Número de montagens realizadas
- Percentual de execução

**Como funciona:**
1. O War Room exibe dados de montagem consolidados
2. Clique no card "Obras" para acessar RDO completo
3. Atualize os dados semanalmente

---

## 🔄 Fluxo de Dados

```
┌─────────────────────────────────────────────────────────────┐
│                    SETORES (Sistemas)                        │
│                                                              │
│  PCP System    Logística System    Obras System            │
│  (yvinq...)    (ykyeg...)         (gvhzs...)             │
└───────┬──────────────┬──────────────┬──────────────────────┘
        │              │              │
        └──────────┬───┴──────┬───────┘
                   │          │
        ┌──────────▼──────────▼──────────────┐
        │   Supabase Central                 │
        │   (fbexo...)                       │
        │   - weekly_metrics table           │
        │   - Histórico de semanas          │
        └──────────┬────────────────────────┘
                   │
        ┌──────────▼──────────────────────┐
        │   War Room Semanal               │
        │   Dashboard Consolidado          │
        │   - Visualização dos 3 setores   │
        │   - Navegação por semanas        │
        │   - Links para sistemas          │
        └──────────────────────────────────┘
```

---

## 💾 Sincronização de Dados

### Fluxo Manual (Recomendado para agora)

1. **Acessar cada sistema** (PCP, Logística, Obras)
2. **Notar os valores** de programado e realizado
3. **Retornar ao War Room**
4. **Atualizar os valores** para cada frente
5. **Clicar em "Salvar semana"**

### Fluxo Automático (Futuro)

Para automatizar a sincronização:

```typescript
// Exemplo de integração futura
import { syncFromSector } from '@/lib/integrations'

const syncPCP = async (week: string) => {
  const data = await syncFromSector('pcp', week)
  await saveMetricsForWeek(data)
}
```

---

## 🔐 Permissões

Cada setor tem suas próprias permissões no Supabase:

| Banco | Acesso | Tabelas |
|-------|--------|---------|
| PCP (yvinq) | Restrito ao setor | pcp_* |
| Logística (ykyeg) | Restrito ao setor | logistics_* |
| Obras (gvhzs) | Restrito ao setor | obras_* |
| War Room (fbexo) | Público | weekly_metrics |

---

## 📊 Estrutura de Dados Compartilhada

```typescript
interface WeekMetric {
  setor: 'pcp' | 'logistica' | 'obras'
  frente: string                    // Nome da frente/atividade
  programados: number               // Meta programada
  realizados: number                // O que foi realizado
  programados_data_inicio: Date    // Data de início programada
  programados_data_fim: Date       // Data de fim programada
}
```

---

## 🚀 Checklist de Integração

- [ ] Verificar se todos os 3 dashboards dos setores estão online
- [ ] Confirmar credenciais Supabase dos 3 setores
- [ ] Executar schema.sql no War Room Supabase
- [ ] Testar salvamento de dados na semana atual
- [ ] Testar navegação entre semanas
- [ ] Testar links para dashboards dos setores
- [ ] Configurar alertas para baixo desempenho (opcional)

---

## 📱 APIs dos Setores (Futuro)

Se os setores disponibilizarem APIs REST, podemos automatizar:

```bash
# Exemplo de endpoint esperado
GET /api/metrics/pcp?week=2026-04-13
GET /api/metrics/logistica?week=2026-04-13
GET /api/metrics/obras?week=2026-04-13
```

---

## 📞 Contato para Integração

Para cada setor, mantenha contato:
- **PCP:** Responsável pelo sistema de planejamento
- **Logística:** Responsável pela frota
- **Obras:** Responsável por RDO

Cada um pode fornecer:
- Credenciais Supabase
- Estrutura exata de dados
- Webhooks para automação
- Documentação da API

---

## ⚠️ Troubleshooting

### Dados não aparecem
1. Verifique se o setor está atualizando seu sistema
2. Confirme permissões Supabase
3. Verifique RLS policies

### Discrepâncias entre sistemas
1. Confirme se a semana é a mesma (seg-dom)
2. Verifique time zones
3. Sincronize manualmente os dados

### Histórico não aparece
1. Confirme se há dados salvos para semanas anteriores
2. Verifique se a navegação de semanas está funcionando
3. Limpe cache do navegador
