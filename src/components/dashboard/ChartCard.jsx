import { Maximize2, X } from "lucide-react";
import { useEffect, useState } from "react";

export default function ChartCard({ title, subtitle, children, height = "h-56 sm:h-64 md:h-72", icon: Icon, className = "", action }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expanded]);

  return (
    <div className={`card relative min-w-0 !rounded-2xl ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-colgate-red">
              <Icon size={18} />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-colgate-graphite">{title}</h3>
            {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
          </div>
        </div>
        {action || (
          <button
            onClick={() => setExpanded(true)}
            className="shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-colgate-graphite"
            aria-label={`Expandir ${title}`}
            title="Expandir grafico"
          >
            <Maximize2 size={16} />
          </button>
        )}
      </div>

      <div className={`w-full ${height}`}>{children}</div>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setExpanded(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl bg-white p-4 shadow-xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-colgate-graphite">{title}</h3>
                {subtitle && <p className="truncate text-xs text-gray-400">{subtitle}</p>}
              </div>
              <button
                onClick={() => setExpanded(false)}
                className="shrink-0 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-50 hover:text-colgate-graphite"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <div className="h-[60vh] max-h-[600px] w-full">{children}</div>
          </div>
        </div>
      )}
    </div>
  );
}
