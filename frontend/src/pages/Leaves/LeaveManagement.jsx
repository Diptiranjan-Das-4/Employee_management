import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  CalendarDays,
  CheckCircle,
  XCircle,
  Trash2,
  X,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function LeaveManagement() {
  const { user } = useAuth();

  const isEmployee = user?.role === "employee";

  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    employeeId: "",
    leaveType: "Casual",
    startDate: "",
    endDate: "",
    reason: "",
  });

  // LOAD DATA
  const loadData = async () => {
    try {
      setLoading(true);

      const leaveResponse = await api.get("/leaves");

      setLeaves(leaveResponse.data.leaves || []);

      // Only HR/Admin needs the employee selection list.
      if (!isEmployee) {
        const employeeResponse = await api.get("/employees");

        const employeeList =
          employeeResponse.data.employees || [];

        setEmployees(
          employeeList.filter(
            (employee) => employee.status === "Active"
          )
        );
      }
    } catch (error) {
      console.error("Leave loading error:", error);

      alert(
        error.response?.data?.message ||
          "Unable to load leave management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // FORM CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // RESET FORM
  const resetForm = () => {
    setForm({
      employeeId: "",
      leaveType: "Casual",
      startDate: "",
      endDate: "",
      reason: "",
    });
  };

  // SUBMIT LEAVE
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEmployee && !form.employeeId) {
      alert("Please select an employee.");
      return;
    }

    if (!form.startDate || !form.endDate) {
      alert("Please select the leave dates.");
      return;
    }

    if (form.startDate > form.endDate) {
      alert("End date cannot be before start date.");
      return;
    }

    try {
      setSaving(true);

      // Backend accepts employeeId for HR/Admin.
      // Employee accounts are matched by their login email.
      const payload = {
        employeeId: isEmployee ? undefined : form.employeeId,
        leaveType: form.leaveType,
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
      };

      await api.post("/leaves", payload);

      alert("Leave application submitted successfully.");

      resetForm();
      setShowForm(false);

      await loadData();
    } catch (error) {
      console.error(
        "Leave submission error:",
        error.response?.data || error
      );

      alert(
        error.response?.data?.message ||
          "Unable to submit leave application."
      );
    } finally {
      setSaving(false);
    }
  };

  // APPROVE / REJECT
  const updateStatus = async (id, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this leave?`
    );

    if (!confirmed) return;

    try {
      await api.patch(`/leaves/${id}/status`, { status });

      alert(`Leave ${status.toLowerCase()} successfully.`);

      await loadData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to update leave status."
      );
    }
  };

  // DELETE
  const deleteLeave = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this leave record?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/leaves/${id}`);

      alert("Leave record deleted successfully.");

      await loadData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to delete leave record."
      );
    }
  };

  // SEARCH AND FILTER
  const filteredLeaves = leaves.filter((leave) => {
    const employeeName = leave.employee?.name || "";
    const employeeCode = leave.employee?.employeeId || "";

    const matchesSearch =
      employeeName.toLowerCase().includes(search.toLowerCase()) ||
      employeeCode.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || leave.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const statusStyle = (status) => {
    const styles = {
      Pending: "bg-amber-100 text-amber-700",
      Approved: "bg-green-100 text-green-700",
      Rejected: "bg-red-100 text-red-700",
      Cancelled: "bg-gray-100 text-gray-600",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 md:p-6">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Leave Management
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            {isEmployee
              ? "Submit and track your leave applications."
              : "Manage employee leave applications and approvals."}
          </p>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
        >
          <Plus size={18} />
          Apply for Leave
        </button>

      </div>

      {/* LEAVE TABLE */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">

        <div className="p-4 flex flex-col md:flex-row gap-3 justify-between">

          <div className="relative w-full md:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-3 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-300 rounded-lg pl-10 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-sm text-left">

            <thead className="bg-gray-50 text-gray-600 border-y">
              <tr>
                {!isEmployee && (
                  <th className="px-5 py-4">Employee</th>
                )}

                <th className="px-5 py-4">Leave Type</th>
                <th className="px-5 py-4">From</th>
                <th className="px-5 py-4">To</th>
                <th className="px-5 py-4">Reason</th>
                <th className="px-5 py-4">Status</th>

                {!isEmployee && (
                  <th className="px-5 py-4">Actions</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={isEmployee ? 5 : 7}
                    className="text-center py-10 text-gray-500"
                  >
                    Loading leave records...
                  </td>
                </tr>
              ) : filteredLeaves.length === 0 ? (
                <tr>
                  <td
                    colSpan={isEmployee ? 5 : 7}
                    className="text-center py-10 text-gray-500"
                  >
                    No leave records found.
                  </td>
                </tr>
              ) : (
                filteredLeaves.map((leave) => (
                  <tr
                    key={leave._id}
                    className="hover:bg-gray-50"
                  >

                    {!isEmployee && (
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {leave.employee?.name || "Unknown"}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {leave.employee?.employeeId || ""}
                        </p>
                      </td>
                    )}

                    <td className="px-5 py-4 text-gray-700">
                      {leave.leaveType}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {leave.startDate}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {leave.endDate}
                    </td>

                    <td className="px-5 py-4 text-gray-600 max-w-xs truncate">
                      {leave.reason || "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${statusStyle(
                          leave.status
                        )}`}
                      >
                        {leave.status}
                      </span>
                    </td>

                    {!isEmployee && (
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">

                          {leave.status === "Pending" && (
                            <>
                              <button
                                title="Approve"
                                onClick={() =>
                                  updateStatus(leave._id, "Approved")
                                }
                                className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                              >
                                <CheckCircle size={17} />
                              </button>

                              <button
                                title="Reject"
                                onClick={() =>
                                  updateStatus(leave._id, "Rejected")
                                }
                                className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                              >
                                <XCircle size={17} />
                              </button>
                            </>
                          )}

                          <button
                            title="Delete"
                            onClick={() => deleteLeave(leave._id)}
                            className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200"
                          >
                            <Trash2 size={17} />
                          </button>

                        </div>
                      </td>
                    )}

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="px-5 py-3 border-t text-xs text-gray-500">
          Showing {filteredLeaves.length} of {leaves.length} leave records
        </div>

      </div>

      {/* ADD LEAVE MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">

          <div className="bg-white w-full max-w-lg rounded-xl shadow-xl">

            <div className="flex justify-between items-center p-5 border-b">

              <h2 className="text-lg font-semibold text-gray-800">
                Apply for Leave
              </h2>

              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="text-gray-500 hover:text-gray-800"
              >
                <X size={22} />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">

              {/* EMPLOYEE SELECTION FOR HR / ADMIN */}
              {!isEmployee && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employee
                  </label>

                  <select
                    name="employeeId"
                    value={form.employeeId}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
                  >
                    <option value="">Select Employee</option>

                    {employees.map((employee) => (
                      <option
                        key={employee._id}
                        value={employee._id}
                      >
                        {employee.employeeId} - {employee.name}
                      </option>
                    ))}

                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Leave Type
                </label>

                <select
                  name="leaveType"
                  value={form.leaveType}
                  onChange={handleChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
                >
                  <option value="Casual">Casual Leave</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Earned">Earned Leave</option>
                  <option value="Privilege">Privilege Leave</option>
                  <option value="Unpaid">Unpaid Leave</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    value={form.endDate}
                    min={form.startDate || undefined}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
                  />
                </div>

              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason
                </label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Enter reason for leave..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {saving ? "Submitting..." : "Submit Leave"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}