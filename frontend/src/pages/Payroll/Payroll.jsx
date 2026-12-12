import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  RefreshCw,
  Calculator,
  Printer,
  Eye,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";

const getCurrentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const payslipHtml = (item) => {
  const employee = item.employeeDetails || {};
  const bank = item.bankDetails || {};

  const rows = [
    ["Monthly Salary", item.monthlySalary],
    ["Basic Salary", item.basicSalary],
    ["HRA", item.hra],
    ["Other Allowances", item.otherAllowances],
    ["Overtime", item.overtimeAmount],
    ["Holiday Work", item.holidayWorkAmount],
    ["Weekly Off Work", item.weeklyOffWorkAmount],
    ["Gross Salary", item.grossSalary],
    ["LOP Deduction", item.salaryDeduction],
    ["Employee PF", item.pf],
    ["Employee ESI", item.esi],
    ["Professional Tax", item.professionalTax],
    ["TDS", item.tds],
    ["Other Deductions", item.otherDeductions],
    ["Total Deductions", item.totalDeductions],
    ["Net Salary", item.netSalary],
  ];

  const account = bank.accountNumber
    ? `XXXXXX${String(bank.accountNumber).slice(-4)}`
    : "-";

  return `
    <section class="slip">
      <h1>DRD SOFTWARE Pvt. Ltd.</h1>
      <h2>Employee Salary Slip</h2>
      <p class="month">Payroll Month: ${escapeHtml(item.month)}</p>

      <div class="employee">
        <p><b>Employee:</b> ${escapeHtml(employee.name || "-")}</p>
        <p><b>Employee ID:</b> ${escapeHtml(employee.employeeId || "-")}</p>
        <p><b>Department:</b> ${escapeHtml(employee.department || "-")}</p>
        <p><b>Designation:</b> ${escapeHtml(employee.designation || "-")}</p>
        <p><b>Payment Method:</b> ${escapeHtml(item.salaryMethod || "-")}</p>
        <p><b>Bank Account:</b> ${escapeHtml(account)}</p>
      </div>

      <h3>Attendance Summary</h3>
      <table>
        <tr><td>Present Days</td><td>${Number(item.presentDays || 0)}</td></tr>
        <tr><td>Absent Days</td><td>${Number(item.absentDays || 0)}</td></tr>
        <tr><td>Paid Leave</td><td>${Number(item.paidLeaveDays || 0)}</td></tr>
        <tr><td>Paid Holidays</td><td>${Number(item.paidHolidayDays || 0)}</td></tr>
        <tr><td>Unpaid Days</td><td>${Number(item.unpaidLeaveDays || 0)}</td></tr>
        <tr><td>Weekly Off Days</td><td>${Number(item.weeklyOffDays || 0)}</td></tr>
        <tr><td>Overtime Hours</td><td>${Number(item.overtimeHours || 0)}</td></tr>
      </table>

      <h3>Salary Details</h3>
      <table>
        ${rows
          .map(
            ([label, amount]) => `
              <tr>
                <td>${escapeHtml(label)}</td>
                <td>${money(amount)}</td>
              </tr>
            `
          )
          .join("")}
      </table>

      <div class="net">
        Net Salary: ${money(item.netSalary)}
      </div>

      <p><b>Payment Status:</b> ${escapeHtml(
        item.paymentStatus || "Pending"
      )}</p>
      <p><b>Payment Reference:</b> ${escapeHtml(
        item.paymentReference || "-"
      )}</p>
      <p class="footer">Computer-generated salary statement.</p>
    </section>
  `;
};

