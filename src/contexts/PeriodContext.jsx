import { createContext, useContext, useState } from "react";

// Filtro de periodo do cabecalho: apenas atalhos que preenchem os filtros
// de data (date_from/date_to) ja existentes no Dashboard - nenhum filtro novo
// no backend. "all" = sem filtro de data (comportamento original).
export const PERIOD_OPTIONS = [
  { value: "all", label: "Todo o período" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "3m", label: "Últimos 3 meses" },
  { value: "6m", label: "Últimos 6 meses" },
  { value: "12m", label: "Últimos 12 meses" },
  { value: "year", label: "Este ano" },
];

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function periodDates(period) {
  const today = new Date();
  const to = toIsoDate(today);

  switch (period) {
    case "30d": {
      const from = new Date(today);
      from.setDate(from.getDate() - 30);
      return { date_from: toIsoDate(from), date_to: to };
    }
    case "3m":
    case "6m":
    case "12m": {
      const months = Number(period.replace("m", ""));
      const from = new Date(today.getFullYear(), today.getMonth() - months, today.getDate());
      return { date_from: toIsoDate(from), date_to: to };
    }
    case "year":
      return { date_from: `${today.getFullYear()}-01-01`, date_to: to };
    default:
      return { date_from: "", date_to: "" };
  }
}

const PeriodContext = createContext(null);

export function PeriodProvider({ children }) {
  // "custom" = datas digitadas manualmente nos filtros do Dashboard.
  const [period, setPeriod] = useState("all");
  return <PeriodContext.Provider value={{ period, setPeriod }}>{children}</PeriodContext.Provider>;
}

export function usePeriod() {
  const context = useContext(PeriodContext);
  if (!context) throw new Error("usePeriod deve ser usado dentro de um PeriodProvider");
  return context;
}
