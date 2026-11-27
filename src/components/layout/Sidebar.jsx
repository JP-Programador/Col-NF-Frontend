import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../services/api";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/upload", label: "Upload de Notas", icon: Upload },
  { to: "/notas", label: "Lista de Notas", icon: ListChecks },
  { to: "/vencimentos", label: "Vencimentos", icon: CalendarClock },
  { to: "/alertas", label: "Alertas", icon: AlertTriangle, badge: true },
  { to: "/administracao", label: "Administração", icon: Settings },
];

const ADMIN_NAV_ITEMS = [
  { to: "/cobertura-ia", label: "Cobertura de IA", icon: BarChart3 },
  { to: "/auditoria", label: "Auditoria", icon: ShieldCheck },
];

function useOpenAlertsCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/alerts", { params: { resolved: false } })
      .then(({ data }) => {
        if (!cancelled) setCount(Array.isArray(data) ? data.length : 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}

function SidebarContent({ onNavigate }) {
  const { isAdmin } = useAuth();
  const alertsCount = useOpenAlertsCount();
  const items = isAdmin ? [...NAV_ITEMS, ...ADMIN_NAV_ITEMS] : NAV_ITEMS;

  return (
    <>
      <div className="relative overflow-hidden rounded-br-[2.5rem] bg-gradient-to-br from-colgate-red to-colgate-red-dark px-6 py-7">
        <p className="text-3xl font-extrabold italic tracking-tight text-white">Colgate</p>
        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-widest text-white/80">Palmolive</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {items.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? "bg-colgate-red text-white shadow-lg shadow-colgate-red/30"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <Icon className="shrink-0" size={18} />
            <span className="flex-1">{label}</span>
            {badge && alertsCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-colgate-red px-1.5 text-[11px] font-bold text-white ring-2 ring-colgate-navy">
                {alertsCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-2xl bg-gradient-to-br from-colgate-blue to-colgate-navy-dark p-4 ring-1 ring-white/10">
        <p className="text-base font-bold leading-snug text-white">
          Mais controle.
          <br />
          Mais eficiência.
        </p>
      </div>

      <div className="px-5 pb-4">
        <p className="text-xs font-semibold text-white">Colgate-Palmolive</p>
        <p className="text-[11px] text-white/60">Central de Inteligência de Notas Fiscais v1.0</p>
      </div>
    </>
  );
}

const ASIDE_BASE = "flex-col bg-gradient-to-b from-colgate-navy to-colgate-navy-dark";

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <>
      <aside className={`hidden w-52 shrink-0 lg:flex xl:w-56 ${ASIDE_BASE}`}>
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
          <aside className={`relative flex h-full w-72 max-w-[80vw] shadow-xl ${ASIDE_BASE}`}>
            <button
              onClick={onClose}
              className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Fechar menu"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
