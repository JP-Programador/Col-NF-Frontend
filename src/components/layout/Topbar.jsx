import { KeyRound, LogOut, Menu } from "lucide-react";
import { useState } from "react";

import { useAuth } from "../../contexts/AuthContext";
import ChangePasswordModal from "./ChangePasswordModal";

function initialsFrom(email) {
  const name = (email || "?").split("@")[0];
  const parts = name.split(/[._\-\s]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return letters.toUpperCase();
}

export default function Topbar({ onMenuClick }) {
  const { user, signOut } = useAuth();
  const [showChangePassword, setShowChangePassword] = useState(false);

  return (
    <header className="relative flex items-center justify-between gap-3 overflow-hidden bg-white px-4 py-4 sm:px-8 sm:py-5">
      {/* Faixa diagonal vermelha/azul do canto direito */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-3/5 sm:w-1/2 lg:w-[42%]"
        style={{
          background:
            "linear-gradient(100deg, #C8102E 0 14%, #005EB8 14% 34%, #0B2250 34% 100%)",
          clipPath: "polygon(22% 0, 100% 0, 100% 100%, 0 100%)",
        }}
      />

      <div className="relative flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-50 hover:text-colgate-graphite lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold text-colgate-graphite sm:text-2xl">
            Central de Inteligência de Notas Fiscais
          </h1>
          <p className="hidden truncate text-sm text-gray-500 sm:block">
            Visão estratégica dos seus gastos com fornecedores
          </p>
        </div>
      </div>

      <div className="relative flex shrink-0 items-center gap-1 sm:gap-3">
        <div className="flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1 pr-3 text-white ring-1 ring-white/20 backdrop-blur">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-colgate-blue text-xs font-bold text-white">
            {initialsFrom(user?.email)}
          </span>
          <span className="hidden max-w-[150px] truncate text-sm font-semibold md:inline">{user?.email}</span>
        </div>
        <button
          onClick={() => setShowChangePassword(true)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 sm:px-3"
          aria-label="Trocar Senha"
        >
          <KeyRound size={16} />
          <span className="hidden xl:inline">Trocar Senha</span>
        </button>
        <button
          onClick={signOut}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 sm:px-3"
          aria-label="Sair"
        >
          <LogOut size={16} />
          <span className="hidden xl:inline">Sair</span>
        </button>
      </div>

      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
    </header>
  );
}
