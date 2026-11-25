
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import  api  from "../services/api";

interface ProductImage {
  id: string;
  url: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  images: ProductImage[];
}

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: Product;
  variant?: {
    id: string;
    color?: string;
    size?: string;
    stock: number;
  } | null;
}

interface Order {
  id: string;
  total: number;
  status: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  items: OrderItem[];
}

interface SelectedItem {
  orderItemId: string;
  quantity: number;
  images: File[];
}

const reasons = [
  "Produto com defeito",
  "Produto danificado",
  "Produto diferente do anunciado",
  "Recebi o produto errado",
  "Não gostei do produto",
  "Outro motivo",
];

export default function ReturnRequest() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [selectedItems, setSelectedItems] = useState<
    Record<string, SelectedItem>
  >({});
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrder() {
      try {
        const response = await api.get(`/orders/${id}`);
        setOrder(response.data);
      } catch (error) {
        setError(
          axios.isAxiosError(error)
            ? error.response?.data?.error || "Erro ao buscar pedido"
            : "Erro ao buscar pedido"
        );
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchOrder();
  }, [id]);

  function toggleItem(item: OrderItem) {
    setSelectedItems((previous) => {
      const updated = { ...previous };

      if (updated[item.id]) {
        delete updated[item.id];
      } else {
        updated[item.id] = {
          orderItemId: item.id,
          quantity: 1,
          images: [],
        };
      }

      return updated;
    });
  }

  function updateQuantity(item: OrderItem, quantity: number) {
    setSelectedItems((previous) => ({
      ...previous,
      [item.id]: {
        ...previous[item.id],
        quantity,
      },
    }));
  }

  function updateImages(itemId: string, files: FileList | null) {
    if (!files) return;

    const newFiles = Array.from(files);
    const current = selectedItems[itemId]?.images || [];

    const totalImages = Object.values(selectedItems).reduce(
      (total, item) => total + item.images.length,
      0
    );

    if (newFiles.some((file) => !file.type.startsWith("image/"))) {
      setError("Envie somente arquivos de imagem.");
      return;
    }

    if (newFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Cada imagem pode ter no máximo 5 MB.");
      return;
    }

    if (current.length + newFiles.length > 5) {
      setError("Você pode enviar no máximo 5 fotos por produto.");
      return;
    }

    if (totalImages + newFiles.length > 10) {
      setError("Você pode enviar no máximo 10 fotos no total.");
      return;
    }

    setError("");

    setSelectedItems((previous) => ({
      ...previous,
      [itemId]: {
        ...previous[itemId],
        images: [...previous[itemId].images, ...newFiles],
      },
    }));
  }

  function removeImage(itemId: string, index: number) {
    setSelectedItems((previous) => ({
      ...previous,
      [itemId]: {
        ...previous[itemId],
        images: previous[itemId].images.filter(
          (_, imageIndex) => imageIndex !== index
        ),
      },
    }));
  }

  async function handleSubmit() {
    if (!order || !id) return;

    if (!reason) {
      setError("Selecione o motivo da devolução.");
      return;
    }

    const items = Object.values(selectedItems);

    if (items.length === 0) {
      setError("Selecione pelo menos um produto.");
      return;
    }

    setSending(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("orderId", id);
      formData.append("reason", reason);
      formData.append("description", description);

      formData.append(
        "items",
        JSON.stringify(
          items.map((item) => ({
            orderItemId: item.orderItemId,
            quantity: item.quantity,
          }))
        )
      );

      const imageItemIndexes: number[] = [];

      items.forEach((item, itemIndex) => {
        item.images.forEach((file) => {
          formData.append("images", file);
          imageItemIndexes.push(itemIndex);
        });
      });

      formData.append(
        "imageItemIndexes",
        JSON.stringify(imageItemIndexes)
      );

      await api.post("/returns", formData);

      alert("Solicitação de devolução enviada com sucesso!");

      navigate("/dashboard/orders");
    } catch (error) {
      setError(
        axios.isAxiosError(error)
          ? error.response?.data?.error || "Erro ao solicitar devolução."
          : "Erro ao solicitar devolução."
      );
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return <div className="p-8">Carregando pedido...</div>;
  }

  if (!order) {
    return (
      <div className="p-8">
        {error || "Pedido não encontrado."}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-2">
        Solicitar devolução
      </h1>

      <p className="text-gray-500 mb-6">
        Pedido #{order.id}
      </p>

      <div className="space-y-5">
        <h2 className="text-lg font-semibold">
          Selecione os produtos
        </h2>

        {order.items.map((item) => {
          const selected = selectedItems[item.id];

          return (
            <div
              key={item.id}
              className="border rounded-xl p-4 space-y-3"
            >
              <div className="flex gap-4 items-center">
                <input
                  type="checkbox"
                  checked={!!selected}
                  onChange={() => toggleItem(item)}
                />

                {item.product.images?.[0]?.url && (
                  <img
                    src={item.product.images[0].url}
                    alt={item.product.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                )}

                <div className="flex-1">
                  <h3 className="font-semibold">
                    {item.product.name}
                  </h3>

                  <p className="text-sm text-gray-500">
                    Quantidade comprada: {item.quantity}
                  </p>

                  {item.variant && (
                    <p className="text-sm text-gray-500">
                      {item.variant.color} {item.variant.size}
                    </p>
                  )}
                </div>
              </div>

              {selected && (
                <div className="space-y-3">
                  <label className="block text-sm font-medium">
                    Quantidade para devolver
                  </label>

                  <input
                    type="number"
                    min={1}
                    max={item.quantity}
                    value={selected.quantity}
                    onChange={(event) =>
                      updateQuantity(
                        item,
                        Math.min(
                          item.quantity,
                          Math.max(1, Number(event.target.value))
                        )
                      )
                    }
                    className="border rounded-lg p-2 w-24"
                  />

                  <label className="block text-sm font-medium">
                    Fotos do produto (máximo 5)
                  </label>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(event) =>
                      updateImages(item.id, event.target.files)
                    }
                  />

                  <div className="flex flex-wrap gap-3">
                    {selected.images.map((file, index) => (
                      <div key={`${file.name}-${index}`}>
                        <img
                          src={URL.createObjectURL(file)}
                          alt="Foto do produto"
                          className="w-20 h-20 object-cover rounded-lg"
                        />

                        <button
                          type="button"
                          onClick={() => removeImage(item.id, index)}
                          className="text-sm text-red-600"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <div>
          <label className="block font-medium mb-2">
            Motivo da devolução
          </label>

          <select
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="w-full border rounded-xl p-3"
          >
            <option value="">Selecione um motivo</option>

            {reasons.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium mb-2">
            Descrição adicional
          </label>

          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            placeholder="Conte mais detalhes sobre o motivo da devolução..."
            className="w-full border rounded-xl p-3"
          />
        </div>

        {error && (
          <p className="text-red-600 text-sm">{error}</p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate("/dashboard/orders")}
            className="px-5 py-3 rounded-xl border"
          >
            Voltar
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={sending}
            className="px-5 py-3 rounded-xl bg-primary text-white disabled:opacity-50"
          >
            {sending ? "Enviando..." : "Enviar solicitação"}
          </button>
        </div>
      </div>
    </div>
  );
}
