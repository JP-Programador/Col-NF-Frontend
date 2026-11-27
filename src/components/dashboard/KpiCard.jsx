// variant "primary": cartao branco grande com icone solido (linha superior do dashboard).
// variant "tinted": cartao menor com fundo na cor do destaque (linha de tipos/vencimentos).
// Sem variant, mantem o visual original (usado em outras telas).
const SOLID = {
  red: "bg-colgate-red text-white",
  blue: "bg-colgate-blue text-white",
  graphite: "bg-colgate-graphite text-white",
  amber: "bg-amber-500 text-white",
};

const TINT = {
  red: "bg-red-50 border-red-100",
  blue: "bg-blue-50 border-blue-100",
  graphite: "bg-gray-50 border-gray-100",
  amber: "bg-amber-50 border-amber-100",
};

const TINT_TEXT = {
  red: "text-colgate-red",
  blue: "text-colgate-blue",
  graphite: "text-gray-500",
  amber: "text-amber-600",
};

const LEGACY = {
  red: "bg-colgate-red/10 text-colgate-red",
  blue: "bg-colgate-blue/10 text-colgate-blue",
  graphite: "bg-gray-100 text-colgate-graphite",
  amber: "bg-amber-50 text-amber-600",
};

export default function KpiCard({ label, value, icon: Icon, accent = "graphite", suffix, variant }) {
  const isLongText = typeof value === "string" && value.length > 14;
  const title = typeof value === "string" ? value : undefined;

  if (variant === "primary") {
    return (
      <div className="card flex items-center gap-4 !p-4">
        {Icon && (
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-md ${SOLID[accent]}`}>
            <Icon size={26} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p
            className={`break-words font-extrabold leading-tight text-colgate-graphite ${
              isLongText ? "text-lg" : "text-2xl"
            }`}
            title={title}
          >
            {value}
          </p>
          {suffix && <p className="mt-0.5 text-xs font-medium text-gray-400">{suffix}</p>}
        </div>
      </div>
    );
  }

  if (variant === "tinted") {
    return (
      <div className={`flex items-center gap-3 rounded-2xl border p-4 shadow-card ${TINT[accent]}`}>
        {Icon && (
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow ${SOLID[accent]}`}>
            <Icon size={22} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-700">{label}</p>
          <p className="text-2xl font-extrabold leading-tight text-colgate-graphite" title={title}>
            {value}
          </p>
          {suffix && <p className={`mt-0.5 text-xs font-medium ${TINT_TEXT[accent]}`}>{suffix}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="card flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
        <p
          className={`mt-2 break-words font-extrabold leading-tight text-colgate-graphite ${
            isLongText ? "text-base sm:text-lg" : "text-2xl"
          }`}
          title={title}
        >
          {value}
        </p>
        {suffix && <p className="mt-0.5 text-sm font-medium text-gray-400">{suffix}</p>}
      </div>
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${LEGACY[accent]}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
