'use client'

import React from 'react'
import { useDashboardStore } from '@/lib/store'

export function WeekNavigation() {
  const { semanaAtual, mesAtual, setSemana } = useDashboardStore()

  const proximaSemana = () => {
    setSemana(Math.min(semanaAtual + 1, 5))
  }

  const semanaAnterior = () => {
    setSemana(Math.max(semanaAtual - 1, 1))
  }

  return (
    <div className="flex items-center justify-center gap-4 bg-slate-800 rounded-lg p-4 w-fit mx-auto">
      <button
        onClick={semanaAnterior}
        disabled={semanaAtual === 1}
        className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
      >
        <svg
          className="w-5 h-5 text-white"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      <div className="text-white font-semibold min-w-32 text-center">
        Semana {semanaAtual}
      </div>

      <button
        onClick={proximaSemana}
        disabled={semanaAtual === 5}
        className="p-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
      >
        <svg
          className="w-5 h-5 text-white"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  )
}
