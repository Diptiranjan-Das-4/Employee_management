import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
} from "lucide-react";
import api from "../../services/api";

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
};

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const emptyForm = {
  employeeId: "",
  date: `${getCurrentMonth()}-${String(
    new Date().getDate()
  ).padStart(2, "0")}`,
  site: "",
  overtimeHours: "0",
  overtimeRate: "0",
  otherDeduction: "0",
  deductionReason: "",
};

export default function PayrollHistory() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [search, setSearch] = useState("");
  const [employees, setEmployees] = useState([]);
  const [entries, setEntries] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadEmployees = async () => {
    try {
      const response = await api.get("/employees");
      const data = response.data.employees || response.data || [];

      setEmployees(
        data.filter((employee) => employee.status === "Active")
      );
    } catch (error) {
      console.error("Unable to load employees:", error);
      setEmployees([]);
    }
  };

  const loadEntries = async () => {
    try {
      const response = await api.get("/daily-payroll-entries", {
        params: { month },
      });

      setEntries(response.data.entries || []);
    } catch (error) {
      setEntries([]);
      alert(
        error.response?.data?.message ||
          "Unable to load daily overtime entries."
      );
    }
  };

  const loadPayrollHistory = async () => {
    try {
      const response = await api.get("/payroll", {
        params: { month },
      });

      setPayrolls(response.data.payroll || []);
    } catch (error) {
      setPayrolls([]);
      console.error("Unable to load payroll history:", error);
    }
  };

  const refreshAll = async () => {
    setLoading(true);

    await Promise.all([
      loadEntries(),
      loadPayrollHistory(),
    ]);

    setLoading(false);
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    refreshAll();
  }, [month]);

  const filteredEntries = useMemo(() => {
    const query = search.toLowerCase();

    return entries.filter((entry) => {
      const employee = entry.employee || {};
      return (
        (employee.name || "").toLowerCase().includes(query) ||
        (employee.employeeId || "").toLowerCase().includes(query) ||
        (entry.site || "").toLowerCase().includes(query)
      );
    });
  }, [entries, search]);

  const totals = useMemo(
    () =>
      entries.reduce(
        (result, entry) => ({
          hours: result.hours + Number(entry.overtimeHours || 0),
          overtime: result.overtime + Number(entry.overtimeAmount || 0),
          deductions:
            result.deductions + Number(entry.otherDeduction || 0),
        }),
        { hours: 0, overtime: 0, deductions: 0 }
      ),
    [entries]
  );

  const changeForm = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      date: `${month}-${String(new Date().getDate()).padStart(2, "0")}`,
    });
    setShowForm(true);
  };

  const openEditForm = (entry) => {
    setEditingId(entry._id);
    setForm({
      employeeId: entry.employee?._id || "",
      date: entry.date,
      site: entry.site || "",
      overtimeHours: String(entry.overtimeHours || 0),
      overtimeRate: String(entry.overtimeRate || 0),
      otherDeduction: String(entry.otherDeduction || 0),
      deductionReason: entry.deductionReason || "",
    });
    setShowForm(true);
  };

  const saveEntry = async (event) => {
    event.preventDefault();

    if (!form.employeeId || !form.date) {
      alert("Please select an employee and date.");
      return;
    }

    if (form.date.slice(0, 7) !== month) {
      alert("The entry date must belong to the selected month.");
      return;
    }

    const values = {
      ...form,
      overtimeHours: Number(form.overtimeHours || 0),
      overtimeRate: Number(form.overtimeRate || 0),
      otherDeduction: Number(form.otherDeduction || 0),
    };

    if (
      values.overtimeHours < 0 ||
      values.overtimeRate < 0 ||
      values.otherDeduction < 0
    ) {
      alert("Amounts cannot be negative.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await api.put(
          `/daily-payroll-entries/${editingId}`,
          values
        );
      } else {
        await api.post("/daily-payroll-entries", values);
      }

      alert("Daily payroll entry saved successfully.");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await refreshAll();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to save daily payroll entry."
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (id) => {
    if (!window.confirm("Delete this daily payroll entry?")) {
      return;
    }

    try {
      await api.delete(`/daily-payroll-entries/${id}`);
      alert("Entry deleted successfully.");
      await refreshAll();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to delete entry."
      );
    }
  };

  const filteredPayrolls = payrolls.filter((item) => {
    const name =
      item.employeeDetails?.name ||
      item.employee?.name ||
      "";

    const employeeId =
      item.employeeDetails?.employeeId ||
      item.employee?.employeeId ||
      "";

    const query = search.toLowerCase();

    return (
      name.toLowerCase().includes(query) ||
      employeeId.toLowerCase().includes(query)
    );
  });

  return (
    <div className="max-w-[1600px] mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Payroll History & Daily Adjustments
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage daily overtime and other employee deductions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          />

          <button
            onClick={refreshAll}
            disabled={loading}
            className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openNewForm}
            className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm hover:bg-blue-700"
          >
            <Plus size={16} />
            Add Daily Entry
          </button>
        </div>
      </div>

      {/* Monthly summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm text-gray-500">Total OT Hours</p>
          <p className="text-2xl font-bold text-gray-800 mt-1">
            {totals.hours.toFixed(2)}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm text-gray-500">Total OT Amount</p>
          <p className="text-2xl font-bold text-green-700 mt-1">
            {money(totals.overtime)}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-4">
          <p className="text-sm text-gray-500">Other Deductions</p>
          <p className="text-2xl font-bold text-red-600 mt-1">
            {money(totals.deductions)}
          </p>
        </div>
      </div>

      {/* Entry form */}
      {showForm && (
        <div className="bg-white border rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-800">
              {editingId ? "Edit Daily Entry" : "Add Daily Entry"}
            </h2>

            <button
              onClick={() => setShowForm(false)}
              className="text-gray-500 hover:text-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={saveEntry} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Employee
                </label>
                <select
                  name="employeeId"
                  value={form.employeeId}
                  onChange={changeForm}
                  required
                  disabled={Boolean(editingId)}
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                >
                  <option value="">Select employee</option>
                  {employees.map((employee) => (
                    <option key={employee._id} value={employee._id}>
                      {employee.employeeId} - {employee.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Date
                </label>
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  min={`${month}-01`}
                  max={`${month}-${String(
                    new Date(
                      Number(month.slice(0, 4)),
                      Number(month.slice(5, 7)),
                      0
                    ).getDate()
                  ).padStart(2, "0")}`}
                  onChange={changeForm}
                  required
                  disabled={Boolean(editingId)}
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Project / Site
                </label>
                <input
                  name="site"
                  value={form.site}
                  onChange={changeForm}
                  placeholder="Construction site"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Overtime Hours
                </label>
                <input
                  type="number"
                  name="overtimeHours"
                  min="0"
                  step="0.25"
                  value={form.overtimeHours}
                  onChange={changeForm}
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  OT Rate per Hour (₹)
                </label>
                <input
                  type="number"
                  name="overtimeRate"
                  min="0"
                  step="0.01"
                  value={form.overtimeRate}
                  onChange={changeForm}
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Other Deduction (₹)
                </label>
                <input
                  type="number"
                  name="otherDeduction"
                  min="0"
                  step="0.01"
                  value={form.otherDeduction}
                  onChange={changeForm}
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-sm font-medium mb-1">
                  Deduction Reason
                </label>
                <input
                  name="deductionReason"
                  value={form.deductionReason}
                  onChange={changeForm}
                  placeholder="Advance, damage recovery, other reason..."
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3 text-sm">
              Calculated OT amount:{" "}
              <strong>
                {money(
                  Number(form.overtimeHours || 0) *
                    Number(form.overtimeRate || 0)
                )}
              </strong>
              <p className="text-xs text-blue-700 mt-1">
                Entries are automatically saved as approved.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="border rounded-lg px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-5 py-2 text-sm disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Entry"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Daily entries */}
      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="p-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-800">
              Daily OT & Other Deductions
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Entries saved for {month}
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-3 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee or site"
              className="border rounded-lg pl-9 pr-3 py-2 text-sm w-full sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Employee</th>
                <th className="p-3">Site</th>
                <th className="p-3">OT Hours</th>
                <th className="p-3">OT Rate</th>
                <th className="p-3">OT Amount</th>
                <th className="p-3">Other Deduction</th>
                <th className="p-3">Approval</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-500">
                    Loading entries...
                  </td>
                </tr>
              ) : filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-gray-500">
                    No daily entries found for this month.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry._id} className="hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="p-3">
                      <p className="font-medium">
                        {entry.employee?.name || "-"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {entry.employee?.employeeId || ""}
                      </p>
                    </td>
                    <td className="p-3">{entry.site || "-"}</td>
                    <td className="p-3">{entry.overtimeHours || 0}</td>
                    <td className="p-3">{money(entry.overtimeRate)}</td>
                    <td className="p-3 text-green-700 font-medium">
                      {money(entry.overtimeAmount)}
                    </td>
                    <td className="p-3 text-red-600">
                      {money(entry.otherDeduction)}
                    </td>
                    <td className="p-3">
                      <span className="text-xs bg-green-100 text-green-700 rounded-full px-2 py-1">
                        Approved
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditForm(entry)}
                          title="Edit"
                          className="text-blue-600 hover:bg-blue-50 p-1.5 rounded"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => deleteEntry(entry._id)}
                          title="Delete"
                          className="text-red-600 hover:bg-red-50 p-1.5 rounded"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Existing payroll history */}
      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-800">
            Generated Payroll History
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            View saved monthly payslips and payment status.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Employee</th>
                <th className="p-3">Month</th>
                <th className="p-3">Gross</th>
                <th className="p-3">Deductions</th>
                <th className="p-3">Net Salary</th>
                <th className="p-3">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredPayrolls.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    No generated payroll records found.
                  </td>
                </tr>
              ) : (
                filteredPayrolls.map((item) => (
                  <tr key={item._id}>
                    <td className="p-3">
                      {item.employeeDetails?.name ||
                        item.employee?.name ||
                        "-"}
                      <p className="text-xs text-gray-500">
                        {item.employeeDetails?.employeeId ||
                          item.employee?.employeeId ||
                          ""}
                      </p>
                    </td>
                    <td className="p-3">{item.month}</td>
                    <td className="p-3">{money(item.grossSalary)}</td>
                    <td className="p-3 text-red-600">
                      {money(item.totalDeductions)}
                    </td>
                    <td className="p-3 font-semibold text-green-700">
                      {money(item.netSalary)}
                    </td>
                    <td className="p-3">
                      {item.paymentStatus || "Pending"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}