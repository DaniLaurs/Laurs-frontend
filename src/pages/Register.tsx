import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/logo/logo-laurs.png";
import api from "../services/api";
import axios from "axios";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function formatCPF(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

async function handleRegister() {
if (!name || !email || !password || !cpf) {
  alert("Preencha todos os campos.");
  return;
}

  try {
    setLoading(true);

    const response = await api.post("/auth/register", {
      name,
      email,
      password,
      cpf,
    });

    const data = response.data;

    console.log("USUÁRIO CADASTRADO:", data);

    alert("Conta criada com sucesso 😄🔥");

    navigate("/login");
  } catch (error) {
    console.log("ERRO AO CRIAR CONTA:", error);

    alert(
      axios.isAxiosError(error)
        ? error.response?.data?.error || "Erro ao criar conta"
        : "Erro ao criar conta"
    );
  } finally {
    setLoading(false);
  }
}


  return (
    <section className="min-h-screen flex items-center justify-center bg-[#f5f7ff] px-6 relative overflow-hidden">

      {/* Glow */}
      <div className="absolute w-[400px] h-[400px] bg-purple-400 opacity-20 blur-3xl rounded-full top-[-100px] left-[-100px]"></div>

      <div className="absolute w-[300px] h-[300px] bg-purple-500 opacity-20 blur-3xl rounded-full bottom-[-100px] right-[-100px]"></div>

      {/* Card */}
      <div className="w-full max-w-md bg-white/40 backdrop-blur-2xl border border-white/30 shadow-2xl rounded-3xl p-10 relative z-10">

        <div className="flex justify-center mb-8">
        <img
          src={logo}
          alt="Laurs"
          className="h-16 w-auto"
        />
      </div>

      <h1 className="text-4xl font-bold text-center mb-3">
        Criar conta
      </h1>

      <p className="text-gray-500 text-center mb-10">
        Comece sua loja na Laurs
      </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRegister();
          }}
          className="flex flex-col gap-5"
        >

          <input
            type="text"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-white/50 border border-white/30 rounded-2xl px-5 py-4 outline-none"
          />

          <input
            type="email"
            placeholder="Seu email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white/50 border border-white/30 rounded-2xl px-5 py-4 outline-none"
          />

          <input
            type="text"
            inputMode="numeric"
            placeholder="Seu CPF"
            value={cpf}
            onChange={(e) => setCpf(formatCPF(e.target.value))}
            maxLength={14}
            className="bg-white/50 border border-white/30 rounded-2xl px-5 py-4 outline-none"
          />

          <input
            type="password"
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-white/50 border border-white/30 rounded-2xl px-5 py-4 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-gradient-to-r  to-purple-200 bg-purple-600 text-white py-4 rounded-2xl font-semibold hover:scale-102 hover:shadow-[0_0_30px_rgba(34,211,238,0.5)] transition duration-300"
          >
            {loading ? "Criando..." : "Criar conta"}
          </button>

        </form>

        <p className="text-center text-gray-500 mt-8">
          Já possui conta?{" "}
          
          <Link
            to="/login"
            className="text-purple-600 font-semibold"
          >
            Entrar
          </Link>

        </p>

      </div>
    </section>
  );
}

export default Register;