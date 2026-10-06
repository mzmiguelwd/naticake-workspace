import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from "lucide-react";

export function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");

    // Simulación: Redirige automáticamente al POS después de 1 segundo sin validar
    setTimeout(() => {
      setStatus("success");
      setTimeout(() => navigate("/pos"), 500); // Redirección real
    }, 1000);
  };

  return (
    <form className="flex flex-col gap-space-md" onSubmit={handleLogin}>
      <div className="flex flex-col gap-1.5">
        <label
          className="text-label-md text-on-surface font-medium flex items-center justify-between"
          htmlFor="email"
        >
          <span>Correo Electrónico</span>
        </label>
        <div className="relative flex items-center">
          <Mail className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="email"
            type="email"
            className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-on-surface text-body-md placeholder-outline focus:outline-none focus:bg-surface-container-high transition-colors"
            placeholder="Opcional en desarrollo..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            // required eliminado
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          className="text-label-md text-on-surface font-medium"
          htmlFor="password"
        >
          Contraseña
        </label>
        <div className="relative flex items-center">
          <Lock className="absolute left-3.5 text-outline w-5 h-5 pointer-events-none" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="w-full h-12 pl-11 pr-12 rounded-xl bg-surface-container-low text-on-surface text-body-md placeholder-outline focus:outline-none focus:bg-surface-container-high transition-colors"
            placeholder="Opcional en desarrollo..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            // required eliminado
          />
          <button
            type="button"
            className="absolute right-1 w-11 h-11 flex items-center justify-center text-outline active:scale-95"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="w-5 h-5" />
            ) : (
              <Eye className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={status !== "idle"}
        className={`w-full h-14 mt-4 rounded-xl text-on-primary text-label-lg flex items-center justify-center gap-2 shadow-md transition-all duration-300 ${status === "success" ? "bg-tertiary" : "bg-primary-container active:scale-[0.98]"}`}
      >
        {status === "idle" && (
          <>
            <span>Iniciar Sesión (Dev)</span>
            <ArrowRight className="w-5 h-5" />
          </>
        )}
        {status === "loading" && (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Accediendo...</span>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle2 className="w-5 h-5" />
            <span>¡Bienvenido!</span>
          </>
        )}
      </button>
    </form>
  );
}
