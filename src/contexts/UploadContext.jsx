import { createContext, useContext, useState } from "react";

import { api } from "../services/api";
import { showAlert } from "../utils/alerts";

const UploadContext = createContext(null);

// Limite de tamanho TOTAL por requisicao de upload, nao de quantidade de
// arquivos - a instancia do backend no Render (plano gratuito, 512MB de
// RAM) engasga (estoura memoria/derruba o processo) quando o volume total
// de bytes de uma unica requisicao passa de um certo ponto, independente
// de serem poucos arquivos pesados ou muitos leves (ex.: 20 PDFs pequenos
// cabem tranquilo, mas 4 arquivos com 2 pesados no meio ja estouram). Por
// isso a fila e dividida em lotes por soma de tamanho, nao por contagem.
const MAX_BATCH_BYTES = 15 * 1024 * 1024; // 15MB por lote

// Agrupa a fila em lotes cuja soma de bytes nao passa do limite, mandando
// cada lote como uma requisicao separada em sequencia (nunca em paralelo -
// isso derrotaria o proposito, ja que o Render processaria os lotes ao
// mesmo tempo do mesmo jeito). Um unico arquivo maior que o limite sozinho
// ainda vai num lote proprio (nunca fica sem ser enviado).
function chunkBySize(items) {
  const batches = [];
  let currentBatch = [];
  let currentSize = 0;

  for (const item of items) {
    const fileSize = item.file.size || 0;
    if (currentBatch.length > 0 && currentSize + fileSize > MAX_BATCH_BYTES) {
      batches.push(currentBatch);
      currentBatch = [];
      currentSize = 0;
    }
    currentBatch.push(item);
    currentSize += fileSize;
  }
  if (currentBatch.length > 0) batches.push(currentBatch);

  return batches;
}

// Guarda a fila de upload num contexto no topo da arvore (montado uma vez
// em App.jsx, fora das rotas) em vez de estado local da pagina Upload -
// assim o upload continua rodando (e a fila continua visivel) mesmo que o
// usuario troque de tela no meio do envio. Sem isso, a requisicao ate
// continuava no navegador (nao e cancelada so por trocar de rota), mas o
// componente que guardava o estado desmontava e a tela, ao voltar,
// aparecia vazia como se nada tivesse acontecido.
export function UploadProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [uploading, setUploading] = useState(false);

  const addFiles = (files) => {
    const newItems = files.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      file,
      name: file.name,
      status: "pendente",
      message: null,
    }));
    setQueue((prev) => [...prev, ...newItems]);
  };

  const clearQueue = () => setQueue([]);

  const uploadAll = async () => {
    const pending = queue.filter((item) => item.status === "pendente");
    if (!pending.length) return;

    setUploading(true);
    setQueue((prev) => prev.map((item) => (item.status === "pendente" ? { ...item, status: "enviando" } : item)));

    const batches = chunkBySize(pending);
    const allResults = [];
    let hadRequestError = false;

    for (const batch of batches) {
      try {
        const formData = new FormData();
        batch.forEach((item) => formData.append("files", item.file));

        const { data } = await api.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        const batchIds = new Set(batch.map((item) => item.id));
        setQueue((prev) => {
          let resultIndex = 0;
          return prev.map((item) => {
            if (!batchIds.has(item.id)) return item;
            const result = data[resultIndex];
            resultIndex += 1;
            return {
              ...item,
              status: result?.status || "erro",
              message: result?.error_message || (result?.invoice_type ? `Tipo detectado: ${result.invoice_type}` : null),
            };
          });
        });
        allResults.push(...data);
      } catch (error) {
        hadRequestError = true;
        const batchIds = new Set(batch.map((item) => item.id));
        setQueue((prev) =>
          prev.map((item) =>
            batchIds.has(item.id)
              ? { ...item, status: "erro", message: error.response?.data?.detail || "Falha ao enviar." }
              : item
          )
        );
      }
    }

    const okCount = allResults.filter((r) => ["sucesso", "revisao"].includes(r.status)).length;
    const errorCount = allResults.filter((r) => r.status === "erro").length;
    const pendingIaCount = allResults.filter((r) => r.status === "aguardando_ia").length;

    if (hadRequestError && allResults.length === 0) {
      showAlert.error("Erro ao enviar", "Nao foi possivel enviar os arquivos.");
    } else if (errorCount === 0 && pendingIaCount === 0 && !hadRequestError) {
      showAlert.toast(`${okCount} nota(s) processada(s) com sucesso!`, "success");
    } else if (okCount === 0 && errorCount === 0 && !hadRequestError) {
      showAlert.warning(
        "Aguardando cota da IA",
        `${pendingIaCount} arquivo(s) esperando a cota diaria da IA renovar. Nao precisa reenviar - o sistema completa sozinho assim que houver cota disponivel.`
      );
    } else if (okCount === 0) {
      showAlert.error("Falha no processamento", `${errorCount} arquivo(s) nao puderam ser processados.`);
    } else {
      const parts = [`${okCount} processada(s) com sucesso`];
      if (errorCount) parts.push(`${errorCount} com erro`);
      if (pendingIaCount) parts.push(`${pendingIaCount} aguardando cota da IA (sera completada automaticamente)`);
      showAlert.warning("Processamento concluido com avisos", parts.join(", ") + ".");
    }

    setUploading(false);
  };

  const pendingCount = queue.filter((item) => item.status === "pendente").length;
  const sendingCount = queue.filter((item) => item.status === "enviando").length;
  const successCount = queue.filter((item) => ["sucesso", "revisao"].includes(item.status)).length;

  const value = {
    queue,
    uploading,
    addFiles,
    clearQueue,
    uploadAll,
    pendingCount,
    sendingCount,
    successCount,
  };

  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>;
}

export function useUpload() {
  const context = useContext(UploadContext);
  if (!context) {
    throw new Error("useUpload deve ser usado dentro de um UploadProvider");
  }
  return context;
}
