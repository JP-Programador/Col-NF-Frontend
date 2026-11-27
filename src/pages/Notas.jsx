import { ArrowDown, ArrowUp, ArrowUpDown, Download, FileSpreadsheet, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Badge from "../components/common/Badge";
import InvoiceFilters from "../components/notas/InvoiceFilters";
import { api } from "../services/api";
import { showAlert } from "../utils/alerts";
import { formatCurrency, formatDate, formatInvoiceType } from "../utils/format";

const EMPTY_FILTERS = {
  search: "",
  invoice_type: "",
  payment_status: "",
  category_id: "",
  cost_center_id: "",
  branch_id: "",
  purchase_order: "",
  date_from: "",
  date_to: "",
};

export default function Notas() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ by: "created_at", dir: "desc" });
  const [loading, setLoading] = useState(true);
  const [catalogs, setCatalogs] = useState({ categories: [], costCenters: [], branches: [] });

  useEffect(() => {
    Promise.all([api.get("/categories"), api.get("/cost-centers"), api.get("/branches")]).then(
      ([categories, costCenters, branches]) => {
        setCatalogs({ categories: categories.data, costCenters: costCenters.data, branches: branches.data });
      }
    );
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading(true);
      const params = { ...filters, page, page_size: 20, sort_by: sort.by, sort_dir: sort.dir };
      Object.keys(params).forEach((key) => !params[key] && delete params[key]);

      api
        .get("/invoices", { params })
        .then(({ data }) => setResult(data))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [filters, page, sort]);

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleSort = (column) => {
    setSort((prev) =>
      prev.by === column ? { by: column, dir: prev.dir === "asc" ? "desc" : "asc" } : { by: column, dir: "asc" }
    );
    setPage(1);
  };

  const SortIcon = ({ column }) => {
    if (sort.by !== column) return <ArrowUpDown size={13} className="text-gray-300" />;
    return sort.dir === "asc" ? <ArrowUp size={13} className="text-colgate-blue" /> : <ArrowDown size={13} className="text-colgate-blue" />;
  };

  const SortableHeader = ({ column, children, align = "left" }) => (
    <th className="px-4 py-3">
      <button
        type="button"
        onClick={() => handleSort(column)}
        className={`flex items-center gap-1 font-semibold uppercase tracking-wide text-gray-400 hover:text-colgate-graphite ${
          align === "right" ? "ml-auto flex-row-reverse" : ""
        }`}
      >
        {children}
        <SortIcon column={column} />
      </button>
    </th>
  );

  const handleDelete = async (invoice) => {
    const label = `${formatInvoiceType(invoice.invoice_type)} #${invoice.number}`;

    const confirmed = await showAlert.confirm({
      title: "Excluir nota fiscal?",
      text: `Deseja excluir permanentemente a nota ${label}? Essa acao nao pode ser desfeita.`,
      confirmText: "Sim, excluir",
      danger: true,
      onConfirm: () => api.delete(`/invoices/${invoice.id}`),
    });

    if (!confirmed) return;

    setResult((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== invoice.id),
      total: Math.max(0, (prev.total || 1) - 1),
    }));

    showAlert.toast("Nota excluida com sucesso!", "success");
  };

  const handleExport = async (format) => {
    const closeLoading = showAlert.loading("Gerando arquivo...", "Isso pode levar alguns segundos.");
    try {
      // Exporta o que a tela esta filtrando/ordenando (sem paginacao: o
      // backend devolve todas as notas que casam com os filtros).
      const params = { ...filters, sort_by: sort.by, sort_dir: sort.dir };
      Object.keys(params).forEach((key) => !params[key] && delete params[key]);

      const response = await api.get(`/export/${format}`, { params, responseType: "blob" });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = format === "excel" ? "notas_fiscais.xlsx" : "notas_fiscais.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      closeLoading();
      showAlert.toast("Exportacao concluida!", "success");
    } catch (err) {
      closeLoading();
      showAlert.error("Erro ao exportar", err.response?.data?.detail || "Nao foi possivel gerar o arquivo.");
    }
  };

  const totalPages = Math.max(1, Math.ceil((result.total || 0) / 20));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-colgate-graphite">Lista de Notas</h2>
          <p className="text-sm text-gray-500">{result.total ?? 0} notas encontradas</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary flex-1 sm:flex-none" onClick={() => handleExport("csv")}>
            <Download size={16} /> CSV
          </button>
          <button className="btn-secondary flex-1 sm:flex-none" onClick={() => handleExport("excel")}>
            <FileSpreadsheet size={16} /> Excel
          </button>
        </div>
      </div>

      <InvoiceFilters
        filters={filters}
        onChange={handleFiltersChange}
        categories={catalogs.categories}
        costCenters={catalogs.costCenters}
        branches={catalogs.branches}
      />

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
              <SortableHeader column="invoice_type">Tipo</SortableHeader>
              <SortableHeader column="number">Numero</SortableHeader>
              <SortableHeader column="purchase_order">Pedido</SortableHeader>
              <SortableHeader column="supplier_name">Fornecedor</SortableHeader>
              <SortableHeader column="issue_date">Emissao</SortableHeader>
              <SortableHeader column="due_date">Vencimento</SortableHeader>
              <SortableHeader column="total_value" align="right">Valor</SortableHeader>
              <SortableHeader column="payment_status">Status</SortableHeader>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-400">Carregando...</td>
              </tr>
            ) : result.items?.length ? (
              result.items.map((invoice) => (
                <tr key={invoice.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="text-xs font-semibold text-gray-500">
                      {formatInvoiceType(invoice.invoice_type)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/notas/${invoice.id}`} className="font-medium text-colgate-blue hover:underline">
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{invoice.purchase_order || "-"}</td>
                  <td className="px-4 py-3 text-colgate-graphite">{invoice.supplier_name || "-"}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(invoice.issue_date)}</td>
                  <td className="px-4 py-3 text-gray-500">{formatDate(invoice.due_date)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-colgate-graphite">
                    {formatCurrency(invoice.total_value)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge status={invoice.payment_status}>{invoice.payment_status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(invoice)}
                      title="Excluir nota"
                      className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-colgate-red/10 hover:text-colgate-red"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-400">Nenhuma nota encontrada.</td>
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