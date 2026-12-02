import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { Search } from "lucide-react";


interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  audience?: string | null;
  images: {
    id: string;
    imageUrl: string;
  }[];
}

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAudience, setSelectedAudience] = useState("Todos");
  const [searchTerm, setSearchTerm] = useState("");

 const filteredProducts = products.filter((product) => {
  const matchesAudience =
    selectedAudience === "Todos" ||
    product.audience?.toLowerCase() === selectedAudience.toLowerCase();

  const matchesSearch =
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category?.toLowerCase().includes(searchTerm.toLowerCase());

  return matchesAudience && matchesSearch;
});

  useEffect(() => {
  async function fetchProducts() {
    try {
      const response = await api.get("/products/search");

      setProducts(response.data);
    } catch (error) {
      console.error("Erro ao carregar produtos:", error);
    } finally {
      setLoading(false);
    }
  }

  fetchProducts();
}, []);

if (loading) {
  return (
    <div className="py-10 text-center text-textLight">
      Carregando produtos...
    </div>
  );
}

return (
  <section className="py-12 px-6">
    <div className="max-w-7xl mx-auto">

      <h2 className="text-3xl font-bold text-text mb-2">
        Produtos em destaque
      </h2>

      <p className="text-textLight mb-8">
        Confira os produtos disponíveis na Laurs
      </p>

          <div className="mb-6 max-w-2xl">
      <div className="flex items-center gap-3 bg-surface border border-border px-4 py-3 rounded-2xl shadow-sm">
        <Search size={20} className="text-primary" />

        <input
          type="text"
          placeholder="Buscar produtos na Laurs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-transparent outline-none text-text placeholder:text-textLight"
        />
      </div>
    </div>

      <div className="flex flex-wrap gap-3 mb-8">
  {["Todos", "Feminino", "Masculino", "Infantil"].map((audience) => (
    <button
      key={audience}
      onClick={() => setSelectedAudience(audience)}
      className={`px-5 py-2 rounded-full font-medium transition-all ${
        selectedAudience === audience
          ? "bg-primary text-white"
          : "bg-secondary text-text hover:bg-primary hover:text-white"
      }`}
    >
      {audience}
    </button>
  ))}
</div>


      {filteredProducts.length === 0 ? (
  <p className="text-center text-textLight py-10">
    Nenhum produto disponível no momento.
  </p>
) : (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
    {filteredProducts.map((product) => (
      <Link
        key={product.id}
        to={`/product/${product.id}`}
        className="bg-surface rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg transition-all hover:-translate-y-1"
      >
        {/* IMAGEM */}
        {product.images?.length > 0 ? (
          <img
            src={product.images[0].imageUrl}
            alt={product.name}
            className="w-full h-56 object-cover"
          />
        ) : (
          <div className="w-full h-56 bg-secondary flex items-center justify-center text-textLight">
            Sem imagem
          </div>
        )}

        {/* INFORMAÇÕES */}
        <div className="p-4">
          <h3 className="font-semibold text-text text-lg">
            {product.name}
          </h3>

          <p className="text-sm text-textLight mt-1">
            {product.category}
          </p>

          <p className="text-xl font-bold text-primary mt-3">
            {Number(product.price).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </p>
        </div>
      </Link>
    ))}
  </div>
)}

    </div>
  </section>
);
}