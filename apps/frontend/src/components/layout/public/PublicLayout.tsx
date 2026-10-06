import { Outlet } from "react-router-dom";

export function PublicLayout() {
  return (
    <div className="bg-surface pt-safe pb-safe flex flex-col min-h-screen w-full selection:bg-primary-container selection:text-on-primary">
      <Outlet />
    </div>
  );
}
