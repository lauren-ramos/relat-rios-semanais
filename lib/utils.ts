export const getWeekNumber = (date: Date = new Date()): number => {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}

export const getWeekDates = (semana: number, mes: number, ano: number) => {
  const hoje = new Date(ano, mes - 1, 1)
  const semanaAtual = getWeekNumber(hoje)
  const diff = semana - semanaAtual
  
  const startDate = new Date(ano, mes - 1, 1 + diff * 7)
  const endDate = new Date(startDate)
  endDate.setDate(endDate.getDate() + 6)
  
  return { startDate, endDate }
}

export const formatDate = (date: Date): string => {
  return date.toLocaleDateString('pt-BR', { 
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

export const getMonthName = (mes: number): string => {
  const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ]
  return meses[mes - 1]
}
