import { useNavigate } from "react-router-dom";
import { Store, AlertCircle } from "lucide-react";

export function NotFoundView() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-margin-mobile text-center">
      <div className="w-24 h-24 bg-error-container/30 rounded-full flex items-center justify-center mb-space-lg relative">
        <div className="absolute inset-0 bg-error-container/20 rounded-full animate-ping"></div>
        <AlertCircle className="w-10 h-10 text-primary" />
      </div>

      <h1 className="font-display-lg text-display-lg font-bold text-on-surface mb-2 tracking-tight">
        404
      </h1>
      <h2 className="font-headline-sm text-headline-sm font-semibold text-on-surface mb-2">
        Página no encontrada
      </h2>
      <p className="font-body-md text-body-md text-on-surface-variant mb-space-xl max-w-xs mx-auto">
        Parece que te has perdido. La ruta que estás buscando no existe o no
        tienes acceso.
      </p>

      <button
        onClick={() => navigate("/pos", { replace: true })}
        className="h-14 px-8 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg font-semibold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
      >
        <Store className="w-5 h-5" />
        <span>Volver al Catálogo</span>
      </button>

      {/* Nota visual para el futuro desarrollo */}
      <p className="mt-space-lg font-label-sm text-label-sm text-outline">
        Próximamente: Redirección inteligente por rol
      </p>
    </div>
  );
}
