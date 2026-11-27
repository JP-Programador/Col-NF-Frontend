import { Bell, CalendarDays, ChevronDown, KeyRound, LogOut, Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { PERIOD_OPTIONS, usePeriod } from "../../contexts/PeriodContext";
import useOpenAlertsCount from "../../hooks/useOpenAlertsCount";
import ChangePasswordModal from "./ChangePasswordModal";

function displayName(user, profile) {
  if (profile?.full_name) return profile.full_name;
  const local = (user?.email || "").split("@")[0];
  return local
    .split(/[._\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function initialsFrom(name) {
  const parts = (name || "?").split(" ").filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] || "?").slice(0, 2);
  return letters.toUpperCase();
}

export default function Topbar({ onMenuClick }) {
  const { user, profile, signOut } = useAuth();
  const { period, setPeriod } = usePeriod();
  const location = useLocation();
  const alertsCount = useOpenAlertsCount();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const name = displayName(user, profile);
  const isDashboard = location.pathname === "/dashboard";

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 bg-white/80 px-4 py-4 sm:px-8 sm:py-5">
      {/* Elementos graficos diagonais (vermelho / azul / marinho) do canto direito */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[48%] overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(100deg, transparent 0 8%, #C8102E 8% 17%, #005EB8 17% 38%, #102B50 38% 100%)",
            clipPath: "polygon(30% 0, 100% 0, 100% 100%, 0 100%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background: "linear-gradient(100deg, transparent 0 45%, rgba(255,255,255,.35) 45% 46%, transparent 46% 100%)",
          }}
        />
      </div>

      <div className="relative flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-colgate-graphite lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold tracking-tight text-colgate-graphite sm:text-2xl">
            Central de Inteligência de Notas Fiscais
          </h1>
          <p className="hidden truncate text-sm text-gray-500 sm:block">
            Visão estratégica dos seus gastos com fornecedores
          </p>
        </div>
      </div>

      <div className="relative flex shrink-0 items-center gap-2 sm:gap-3">
        {isDashboard && (
          <label className="hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-colgate-graphite shadow-card md:flex">
            <CalendarDays size={16} className="text-colgate-blue" />
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="cursor-pointer bg-transparent pr-1 outline-none"
              aria-label="Período"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              {period === "custom" && <option value="custom">Personalizado</option>}
            </select>
          </label>
        )}

        <Link
          to="/alertas"
          className="relative rounded-full p-2 text-white/90 transition-colors hover:bg-white/10"
          aria-label={`Alertas pendentes: ${alertsCount}`}
          title="Alertas"
        >
          <Bell size={20} />
          {alertsCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-colgate-red px-1 text-[10px] font-bold text-white ring-2 ring-colgate-navy">
              {alertsCount > 99 ? "99+" : alertsCount}
            </span>
          )}
        </Link>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-2.5 text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-colgate-blue text-xs font-bold">
              {initialsFrom(name)}
            </span>
            <span className="hidden max-w-[140px] truncate text-sm font-semibold md:inline">{name}</span>
            <ChevronDown size={14} />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-card-hover"
            >
              <p className="truncate px-4 py-2 text-xs text-gray-500">{user?.email}</p>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setShowChangePassword(true);
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-sm font-medium text-colgate-graphite hover:bg-gray-50"
              >
                <KeyRound size={15} /> Trocar Senha
              </button>
              <button
                role="menuitem"
                onClick={signOut}
                className="flex w-full items-center gap-2 px-4 py-2 text-sm font-medium text-colgate-red hover:bg-gray-50"
              >
                <LogOut size={15} /> Sair
              </button>
            </div>
          )}
        </div>
      </div>

      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
    </header>
  );
}
