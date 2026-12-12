import { useEffect, useState } from "react";
import { Save, Settings, Plus, Trash2 } from "lucide-react";
import api from "../../services/api";

const initialSettings = {
  salaryDivisor: 26,
  basicSalaryPercentage: 50,
  hraPercentage: 40,
  standardHoursPerDay: 8,
  overtimeMultiplier: 2,
  holidayWorkMultiplier: 1,
  weeklyOffWorkMultiplier: 1,

  weeklyOffDays: [0],
  holidays: [],

  leavePolicies: [
    { leaveType: "Casual", annualDays: 7, isPaid: true, enabled: true },
    { leaveType: "Sick", annualDays: 7, isPaid: true, enabled: true },
    { leaveType: "Earned", annualDays: 15, isPaid: true, enabled: true },
    { leaveType: "Privilege", annualDays: 0, isPaid: true, enabled: true },
    { leaveType: "Unpaid", annualDays: 0, isPaid: false, enabled: true },
    { leaveType: "Other", annualDays: 0, isPaid: false, enabled: true },
  ],

  pfEnabled: true,
  pfRate: 10,
  pfWageCap: 15000,
  pfApplyWageCap: true,

  esiEnabled: false,
  esiEmployeeRate: 0.75,
  esiEmployerRate: 3.25,
  esiWageLimit: 21000,

  professionalTax: 0,
  tds: 0,
};

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function PayrollSettings() {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [holidayForm, setHolidayForm] = useState({
    name: "",
    date: "",
    isPaid: true,
    enabled: true,
  });

  const [editingHoliday, setEditingHoliday] = useState(null);

  const [leaveForm, setLeaveForm] = useState({
    leaveType: "",
    annualDays: 0,
    isPaid: true,
    enabled: true,
  });

  const [editingLeave, setEditingLeave] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const response = await api.get("/payroll/settings");

      if (response.data.settings) {
        setSettings({
          ...initialSettings,
          ...response.data.settings,
          weeklyOffDays: response.data.settings.weeklyOffDays || [0],
          holidays: response.data.settings.holidays || [],
          leavePolicies:
            response.data.settings.leavePolicies ||
            initialSettings.leavePolicies,
        });
      }
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to load payroll settings."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setSettings((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : value === ""
            ? ""
            : Number(value),
    }));
  };

  const toggleWeeklyOff = (day) => {
    setSettings((previous) => {
      const current = previous.weeklyOffDays || [];

      return {
        ...previous,
        weeklyOffDays: current.includes(day)
          ? current.filter((item) => item !== day)
          : [...current, day].sort(),
      };
    });
  };

  const saveHoliday = () => {
    if (!holidayForm.name.trim() || !holidayForm.date) {
      alert("Enter the holiday name and date.");
      return;
    }

    setSettings((previous) => {
      const holidays = [...previous.holidays];

      if (editingHoliday !== null) {
        holidays[editingHoliday] = { ...holidayForm };
      } else {
        holidays.push({ ...holidayForm });
      }

      return { ...previous, holidays };
    });

    setHolidayForm({
      name: "",
      date: "",
      isPaid: true,
      enabled: true,
    });

    setEditingHoliday(null);
  };

  const editHoliday = (index) => {
    setHolidayForm({ ...settings.holidays[index] });
    setEditingHoliday(index);
  };

  const deleteHoliday = (index) => {
    if (!window.confirm("Remove this holiday?")) return;

    setSettings((previous) => ({
      ...previous,
      holidays: previous.holidays.filter((_, i) => i !== index),
    }));

    if (editingHoliday === index) {
      setEditingHoliday(null);
      setHolidayForm({
        name: "",
        date: "",
        isPaid: true,
        enabled: true,
      });
    }
  };

  const saveLeavePolicy = () => {
    if (!leaveForm.leaveType.trim()) {
      alert("Enter a leave type.");
      return;
    }

    if (
      !Number.isFinite(Number(leaveForm.annualDays)) ||
      Number(leaveForm.annualDays) < 0
    ) {
      alert("Enter a valid annual entitlement.");
      return;
    }

    setSettings((previous) => {
      const policies = [...previous.leavePolicies];

      if (editingLeave !== null) {
        policies[editingLeave] = {
          ...leaveForm,
          annualDays: Number(leaveForm.annualDays),
        };
      } else {
        const exists = policies.some(
          (item) =>
            item.leaveType.toLowerCase() ===
            leaveForm.leaveType.trim().toLowerCase()
        );

        if (exists) {
          alert("This leave type already exists.");
          return previous;
        }

        policies.push({
          ...leaveForm,
          annualDays: Number(leaveForm.annualDays),
        });
      }

      return { ...previous, leavePolicies: policies };
    });

    setLeaveForm({
      leaveType: "",
      annualDays: 0,
      isPaid: true,
      enabled: true,
    });

    setEditingLeave(null);
  };

  const editLeavePolicy = (index) => {
    setLeaveForm({ ...settings.leavePolicies[index] });
    setEditingLeave(index);
  };

  const deleteLeavePolicy = (index) => {
    if (!window.confirm("Remove this leave policy?")) return;

    setSettings((previous) => ({
      ...previous,
      leavePolicies: previous.leavePolicies.filter(
        (_, i) => i !== index
      ),
    }));

    setEditingLeave(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const numericFields = [
      "salaryDivisor",
      "basicSalaryPercentage",
      "hraPercentage",
      "standardHoursPerDay",
      "overtimeMultiplier",
      "holidayWorkMultiplier",
      "weeklyOffWorkMultiplier",
      "pfRate",
      "pfWageCap",
      "esiEmployeeRate",
      "esiEmployerRate",
      "esiWageLimit",
      "professionalTax",
      "tds",
    ];

    for (const field of numericFields) {
      const value = Number(settings[field]);

      if (!Number.isFinite(value) || value < 0) {
        alert(`Please enter a valid value for ${field}.`);
        return;
      }
    }

    if (
      settings.salaryDivisor <= 0 ||
      settings.standardHoursPerDay <= 0
    ) {
      alert("Salary divisor and working hours must be greater than zero.");
      return;
    }

    if (
      settings.basicSalaryPercentage > 100 ||
      settings.hraPercentage > 100 ||
      settings.pfRate > 100 ||
      settings.esiEmployeeRate > 100 ||
      settings.esiEmployerRate > 100
    ) {
      alert("Percentage values cannot exceed 100.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...settings,
        salaryDivisor: Number(settings.salaryDivisor),
        basicSalaryPercentage: Number(settings.basicSalaryPercentage),
        hraPercentage: Number(settings.hraPercentage),
        standardHoursPerDay: Number(settings.standardHoursPerDay),
        overtimeMultiplier: Number(settings.overtimeMultiplier),
        holidayWorkMultiplier: Number(settings.holidayWorkMultiplier),
        weeklyOffWorkMultiplier: Number(settings.weeklyOffWorkMultiplier),
        pfRate: Number(settings.pfRate),
        pfWageCap: Number(settings.pfWageCap),
        esiEmployeeRate: Number(settings.esiEmployeeRate),
        esiEmployerRate: Number(settings.esiEmployerRate),
        esiWageLimit: Number(settings.esiWageLimit),
        professionalTax: Number(settings.professionalTax),
        tds: Number(settings.tds),
      };

      await api.put("/payroll/settings", payload);

      alert("Payroll settings saved successfully.");
      await loadSettings();
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to save payroll settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const numberField = (label, name, step = "1") => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>

      <input
        type="number"
        name={name}
        step={step}
        min="0"
        value={settings[name]}
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  const toggleField = (label, name) => (
    <label className="flex items-center justify-between gap-4 py-3 border-b border-gray-100">
      <span className="text-sm font-medium text-gray-700">
        {label}
      </span>

      <input
        type="checkbox"
        name={name}
        checked={Boolean(settings[name])}
        onChange={handleChange}
        className="w-5 h-5 accent-blue-600"
      />
    </label>
  );

  if (loading) {
    return (
      <div className="p-6 text-gray-500">
        Loading payroll settings...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Settings size={24} />
          Payroll Settings
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Configure company payroll rules, leave policies and holidays.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Salary Calculation */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-5">
            Salary Calculation
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {numberField("Salary Divisor / Working Days", "salaryDivisor")}
            {numberField("Basic Salary (%)", "basicSalaryPercentage")}
            {numberField("HRA (% of Basic)", "hraPercentage")}
            {numberField("Standard Working Hours Per Day", "standardHoursPerDay")}
            {numberField("Overtime Multiplier", "overtimeMultiplier", "0.1")}
            {numberField("Holiday Work Extra Multiplier", "holidayWorkMultiplier", "0.1")}
            {numberField("Weekly Off Work Extra Multiplier", "weeklyOffWorkMultiplier", "0.1")}
          </div>
        </section>

        {/* Weekly Off */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-3">
            Weekly Off Configuration
          </h2>

          <p className="text-sm text-gray-500 mb-4">
            Select the weekly off days used during payroll calculation.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {weekdays.map((day, index) => (
              <label
                key={day}
                className="flex items-center gap-2 border rounded-lg p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={(settings.weeklyOffDays || []).includes(index)}
                  onChange={() => toggleWeeklyOff(index)}
                  className="accent-blue-600"
                />
                {day}
              </label>
            ))}
          </div>
        </section>

        {/* Holidays */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            Holiday Calendar
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-sm mb-2">Holiday Name</label>
              <input
                value={holidayForm.name}
                onChange={(e) =>
                  setHolidayForm({
                    ...holidayForm,
                    name: e.target.value,
                  })
                }
                placeholder="Example: Republic Day"
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm mb-2">Date</label>
              <input
                type="date"
                value={holidayForm.date}
                onChange={(e) =>
                  setHolidayForm({
                    ...holidayForm,
                    date: e.target.value,
                  })
                }
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm py-2">
              <input
                type="checkbox"
                checked={holidayForm.isPaid}
                onChange={(e) =>
                  setHolidayForm({
                    ...holidayForm,
                    isPaid: e.target.checked,
                  })
                }
              />
              Paid Holiday
            </label>

            <button
              type="button"
              onClick={saveHoliday}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              {editingHoliday !== null ? "Update Holiday" : "Add Holiday"}
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {settings.holidays.map((holiday, index) => (
              <div
                key={holiday._id || index}
                className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {holiday.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {holiday.date} · {holiday.isPaid ? "Paid" : "Unpaid"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={holiday.enabled !== false}
                      onChange={(e) =>
                        setSettings((previous) => ({
                          ...previous,
                          holidays: previous.holidays.map((item, i) =>
                            i === index
                              ? { ...item, enabled: e.target.checked }
                              : item
                          ),
                        }))
                      }
                    />
                    Enabled
                  </label>

                  <button
                    type="button"
                    onClick={() => editHoliday(index)}
                    className="text-blue-600 text-sm"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteHoliday(index)}
                    className="text-red-600"
                    title="Remove holiday"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}

            {settings.holidays.length === 0 && (
              <p className="text-sm text-gray-400">
                No holidays added.
              </p>
            )}
          </div>
        </section>

        {/* Leave Policies */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            Leave Entitlements
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-sm mb-2">Leave Type</label>
              <input
                value={leaveForm.leaveType}
                onChange={(e) =>
                  setLeaveForm({
                    ...leaveForm,
                    leaveType: e.target.value,
                  })
                }
                placeholder="Example: Casual"
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-sm mb-2">Annual Days</label>
              <input
                type="number"
                min="0"
                value={leaveForm.annualDays}
                onChange={(e) =>
                  setLeaveForm({
                    ...leaveForm,
                    annualDays: e.target.value,
                  })
                }
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>

            <label className="flex items-center gap-2 text-sm py-2">
              <input
                type="checkbox"
                checked={leaveForm.isPaid}
                onChange={(e) =>
                  setLeaveForm({
                    ...leaveForm,
                    isPaid: e.target.checked,
                  })
                }
              />
              Paid Leave
            </label>

            <button
              type="button"
              onClick={saveLeavePolicy}
              className="bg-blue-600 text-white rounded-lg px-4 py-2 flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              {editingLeave !== null ? "Update Leave" : "Add Leave"}
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {settings.leavePolicies.map((policy, index) => (
              <div
                key={policy._id || index}
                className="flex flex-wrap items-center justify-between gap-3 border rounded-lg p-3"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {policy.leaveType}
                  </p>
                  <p className="text-xs text-gray-500">
                    {policy.annualDays} days/year ·{" "}
                    {policy.isPaid ? "Paid" : "Unpaid"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={policy.enabled !== false}
                      onChange={(e) =>
                        setSettings((previous) => ({
                          ...previous,
                          leavePolicies: previous.leavePolicies.map(
                            (item, i) =>
                              i === index
                                ? { ...item, enabled: e.target.checked }
                                : item
                          ),
                        }))
                      }
                    />
                    Enabled
                  </label>

                  <button
                    type="button"
                    onClick={() => editLeavePolicy(index)}
                    className="text-blue-600 text-sm"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteLeavePolicy(index)}
                    className="text-red-600"
                    title="Remove leave policy"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* PF */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            Provident Fund (PF)
          </h2>

          {toggleField("Enable PF", "pfEnabled")}
          {toggleField("Apply PF Wage Cap", "pfApplyWageCap")}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
            {numberField("Employee PF Rate (%)", "pfRate", "0.01")}
            {numberField("PF Wage Cap (₹)", "pfWageCap")}
          </div>
        </section>

        {/* ESI */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            Employee State Insurance (ESI)
          </h2>

          {toggleField("Enable ESI", "esiEnabled")}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
            {numberField("Employee ESI Rate (%)", "esiEmployeeRate", "0.01")}
            {numberField("Employer ESI Rate (%)", "esiEmployerRate", "0.01")}
            {numberField("ESI Wage Limit (₹)", "esiWageLimit")}
          </div>
        </section>

        {/* Other Deductions */}

        <section className="bg-white border rounded-xl p-5">
          <h2 className="font-semibold text-gray-800 mb-5">
            Other Deductions
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {numberField("Professional Tax (₹)", "professionalTax")}
            {numberField("TDS (₹)", "tds")}
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-lg font-medium"
          >
            <Save size={18} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}