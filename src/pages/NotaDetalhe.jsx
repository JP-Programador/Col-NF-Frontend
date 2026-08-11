import { AlertTriangle, ArrowLeft, FileText, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Badge from "../components/common/Badge";
import InvoiceEditModal from "../components/notas/InvoiceEditModal";
import { api } from "../services/api";
import { showAlert } from "../utils/alerts";
import { formatCnpj, formatCurrency, formatDate, formatInvoiceType } from "../utils/format";

export default function NotaDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [catalogs, setCatalogs] = useState({ categories: [], costCenters: [], branches: [] });
  const [saving, setSaving] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const loadInvoice = () => {
    api.get(`/invoices/${id}`).then(({ data }) => setInvoice(data));
  };

  useEffect(() => {
    loadInvoice();
    Promise.all([api.get("/categories"), api.get("/cost-centers"), api.get("/branches")]).then(
      ([categories, costCenters, branches]) => {
        setCatalogs({ categories: categories.data, costCenters: costCenters.data, branches: branches.data });
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleUpdate = async (field, value) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/invoices/${id}`, { [field]: value || null });
      setInvoice((prev) => ({ ...prev, ...data }));
    } catch (err) {
      showAlert.error("Erro ao salvar", err.response?.data?.detail || "Nao foi possivel salvar a alteracao.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const label = `${formatInvoiceType(invoice.invoice_type)} #${invoice.number}`;

    const confirmed = await showAlert.confirm({
      title: "Excluir nota fiscal?",
      text: `Deseja excluir permanentemente a nota ${label}? Essa acao nao pode ser desfeita.`,
      confirmText: "Sim, excluir",
      danger: true,
      onConfirm: () => api.delete(`/invoices/${id}`),
    });

    if (!confirmed) return;

    showAlert.toast("Nota excluida com sucesso!", "success");
    navigate("/notas");
  };

  const categoryNameById = (categoryId) => {
    const match = catalogs.categories.find((c) => c.id === categoryId);
    return match ? match.name : "categoria removida";
  };

  if (!invoice) {
    return <p className="text-sm text-gray-400">Carregando nota fiscal...</p>;
  }

  // Soma dos itens extraidos pode nao bater com o valor total da nota -
  // alguns documentos reais tem isso mesmo no PDF original (ex.: fatura de
  // locadora de moveis com cobrancas nao detalhadas linha a linha), entao
  // isso nao e' necessariamente um erro de leitura, mas vale avisar quem
  // esta conferindo a nota. Margem de 1 centavo tolera arredondamento.
  const itemsTotal = (invoice.items || []).reduce((sum, item) => sum + (Number(item.total_value) || 0), 0);
  const hasItemsMismatch =
    (invoice.items?.length || 0) > 0 &&
    invoice.total_value != null &&
    Math.abs(itemsTotal - Number(invoice.total_value)) > 0.01;

  return (
    <div className="space-y-6">
      <Link to="/notas" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-colgate-red">
        <ArrowLeft size={16} /> Voltar para lista de notas
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold text-colgate-graphite">
            {formatInvoiceType(invoice.invoice_type)} #{invoice.number}
          </h2>
          <p className="truncate text-sm text-gray-500">{invoice.supplier_name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge status={invoice.workflow_status}>{invoice.workflow_status}</Badge>
          <Badge status={invoice.payment_status}>{invoice.payment_status}</Badge>
          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-colgate-blue transition-colors hover:bg-colgate-blue/10"
          >
            <Pencil size={16} /> Editar
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-colgate-red transition-colors hover:bg-colgate-red/10 disabled:opacity-50"
          >
            <Trash2 size={16} /> Excluir Nota
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card space-y-4">
          <h3 className="text-sm font-bold text-colgate-graphite">Dados Extraidos</h3>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <Field label="Numero" value={invoice.number} />
            <Field label="Pedido" value={invoice.purchase_order} />
            <Field label="Serie" value={invoice.series} />
            <Field label="Data de Emissao" value={formatDate(invoice.issue_date)} />
            <Field label="Fornecedor" value={invoice.supplier_name} />
            <Field label="CNPJ" value={formatCnpj(invoice.supplier_cnpj)} />
            <Field label="Valor Total" value={formatCurrency(invoice.total_value)} />
            {invoice.invoice_type === "NFSE" ? (
              <>
                <Field label="Codigo de Servico" value={invoice.service_code} />
                <Field label="Descricao" value={invoice.description} span={2} />
              </>
            ) : (
              <>
                <Field label="Natureza da Operacao" value={invoice.operation_nature} />
                <Field label="Chave de Acesso" value={invoice.access_key} span={2} mono />
              </>
            )}
          </dl>

          {invoice.pdf_url && (
            <a
              href={invoice.pdf_url}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary mt-2 w-full"
            >
              <FileText size={16} /> Abrir PDF original
            </a>
          )}
        </div>

        <div className="card space-y-4">
          <h3 className="text-sm font-bold text-colgate-graphite">Classificacao e Controle</h3>

          {invoice.suggested_category_id && !invoice.category_id && (
            <div className="flex flex-col gap-2 rounded-lg border border-colgate-blue/20 bg-colgate-blue/5 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-sm text-colgate-graphite">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-colgate-blue" />
                <span>
                  Parecido com notas de{" "}
                  <span className="font-semibold">{invoice.supplier_name}</span> categorizadas como{" "}
                  <span className="font-semibold">{categoryNameById(invoice.suggested_category_id)}</span>
                </span>
              </div>
              <button
                onClick={() => handleUpdate("category_id", invoice.suggested_category_id)}
                disabled={saving}
                className="shrink-0 text-xs font-semibold text-colgate-blue hover:underline"
              >
                Usar sugestao
              </button>
            </div>
          )}

          {invoice.ai_suggested_category && invoice.category_id && (
            <p className="flex items-center gap-2 text-xs text-gray-400">
              <Sparkles size={14} className="shrink-0 text-colgate-blue" />
              Categoria aplicada automaticamente pela IA com base no conteudo do documento.
            </p>
          )}

          <CategoryField
            value={invoice.category_id || ""}
            options={catalogs.categories}
            onChange={(v) => handleUpdate("category_id", v)}
            onCreated={(created) => setCatalogs((prev) => ({ ...prev, categories: [...prev.categories, created] }))}
            disabled={saving}
          />
          <SelectField
            label="Centro de Custo"
            value={invoice.cost_center_id || ""}
            options={catalogs.costCenters}
            onChange={(v) => handleUpdate("cost_center_id", v)}
            disabled={saving}
          />
          <SelectField
            label="Filial"
            value={invoice.branch_id || ""}
            options={catalogs.branches}
            onChange={(v) => handleUpdate("branch_id", v)}
            disabled={saving}
          />

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Vencimento</label>
            <input
              type="date"
              className="input-field"
              value={invoice.due_date || ""}
              onChange={(e) => handleUpdate("due_date", e.target.value)}
              disabled={saving}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Status de Pagamento</label>
            <select
              className="input-field"
              value={invoice.payment_status}
              onChange={(e) => handleUpdate("payment_status", e.target.value)}
              disabled={saving}
            >
              <option value="aberta">Aberta</option>
              <option value="paga">Paga</option>
              <option value="vencida">Vencida</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Status do Fluxo</label>
            <select
              className="input-field"
              value={invoice.workflow_status}
              onChange={(e) => handleUpdate("workflow_status", e.target.value)}
              disabled={saving}
            >
              <option value="recebida">Recebida</option>
              <option value="revisao">Necessita Revisao</option>
              <option value="processada">Processada</option>
              <option value="conferida">Conferida</option>
            </select>
          </div>
        </div>
      </div>

      {invoice.items?.length > 0 && (
        <div className="card overflow-x-auto p-0">
          <div className="border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-bold text-colgate-graphite">Itens da Nota</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-semibold uppercase text-gray-400">
                <th className="px-4 py-3">Descricao</th>
                <th className="px-4 py-3 text-right">Quantidade</th>
                <th className="px-4 py-3 text-right">Valor Unit.</th>
                <th className="px-4 py-3 text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id} className="border-b border-gray-50">
                  <td className="px-4 py-3">{item.description}</td>
                  <td className="px-4 py-3 text-right">{item.quantity ?? "-"}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(item.unit_value)}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.total_value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-100">
                <td className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-400" colSpan={3}>
                  Soma dos itens
                </td>
                <td className="px-4 py-3 text-right font-semibold text-colgate-graphite">
                  {formatCurrency(itemsTotal)}
                </td>
              </tr>
            </tfoot>
          </table>

          {hasItemsMismatch && (
            <div className="flex items-start gap-2 border-t border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>
                A soma dos itens ({formatCurrency(itemsTotal)}) nao bate com o valor total da nota (
                {formatCurrency(invoice.total_value)}). Isso ja veio assim do documento original - vale conferir
                com o fornecedor se falta algum item ou pagina.
              </span>
            </div>
          )}
        </div>
      )}

      {showEditModal && (
        <InvoiceEditModal
          invoice={invoice}
          onClose={() => setShowEditModal(false)}
          onSaved={(data) => setInvoice((prev) => ({ ...prev, ...data }))}
        />
      )}
    </div>
  );
}

function Field({ label, value, span = 1, mono = false }) {
  return (
    <div className={span === 2 ? "col-span-2" : ""}>
      <dt className="text-xs font-medium uppercase text-gray-400">{label}</dt>
      <dd className={`mt-0.5 text-colgate-graphite ${mono ? "break-all font-mono text-xs" : ""}`}>{value || "-"}</dd>
    </div>
  );
}

function SelectField({ label, value, options, onChange, disabled }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      <select className="input-field" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        <option value="">Nao definido</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </div>
  );
}

function CategoryField({ value, options, onChange, onCreated, disabled }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSelectChange = (v) => {
    if (v === "__new__") {
      setCreating(true);
      return;
    }
    onChange(v);
  };

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;

    setSaving(true);
    try {
      const { data } = await api.post("/categories", { name });
      onCreated(data);
      onChange(data.id);
      setCreating(false);
      setNewName("");
      showAlert.toast("Categoria criada com sucesso!", "success");
    } catch (err) {
      showAlert.error("Erro ao criar categoria", err.response?.data?.detail || "Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setCreating(false);
    setNewName("");
  };

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700">Categoria</label>

      {creating ? (
        <div className="flex gap-2">
          <input
            autoFocus
            type="text"
            className="input-field"
            placeholder="Nome da nova categoria"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            disabled={saving}
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={saving || !newName.trim()}
            className="btn-primary shrink-0"
          >
            {saving ? "..." : "Criar"}
          </button>
          <button type="button" onClick={handleCancel} disabled={saving} className="btn-secondary shrink-0">
            Cancelar
          </button>
        </div>
      ) : (
        <select
          className="input-field"
          value={value}
          onChange={(e) => handleSelectChange(e.target.value)}
          disabled={disabled}
        >
          <option value="">Nao definido</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
          <option value="__new__">+ Adicionar nova categoria...</option>
        </select>
      )}
    </div>
  );
}
