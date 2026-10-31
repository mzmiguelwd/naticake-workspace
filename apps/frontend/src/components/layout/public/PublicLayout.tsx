import { Outlet } from 'react-router-dom';

export function PublicLayout() {
  return (
    <div className="bg-surface relative flex flex-col min-h-screen w-full overflow-x-hidden selection:bg-primary/20 selection:text-primary">
      <Outlet />
    </div>
  );
}
