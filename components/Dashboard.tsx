'use client'

import React, { useState, useEffect } from 'react'
import { SectorCard } from './sector-card'
import { WeekNavigator } from './week-navigator'
import { WeekRange } from '@/types/dashboard'
import { useDashboardStore } from '@/lib/store'
import { getMonthName } from '@/lib/utils'

type SectorSummary = {
  programado: number
  realizado: number
  percentual: number
}

type DashboardData = {
  pcp: SectorSummary
  logistica: SectorSummary
  obras: SectorSummary
}

export default function Dashboard() {
  const { semanaAtual, mesAtual, anoAtual, setSemana } = useDashboardStore()
  const [dados, setDados] = useState<DashboardData | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    carregarDados()
  }, [semanaAtual, mesAtual, anoAtual])

  const carregarDados = async () => {
    setCarregando(true)
    try {
      // Aqui você buscaria os dados do Supabase
      // const data = await fetchWeeklySummary(semanaAtual, mesAtual, anoAtual)
      // setDados(data)
      
      // Por enquanto, dados placeholder
      setDados({
        pcp: { programado: 100, realizado: 85, percentual: 85 },
        logistica: { programado: 50, realizado: 48, percentual: 96 },
        obras: { programado: 75, realizado: 60, percentual: 80 }
      })
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro)
    } finally {
      setCarregando(false)
    }
  }

  const weekRange: WeekRange = { start: new Date(), end: new Date() };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            War Room Semanal
          </h1>
          <p className="text-slate-400">
            Semana {semanaAtual} - {getMonthName(mesAtual)} {anoAtual}
          </p>
        </div>

        {/* Navegação de Semanas */}
        <WeekNavigator range={weekRange} onPrev={() => setSemana(Math.max(1, semanaAtual - 1))} onNext={() => setSemana(semanaAtual + 1)} />

        {/* Grid de Setores */}
        {carregando ? (
          <div className="flex justify-center items-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {dados && (() => {
              const pcpConfig = { key: 'pcp' as const, title: 'PCP', siteUrl: 'https://programacao-de-fabrica.vercel.app/', frentes: ['Geral'] };
              const logConfig = { key: 'logistica' as const, title: 'Logística', siteUrl: 'https://frota-web-2.vercel.app/dashboard', frentes: ['Geral'] };
              const obrasConfig = { key: 'obras' as const, title: 'RDO', siteUrl: 'https://rdo-five.vercel.app/dashboard', frentes: ['Geral'] };

              const rowsFor = (key: 'pcp' | 'logistica' | 'obras') => [
                {
                  setor: key,
                  frente: 'Geral',
                  programados: (dados as any)[key].programado,
                  realizados: (dados as any)[key].realizado,
                  programadosPecas: 0,
                  realizadosPecas: 0,
                },
              ];

              return (
                <>
                  <SectorCard config={pcpConfig} rows={rowsFor('pcp')} />
                  <SectorCard config={logConfig} rows={rowsFor('logistica')} />
                  <SectorCard config={obrasConfig} rows={rowsFor('obras')} />
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  )
}
