import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-slate-100">
      {/* Sidebar */}
      <aside className="w-64 shrink-0">
        <Sidebar />
      </aside>

      {/* Main application area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />

        <main className="w-full min-w-0 flex-1 bg-slate-100 p-3 sm:p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}