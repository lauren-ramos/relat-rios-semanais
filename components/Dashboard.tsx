'use client'

import React, { useState, useEffect } from 'react'
import { SectorCard } from './SectorCard'
import { WeekNavigation } from './WeekNavigation'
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
        <WeekNavigation />

        {/* Grid de Setores */}
        {carregando ? (
          <div className="flex justify-center items-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {dados && (
              <>
                <SectorCard
                  titulo="PCP"
                  programado={dados.pcp.programado}
                  realizado={dados.pcp.realizado}
                  percentual={dados.pcp.percentual}
                  cor="from-blue-500 to-blue-600"
                  url="https://programacao-de-fabrica.vercel.app/"
                />
                <SectorCard
                  titulo="Logística"
                  programado={dados.logistica.programado}
                  realizado={dados.logistica.realizado}
                  percentual={dados.logistica.percentual}
                  cor="from-green-500 to-green-600"
                  url="https://frota-web-2.vercel.app/dashboard"
                />
                <SectorCard
                  titulo="RDO"
                  programado={dados.obras.programado}
                  realizado={dados.obras.realizado}
                  percentual={dados.obras.percentual}
                  cor="from-orange-500 to-orange-600"
                  url="https://rdo-five.vercel.app/dashboard"
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
