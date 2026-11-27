// Cabecalho padrao das telas internas: icone em destaque, titulo, subtitulo e
// area opcional de acoes - mesma linguagem visual dos cartoes do Dashboard.
export default function PageHeader({ icon: Icon, title, subtitle, actions, accent = "red" }) {
  const accentClass = {
    red: "bg-colgate-red text-white shadow-colgate-red/30",
    blue: "bg-colgate-blue text-white shadow-colgate-blue/30",
    navy: "bg-colgate-navy text-white shadow-colgate-navy/30",
  }[accent];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg ${accentClass}`}>
            <Icon size={24} />
          </div>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-xl font-extrabold tracking-tight text-colgate-graphite">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
