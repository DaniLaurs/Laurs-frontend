import { useEffect, useState } from "react";
import PageHeader from "../components/ui/PageHeader";
import { CalendarDays, Clock, Package, Store, XCircle } from "lucide-react";
import api from "../services/api"

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: {
    id: string;
    name: string;
    images: {
      id: string;
      imageUrl: string;
    }[];
  };
  variant?: {
    id: string;
    color?: string;
    size?: string;
  } | null;
}

interface ReturnRequest {
  id: string;
  reason: string;
  description: string;
  status: string;
  sellerResponse?: string | null;
  createdAt: string;
}

interface Order {
  id: string;
  total: number;
  status?: string;
  createdAt: string;

  cancellationReason?: string | null;
  sellerResponse?: string | null;

  store: {
    id: string;
    name: string;
    slug: string;
  };

  items: OrderItem[];

   returnRequests?: ReturnRequest[];

 
}

function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cancellationReason, setCancellationReason] = useState("");
const [requestingCancellationId, setRequestingCancellationId] = useState<string | null>(null);
const [isSeller, setIsSeller] = useState(false);
const [cancellationResponses, setCancellationResponses] = useState<
  Record<string, string>
>({});

const [decidingCancellationId, setDecidingCancellationId] =
  useState<string | null>(null);



  const handleCancellationDecision = async (
  orderId: string,
  decision: "APPROVE" | "REJECT"
) => {
  const sellerResponse = cancellationResponses[orderId] || "";

  if (decision === "REJECT" && !sellerResponse.trim()) {
    alert("Informe o motivo da rejeição.");
    return;
  }

  try {
    setDecidingCancellationId(orderId);

    await api.put(
      `/orders/${orderId}/decide-cancellation`,
      {
        decision,
        sellerResponse,
      }
    );

    alert(
      decision === "APPROVE"
        ? "Cancelamento aprovado!"
        : "Cancelamento rejeitado!"
    );

    const response = await api.get("/orders/seller-dashboard");

    setOrders(response.data.recentOrders);

  } catch (error) {
    console.error("Erro ao decidir cancelamento:", error);
    alert("Não foi possível atualizar a solicitação.");
  } finally {
    setDecidingCancellationId(null);
  }
};

useEffect(() => {
  const loadOrders = async () => {
    try {
      let response;

      try {
        // Primeiro tenta buscar os pedidos do vendedor
        response = await api.get("/orders/seller-dashboard");

        const data = response.data;
        setIsSeller(true);

        console.log("PEDIDOS DO VENDEDOR:", data.recentOrders);
        

        setOrders(data.recentOrders);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        // Se não tiver loja, busca os pedidos do comprador
        if (error.response?.status === 404) {
          response = await api.get("/orders");

          console.log("PEDIDOS DO COMPRADOR:", response.data);

                console.log(
        "DEVOLUÇÕES RECEBIDAS:",
        response.data.map((order: Order) => ({
          pedido: order.id,
          devolucoes: order.returnRequests,
        }))
      );


          setIsSeller(false);
          setOrders(response.data);
        } else {
          throw error;
        }
      }
    } catch (error) {
      console.log("ERRO AO BUSCAR PEDIDOS:", error);
    } finally {
      setLoading(false);
    }
  };

  loadOrders();
}, []);

const filteredOrders =
  statusFilter === "ALL"
    ? orders
    : orders.filter((order) => order.status === statusFilter);

    useEffect(() => {
  console.log(
    "PEDIDOS FILTRADOS:",
    filteredOrders.map((order) => ({
      id: order.id,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
    }))
  );
}, [filteredOrders]);

  
async function handleCancelOrder(orderId: string) {
  const confirmed = window.confirm(
    "Tem certeza que deseja cancelar este pedido?"
  );

  if (!confirmed) {
    return;
  }

  try {
    setCancelingId(orderId);

    const response = await api.put(
      `/orders/${orderId}/cancel`
    );

    const updatedOrder = response.data;

    console.log("PEDIDO CANCELADO:", updatedOrder);

    setOrders((currentOrders) =>
      currentOrders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: updatedOrder.order.status,
            }
          : order
      )
    );
  } catch (error) {
    console.log("ERRO AO CANCELAR PEDIDO:", error);
    alert("Não foi possível cancelar o pedido.");
  } finally {
    setCancelingId(null);
  }
}


