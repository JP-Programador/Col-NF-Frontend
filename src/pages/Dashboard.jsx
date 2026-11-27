import {
  AlertCircle,
  BarChart3,
  Building2,
  Calendar,
  FileText,
  FolderOpen,
  PieChart as PieChartIcon,
  Receipt,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { periodDates, usePeriod } from "../contexts/PeriodContext";
import ChartCard from "../components/dashboard/ChartCard";
import DashboardFilters, { EMPTY_FILTERS } from "../components/dashboard/DashboardFilters";
import KpiCard from "../components/dashboard/KpiCard";
import { api } from "../services/api";
import { formatCompactCurrency, formatCurrency, formatPercent } from "../utils/format";

const CHART_COLORS = ["#C8102E", "#005EB8", "#F59E0B", "#6B7280", "#10B981", "#8B5CF6", "#EC4899", "#0EA5E9"];
const PAYMENT_STATUS_COLORS = { Aberta: "#005EB8", Paga: "#10B981", Vencida: "#C8102E" };

function DonutWithLegend({ data, nameKey, valueKey, colors = CHART_COLORS, colorFor, centerLabel, height = "h-48" }) {
  const rows = data || [];
  const total = rows.reduce((sum, row) => sum + (Number(row[valueKey]) || 0), 0);
  const colorOf = (row, index) => (colorFor && colorFor(row)) || colors[index % colors.length];

  if (!rows.length) return <p className="py-10 text-center text-sm text-gray-400">Sem dados no periodo.</p>;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className={`relative w-full shrink-0 sm:w-48 ${height}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey={valueKey} nameKey={nameKey} innerRadius="62%" outerRadius="100%" paddingAngle={1}>
              {rows.map((row, index) => (
                <Cell key={index} fill={colorOf(row, index)} stroke="none" />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCurrency(value)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-sm font-extrabold text-colgate-graphite">{formatCompactCurrency(total)}</span>
          <span className="text-[11px] text-gray-500">{centerLabel}</span>
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-2 self-stretch">
        {rows.slice(0, 6).map((row, index) => (
          <li key={row[nameKey]} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorOf(row, index) }} />
            <span className="min-w-0 flex-1 truncate text-gray-700" title={row[nameKey]}>
              {row[nameKey]}
            </span>
            <span className="font-semibold text-colgate-graphite">{formatPercent(row[valueKey], total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopSuppliers({ suppliers }) {
  const rows = suppliers || [];
  const max = Math.max(...rows.map((row) => row.valor), 1);

  if (!rows.length) return <p className="py-10 text-center text-sm text-gray-400">Sem dados no periodo.</p>;

  return (
    <ol className="space-y-2.5">
      {rows.map((row, index) => (
        <li key={row.fornecedor}>
          <div className="flex items-center gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-xs font-bold text-amber-600">
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium text-gray-700" title={row.fornecedor}>
              {row.fornecedor}
            </span>
            <span className="shrink-0 font-semibold text-colgate-graphite">{formatCurrency(row.valor)}</span>
          </div>
          <div className="ml-9 mt-1 h-1 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-colgate-blue" style={{ width: `${(row.valor / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

const DUE_WINDOWS = [
  { key: "hoje", label: "Hoje", color: "#C8102E" },
  { key: "7_dias", label: "Em 7 dias", color: "#F59E0B" },
  { key: "15_dias", label: "Em 15 dias", color: "#005EB8" },
  { key: "30_dias", label: "Em 30 dias", color: "#9CA3AF" },
];

function DueControl({ due }) {
  if (!due) return <p className="py-10 text-center text-sm text-gray-400">Carregando vencimentos...</p>;

  return (
    <ul className="divide-y divide-gray-100">
      {DUE_WINDOWS.map(({ key, label, color }) => {
        const invoices = due[key] || [];
        const total = invoices.reduce((sum, invoice) => sum + (Number(invoice.total_value) || 0), 0);
        return (
          <li key={key} className="flex items-center gap-3 py-3 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
            <span className="w-24 shrink-0 font-semibold text-colgate-graphite">{label}</span>
            <span className="flex-1 text-gray-500">
              {invoices.length} {invoices.length === 1 ? "nota" : "notas"}
            </span>
            <span className="shrink-0 font-semibold text-colgate-graphite">{formatCurrency(total)}</span>
          </li>
        );
      })}
    </ul>
  );
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #EAF0F8",
  boxShadow: "0 8px 24px -8px rgba(16,43,80,0.25)",
  fontSize: 12,
  padding: "8px 12px",
};

// Variacao % entre o ultimo e o penultimo ponto da serie - so existe com 2+
// pontos e base anterior positiva (nada de numero inventado).
function lastDeltaPercent(series) {
  if (!series || series.length < 2) return undefined;
  const last = series[series.length - 1].v;
  const previous = series[series.length - 2].v;
  if (!previous) return undefined;
  return ((last - previous) / previous) * 100;
}

export default function Dashboard() {
  const { period, setPeriod } = usePeriod();
  const [due, setDue] = useState(null);
  const [filters, setFilters] = useState(() => ({
    ...EMPTY_FILTERS,
    ...periodDates(period === "custom" ? "all" : period),
  }));

  // Atalho de periodo do cabecalho -> preenche os filtros de data existentes.
  useEffect(() => {
    if (period === "custom") return;
    setFilters((current) => ({ ...current, ...periodDates(period) }));
  }, [period]);

  // "custom" so faz sentido enquanto o Dashboard esta aberto com datas manuais.
  useEffect(() => {
    if (period === "custom" && !filters.date_from && !filters.date_to) setPeriod("all");
  }, [period, filters.date_from, filters.date_to, setPeriod]);

  const handleFiltersChange = (next) => {
    const datesChanged = next.date_from !== filters.date_from || next.date_to !== filters.date_to;
    if (datesChanged) {
      const matchesPeriod = Object.entries(periodDates(period)).every(([key, value]) => next[key] === value);
      if (!matchesPeriod) setPeriod(next.date_from || next.date_to ? "custom" : "all");
    }
    setFilters(next);
  };
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [catalogs, setCatalogs] = useState({ categories: [], costCenters: [], suppliers: [] });

  useEffect(() => {
    Promise.all([api.get("/categories"), api.get("/cost-centers"), api.get("/suppliers")]).then(
      ([categories, costCenters, suppliers]) => {
        setCatalogs({ categories: categories.data, costCenters: costCenters.data, suppliers: suppliers.data });
      }
    );
  }, []);

  useEffect(() => {
    api
      .get("/invoices/due/summary")
      .then(({ data }) => setDue(data))
      .catch(() => setDue({}));
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading(true);
      const params = { ...filters };
      Object.keys(params).forEach((key) => !params[key] && delete params[key]);

      api
        .get("/dashboard/overview", { params })
        .then(({ data }) => setOverview(data))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [filters]);

  const summary = overview?.summary;
  const monthly = overview?.monthly || [];
  const monthlyCount = overview?.monthly_count || [];
  const suppliers = overview?.suppliers;
  const categories = overview?.categories;
  const serviceVsProduct = overview?.service_vs_product;
  const costCenters = overview?.cost_centers;
  const paymentStatus = overview?.payment_status;

  const totalNotas = summary?.quantidade_notas || 0;
  const lastMonthly = monthly[monthly.length - 1];

  // Series reais por mes (ultimos 12) para o grafico decorativo e a variacao.
  const valueSeries = monthly.slice(-12).map((row) => ({ v: row.valor }));
  const countSeries = monthlyCount.slice(-12).map((row) => ({ v: row.quantidade }));
  const countByMonth = Object.fromEntries(monthlyCount.map((row) => [row.mes, row.quantidade]));
  const ticketSeries = monthly
    .slice(-12)
    .filter((row) => countByMonth[row.mes])
    .map((row) => ({ v: row.valor / countByMonth[row.mes] }));

  return (
    <div className="space-y-5">
      <DashboardFilters
        filters={filters}
        onChange={handleFiltersChange}
        categories={catalogs.categories}
        costCenters={catalogs.costCenters}
        suppliers={catalogs.suppliers}
      />

      {loading && !overview ? (
        <p className="text-sm text-gray-400">Carregando indicadores...</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              variant="primary"
              label="Total Gasto"
              value={formatCurrency(summary?.total_gasto)}
              icon={Wallet}
              accent="red"
              delta={lastDeltaPercent(valueSeries)}
              spark={valueSeries}
            />
            <KpiCard
              variant="primary"
              label="Notas Processadas"
              value={totalNotas}
              icon={FileText}
              accent="blue"
              delta={lastDeltaPercent(countSeries)}
              spark={countSeries}
            />
            <KpiCard
              variant="primary"
              label="Ticket Médio"
              value={formatCurrency(summary?.ticket_medio)}
              icon={Building2}
              accent="graphite"
              delta={lastDeltaPercent(ticketSeries)}
              spark={ticketSeries}
            />
            <KpiCard variant="primary" label="Fornecedores Ativos" value={summary?.fornecedores_ativos ?? 0} icon={Users} accent="blue" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <KpiCard
              variant="tinted"
              label="NFS-e"
              value={summary?.quantidade_nfse ?? 0}
              suffix={`${formatPercent(summary?.quantidade_nfse, totalNotas)} do total`}
              icon={Receipt}
              accent="blue"
            />
            <KpiCard
              variant="tinted"
              label="NF-e"
              value={summary?.quantidade_nfe ?? 0}
              suffix={`${formatPercent(summary?.quantidade_nfe, totalNotas)} do total`}
              icon={ShoppingBag}
              accent="red"
            />
            <KpiCard
              variant="tinted"
              label="Recibos"
              value={summary?.quantidade_recibo ?? 0}
              suffix={`${formatPercent(summary?.quantidade_recibo, totalNotas)} do total`}
              icon={ReceiptText}
              accent="graphite"
            />
            <KpiCard
              variant="tinted"
              label="Vence em 7 dias"
              value={summary?.vence_7_dias ?? 0}
              suffix={`${formatPercent(summary?.vence_7_dias, totalNotas)} do total`}
              icon={Calendar}
              accent="amber"
            />
            <KpiCard
              variant="tinted"
              label="Notas Vencidas"
              value={summary?.vencidas ?? 0}
              suffix={`${formatCurrency(summary?.valor_vencidas)} · ${formatPercent(summary?.vencidas, totalNotas)} do total`}
              icon={AlertCircle}
              accent="red"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard
              className="lg:col-span-2"
              icon={TrendingUp}
              title="Evolução Mensal de Gastos"
              subtitle="Valor total por mês de emissão"
              height="h-64 sm:h-72"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 24, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gastoFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C8102E" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#C8102E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="mes" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(v)} width={70} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCurrency(value)} />
                  <Area
                    type="monotone"
                    dataKey="valor"
                    stroke="#C8102E"
                    strokeWidth={2.5}
                    fill="url(#gastoFill)"
                    dot={{ r: 3, fill: "#fff", stroke: "#C8102E", strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
              {lastMonthly && (
                <span className="pointer-events-none absolute right-5 top-16 hidden rounded-lg bg-colgate-red px-2.5 py-1 text-xs font-bold text-white shadow sm:block">
                  {formatCompactCurrency(lastMonthly.valor)}
                </span>
              )}
            </ChartCard>

            <ChartCard icon={PieChartIcon} title="Gastos por Tipo de Documento" subtitle="Distribuição do valor total" height="h-auto">
              <DonutWithLegend data={serviceVsProduct} nameKey="tipo" valueKey="valor" centerLabel="Total" />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard icon={Trophy} title="Top 10 Fornecedores" subtitle="Por valor gasto no período" height="h-auto">
              <TopSuppliers suppliers={suppliers} />
            </ChartCard>

            <ChartCard icon={FolderOpen} title="Gastos por Categoria" subtitle="Por categoria de despesa" height="h-auto">
              <DonutWithLegend data={categories} nameKey="nome" valueKey="valor" centerLabel="Total" />
            </ChartCard>

            <ChartCard
              icon={Calendar}
              title="Controle de Vencimentos"
              subtitle="Próximos vencimentos"
              height="h-auto"
              action={
                <Link to="/vencimentos" className="shrink-0 text-xs font-semibold text-colgate-blue hover:underline">
                  Ver todos →
                </Link>
              }
            >
              <DueControl due={due} />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <ChartCard icon={PieChartIcon} title="Status de Pagamento" subtitle="Notas abertas, pagas e vencidas" height="h-auto">
              <DonutWithLegend
                data={paymentStatus}
                nameKey="status"
                valueKey="valor"
                colorFor={(row) => PAYMENT_STATUS_COLORS[row.status]}
                centerLabel="Total"
              />
            </ChartCard>
            <ChartCard icon={BarChart3} title="Quantidade de Notas por Mês" subtitle="Volume de notas processadas">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyCount}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="mes" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="quantidade" fill="#005EB8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard icon={Building2} title="Gastos por Centro de Custo" subtitle="Total gasto por centro de custo">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costCenters || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="nome" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => formatCompactCurrency(v)} width={70} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => formatCurrency(value)} />
                  <Bar dataKey="valor" fill="#1F2937" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
