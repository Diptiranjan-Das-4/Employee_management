import { useEffect, useMemo, useState } from "react";
import { X, Printer, RefreshCw } from "lucide-react";
import api from "../../services/api";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

export default function MonthlyAttendanceModal({ onClose, initialMonth }) {
  const [month, setMonth] = useState(initialMonth || getCurrentMonth());
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const days = useMemo(() => {
    if (!month) return [];

    const [year, monthNumber] = month.split("-").map(Number);
    const totalDays = new Date(year, monthNumber, 0).getDate();

    return Array.from({ length: totalDays }, (_, index) => index + 1);
  }, [month]);

  const loadMonthlyAttendance = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/attendance/monthly-sheet", {
        params: { month },
      });

      setEmployees(response.data.employees || []);
      setRecords(response.data.attendance || []);
    } catch (err) {
      console.error("Monthly attendance error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load monthly attendance."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (month) loadMonthlyAttendance();
  }, [month]);

  const getStatus = (employeeId, day) => {
    const date = `${month}-${String(day).padStart(2, "0")}`;

    const record = records.find(
      (item) =>
        String(item.employee?._id || item.employee) === String(employeeId) &&
        item.date === date
    );

    if (record) {
      if (record.status === "Present") return "P";
      if (record.status === "Absent") return "A";
      if (record.status === "Holiday") return "H";
    }

    // Future dates remain blank until attendance is recorded.
    const today = new Date();
    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    return date <= todayString ? "A" : "-";
  };

  const getCounts = (employeeId) => {
    let present = 0;
    let absent = 0;
    let holiday = 0;

    days.forEach((day) => {
      const status = getStatus(employeeId, day);

      if (status === "P") present++;
      if (status === "A") absent++;
      if (status === "H") holiday++;
    });

    return { present, absent, holiday };
  };

  const printSheet = () => {
    const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString(
      "en-IN",
      { month: "long", year: "numeric" }
    );

    const escapeHtml = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]);

    const header = `
      <tr>
        <th>Employee ID</th>
        <th>Employee Name</th>
        ${days.map((day) => `<th>${day}</th>`).join("")}
        <th>Present</th>
        <th>Absent</th>
        <th>Holiday</th>
      </tr>
    `;

    const rows = employees.map((employee) => {
      const counts = getCounts(employee._id);

      return `
        <tr>
          <td>${escapeHtml(employee.employeeId)}</td>
          <td class="name">${escapeHtml(employee.name)}</td>
          ${days.map((day) => {
            const status = getStatus(employee._id, day);
            return `<td class="${status}">${status}</td>`;
          }).join("")}
          <td>${counts.present}</td>
          <td>${counts.absent}</td>
          <td>${counts.holiday}</td>
        </tr>
      `;
    }).join("");

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setError("Please allow pop-ups to print the attendance sheet.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Monthly Attendance - ${escapeHtml(monthLabel)}</title>
          <style>
            @page { size: landscape; margin: 10mm; }
            body { font-family: Arial, sans-serif; color: #111; }
            h2 { text-align: center; margin-bottom: 5px; }
            p { text-align: center; margin-top: 0; font-size: 12px; }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 9px;
            }
            th, td {
              border: 1px solid #777;
              padding: 5px 3px;
              text-align: center;
            }
            th { background: #eee; }
            td.name { text-align: left; min-width: 100px; }
            .P { color: green; font-weight: bold; }
            .A { color: red; font-weight: bold; }
            .H { color: #c56a00; font-weight: bold; }
          </style>
        </head>
        <body>
          <h2>Monthly Employee Attendance Sheet</h2>
          <p>${escapeHtml(monthLabel)}</p>
          <table>
            <thead>${header}</thead>
            <tbody>${rows}</tbody>
          </table>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-[90vh] w-full max-w-[1400px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">

        <div className="flex shrink-0 items-center justify-between border-b p-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Monthly Attendance Sheet
            </h2>
            <p className="text-xs text-slate-500">
              P = Present, A = Absent, H = Holiday
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-600">
              Select Month:
            </label>

            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />

            <button
              onClick={loadMonthlyAttendance}
              disabled={loading}
              className="rounded-lg border p-2 hover:bg-slate-100 disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          <button
            onClick={printSheet}
            disabled={loading || employees.length === 0}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Printer size={16} />
            Print Attendance
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {loading ? (
            <p className="py-10 text-center text-slate-500">
              Loading monthly attendance...
            </p>
          ) : error ? (
            <p className="py-10 text-center text-red-600">{error}</p>
          ) : employees.length === 0 ? (
            <p className="py-10 text-center text-slate-500">
              No active employees found.
            </p>
          ) : (
            <table className="w-full min-w-max border-collapse text-center text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr>
                  <th className="sticky left-0 z-20 border bg-slate-100 px-3 py-3">
                    Employee ID
                  </th>
                  <th className="sticky left-[100px] z-20 border bg-slate-100 px-3 py-3">
                    Employee Name
                  </th>

                  {days.map((day) => (
                    <th key={day} className="border px-2 py-3">
                      {day}
                    </th>
                  ))}

                  <th className="border bg-green-50 px-2 py-3">P</th>
                  <th className="border bg-red-50 px-2 py-3">A</th>
                  <th className="border bg-orange-50 px-2 py-3">H</th>
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => {
                  const counts = getCounts(employee._id);

                  return (
                    <tr key={employee._id} className="hover:bg-slate-50">
                      <td className="sticky left-0 border bg-white px-3 py-2 font-medium">
                        {employee.employeeId}
                      </td>

                      <td className="sticky left-[100px] border bg-white px-3 py-2 text-left font-medium">
                        {employee.name}
                      </td>

                      {days.map((day) => {
                        const status = getStatus(employee._id, day);

                        return (
                          <td
                            key={day}
                            className={`border px-2 py-2 font-bold ${
                              status === "P"
                                ? "text-green-600"
                                : status === "A"
                                ? "text-red-600"
                                : status === "H"
                                ? "text-orange-600"
                                : "text-slate-300"
                            }`}
                          >
                            {status}
                          </td>
                        );
                      })}

                      <td className="border bg-green-50 px-2 py-2 font-bold text-green-700">
                        {counts.present}
                      </td>
                      <td className="border bg-red-50 px-2 py-2 font-bold text-red-700">
                        {counts.absent}
                      </td>
                      <td className="border bg-orange-50 px-2 py-2 font-bold text-orange-700">
                        {counts.holiday}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex shrink-0 justify-between border-t bg-slate-50 px-4 py-3 text-xs text-slate-500">
          <span>Total Employees: {employees.length}</span>
          <span>Monthly Attendance Register</span>
        </div>
      </div>
    </div>
  );
}