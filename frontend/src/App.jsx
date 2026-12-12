import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Employees from "./pages/Employees/Employees";
import AdminLayout from "./layouts/AdminLayout";
import Login from "./pages/Auth/Login";
import Dashboard from "./pages/Dashboard/Dashboard";
import Attendance from "./pages/Attendance/Attendance";
import LeaveManagement from "./pages/Leaves/LeaveManagement";

import Payroll from "./pages/Payroll/Payroll";
import PayrollHistory from "./pages/Payroll/PayrollHistory";
import PayrollSettings from "./pages/Payroll/PayrollSettings";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<Navigate to="/dashboard" replace />}
            />

            <Route path="dashboard" element={<Dashboard />} />
            <Route path="employees" element={<Employees />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="leaves" element={<LeaveManagement />} />

            <Route path="payroll" element={<Payroll />} />
            <Route
              path="payroll-history"
              element={<PayrollHistory />}
            />
            <Route
              path="payroll-settings"
              element={<PayrollSettings />}
            />
          </Route>

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;