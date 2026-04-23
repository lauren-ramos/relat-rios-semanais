export interface SectorData {
  id: string
  nome: string
  programado: number
  realizado: number
  percentual: number
  cor: string
  urlDashboard: string
}

export interface WeeklySummary {
  id: string
  semana: number
  mes: number
  ano: number
  pcp: SectorData
  logistica: SectorData
  obras: SectorData
  criadoEm: string
  atualizadoEm: string
}

export interface SectorDatapoint {
  setor: 'pcp' | 'logistica' | 'obras'
  programado: number
  realizado: number
  data: string
}
