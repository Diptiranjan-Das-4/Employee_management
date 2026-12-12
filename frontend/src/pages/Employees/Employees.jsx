
import { useEffect, useState } from "react";
import api from "../../services/api";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  X,
  Eye,
  Printer,
  Mail,
  Phone,
  CalendarDays,
  Briefcase,
  Banknote,
  CreditCard,
} from "lucide-react";

const initialForm = {
  employeeId: "",
  name: "",
  email: "",
  phone: "",
  gender: "",
  dob: "",
  department: "",
  designation: "",
  joiningDate: "",
  salary: "",
  salaryMethod: "Bank Transfer",
  status: "Active",
};

const toDateInput = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatSalary = (salary) =>
  `₹${Number(salary || 0).toLocaleString("en-IN")}`;

const calculateAge = (dob) => {
  if (!dob) return "—";

  const birthDate = new Date(dob);

  if (Number.isNaN(birthDate.getTime())) return "—";

  const today = new Date();

  if (birthDate > today) return "—";

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
};

const calculateTenure = (joiningDate) => {
  if (!joiningDate) return "—";

  const start = new Date(joiningDate);
  const today = new Date();

  if (Number.isNaN(start.getTime())) return "—";

  if (start > today) return "Not started";

  let years = today.getFullYear() - start.getFullYear();
  let months = today.getMonth() - start.getMonth();

  if (today.getDate() < start.getDate()) {
    months--;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  const parts = [];

  if (years > 0) {
    parts.push(`${years} ${years === 1 ? "Year" : "Years"}`);
  }

  if (months > 0) {
    parts.push(`${months} ${months === 1 ? "Month" : "Months"}`);
  }

  return parts.length ? parts.join(" ") : "Less than 1 Month";
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showAllDetails, setShowAllDetails] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEmployees = async () => {
    try {
      const response = await api.get("/employees");
      setEmployees(response.data.employees || []);
    } catch (error) {
      setError(
        error.response?.data?.message || "Failed to load employees."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const data = {
        ...form,
        salary: Number(form.salary),
        dob: form.dob || null,
      };

      if (editingId) {
        await api.put(`/employees/${editingId}`, data);
        alert("Employee updated successfully!");
      } else {
        await api.post("/employees", data);
        alert("Employee added successfully!");
      }

      setForm(initialForm);
      setEditingId(null);
      setShowForm(false);

      await fetchEmployees();
    } catch (error) {
      setError(
        error.response?.data?.message || "Something went wrong."
      );
    }
  };

  const handleEdit = (employee) => {
    setForm({
      ...initialForm,
      ...employee,
      dob: toDateInput(employee.dob),
      joiningDate: toDateInput(employee.joiningDate),
      salary: employee.salary ?? "",
    });

    setEditingId(employee._id);
    setShowForm(true);
    setSelectedEmployee(null);
    setError("");
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this employee?"
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/employees/${id}`);
      setSelectedEmployee(null);
      await fetchEmployees();
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to delete employee."
      );
    }
  };

  const filteredEmployees = employees.filter((employee) =>
    [
      employee.name,
      employee.employeeId,
      employee.email,
      employee.department,
      employee.designation,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openAddForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setError("");
    setShowForm(true);
  };

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Employee Management
          </h1>
          <p className="text-slate-500 mt-1">
            Manage your company's employees.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={19} />
          Add Employee
        </button>
      </div>

      {/* Employee Summary and List */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="bg-blue-50 p-3 rounded-lg">
              <Users className="text-blue-600" size={23} />
            </div>

            <div>
              <p className="text-sm text-slate-500">Total Employees</p>
              <h2 className="text-2xl font-bold text-slate-800">
                {employees.length}
              </h2>
            </div>
          </div>

          <button
            onClick={() => setShowAllDetails(true)}
            disabled={employees.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Users size={18} />
            View All Employee Details
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search
            className="absolute left-3 top-3 text-slate-400"
            size={19}
          />

          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-slate-300 rounded-lg py-2.5 pl-10 pr-4 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Scrollable Employee List */}
        {loading ? (
          <p className="text-center py-8 text-slate-500">
            Loading employees...
          </p>
        ) : (
          <div className="h-[520px] overflow-auto border border-slate-200 rounded-lg">
            <table className="w-full min-w-[950px] text-left">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr className="text-slate-600 text-sm">
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Employee Name</th>
                  <th className="p-3">Gender</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Designation</th>
                  <th className="p-3">Salary (₹)</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr
                    key={employee._id}
                    className="border-b border-slate-100 hover:bg-slate-50 text-sm"
                  >
                    <td className="p-3 font-medium text-slate-700">
                      {employee.employeeId || "—"}
                    </td>

                    <td className="p-3">
                      <p className="font-semibold text-slate-800">
                        {employee.name || "—"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {employee.email || "—"}
                      </p>
                    </td>

                    <td className="p-3">{employee.gender || "—"}</td>
                    <td className="p-3">{employee.department || "—"}</td>
                    <td className="p-3">{employee.designation || "—"}</td>

                    <td className="p-3 font-medium">
                      {formatSalary(employee.salary)}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          onClick={() => setSelectedEmployee(employee)}
                          className="text-slate-600 hover:text-blue-600"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>

                        <button
                          onClick={() => handleEdit(employee)}
                          className="text-blue-600 hover:text-blue-800"
                          title="Edit Employee"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          onClick={() => handleDelete(employee._id)}
                          className="text-red-600 hover:text-red-800"
                          title="Delete Employee"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredEmployees.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center p-8 text-slate-500"
                    >
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-xl shadow-xl my-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-xl font-bold text-slate-800">
                {editingId ? "Edit Employee" : "Add New Employee"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="text-slate-500 hover:text-red-600"
              >
                <X size={23} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ["employeeId", "Employee ID"],
                  ["name", "Full Name"],
                  ["email", "Email Address"],
                  ["phone", "Contact Number"],
                  ["department", "Department"],
                  ["designation", "Designation"],
                  ["dob", "Date of Birth"],
                  ["joiningDate", "Hire Date"],
                  ["salary", "Monthly Salary"],
                ].map(([name, label]) => (
                  <div key={name}>
                    <label className="block text-sm font-medium mb-2 text-slate-700">
                      {label}
                    </label>

                    <input
                      type={
                        name === "dob" || name === "joiningDate"
                          ? "date"
                          : name === "salary"
                          ? "number"
                          : name === "email"
                          ? "email"
                          : "text"
                      }
                      name={name}
                      value={form[name] ?? ""}
                      onChange={handleChange}
                      required={
                        !["dob"].includes(name)
                      }
                      max={
                        name === "dob"
                          ? toDateInput(new Date())
                          : undefined
                      }
                      min={name === "salary" ? "0" : undefined}
                      step={name === "salary" ? "0.01" : undefined}
                      className="w-full border border-slate-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">
                    Gender
                  </label>

                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">
                    Salary Payment Method
                  </label>

                  <select
                    name="salaryMethod"
                    value={form.salaryMethod}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3"
                  >
                    <option>Bank Transfer</option>
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">
                    Employee Status
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-7">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-3 border rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingId ? "Update Employee" : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Employee Details Popup */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b sticky top-0 bg-white">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Employee Details
                </h2>
                <p className="text-sm text-slate-500">
                  {selectedEmployee.employeeId || "Employee"}
                </p>
              </div>

              <button
                onClick={() => setSelectedEmployee(null)}
                className="text-slate-500 hover:text-red-600"
              >
                <X size={23} />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <DetailItem
                icon={<Users size={18} />}
                label="Employee Name"
                value={selectedEmployee.name}
              />
              <DetailItem
                icon={<Mail size={18} />}
                label="Email Address"
                value={selectedEmployee.email}
              />
              <DetailItem
                icon={<Phone size={18} />}
                label="Contact Number"
                value={selectedEmployee.phone}
              />
              <DetailItem
                icon={<Users size={18} />}
                label="Gender"
                value={selectedEmployee.gender}
              />
              <DetailItem
                icon={<CalendarDays size={18} />}
                label="Date of Birth"
                value={formatDate(selectedEmployee.dob)}
              />
              <DetailItem
                icon={<Briefcase size={18} />}
                label="Department"
                value={selectedEmployee.department}
              />
              <DetailItem
                icon={<Briefcase size={18} />}
                label="Designation"
                value={selectedEmployee.designation}
              />
              <DetailItem
                icon={<CalendarDays size={18} />}
                label="Hire Date"
                value={formatDate(selectedEmployee.joiningDate)}
              />
              <DetailItem
                icon={<Banknote size={18} />}
                label="Monthly Salary"
                value={formatSalary(selectedEmployee.salary)}
              />
              <DetailItem
                icon={<CreditCard size={18} />}
                label="Payment Method"
                value={selectedEmployee.salaryMethod}
              />
              <DetailItem
                icon={<Users size={18} />}
                label="Status"
                value={selectedEmployee.status}
              />
            </div>

            <div className="flex justify-end gap-3 p-5 border-t">
              <button
                onClick={() => handleEdit(selectedEmployee)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Pencil size={17} />
                Edit
              </button>

              <button
                onClick={() => setSelectedEmployee(null)}
                className="px-4 py-2 border rounded-lg hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All Employee Details Table Popup */}
      {showAllDetails && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-6">
          <div className="bg-white w-full max-w-[98vw] rounded-xl shadow-xl max-h-[92vh] flex flex-col">
            {/* Popup Header */}
            <div className="flex justify-between items-center p-5 border-b">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  All Employee Details
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Total Employees: {employees.length}
                </p>
              </div>

              <button
                onClick={() => setShowAllDetails(false)}
                className="text-slate-500 hover:text-red-600"
                title="Close"
              >
                <X size={24} />
              </button>
            </div>

            {/* Printable Table */}
            <div
              id="all-employee-print"
              className="p-4 overflow-auto"
            >
              <div className="hidden print-report-heading mb-4">
                <h1 className="text-xl font-bold text-center">
                  Employee Details Report
                </h1>
                <p className="text-center mt-1">
                  Total Employees: {employees.length}
                </p>
              </div>

              <table className="w-full min-w-[1500px] border-collapse text-xs text-left">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="border p-2">Sl.No.</th>
                    <th className="border p-2">Employee ID</th>
                    <th className="border p-2">Employee Name</th>
                    <th className="border p-2">Gender</th>
                    <th className="border p-2">Department</th>
                    <th className="border p-2">Designation</th>
                    <th className="border p-2">DOB</th>
                    <th className="border p-2">Current Age</th>
                    <th className="border p-2">Salary (₹)</th>
                    <th className="border p-2">Hire Date</th>
                    <th className="border p-2">Total Tenure</th>
                    <th className="border p-2">Contact No.</th>
                    <th className="border p-2">Email ID</th>
                  </tr>
                </thead>

                <tbody>
                  {employees.map((employee, index) => (
                    <tr
                      key={employee._id}
                      className="hover:bg-slate-50"
                    >
                      <td className="border p-2">{index + 1}</td>
                      <td className="border p-2 whitespace-nowrap">
                        {employee.employeeId || "—"}
                      </td>
                      <td className="border p-2 whitespace-nowrap font-medium">
                        {employee.name || "—"}
                      </td>
                      <td className="border p-2">
                        {employee.gender || "—"}
                      </td>
                      <td className="border p-2">
                        {employee.department || "—"}
                      </td>
                      <td className="border p-2">
                        {employee.designation || "—"}
                      </td>
                      <td className="border p-2 whitespace-nowrap">
                        {formatDate(employee.dob)}
                      </td>
                      <td className="border p-2 text-center">
                        {calculateAge(employee.dob)}
                      </td>
                      <td className="border p-2 whitespace-nowrap">
                        {formatSalary(employee.salary)}
                      </td>
                      <td className="border p-2 whitespace-nowrap">
                        {formatDate(employee.joiningDate)}
                      </td>
                      <td className="border p-2 whitespace-nowrap">
                        {calculateTenure(employee.joiningDate)}
                      </td>
                      <td className="border p-2 whitespace-nowrap">
                        {employee.phone || "—"}
                      </td>
                      <td className="border p-2">
                        {employee.email ? (
                          <a
                            href={`mailto:${employee.email}`}
                            className="text-blue-600 underline"
                          >
                            {employee.email}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}

                  {employees.length === 0 && (
                    <tr>
                      <td
                        colSpan="13"
                        className="border p-5 text-center text-slate-500"
                      >
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Popup Footer */}
            <div className="flex justify-end gap-3 p-5 border-t">
              <button
                onClick={handlePrintAll}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Printer size={18} />
                Print
              </button>

              <button
                onClick={() => setShowAllDetails(false)}
                className="px-5 py-2.5 border rounded-lg hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Styles */}
      <style>
        {`
          @media print {
            @page {
              size: landscape;
              margin: 8mm;
            }

            body * {
              visibility: hidden !important;
            }

            #all-employee-print,
            #all-employee-print * {
              visibility: visible !important;
            }

            #all-employee-print {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              overflow: visible !important;
              padding: 0 !important;
              background: white !important;
            }

            #all-employee-print table {
              width: 100% !important;
              min-width: 0 !important;
              table-layout: auto !important;
              font-size: 8px !important;
            }

            #all-employee-print th,
            #all-employee-print td {
              padding: 4px !important;
              border: 1px solid #999 !important;
              color: black !important;
              overflow-wrap: anywhere !important;
            }

            #all-employee-print .print-report-heading {
              display: block !important;
            }

            #all-employee-print a {
              color: black !important;
              text-decoration: none !important;
            }

            #all-employee-print thead {
              display: table-header-group;
            }

            #all-employee-print tr {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}
      </style>
    </div>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="flex gap-3 items-start">
      <div className="text-blue-600 mt-1">{icon}</div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-medium text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}
