'use client'

import React from 'react'
import { useDashboardStore } from '@/lib/store'

export function SectorCard({
  titulo,
  programado,
  realizado,
  percentual,
  cor,
  url,
}: {
  titulo: string
  programado: number
  realizado: number
  percentual: number
  cor: string
  url: string
}) {
  const handleClick = () => {
    window.open(url, '_blank')
  }

  const getStatusColor = (pct: number) => {
    if (pct >= 90) return 'text-green-400'
    if (pct >= 75) return 'text-yellow-400'
    return 'text-red-400'
  }

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer group relative overflow-hidden rounded-xl bg-slate-800 p-6 shadow-lg transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
    >
      {/* Background gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${cor} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
      ></div>

      {/* Content */}
      <div className="relative z-10">
        <h3 className="text-2xl font-bold text-white mb-4">{titulo}</h3>

        {/* Stats Grid */}
        <div className="space-y-3 mb-6">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Programado</span>
            <span className="text-white font-semibold">{programado}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Realizado</span>
            <span className="text-white font-semibold">{realizado}</span>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${cor} transition-all duration-500`}
                style={{ width: `${Math.min(percentual, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Percentage */}
        <div className="text-center">
          <div className={`text-4xl font-bold ${getStatusColor(percentual)}`}>
            {percentual}%
          </div>
          <p className="text-slate-400 text-sm mt-1">da meta atingida</p>
        </div>

        {/* Arrow icon */}
        <div className="absolute top-4 right-4 text-slate-600 group-hover:text-white transition-colors duration-300">
          <svg
            className="w-6 h-6 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 7l5 5m0 0l-5 5m5-5H6"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
