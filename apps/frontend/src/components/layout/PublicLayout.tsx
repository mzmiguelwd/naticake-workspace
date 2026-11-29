import { Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="pt-safe pb-safe relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-surface selection:bg-primary/20 selection:text-primary">
      <Outlet />
    </div>
  );
}
