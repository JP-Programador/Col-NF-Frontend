import { AlertCircle, Calendar, CalendarClock, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import PageHeader from "../components/common/PageHeader";
import KpiCard from "../components/dashboard/KpiCard";
import { api } from "../services/api";
import { formatCurrency, formatDate } from "../utils/format";

const WINDOWS = [
  { key: "vencidas", label: "Vencidas", accent: "red", icon: AlertCircle, color: "#C8102E" },
  { key: "hoje", label: "Hoje", accent: "graphite", icon: Clock, color: "#14233F" },
  { key: "7_dias", label: "Proximos 7 dias", accent: "amber", icon: Calendar, color: "#F59E0B" },
  { key: "15_dias", label: "Proximos 15 dias", accent: "blue", icon: Calendar, color: "#005EB8" },
  { key: "30_dias", label: "Proximos 30 dias", accent: "graphite", icon: Calendar, color: "#9CA3AF" },
];

const sumValues = (invoices) => (invoices || []).reduce((sum, invoice) => sum + (Number(invoice.total_value) || 0), 0);

export default function Vencimentos() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/invoices/due/summary").then(({ data }) => setData(data));
  }, []);

  if (!data) {
    return <p className="text-sm text-gray-400">Carregando vencimentos...</p>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarClock}
        title="Vencimentos"
        subtitle="Notas fiscais em aberto agrupadas por janela de vencimento."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {WINDOWS.map(({ key, label, accent, icon }) => (
          <KpiCard
            key={key}
            variant="tinted"
            label={label}
            value={data[key]?.length || 0}
            suffix={formatCurrency(sumValues(data[key]))}
            icon={icon}
            accent={accent}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {WINDOWS.map(({ key, label, color }) => (
          <div key={key} className="card">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                <h3 className="text-base font-bold text-colgate-graphite">{label}</h3>
              </div>
              <span className="text-xs font-semibold text-gray-500">
                {data[key]?.length || 0} notas &middot; {formatCurrency(sumValues(data[key]))}
              </span>
            </div>

            {data[key]?.length ? (
              <div className="space-y-2">
                {data[key].map((invoice) => (
                  <Link
                    key={invoice.id}
                    to={`/notas/${invoice.id}`}
                    className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2.5 text-sm transition-colors hover:bg-gray-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-colgate-graphite">{invoice.supplier_name || "Fornecedor nao identificado"}</p>
                      <p className="text-xs text-gray-500">
                        #{invoice.number} &middot; vence em {formatDate(invoice.due_date)}
                      </p>
                    </div>
                    <span className="ml-4 shrink-0 font-semibold text-colgate-graphite">
                      {formatCurrency(invoice.total_value)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-gray-400">Nenhuma nota nesta janela.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
