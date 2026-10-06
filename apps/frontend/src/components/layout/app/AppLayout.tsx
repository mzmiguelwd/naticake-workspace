import { Outlet, NavLink } from "react-router-dom";
import { Store, ChefHat, User, Calculator, LineChart } from "lucide-react";

export function AppLayout() {
  return (
    <div className="bg-surface font-body-md text-on-surface flex flex-col min-h-screen">
      {/* HEADER GLOBAL */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            <img
              alt="Naticake Logo"
              className="h-8 w-auto object-contain flex-shrink-0"
              src="https://lh3.googleusercontent.com/aida/AEtjO1VKP8jTCdsG4i7Dtk-Xic1NEYlf3rDpjFjMcpngDXb-rutg4rcNPHsrIsTTlmMLPwt1Wj3_kB3JLCBmmgQLk2i5fPUT8GJa3q6S0nV0hjrgEmTLOB9CI8kiab9PD1Ouc2bhpjjRigmO4mF9mH8w9js2PdmtW2cgVgyN0cxrgooMprLVNABoCjweGWOXhErsmUicYjc9ZShnVZaxSx-9AEoCzF2MKiIzzdIQYnqTwAUKCFSGYfPdfZr7Zg"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-headline-sm text-headline-sm font-semibold tracking-tight text-on-surface truncate leading-tight">
                Naticake
              </span>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
                <span className="font-label-sm text-label-sm text-on-surface-variant font-medium truncate">
                  Turno Mañana
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-space-sm flex-shrink-0">
            <img
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
              src="https://ui-avatars.com/api/?name=Staff&background=d9776e&color=fff"
            />
          </div>
        </div>
      </header>

      {/* CONTENEDOR PRINCIPAL */}
      <main className="flex flex-col relative w-full pt-16 pb-24 bg-surface min-h-screen">
        <Outlet />
      </main>

      {/* BOTTOM NAVIGATION GLOBAL */}
      <nav className="fixed bottom-0 w-full z-50 pb-safe bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_-2px_12px_rgba(43,33,30,0.06)]">
        <div className="flex items-center justify-around h-16 px-space-xs">
          <NavLink
            to="/pos"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-[56px] h-12 rounded-xl transition-colors ${isActive ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`
            }
          >
            <Store className="w-6 h-6" />
            <span className="font-label-sm text-label-sm mt-0.5 font-medium">
              Catálogo
            </span>
          </NavLink>

          <NavLink
            to="/caja"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-[56px] h-12 rounded-xl transition-colors ${isActive ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`
            }
          >
            <Calculator className="w-6 h-6" />
            <span className="font-label-sm text-label-sm mt-0.5 font-medium">
              Caja
            </span>
          </NavLink>

          <NavLink
            to="/cocina"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center min-w-[56px] h-12 rounded-xl transition-colors ${isActive ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`
            }
          >
            <div className="relative flex items-center justify-center">
              <ChefHat className="w-6 h-6" />
              <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary font-label-sm text-[10px] leading-tight font-bold shadow-sm">
                4
              </span>
            </div>
            <span className="font-label-sm text-label-sm mt-0.5 font-medium">
              Cocina
            </span>
          </NavLink>

          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-[56px] h-12 rounded-xl transition-colors ${isActive ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`
            }
          >
            <LineChart className="w-6 h-6" />
            <span className="font-label-sm text-label-sm mt-0.5 font-medium">
              Métricas
            </span>
          </NavLink>

          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-[56px] h-12 rounded-xl transition-colors ${isActive ? "text-primary" : "text-on-surface-variant hover:text-on-surface"}`
            }
          >
            <User className="w-6 h-6" />
            <span className="font-label-sm text-label-sm mt-0.5 font-medium">
              Perfil
            </span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