const openPrintWindow = (html, title = "Salary Slip") => {
  const printWindow = window.open("", "_blank", "width=900,height=700");

  if (!printWindow) {
    alert("Please allow pop-ups to print payslips.");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${escapeHtml(title)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #222;
            padding: 25px;
          }
          .slip {
            max-width: 760px;
            margin: 0 auto 35px;
            border: 1px solid #ddd;
            padding: 25px;
            page-break-after: always;
          }
          h1, h2 {
            text-align: center;
            margin: 5px 0;
          }
          h2 {
            font-size: 17px;
            margin-bottom: 5px;
          }
          .month {
            text-align: center;
            color: #555;
            margin-bottom: 25px;
          }
          .employee {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px 20px;
            margin-bottom: 20px;
          }
          .employee p {
            margin: 5px 0;
          }
          h3 {
            margin: 20px 0 8px;
            font-size: 15px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          td {
            border: 1px solid #ddd;
            padding: 8px;
            font-size: 13px;
          }
          td:last-child {
            text-align: right;
          }
          .net {
            margin-top: 18px;
            padding: 13px;
            background: #f0fdf4;
            color: #166534;
            font-weight: bold;
            font-size: 18px;
            text-align: right;
          }
          .footer {
            margin-top: 25px;
            color: #777;
            font-size: 11px;
            text-align: center;
          }
          @media print {
            body { padding: 0; }
            .slip { border: none; }
          }
        </style>
      </head>
      <body>
        ${html}
        <script>
          window.onload = () => {
            window.print();
          };
        <\/script>
      </body>
    </html>
  `);

  printWindow.document.close();
};

export default function Payroll() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [search, setSearch] = useState("");
  const [payrolls, setPayrolls] = useState([]);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const loadPayroll = async () => {
    try {
      setLoading(true);

      const response = await api.get("/payroll", {
        params: { month },
      });

      setPayrolls(response.data.payroll || []);
    } catch (error) {
      setPayrolls([]);

      alert(
        error.response?.data?.message ||
          "Unable to load payroll records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayroll();
  }, [month]);

  const filteredPayrolls = useMemo(() => {
    const query = search.toLowerCase();

    return payrolls.filter((item) => {
      const name =
        item.employeeDetails?.name ||
        item.employee?.name ||
        "";

      const employeeId =
        item.employeeDetails?.employeeId ||
        item.employee?.employeeId ||
        "";

      return (
        name.toLowerCase().includes(query) ||
        employeeId.toLowerCase().includes(query)
      );
    });
  }, [payrolls, search]);

  const generatePayroll = async (recalculate = false) => {
    if (!month) {
      alert("Please select a month.");
      return;
    }

    const message = recalculate
      ? `Recalculate all unpaid payroll records for ${month}?`
      : `Generate payroll for ${month}?`;

    if (!window.confirm(message)) return;

    try {
      setGenerating(true);

      await api.post("/payroll/generate", {
        month,
        recalculate,
      });

      alert(
        recalculate
          ? "Pending payroll recalculated successfully."
          : "Monthly payroll generated successfully."
      );

      await loadPayroll();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to generate payroll."
      );
    } finally {
      setGenerating(false);
    }
  };

  const printOne = (item) => {
    openPrintWindow(
      payslipHtml(item),
      `Payslip-${item.employeeDetails?.employeeId || item._id}`
    );
  };

  const printAll = () => {
    if (!payrolls.length) {
      alert("No payroll records available for this month.");
      return;
    }

    const html = payrolls.map(payslipHtml).join("");
    openPrintWindow(html, `All-Payslips-${month}`);
  };

  const summary = useMemo(
    () =>
      payrolls.reduce(
        (result, item) => ({
          gross: result.gross + Number(item.grossSalary || 0),
          deductions:
            result.deductions + Number(item.totalDeductions || 0),
          net: result.net + Number(item.netSalary || 0),
          paid: result.paid + (item.paymentStatus === "Paid" ? 1 : 0),
        }),
        { gross: 0, deductions: 0, net: 0, paid: 0 }
      ),
    [payrolls]
  );

  return (
    <div className="max-w-[1800px] mx-auto p-3 md:p-5 space-y-4">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Wallet size={24} />
            Monthly Payroll
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Monthly employee salary records and payment status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          />

          <button
            onClick={loadPayroll}
            disabled={loading}
            className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => generatePayroll(false)}
            disabled={generating}
            className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-4 py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            <Calculator size={16} />
            Generate Payroll
          </button>

          <button
            onClick={() => generatePayroll(true)}
            disabled={generating || !payrolls.length}
            className="flex items-center gap-2 bg-amber-600 text-white rounded-lg px-4 py-2 text-sm hover:bg-amber-700 disabled:opacity-50"
          >
            Recalculate Pending
          </button>

          <button
            onClick={printAll}
            disabled={!payrolls.length}
            className="flex items-center gap-2 bg-gray-800 text-white rounded-lg px-4 py-2 text-sm hover:bg-black disabled:opacity-50"
          >
            <Printer size={16} />
            All Payslips
          </button>

          <Link
            to="/payroll-history"
            className="flex items-center gap-2 border border-blue-600 text-blue-700 rounded-lg px-4 py-2 text-sm hover:bg-blue-50"
          >
            <FileText size={16} />
            Daily OT & Deductions
          </Link>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border rounded-xl p-3">
          <p className="text-xs text-gray-500">Employees</p>
          <p className="text-xl font-bold">{payrolls.length}</p>
        </div>

        <div className="bg-white border rounded-xl p-3">
          <p className="text-xs text-gray-500">Gross Salary</p>
          <p className="text-lg font-bold">{money(summary.gross)}</p>
        </div>

        <div className="bg-white border rounded-xl p-3">
          <p className="text-xs text-gray-500">Total Deductions</p>
          <p className="text-lg font-bold text-red-600">
            {money(summary.deductions)}
          </p>
        </div>

        <div className="bg-white border rounded-xl p-3">
          <p className="text-xs text-gray-500">Net Payable</p>
          <p className="text-lg font-bold text-green-700">
            {money(summary.net)}
          </p>
          <p className="text-xs text-gray-500">
            {summary.paid} of {payrolls.length} paid
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white border rounded-xl p-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by employee name or ID..."
          className="w-full md:max-w-sm border rounded-lg px-3 py-2 text-sm"
        />
      </div>

      {/* Payroll table */}
      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-800">
              Monthly Payroll Records
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Payroll month: {month}
            </p>
          </div>
          <span className="text-xs text-gray-500">
            {filteredPayrolls.length} records
          </span>
        </div>

        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[1250px] text-xs text-left">
            <thead className="bg-gray-50 text-gray-600 sticky top-0 z-10">
              <tr>
                {[
                  "Employee ID",
                  "Employee Name",
                  "Present",
                  "Absent",
                  "Paid Leave",
                  "Paid Holidays",
                  "Unpaid Days",
                  "Gross Salary",
                  "Deductions",
                  "Net Salary",
                  "Payment Status",
                  "Details",
                ].map((heading) => (
                  <th key={heading} className="px-3 py-3 whitespace-nowrap">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan="12" className="text-center py-10 text-gray-500">
                    Loading payroll records...
                  </td>
                </tr>
              ) : filteredPayrolls.length === 0 ? (
                <tr>
                  <td colSpan="12" className="text-center py-10 text-gray-500">
                    No payroll records found. Generate payroll for this month.
                  </td>
                </tr>
              ) : (
                filteredPayrolls.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {item.employeeDetails?.employeeId ||
                        item.employee?.employeeId ||
                        "-"}
                    </td>

                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {item.employeeDetails?.name ||
                        item.employee?.name ||
                        "-"}
                    </td>

                    <td className="px-3 py-3">{item.presentDays || 0}</td>
                    <td className="px-3 py-3">{item.absentDays || 0}</td>
                    <td className="px-3 py-3">{item.paidLeaveDays || 0}</td>
                    <td className="px-3 py-3">{item.paidHolidayDays || 0}</td>
                    <td className="px-3 py-3">{item.unpaidLeaveDays || 0}</td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      {money(item.grossSalary)}
                    </td>

                    <td className="px-3 py-3 text-red-600 whitespace-nowrap">
                      {money(item.totalDeductions)}
                    </td>

                    <td className="px-3 py-3 font-semibold text-green-700 whitespace-nowrap">
                      {money(item.netSalary)}
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-[11px] ${
                          item.paymentStatus === "Paid"
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.paymentStatus || "Pending"}
                      </span>
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedPayroll(item)}
                          title="View details"
                          className="text-blue-600 hover:bg-blue-50 rounded p-1.5"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => printOne(item)}
                          title="Print payslip"
                          className="text-gray-700 hover:bg-gray-100 rounded p-1.5"
                        >
                          <Printer size={16} />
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

      {/* Payroll details modal */}
      {selectedPayroll && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">Payroll Details</h2>
                <p className="text-xs text-gray-500">
                  {selectedPayroll.month}
                </p>
              </div>
              <button
                onClick={() => setSelectedPayroll(null)}
                className="text-gray-500 text-xl"
              >
                ×
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <h3 className="font-semibold mb-2">Employee</h3>
                <p className="text-sm">
                  {selectedPayroll.employeeDetails?.name || "-"}
                </p>
                <p className="text-xs text-gray-500">
                  {selectedPayroll.employeeDetails?.employeeId || "-"}
                </p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Attendance</h3>
                {[
                  ["Present", selectedPayroll.presentDays],
                  ["Absent", selectedPayroll.absentDays],
                  ["Paid Leave", selectedPayroll.paidLeaveDays],
                  ["Paid Holidays", selectedPayroll.paidHolidayDays],
                  ["Unpaid Days", selectedPayroll.unpaidLeaveDays],
                  ["Weekly Off", selectedPayroll.weeklyOffDays],
                  ["Overtime Hours", selectedPayroll.overtimeHours],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between py-2 border-b text-sm"
                  >
                    <span>{label}</span>
                    <strong>{value || 0}</strong>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="font-semibold mb-2">Earnings & Deductions</h3>
                {[
                  ["Basic Salary", selectedPayroll.basicSalary],
                  ["HRA", selectedPayroll.hra],
                  ["Other Allowances", selectedPayroll.otherAllowances],
                  ["Overtime", selectedPayroll.overtimeAmount],
                  ["Holiday Work", selectedPayroll.holidayWorkAmount],
                  ["Weekly Off Work", selectedPayroll.weeklyOffWorkAmount],
                  ["Gross Salary", selectedPayroll.grossSalary],
                  ["LOP Deduction", selectedPayroll.salaryDeduction],
                  ["PF", selectedPayroll.pf],
                  ["ESI", selectedPayroll.esi],
                  ["Professional Tax", selectedPayroll.professionalTax],
                  ["TDS", selectedPayroll.tds],
                  ["Other Deductions", selectedPayroll.otherDeductions],
                  ["Total Deductions", selectedPayroll.totalDeductions],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between py-2 border-b text-sm"
                  >
                    <span>{label}</span>
                    <strong>{money(value)}</strong>
                  </div>
                ))}
              </div>

              <div className="bg-green-50 p-4 rounded-lg flex justify-between">
                <strong className="text-green-800">Net Salary</strong>
                <strong className="text-green-700 text-xl">
                  {money(selectedPayroll.netSalary)}
                </strong>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => printOne(selectedPayroll)}
                  className="flex items-center gap-2 bg-gray-800 text-white rounded-lg px-4 py-2 text-sm"
                >
                  <Printer size={16} />
                  Print Payslip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}