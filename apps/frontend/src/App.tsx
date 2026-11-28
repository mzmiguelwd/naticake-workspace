import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';

import { Toaster } from './components/ui/Toaster';
import { authStore, useAuthStore } from './features/auth/auth.store';
import { router } from './routes/router';

export default function App() {
  const { isInitialized } = useAuthStore();

  useEffect(() => {
    void authStore.initialize();
  }, []);

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-on-surface">
        Restaurando sesión…
      </div>
    );
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
