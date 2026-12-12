
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Wallet,
  Settings,
  ClipboardList,
  History,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Employees", path: "/employees", icon: Users },
  { name: "Attendance", path: "/attendance", icon: CalendarDays },
  { name: "Leave Management", path: "/leaves", icon: ClipboardList },
  { name: "Payroll", path: "/payroll", icon: Wallet },
  { name: "Payroll History", path: "/payroll-history", icon: History },
  { name: "Payroll Settings", path: "/payroll-settings", icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="min-h-screen w-64 bg-slate-900 p-5 text-white">
      <h1 className="mb-10 text-2xl font-bold">HRMS</h1>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-3 transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
