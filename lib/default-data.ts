import { SectorConfig, WeekMetric } from "@/types/dashboard";

export const sectorConfigs: SectorConfig[] = [
  {
    key: "pcp",
    title: "PCP",
    siteUrl: "https://programacao-de-fabrica.vercel.app/",
    frentes: ["Armação", "Concretagem Forma", "Concretagem Painel", "Concretagem Pista", "Acabamento"],
  },
  {
    key: "logistica",
    title: "Logistíca",
    siteUrl: "https://frota-web-2.vercel.app/dashboard",
    frentes: [ "Expedição", "Escoamento"], 
  },
  {
    key: "obras",
    title: "RDO",
    siteUrl: "https://rdo-five.vercel.app/dashboard",
    frentes: ["Montagem"],
  },
];

export const buildInitialMetrics = (): WeekMetric[] =>
  sectorConfigs.flatMap((sector) =>
    sector.frentes.map((frente) => ({
      setor: sector.key,
      frente,
      programados: 0,
      realizados: 0,
      programadosPecas: 0,
      realizadosPecas: 0,
    })),
  );
