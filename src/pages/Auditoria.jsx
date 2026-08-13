import { AlertCircle, ExternalLink, FileWarning, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import Badge from "../components/common/Badge";
import { api } from "../services/api";
import { showAlert } from "../utils/alerts";
import { formatDateTime, formatFileSize } from "../utils/format";

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "erro", label: "Erro" },
  { value: "duplicada", label: "Duplicada" },
  { value: "revisao", label: "Revisao" },
  { value: "aguardando_ia", label: "Aguardando IA" },
  { value: "sucesso", label: "Sucesso" },
  { value: "processando", label: "Processando" },
];

export default function Auditoria() {
  const [result, setResult] = useState({ items: [], total: 0 });
  const [status, setStatus] = useState("erro");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [openingId, setOpeningId] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get("/admin/uploads", { params: { status: status || undefined, page, page_size: 30 } })
      .then(({ data }) => setResult(data))
      .catch((err) => {
        if (err.response?.status === 403) setForbidden(true);
      })
      .finally(() => setLoading(false));
  }, [status, page]);

  const handleOpenPdf = async (uploadId) => {
    setOpeningId(uploadId);
    try {
      const { data } = await api.get(`/admin/uploads/${uploadId}/pdf-url`);
      window.open(data.pdf_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      showAlert.error(
        "PDF indisponivel",
        err.response?.data?.detail || "Nao foi possivel abrir o PDF original deste upload."
      );
    } finally {
      setOpeningId(null);
    }
  };

  const handleDeletePdf = async (item) => {
    const confirmed = await showAlert.confirm({
      title: "Excluir PDF?",
      text: `O PDF de "${item.file_name}" sera apagado do armazenamento pra liberar espaco. O registro do erro continua na lista, so o arquivo em si e' removido. Essa acao nao pode ser desfeita.`,
      confirmText: "Sim, excluir PDF",
      danger: true,
      onConfirm: () => api.delete(`/admin/uploads/${item.id}/pdf`),
    });

    if (!confirmed) return;

    setResult((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.id === item.id ? { ...row, has_pdf: false } : row)),
    }));
    showAlert.toast("PDF excluido com sucesso!", "success");
  };

  if (forbidden) {
    return (
      <div className="card py-12 text-center">
        <p className="text-sm font-semibold text-colgate-graphite">Acesso restrito</p>
        <p className="mt-1 text-sm text-gray-500">Essa tela e' visivel apenas para administradores.</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil((result.total || 0) / 30));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-colgate-graphite">Auditoria de Uploads</h2>
        <p className="text-sm text-gray-500">
          Quem enviou cada arquivo, o status do processamento, o motivo exato de erro e o PDF original - mesmo
          quando o processamento falhou.
        </p>
      </div>

      <div className="card">
        <label className="mb-1.5 block text-sm font-medium text-gray-700">Status</label>
        <select
          className="input-field max-w-xs"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase text-gray-400">
              <th className="px-4 py-3">Arquivo</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Erro / Motivo</th>
              <th className="px-4 py-3">Enviado em</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  Carregando...
                </td>
              </tr>
            ) : result.items?.length ? (
              result.items.map((item) => (
                <tr key={item.id} className="border-b border-gray-50 align-top hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="max-w-xs truncate font-medium text-colgate-graphite" title={item.file_name}>
                      {item.file_name}
                    </p>
                    <p className="text-xs text-gray-400">{formatFileSize(item.file_size)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-colgate-graphite">{item.uploader_name || "-"}</p>
                    <p className="text-xs text-gray-400">{item.uploader_email || ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={item.status}>{item.status}</Badge>
                  </td>
                  <td className="px-4 py-3 max-w-sm">
                    {item.error_message ? (
                      <span className="flex items-start gap-1.5 text-colgate-graphite">
                        <AlertCircle size={14} className="mt-0.5 shrink-0 text-colgate-red" />
                        {item.error_message}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{formatDateTime(item.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-end gap-1">
                      {item.has_pdf ? (
                        <button
                          onClick={() => handleOpenPdf(item.id)}
                          disabled={openingId === item.id}
                          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-colgate-blue transition-colors hover:bg-colgate-blue/10 disabled:opacity-50"
                        >
                          <ExternalLink size={14} /> {openingId === item.id ? "Abrindo..." : "Ver PDF"}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 text-xs text-gray-400">Sem PDF</span>
                      )}
                      {item.status === "erro" && item.has_pdf && (
                        <button
                          onClick={() => handleDeletePdf(item)}
                          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-colgate-red transition-colors hover:bg-colgate-red/10"
                        >
                          <Trash2 size={14} /> Excluir PDF
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                  <FileWarning className="mx-auto mb-2" size={28} />
                  Nenhum upload encontrado para esse filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button className="btn-secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </button>
          <span className="text-sm text-gray-500">
            Pagina {page} de {totalPages}
          </span>
          <button className="btn-secondary" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
            Proxima
          </button>
        </div>
      )}
    </div>
  );
}
