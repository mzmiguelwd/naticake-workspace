import { LifeBuoy } from 'lucide-react';

import { LoginForm } from './components/LoginForm';

const CURRENT_YEAR = new Date().getFullYear();

export function LoginView() {
  return (
    <main className="relative flex flex-col w-full min-h-screen items-center justify-center p-4 z-10 bg-surface">
      {/* Main Mobile Container */}
      <div className="flex flex-col items-center justify-center w-full max-w-sm mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header & Logo */}
        <div className="flex flex-col items-center w-full mb-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-6 rounded-full bg-surface-container-high text-on-surface-variant shadow-sm">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
            <span className="text-[10px] font-bold tracking-widest uppercase">Uso Interno</span>
          </div>

          <div className="p-1.5 rounded-3xl bg-surface-container-lowest shadow-xl shadow-primary/5 border border-surface-container-high mb-5">
            <div className="w-20 h-20 rounded-[18px] overflow-hidden bg-surface-container-low flex items-center justify-center">
              <img
                alt="Naticake Logo"
                className="w-full h-full object-cover"
                src="https://scontent.cdninstagram.com/v/t51.2885-19/461765090_3873708039539286_8043343302202324824_n.jpg?stp=dst-jpg_s150x150_tt6&_nc_cat=109&ccb=7-5&_nc_sid=f7ccc5&efg=eyJ2ZW5jb2RlX3RhZyI6InByb2ZpbGVfcGljLnd3dy44NTQuQzMifQ%3D%3D&_nc_ohc=pW3O2NmMH04Q7kNvwGKblP3&_nc_oc=AdqnWFP4JSGFnIdwFf-QJoka9oUZ_x0FCX-ewaMT1k7xc2ntj420qwG6qyz1T4Zl3Xs&_nc_zt=24&_nc_ht=scontent.cdninstagram.com&_nc_ss=7b6a8&oh=00_AQREx6TUNdc7LLWtYWJ-ka89zws-9eEwKAam0kqiZrVx1Q&oe=6AEB5780"
              />
            </div>
          </div>

          <h1 className="text-3xl text-on-surface font-bold tracking-tight">Naticake</h1>
          <p className="text-sm text-on-surface-variant font-medium mt-1">
            Sistema de Gestión & POS
          </p>
        </div>

        {/* Solid Form Container */}
        <div className="w-full bg-surface-container-lowest rounded-3xl shadow-sm border border-surface-container-high p-6 flex flex-col">
          <LoginForm />

          <div className="w-full h-px bg-surface-container-high my-6"></div>

          <button
            className="flex items-center justify-center gap-2 text-center text-on-surface-variant hover:text-primary transition-colors active:scale-95"
            type="button"
          >
            <LifeBuoy className="w-4 h-4" />
            <span className="text-xs font-bold underline underline-offset-4">
              ¿Problemas para acceder?
            </span>
          </button>
        </div>

        {/* Status Indicators */}
        <div className="mt-8 text-center">
          <p className="text-xs font-medium text-outline">Naticake Repostería • {CURRENT_YEAR}</p>
        </div>
      </div>
    </main>
  );
}
