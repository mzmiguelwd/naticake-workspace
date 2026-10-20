import { RouterProvider } from 'react-router-dom';

import { router } from './routes/router';

export default function App() {
  // La inicialización de la sesión con Zustand se disparará internamente
  // en el store o mediante un useEffect aquí en el futuro.

  return <RouterProvider router={router} />;
}
