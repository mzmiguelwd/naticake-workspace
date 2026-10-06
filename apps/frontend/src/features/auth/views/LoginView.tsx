import { LifeBuoy, Store } from "lucide-react";
import { LoginForm } from "../components/LoginForm";

export function LoginView() {
  return (
    <main className="flex flex-col relative w-full flex-1">
      <div className="flex flex-col w-full px-gutter-mobile pb-space-xl flex-1 justify-center">
        <div className="flex flex-col items-center justify-center w-full max-w-sm mx-auto pt-space-md">
          {/* Header & Logo */}
          <div className="relative flex flex-col items-center w-full mb-space-lg text-center">
            <div className="absolute -top-6 w-36 h-36 bg-secondary-container/40 rounded-full blur-2xl pointer-events-none"></div>

            <div className="relative inline-flex items-center gap-1.5 px-3 py-1 mb-space-md rounded-full bg-surface-container-high text-on-surface-variant shadow-sm">
              <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse"></span>
              <span className="font-label-sm text-label-sm tracking-wide uppercase">
                Uso Interno de Personal
              </span>
            </div>

            <div className="relative p-1.5 rounded-full bg-surface-container-lowest shadow-md mb-space-sm">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-surface-container-low flex items-center justify-center">
                <img
                  alt="Naticake Logo"
                  className="w-full h-full object-cover"
                  src="https://lh3.googleusercontent.com/aida/AEtjO1VKP8jTCdsG4i7Dtk-Xic1NEYlf3rDpjFjMcpngDXb-rutg4rcNPHsrIsTTlmMLPwt1Wj3_kB3JLCBmmgQLk2i5fPUT8GJa3q6S0nV0hjrgEmTLOB9CI8kiab9PD1Ouc2bhpjjRigmO4mF9mH8w9js2PdmtW2cgVgyN0cxrgooMprLVNABoCjweGWOXhErsmUicYjc9ZShnVZaxSx-9AEoCzF2MKiIzzdIQYnqTwAUKCFSGYfPdfZr7Zg"
                />
              </div>
            </div>

            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface tracking-tight font-semibold">
              Naticake
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
              Sistema de Gestión & Punto de Venta
            </p>
          </div>

          {/* Contenedor del Formulario */}
          <div className="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-md flex flex-col">
            <LoginForm />

            <div className="w-full h-px bg-surface-container-high my-space-md"></div>

            <button
              className="flex items-center justify-center gap-1.5 text-center text-secondary py-1 active:opacity-75"
              type="button"
            >
              <LifeBuoy className="w-[18px] h-[18px]" />
              <span className="font-label-md text-label-md font-medium underline underline-offset-2">
                ¿Problemas para acceder? Contactar soporte
              </span>
            </button>
          </div>

          {/* Footer Info */}
          <div className="w-full mt-space-md p-space-sm rounded-xl bg-surface-container-low flex items-start gap-2.5">
            <Store className="text-primary w-5 h-5 mt-0.5 shrink-0" />
            <p className="font-body-md text-body-md text-on-surface-variant leading-tight">
              Terminal asignada a vitrina principal y KDS cocina. Recuerda
              higienizar la pantalla al cambiar turno.
            </p>
          </div>

          <div className="mt-space-lg flex flex-col items-center gap-1 text-center">
            <div className="flex items-center gap-2 text-outline font-label-sm text-label-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary-container animate-pulse"></span>
              <span>Servidor Online</span>
              <span>•</span>
              <span>Terminal #04</span>
            </div>
            <p className="font-label-sm text-label-sm text-outline mt-0.5">
              v1.0.0 PWA • Naticake Repostería
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
