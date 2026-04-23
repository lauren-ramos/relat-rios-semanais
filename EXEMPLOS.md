# 📖 Exemplos e Snippets

## ✨ Exemplo: Adicionar Novo Setor

### 1. Atualizar `lib/default-data.ts`

```typescript
import { SectorConfig } from "@/types/dashboard";

export const sectorConfigs: SectorConfig[] = [
  {
    key: "pcp",
    title: "PCP",
    siteUrl: "https://web-programao-final.vercel.app/",
    frentes: ["Concretagem Formas/Pista/Painel", "Acabamento"],
  },
  {
    key: "logistica",
    title: "Logistica",
    siteUrl: "https://frota-web-2.vercel.app/dashboard",
    frentes: ["Manutenção", "Expedição", "Escoamento"],
  },
  {
    key: "obras",
    title: "Obras",
    siteUrl: "https://rdo-five.vercel.app/dashboard",
    frentes: ["Montagem"],
  },
  // ✨ NOVO SETOR
  {
    key: "meu_setor",
    title: "Meu Setor",
    siteUrl: "https://seu-url-aqui.com",
    frentes: ["Frente 1", "Frente 2", "Frente 3"],
  },
];

export const buildInitialMetrics = (): WeekMetric[] =>
  sectorConfigs.flatMap((sector) =>
    sector.frentes.map((frente) => ({
      setor: sector.key,
      frente,
      programados: 0,
      realizados: 0,
    })),
  );
```

### 2. Atualizar `types/dashboard.ts`

```typescript
// Adicione o novo setor ao tipo
export type SectorKey = "pcp" | "logistica" | "obras" | "meu_setor";
```

### 3. Pronto! 🎉

O novo setor aparecerá automaticamente no dashboard com um novo card.

---

## 📊 Exemplo: Ler Dados do Supabase

```typescript
import { supabaseClient } from "@/lib/supabase";
import { WeekMetric } from "@/types/dashboard";

export const getHistorico = async (setor: string, mes: number, ano: number) => {
  const { data, error } = await supabaseClient
    .schema("setores_semanais")
    .from("weekly_metrics")
    .select("*")
    .eq("setor", setor)
    .gte("month_label", `${ano}-${mes}`)
    .lt("month_label", `${ano}-${mes + 1}`)
    .order("week_start", { ascending: false });

  if (error) {
    console.error("Erro ao buscar histórico:", error);
    return [];
  }

  return data as WeekMetric[];
};
```

---

## 📈 Exemplo: Adicionar Gráfico

```typescript
'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

type ChartData = {
  week: string
  programado: number
  realizado: number
}

export function HistoricoChart({ data }: { data: ChartData[] }) {
  return (
    <LineChart width={800} height={400} data={data}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="week" />
      <YAxis />
      <Tooltip />
      <Line type="monotone" dataKey="programado" stroke="#8884d8" />
      <Line type="monotone" dataKey="realizado" stroke="#82ca9d" />
    </LineChart>
  )
}
```

---

## 🔔 Exemplo: Adicionar Notificação

```typescript
export const notifyLowPerformance = (setor: string, percentual: number) => {
  if (percentual < 70) {
    // Email
    fetch('/api/email', {
      method: 'POST',
      body: JSON.stringify({
        to: `gerente-${setor}@empresa.com`,
        subject: `⚠️ Alerta: ${setor} abaixo de 70%`,
        message: `Setor ${setor} com apenas ${percentual}% de execução`,
      }),
    })

    // Toast no UI
    console.warn(`⚠️ ${setor} abaixo de ${percentual}%`)
  }
}
```

---

## 🧪 Exemplo: Teste Unitário

```typescript
import { getPercent } from '@/lib/math'

describe('getPercent', () => {
  it('calcula percentual corretamente', () => {
    expect(getPercent(100, 85)).toBe(85)
    expect(getPercent(100, 50)).toBe(50)
    expect(getPercent(0, 0)).toBe(0)
  })

  it('evita divisão por zero', () => {
    expect(getPercent(0, 100)).toBe(0)
  })
})
```

---

## 🔐 Exemplo: Autenticação Futura

```typescript
import { createClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

export function useAuth() {
  const [user, setUser] = useState(null)

  useEffect(() => {
    supabaseClient.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })

    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(
      (_event, session) => setUser(session?.user ?? null)
    )

    return () => subscription?.unsubscribe()
  }, [])

  return user
}
```

---

## 📧 Exemplo: Exportar para Excel

```typescript
import ExcelJS from 'exceljs'

export const exportMetricsToExcel = async (metrics: WeekMetric[]) => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('War Room')

  worksheet.columns = [
    { header: 'Setor', key: 'setor' },
    { header: 'Frente', key: 'frente' },
    { header: 'Programado', key: 'programados' },
    { header: 'Realizado', key: 'realizados' },
  ]

  metrics.forEach(m => worksheet.addRow(m))

  await workbook.xlsx.writeFile('war-room-semana.xlsx')
}
```

---

## 🎨 Exemplo: Customizar Cores

```css
/* app/globals.css */
:root {
  --bg: #f4f2ea;
  --surface: #fffdf8;
  --card: #fbf8ee;
  --text: #1f2933;
  --muted: #6b7280;
  
  /* Cores por setor */
  --setor-pcp: #3b82f6;      /* Azul */
  --setor-logistica: #10b981; /* Verde */
  --setor-obras: #f97316;     /* Laranja */
  --setor-novo: #8b5cf6;      /* Roxo */
}
```

---

## 🚀 Exemplo: Deploy com Variáveis

```bash
# .env.production
NEXT_PUBLIC_SUPABASE_URL=https://fbexoaqiafcdtlaghyhf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=seu_chave_segura_aqui
NEXT_PUBLIC_SUPABASE_SCHEMA=setores_semanais

# Executar build com variáveis
NEXT_PUBLIC_SUPABASE_URL=... npm run build
```

---

Mais exemplos? Abra uma issue! 🙋
