import { LogOut, Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="sticky top-0 z-40 flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 shadow-sm sm:px-5 lg:px-7">

      {/* Application Name */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="hidden rounded-lg bg-blue-50 p-2 text-blue-600 sm:block">
          <Building2 size={21} />
        </div>

        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-slate-800 sm:text-base lg:text-lg">
            Employee Management System
          </h2>

          <p className="hidden text-xs text-slate-400 sm:block">
            Human Resource Management
          </p>
        </div>
      </div>

      {/* User Details and Logout */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">

        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-slate-800">
            {user?.name || "Administrator"}
          </p>

          <p className="text-xs capitalize text-slate-500">
            {user?.role?.replaceAll("_", " ") || "Admin"}
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="flex shrink-0 items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:border-red-200 hover:bg-red-100"
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>

      </div>
    </header>
  );
}