import { create } from 'zustand'

interface DashboardStore {
  semanaAtual: number
  mesAtual: number
  anoAtual: number
  setSemana: (semana: number) => void
  setMes: (mes: number) => void
  setAno: (ano: number) => void
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  semanaAtual: Math.ceil((new Date().getDate()) / 7),
  mesAtual: new Date().getMonth() + 1,
  anoAtual: new Date().getFullYear(),
  setSemana: (semana) => set({ semanaAtual: semana }),
  setMes: (mes) => set({ mesAtual: mes }),
  setAno: (ano) => set({ anoAtual: ano }),
}))
