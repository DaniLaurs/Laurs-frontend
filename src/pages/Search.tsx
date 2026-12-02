
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/Products/ProductCard";
import PageHeader from "../components/ui/PageHeader";
import api from "../services/api";
import { SearchIcon } from "lucide-react";

interface ProductImage {
  id: string;
  imageUrl: string;
}

interface Product {
  id: string;
  storeId: string;
  name: string;
  price: number;
  category?: string;
  audience?: string | null;
 images: ProductImage[];
}

export default function Search() {

  const { token } = useAuth();

  console.log("SEARCH PAGE CARREGOU");

  const [searchParams] = useSearchParams();

  const query = searchParams.get("q");
  console.log("QUERY SEARCH:", query);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAudience, setSelectedAudience] = useState("Todos");
  const [localSearch, setLocalSearch] = useState("");
 
  const filteredProducts = products.filter((product) => {
  const matchesAudience =
    selectedAudience === "Todos" ||
    product.audience?.toLowerCase() === selectedAudience.toLowerCase();

  const matchesSearch =
    product.name.toLowerCase().includes(localSearch.toLowerCase()) ||
    product.category?.toLowerCase().includes(localSearch.toLowerCase());

  return matchesAudience && matchesSearch;
});

  useEffect(() => {

    async function searchProducts() {

      if (!query || !token) {
        setProducts([]);
        setLoading(false);
        return;
      }

      try {

        const response = await api.get(
          `/products/search?search=${encodeURIComponent(query)}`
        );

        const data = response.data;

        console.log("PRODUTOS SEARCH:", data);

        setProducts(Array.isArray(data) ? data : []);

      } catch (error) {

        console.log("ERRO SEARCH:", error);
        setProducts([]);

      } finally {

        setLoading(false);

      }

    }

    searchProducts();

  }, [query, token]);


  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-textLight text-lg">
          Carregando produtos...
        </p>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-background">

      <div className="max-w-7xl mx-auto px-6 py-10">

      <PageHeader
        title="Pesquisa"
        subtitle="Encontre produtos da plataforma."
      />

      <h1 className="text-3xl font-bold text-text">
        Resultados da pesquisa
      </h1>

      <p className="mt-2 text-textLight">
        Você pesquisou por:
        <span className="font-semibold text-primary">
          {" "}{query}
        </span>
      </p>

      <p className="mt-2 text-sm text-textLight">
        {filteredProducts.length} produto(s) encontrado(s)
      </p>

          <div className="mt-5 mb-4 w-full max-w-2xl">
      <div className="flex items-center gap-3 bg-surface border border-border px-4 py-3 rounded-2xl shadow-sm">
        <SearchIcon size={20} className="text-primary" />

        <input
          type="text"
          placeholder="Buscar nos resultados..."
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="w-full bg-transparent outline-none text-text placeholder:text-textLight"
        />
      </div>
    </div>

          <div className="flex flex-wrap gap-3 mt-3 mb-6">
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

        <div className="mt-12 rounded-3xl border border-border bg-surface p-10 text-center">

          <h2 className="text-xl font-bold text-text">
            Nenhum produto encontrado
          </h2>

          <p className="mt-2 text-textLight">
            Tente pesquisar outro nome ou categoria.
          </p>

        </div>

      ) : (

        <div
          className="
            grid
            grid-cols-1
            sm:grid-cols-2
            lg:grid-cols-3
            xl:grid-cols-4
            gap-8
            mt-8
          "
        >

          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              storeId={product.storeId}
              name={product.name}
              price={product.price}
              category={product.category ?? ""}
              image={product.images?.[0]}
            />
          ))}

        </div>

      )}
       </div>

    </div>
  );
}
