import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

interface ReturnRequest {
  id: string;
  reason: string;
  description: string;
  status: string;
  sellerResponse?: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  items: {
    id: string;
    quantity: number;
    images: {
      id: string;
      imageUrl: string;
    }[];
    orderItem: {
      product: {
        id: string;
        name: string;
      };
      variant?: {
        color?: string;
        size?: string;
      } | null;
    };
  }[];
}

function SellerReturns() {
  const { user } = useAuth();
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

useEffect(() => {
if (!user) {
  return;
}

  async function fetchReturns() {
    try {
      const response = await api.get("/returns/seller");
      console.log("DEVOLUÇÕES RECEBIDAS DA API:", response.data);
      setReturns(response.data);
    } catch (error) {
      console.error("Erro ao buscar devoluções:", error);
    } finally {
      setLoading(false);
    }
  }

  fetchReturns();
}, [user]);

  // =======================
  // APROVAR DEVOLUÇÃO
  // =======================

  async function handleApprove(id: string) {
    const confirmed = window.confirm(
      "Deseja realmente aprovar esta solicitação de devolução?"
    );

    if (!confirmed) return;

    try {
      setProcessingId(id);

      const response = await api.put(`/returns/${id}/decision`, {
        status: "RETURN_APPROVED",
        sellerResponse: "",
      });

      setReturns((previous) =>
        previous.map((request) =>
          request.id === id
            ? { ...request, ...response.data.returnRequest }
            : request
        )
      );

      alert("Devolução aprovada com sucesso!");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      console.error("Erro ao aprovar devolução:", error);

      alert(
        error.response?.data?.error ||
          "Erro ao aprovar devolução."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // =======================
  // REJEITAR DEVOLUÇÃO
  // =======================

  async function handleReject(id: string) {
    if (!rejectionReason.trim()) {
      alert("Informe o motivo da rejeição.");
      return;
    }

    try {
      setProcessingId(id);

      const response = await api.put(`/returns/${id}/decision`, {
        status: "RETURN_REJECTED",
        sellerResponse: rejectionReason.trim(),
      });

      setReturns((previous) =>
        previous.map((request) =>
          request.id === id
            ? { ...request, ...response.data.returnRequest }
            : request
        )
      );

      setRejectingId(null);
      setRejectionReason("");

      alert("Devolução rejeitada.");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      console.error("Erro ao rejeitar devolução:", error);

      alert(
        error.response?.data?.error ||
          "Erro ao rejeitar devolução."
      );
    } finally {
      setProcessingId(null);
    }
  }

  // =======================
  // STATUS
  // =======================

  function getStatusLabel(status: string) {
    switch (status) {
      case "PENDING":
        return "Pendente";

      case "RETURN_APPROVED":
        return "Aprovada";

      case "RETURN_REJECTED":
        return "Rejeitada";

      default:
        return status;
    }
  }

  function getStatusStyle(status: string) {
    switch (status) {
      case "PENDING":
        return "bg-orange-100 text-orange-700";

      case "RETURN_APPROVED":
        return "bg-green-100 text-green-700";

      case "RETURN_REJECTED":
        return "bg-red-100 text-red-700";

      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  if (loading) {
    return <p className="text-textLight">Carregando devoluções...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">
          Solicitações de devolução
        </h1>

        <p className="text-textLight mt-1">
          Acompanhe e analise as solicitações dos compradores.
        </p>
      </div>

      {returns.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-8 text-center">
          <p className="text-textLight">
            Nenhuma solicitação de devolução encontrada.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {returns.map((request) => (
            <div
              key={request.id}
              className="bg-surface border border-border rounded-xl p-6 shadow-sm"
            >
              {/* CABEÇALHO */}
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-lg text-text">
                    {request.user.name}
                  </h2>

                  <p className="text-sm text-textLight">
                    {request.user.email}
                  </p>
                </div>

                <span
                  className={`h-fit px-3 py-1 rounded-full text-sm font-medium ${getStatusStyle(
                    request.status
                  )}`}
                >
                  {getStatusLabel(request.status)}
                </span>
              </div>

              {/* INFORMAÇÕES */}
              <div className="mt-4 space-y-2">
                <p className="text-sm text-text">
                  <strong>Motivo:</strong> {request.reason}
                </p>

                <p className="text-sm text-text">
                  <strong>Descrição:</strong> {request.description}
                </p>

                <p className="text-sm text-textLight">
                  Solicitação em:{" "}
                  {new Date(request.createdAt).toLocaleDateString("pt-BR")}
                </p>
              </div>

              {/* PRODUTOS */}
              <div className="mt-5 space-y-4">
                {request.items.map((item) => (
                  <div
                    key={item.id}
                    className="border-t border-border pt-4"
                  >
                    <p className="font-medium text-text">
                      {item.orderItem.product.name}
                    </p>

                    <p className="text-sm text-textLight">
                      Quantidade: {item.quantity}
                    </p>

                    {item.orderItem.variant && (
                      <p className="text-sm text-textLight">
                        Cor: {item.orderItem.variant.color || "-"} | Tamanho:{" "}
                        {item.orderItem.variant.size || "-"}
                      </p>
                    )}

                    {/* FOTOS */}
                    {item.images.length > 0 && (
                      <div className="flex flex-wrap gap-3 mt-3">
                        {item.images.map((image) => (
                          <img
                            key={image.id}
                            src={image.imageUrl}
                            alt="Foto do produto devolvido"
                            className="w-24 h-24 object-cover rounded-lg border border-border"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* RESPOSTA DO VENDEDOR */}
              {request.sellerResponse && (
                <div className="mt-4 p-3 rounded-lg bg-secondary">
                  <p className="text-sm font-medium text-text">
                    Resposta do vendedor:
                  </p>

                  <p className="text-sm text-textLight mt-1">
                    {request.sellerResponse}
                  </p>
                </div>
              )}

              {/* AÇÕES — SOMENTE PENDENTES */}
              {request.status === "PENDING" && (
                <div className="mt-5 border-t border-border pt-4 space-y-3">
                  {rejectingId === request.id ? (
                    <div className="space-y-3">
                      <label className="block text-sm font-medium text-text">
                        Motivo da rejeição
                      </label>

                      <textarea
                        value={rejectionReason}
                        onChange={(e) =>
                          setRejectionReason(e.target.value)
                        }
                        placeholder="Explique ao comprador por que a devolução está sendo rejeitada..."
                        rows={3}
                        className="w-full rounded-xl border border-border bg-surface p-3 text-text outline-none focus:ring-2 focus:ring-primary"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleReject(request.id)}
                          disabled={processingId === request.id}
                          className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {processingId === request.id
                            ? "Enviando..."
                            : "Confirmar rejeição"}
                        </button>

                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectionReason("");
                          }}
                          disabled={processingId === request.id}
                          className="px-4 py-2 rounded-lg border border-border text-text hover:bg-secondary disabled:opacity-50"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => handleApprove(request.id)}
                        disabled={processingId === request.id}
                        className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Aprovar devolução
                      </button>

                      <button
                        onClick={() => {
                          setRejectingId(request.id);
                          setRejectionReason("");
                        }}
                        disabled={processingId === request.id}
                        className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Rejeitar devolução
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SellerReturns;