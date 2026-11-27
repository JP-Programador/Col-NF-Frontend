import { CheckCircle2, Loader2, XCircle } from "lucide-react";

const KIND_LABELS = {
  cota: "Cota/limite de uso",
  configuracao: "Configuracao (chave ou modelo)",
  indisponivel: "Indisponivel no momento",
};

function StatusPill({ ok, labelOk, labelFail }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-colgate-red"
      }`}
    >
      <Icon size={13} /> {ok ? labelOk : labelFail}
    </span>
  );
}

function summaryMessage(result) {
  if (!result.groq_api_key_configured && !result.openrouter_api_key_configured) {
    return "Nenhuma chave de IA configurada no servidor (GROQ_API_KEY / OPENROUTER_API_KEY).";
  }
  if (!result.ia_disponivel) {
    return "Nenhum provedor respondeu agora. Notas que dependem da IA ficam em 'aguardando IA' e sao tentadas de novo automaticamente.";
  }
  if (!result.groq_ok && result.openrouter_ok) {
    return "A Groq nao respondeu, mas o OpenRouter esta assumindo como fallback. O processamento segue funcionando.";
  }
  if (result.groq_ok && !result.openrouter_ok) {
    return "A Groq esta ok. O fallback do OpenRouter nao respondeu (verifique OPENROUTER_API_KEY).";
  }
  return "Groq e OpenRouter responderam normalmente.";
}

/**
 * Resultado do diagnostico GET /admin/ai-health. Recebe `state`:
 * { loading, error, result }.
 */
export default function AiHealthPanel({ state }) {
  const { loading, error, result } = state;

  if (loading) {
    return (
      <div className="card flex items-center gap-3 text-sm text-gray-500">
        <Loader2 size={18} className="animate-spin text-colgate-blue" />
        Testando os provedores de IA... pode levar ate 30 segundos.
      </div>
    );
  }

  if (error) {
    return <div className="card text-sm text-colgate-red">{error}</div>;
  }

  if (!result) return null;

  const queue = result.fila_aguardando_ia || {};

  return (
    <div className="card space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-colgate-graphite">Diagnostico da IA</h3>
          <p className="text-xs text-gray-500">{summaryMessage(result)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill ok={result.groq_ok} labelOk="Groq ok" labelFail="Groq fora" />
          <StatusPill ok={result.openrouter_ok} labelOk="OpenRouter ok" labelFail="OpenRouter fora" />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase text-gray-400">
              <th className="px-3 py-2">Provedor / modelo</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Latencia</th>
              <th className="px-3 py-2">Detalhe</th>
            </tr>
          </thead>
          <tbody>
            {result.providers?.length ? (
              result.providers.map((provider) => (
                <tr key={provider.provider} className="border-b border-gray-50">
                  <td className="px-3 py-2 font-medium text-colgate-graphite">{provider.provider}</td>
                  <td className="px-3 py-2">
                    <StatusPill ok={provider.ok} labelOk="Respondeu" labelFail={KIND_LABELS[provider.error_kind] || "Falhou"} />
                  </td>
                  <td className="px-3 py-2 text-right text-gray-500">{(provider.latency_ms / 1000).toFixed(1)}s</td>
                  <td className="max-w-xs truncate px-3 py-2 text-xs text-gray-500" title={provider.error || ""}>
                    {provider.error || "-"}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-gray-400">
                  Nenhum provedor configurado para testar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500">
        Fila aguardando IA: <strong>{queue.notas ?? "-"}</strong> nota(s) e <strong>{queue.uploads ?? "-"}</strong> upload(s).
      </p>
    </div>
  );
}
