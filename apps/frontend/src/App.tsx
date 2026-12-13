import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';

import { LAYOUT_MESSAGES } from './components/layout/layout.messages';
import { Toaster } from './components/ui/Toaster';
import { authStore, useAuthStore } from './features/auth/auth.store';
import { router } from './routes/router';

/** Restores the session, then renders the routes and the toasts. */
export default function App() {
  const { isInitialized } = useAuthStore();

  useEffect(() => {
    void authStore.initialize();
  }, []);

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-on-surface">
        {LAYOUT_MESSAGES.restoringSession}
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