async function handleRequestCancellation(orderId: string) {
  if (!cancellationReason.trim()) {
    alert("Informe o motivo do cancelamento.");
    return;
  }

  try {
    setRequestingCancellationId(orderId);

    await api.put(`/orders/${orderId}/request-cancellation`, {
      cancellationReason: cancellationReason.trim(),
    });

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, status: "CANCELLATION_REQUESTED" }
          : order
      )
    );

    setCancellationReason("");

    alert("Solicitação de cancelamento enviada com sucesso!");
  } catch (error) {
    console.error("Erro ao solicitar cancelamento:", error);
    alert("Não foi possível solicitar o cancelamento.");
  } finally {
    setRequestingCancellationId(null);
  }
}


  function getStatusLabel(status?: string) {
    switch (status) {
      case "PENDING":
        return "Pendente";

      case "PROCESSING":
        return "Processando";

      case "SHIPPED":
        return "Enviado";

      case "COMPLETED":
        return "Concluído";

      case "CANCELLED":
        return "Cancelado";

        case "CANCELLATION_REQUESTED":
         return "Cancelamento Solicitado";

      default:
        return "Pendente";
    }
  }

function getReturnStatusLabel(status: string) {
  switch (status) {
    case "PENDING":
      return "Pendente";

    case "RETURN_APPROVED":
      return "Devolução aprovada";

    case "RETURN_REJECTED":
      return "Devolução rejeitada";

    case "RETURN_COMPLETED":
      return "Devolução concluída";

    default:
      return status;
  }
}

  function getStatusClass(status?: string) {
    switch (status) {
      case "PENDING":
        return "bg-warning/10 text-warning";

      case "PROCESSING":
        return "bg-primary/10 text-primary";

      case "SHIPPED":
        return "bg-purple-100 text-purple-700";

      case "COMPLETED":
        return "bg-success/10 text-success";

      case "CANCELLED":
        return "bg-danger/10 text-danger";

        case "CANCELLATION_REQUESTED":
         return "Cancelamento Solicitado";


      default:
        return "bg-warning/10 text-warning";
    }
  }

 function getReturnStatusClass(status: string) {
  switch (status) {
    case "PENDING":
      return "bg-warning/10 text-warning";

    case "RETURN_APPROVED":
      return "bg-success/10 text-success";

    case "RETURN_REJECTED":
      return "bg-danger/10 text-danger";

    case "RETURN_COMPLETED":
      return "bg-primary/10 text-primary";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

  function getStatusStep(status?: string) {
  switch (status) {
    case "PENDING":
      return 1;
    case "PROCESSING":
      return 2;
    case "SHIPPED":
      return 3;
    case "COMPLETED":
      return 4;
    default:
      return 0;
  }
}

  return (
  <>
    <PageHeader
      title="Pedidos"
      subtitle="Acompanhe seus pedidos e veja o andamento das suas compras."
      backTo="/dashboard"
    />

    <div className="max-w-6xl mx-auto mt-8 px-4 pb-10">
      {loading ? (
        <div
          className="
            bg-surface
            border
            border-border
            rounded-3xl
            shadow-sm
            p-12
            text-center
          "
        >
          <Package
            size={40}
            className="mx-auto mb-4 text-primary"
          />

          <p className="text-textLight text-lg">
            Carregando pedidos...
          </p>
        </div>
      ) : orders.length === 0 ? (
        <div
          className="
            bg-surface
            border
            border-border
            rounded-3xl
            shadow-sm
            p-12
            text-center
          "
        >
          <Package
            size={48}
            className="mx-auto mb-4 text-textLight"
          />

          <h2 className="text-xl font-bold text-text mb-2">
            Nenhum pedido encontrado
          </h2>

          <p className="text-textLight">
            Quando você realizar uma compra, seus pedidos aparecerão aqui.
          </p>
        </div>
      ) : (
        <div>
          {/* FILTROS */}
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                statusFilter === "ALL"
                  ? "bg-primary text-white"
                  : "bg-surface border border-border text-textLight hover:border-primary hover:text-primary"
              }`}
            >
              Todos
            </button>

            <button
              onClick={() => setStatusFilter("PENDING")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                statusFilter === "PENDING"
                  ? "bg-warning text-white"
                  : "bg-surface border border-border text-textLight hover:border-warning hover:text-warning"
              }`}
            >
              Pendentes
            </button>

            <button
              onClick={() => setStatusFilter("PROCESSING")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                statusFilter === "PROCESSING"
                  ? "bg-primary text-white"
                  : "bg-surface border border-border text-textLight hover:border-primary hover:text-primary"
              }`}
            >
              Processando
            </button>

            <button
              onClick={() => setStatusFilter("COMPLETED")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                statusFilter === "COMPLETED"
                  ? "bg-success text-white"
                  : "bg-surface border border-border text-textLight hover:border-success hover:text-success"
              }`}
            >
              Concluídos
            </button>

            <button
              onClick={() => setStatusFilter("CANCELLED")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                statusFilter === "CANCELLED"
                  ? "bg-danger text-white"
                  : "bg-surface border border-border text-textLight hover:border-danger hover:text-danger"
              }`}
            >
              Cancelados
            </button>
          </div>

          {/* LISTA DE PEDIDOS */}
          <div className="space-y-6">
            
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="
                  bg-surface
                  border
                  border-border
                  rounded-3xl
                  shadow-sm
                  overflow-hidden
                  transition
                  hover:shadow-md
                "
              >

    

                
                {/* CABEÇALHO DO PEDIDO */}
                <div
                  className="
                    p-6
                    border-b
                    border-border
                    flex
                    flex-col
                    md:flex-row
                    md:items-center
                    md:justify-between
                    gap-4
                  "
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Store
                        size={20}
                        className="text-primary"
                      />

                      <h2 className="text-xl font-bold text-text">
                        {order.store.name}
                      </h2>
                    </div>

                    <p className="text-sm text-textLight">
                      Pedido #{order.id.slice(0, 8)}
                    </p>

                    <div className="flex items-center gap-2 mt-2 text-sm text-textLight">
                      <CalendarDays size={15} />

                      {new Date(order.createdAt).toLocaleDateString(
                        "pt-BR"
                      )}

                      <span>•</span>

                      <Clock size={15} />

                      {new Date(order.createdAt).toLocaleTimeString(
                        "pt-BR",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </div>
                  </div>

                  {/* TOTAL + STATUS */}
                  <div className="text-left md:text-right">
                    <p className="text-sm text-textLight">
                      Total do pedido
                    </p>

                    <p className="text-2xl font-bold text-primary">
                      {order.total.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </p>

                    <span
                      className={`
                        inline-block
                        mt-2
                        px-3
                        py-1
                        rounded-full
                        text-xs
                        font-semibold
                        ${getStatusClass(order.status)}
                      `}
                    >
                      {getStatusLabel(order.status)}
                    </span>

                  <button
                  type="button"
                  onClick={() => {
                    console.log("CLIQUE NO BOTÃO:", order.id);
                    window.location.href = `/dashboard/orders/${order.id}`;
                        }}
                  style={{
                background: "#7C3AED",
                color: "white",
                padding: "8px 14px",
                marginTop: "12px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
              }}
                
              >
                Ver detalhes
              </button>
                                
                  </div>
                </div>

                              {/* LINHA DO TEMPO */}
              {order.status !== "CANCELLED" && (
                <div className="px-6 pt-6">
                  <div className="flex items-center justify-between">

                    {[1, 2, 3, 4].map((step) => {
                      const currentStep = getStatusStep(order.status);
                      const completed = step <= currentStep;

                      return (
                       <div key={step}
                        className="flex flex-col items-center flex-1" >
                          <div
                            className={`
                              relative z-10
                              w-8 h-8
                              rounded-full
                              flex
                              items-center
                              justify-center
                              text-sm
                              font-bold
                              transition-all
                              ${
                                completed
                                  ? "bg-primary text-white"
                                  : "bg-gray-200 text-gray-500"
                              }
                            `}
                          >
                            {step}
                          </div>

                          <p className="text-xs text-textLight text-center ml-2">
                      {step === 1 && "Pendente"}
                      {step === 2 && "Processando"}
                      {step === 3 && "Enviado"}
                      {step === 4 && "Concluído"}
                    </p>

                      {step < 4 && ( <div 
                      className={` 
                        absolute 
                        top-4 
                        left-1/2
                        w-
                        h-1 
                        z-0
                        rounded-full 
                        transition-all
                         ${ 
                          step < currentStep
                           ? "bg-primary" 
                           : "bg-gray-200" 
                           }
                            `} 
                            />
                             )}
                        </div>
                      );
                    })}

                  </div>
                </div>
              )}

                {/* PRODUTOS */}
                <div className="p-6">
                  <h3 className="font-semibold text-text mb-4">
                    Produtos
                  </h3>

                  <div className="space-y-4">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="
                          flex
                          items-center
                          justify-between
                          gap-4
                          border
                          border-border
                          rounded-2xl
                          p-4
                          transition
                          hover:shadow-sm
                        "
                      >
                        {/* IMAGEM */}
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-background border border-border shrink-0">
                          {item.product.images?.length > 0 ? (
                            <img
                              src={item.product.images?.[0]?.imageUrl}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-textLight">
                              <Package size={24} />
                            </div>
                          )}
                        </div>

                        {/* INFORMAÇÕES */}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-text truncate">
                            {item.product.name}
                          </p>

                          {item.variant && (
                            <p className="text-sm text-textLight mt-1">
                              {item.variant.color &&
                                item.variant.color}

                              {item.variant.color &&
                                item.variant.size &&
                                " • "}

                              {item.variant.size &&
                                item.variant.size}
                            </p>
                          )}

                          <p className="text-sm text-textLight mt-1">
                            Quantidade: {item.quantity}
                          </p>
                        </div>

                        {/* PREÇO */}
                        <p className="font-semibold text-text shrink-0">
                          {(item.price * item.quantity).toLocaleString(
                            "pt-BR",
                            {
                              style: "currency",
                              currency: "BRL",
                            }
                          )}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* AÇÃO */}
                  {!isSeller && order.status === "PENDING" && (
                    <div className="mt-6 flex justify-end">
                      <button
                        onClick={() =>
                          handleCancelOrder(order.id)
                        }
                        disabled={cancelingId === order.id}
                        className="
                          flex
                          items-center
                          gap-2
                          px-4
                          py-2
                          rounded-xl
                          border
                          border-danger
                          text-danger
                          hover:bg-danger/10
                          transition
                          disabled:opacity-50
                          disabled:cursor-not-allowed
                        "
                      >
                        <XCircle size={18} />

                        {cancelingId === order.id
                          ? "Cancelando..."
                          : "Cancelar pedido"}
                      </button>
                    </div>
                 
                  )}

                                        {/* ACOMPANHAMENTO DA DEVOLUÇÃO */}
                      {!isSeller && order.returnRequests?.map((returnRequest) => (
                        <div
                          key={returnRequest.id}
                          className="mt-6 rounded-2xl border border-purple-200 bg-purple-50 p-5 space-y-3"
                        >
                          <h3 className="font-semibold text-purple-800">
                            Acompanhamento da devolução
                          </h3>

                          <p className="text-sm text-text">
                            <strong>Motivo:</strong> {returnRequest.reason}
                          </p>

                          <p className="text-sm text-text">
                            <strong>Descrição:</strong> {returnRequest.description}
                          </p>

                          <div>
                        <strong className="text-sm text-text">Status:</strong>

                        <span
                          className={`inline-block ml-2 px-3 py-1 rounded-full text-xs font-semibold ${getReturnStatusClass(
                            returnRequest.status
                          )}`}
                        >
                          {getReturnStatusLabel(returnRequest.status)}
                        </span>
                      </div>

                          {returnRequest.sellerResponse && (
                            <div className="rounded-xl bg-white border border-purple-200 p-3">
                              <p className="text-sm font-semibold text-purple-700">
                                Resposta do vendedor:
                              </p>

                              <p className="text-sm text-text mt-1">
                                {returnRequest.sellerResponse}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}

                                    {/* SOLICITAR DEVOLUÇÃO */}
                   {!isSeller && (order.status === "SHIPPED" || order.status === "COMPLETED") && (
                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
               onClick={() => {
                      if (!order.id) return;

                      window.location.href = `/dashboard/orders/${order.id}/return`;
                    }}
                        className="
                          px-4
                          py-2
                          rounded-xl
                          border
                          border-primary
                          text-primary
                          hover:bg-primary/10
                          transition
                        "
                      >
                        Solicitar devolução
                      </button>
                    </div>
                  )}


                                    {/* COMPRAR NOVAMENTE */}
                  {!isSeller && order.status === "CANCELLED" && (
                    <div className="mt-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          window.location.href = `/store/${order.store.slug}`;
                        }}
                        className="
                          px-4
                          py-2
                          rounded-xl
                          bg-primary
                          text-white
                          hover:bg-primary/90
                          transition
                        "
                      >
                        Comprar novamente
                      </button>
                    </div>
                  )}

                  {/* SOLICITAR CANCELAMENTO */}
                  {order.status === "PROCESSING" && (
                    <div className="mt-6 space-y-3">
                      <textarea
                        value={cancellationReason}
                        onChange={(e) =>
                          setCancellationReason(e.target.value)
                        }
                        placeholder="Informe o motivo do cancelamento..."
                        rows={3}
                        className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />

                      <div className="flex justify-end">
                        <button
                          onClick={() =>
                            handleRequestCancellation(order.id)
                          }
                          disabled={
                            requestingCancellationId === order.id
                          }
                          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                        >
                          {requestingCancellationId === order.id
                            ? "Enviando..."
                            : "Solicitar cancelamento"}
                        </button>
                      </div>
                    </div>
                  )}


                {/* DECISÃO DO CANCELAMENTO PELO VENDEDOR */}
                {isSeller && order.status === "CANCELLATION_REQUESTED" && (
                  <div className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-5 space-y-4">
                    <h3 className="font-semibold text-text">
                      Solicitação de cancelamento
                    </h3>

                    <p className="text-sm text-textLight">
                      Motivo informado pelo comprador:
                    </p>

                    <p className="text-sm text-text">
                      {order.cancellationReason || "Motivo não informado"}
                    </p>

                {!isSeller && order.sellerResponse && (
                    <div className="mt-3 rounded-lg bg-purple-50 p-3">
                      <p className="text-sm font-semibold text-purple-700">
                        Resposta do vendedor:
                      </p>

                      <p className="text-sm text-text">
                        {order.sellerResponse}
                      </p>
                    </div>
                  )}

                    <textarea
                      value={cancellationResponses[order.id] || ""}
                      onChange={(e) =>
                        setCancellationResponses((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder="Se rejeitar, informe o motivo..."
                      rows={3}
                      className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text"
                    />

                    <div className="flex flex-wrap justify-end gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleCancellationDecision(order.id, "REJECT")
                        }
                        disabled={decidingCancellationId === order.id}
                        className="rounded-xl border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger/10 disabled:opacity-50"
                      >
                        Rejeitar cancelamento
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCancellationDecision(order.id, "APPROVE")
                        }
                        disabled={decidingCancellationId === order.id}
                        className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                      >
                        {decidingCancellationId === order.id
                          ? "Processando..."
                          : "Aceitar cancelamento"}
                      </button>
                    </div>
                  </div>
                )}


                </div>

                
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </>
);
}
  

export default Orders;