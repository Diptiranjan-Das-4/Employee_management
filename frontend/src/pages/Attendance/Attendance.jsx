import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
  UserCheck,
  UserX,
  PartyPopper,
  Save,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";
import MonthlyAttendanceModal from "./MonthlyAttendanceModal";

// ------------------------------------------------
// INDIA HOLIDAY CALENDAR - SAMPLE 2026
// Verify regional and religious festival dates
// before treating them as official company holidays.
// ------------------------------------------------

const HOLIDAYS = [
  { date: "2026-01-01", name: "New Year's Day", type: "Holiday" },
  { date: "2026-01-14", name: "Makar Sankranti", type: "Festival" },
  { date: "2026-01-26", name: "Republic Day", type: "National" },
  { date: "2026-02-15", name: "Maha Shivaratri", type: "Festival" },
  { date: "2026-03-04", name: "Holi", type: "Festival" },
  { date: "2026-04-03", name: "Good Friday", type: "Holiday" },
  { date: "2026-04-14", name: "Ambedkar Jayanti", type: "National" },
  { date: "2026-05-01", name: "Labour Day", type: "Holiday" },
  { date: "2026-07-16", name: "Rath Yatra", type: "Festival" },
  { date: "2026-08-15", name: "Independence Day", type: "National" },
  { date: "2026-10-02", name: "Gandhi Jayanti", type: "National" },
  { date: "2026-10-20", name: "Dussehra", type: "Festival" },
  { date: "2026-11-08", name: "Diwali", type: "Festival" },
  { date: "2026-12-25", name: "Christmas", type: "Holiday" },
];

const getLocalDate = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getHoliday = (date) =>
  HOLIDAYS.find((holiday) => holiday.date === date);

export default function Attendance() {
  const today = getLocalDate();

  const [selectedDate, setSelectedDate] = useState(today);
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [summary, setSummary] = useState({
    total: 0,
    present: 0,
    absent: 0,
    holiday: 0,
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showMonthlySheet, setShowMonthlySheet] = useState(false);

  const [calendarMonth, setCalendarMonth] = useState(
    new Date()
  );

  // ---------------------------------------------
  // LOAD EMPLOYEES AND SELECTED DATE ATTENDANCE
  // ---------------------------------------------

const loadAttendance = async () => {
  try {
    setLoading(true);
    setMessage("");

    // Load employees independently
    const employeeResponse = await api.get("/employees");
    console.log("EMPLOYEE API RESPONSE:", employeeResponse.data);
console.log("EMPLOYEE LIST:", employeeResponse.data.employees);

    const employeeData =
      employeeResponse.data.employees ||
      employeeResponse.data;

    if (!Array.isArray(employeeData)) {
      throw new Error("Invalid employee data received from server.");
    }

    const activeEmployees = employeeData.filter(
      (employee) => employee.status === "Active"
    );
    console.log("ACTIVE EMPLOYEES:", activeEmployees);

    setEmployees(activeEmployees);

    // Load attendance separately
    let savedRecords = [];

    try {
      const attendanceResponse = await api.get("/attendance", {
        params: { date: selectedDate },
      });

      const attendanceData =
        attendanceResponse.data.attendance ||
        attendanceResponse.data;

      savedRecords = Array.isArray(attendanceData)
        ? attendanceData
        : [];
    } catch (attendanceError) {
      console.error(
        "Attendance loading error:",
        attendanceError.response?.data || attendanceError
      );

      setMessage("Could not load saved attendance records.");
    }

    const holiday = getHoliday(selectedDate);

    const formattedAttendance = activeEmployees.map((employee) => {
      const saved = savedRecords.find(
        (record) =>
          record.employee?._id === employee._id ||
          record.employee === employee._id
      );

      return {
        employeeId: employee._id,
        employeeCode: employee.employeeId,
        name: employee.name,
        department: employee.department || "-",
        status: saved?.status || (holiday ? "Holiday" : "Absent"),
        checkIn: saved?.checkIn || "",
        checkOut: saved?.checkOut || "",
      };
    });

    setAttendance(formattedAttendance);

  } catch (error) {
    console.error(
      "Employee loading error:",
      error.response?.data || error
    );

    setMessage(
      error.response?.data?.message ||
      error.message ||
      "Unable to load employees."
    );

    setEmployees([]);
    setAttendance([]);

  } finally {
    setLoading(false);
  }
};


   

  // ---------------------------------------------
  // TODAY SUMMARY
  // ---------------------------------------------

 const loadTodaySummary = async () => {
  try {
    const response = await api.get("/attendance/summary", {
      params: { date: getLocalDate() },
    });

    const data = response.data;

    setSummary({
      total: data.totalWorkers || 0,
      present: data.presentToday || 0,
      absent: data.absentToday || 0,
      holiday: data.holidayToday || 0,
    });

  } catch (error) {
    console.error(
      "Today's Summary Error:",
      error.response?.data || error
    );
  }
};

// LOAD EMPLOYEES WHEN PAGE OPENS OR DATE CHANGES
useEffect(() => {
  loadAttendance();
}, [selectedDate]);

// LOAD TODAY'S SUMMARY WHEN PAGE OPENS
useEffect(() => {
  loadTodaySummary();
}, []);

  // ---------------------------------------------
  // DATE NAVIGATION
  // ---------------------------------------------

  const changeDate = (amount) => {
    const date = new Date(`${selectedDate}T00:00:00`);

    date.setDate(date.getDate() + amount);

    const formatted = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    setSelectedDate(formatted);
  };

  // ---------------------------------------------
  // UPDATE ATTENDANCE
  // ---------------------------------------------

  const updateAttendance = (employeeId, field, value) => {
    setAttendance((previous) =>
      previous.map((item) =>
        item.employeeId === employeeId
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // ---------------------------------------------
  // SAVE ATTENDANCE
  // ---------------------------------------------

  const saveAttendance = async () => {
  try {
    setSaving(true);
    setMessage("");

    const records = attendance.map((item) => ({
      employeeId: item.employeeId,
      employee: item.employeeId,
      status: item.status,
      checkIn: item.status === "Present" ? item.checkIn : "",
      checkOut: item.status === "Present" ? item.checkOut : "",
    }));

    await api.post("/attendance/bulk", {
      date: selectedDate,
      records,
    });

    setMessage("Attendance saved successfully!");

    await loadAttendance();
    await loadTodaySummary();

    setTimeout(() => setMessage(""), 3000);
  } catch (error) {
    console.error("Attendance save error:", error.response?.data || error);

    setMessage(
      error.response?.data?.message ||
      "Unable to save attendance."
    );
  } finally {
    setSaving(false);
  }
};

  // ---------------------------------------------
  // SEARCH
  // ---------------------------------------------

  const filteredAttendance = useMemo(() => {
    const value = search.toLowerCase();

    return attendance.filter(
      (employee) =>
        employee.name?.toLowerCase().includes(value) ||
        employee.employeeCode?.toLowerCase().includes(value) ||
        employee.department?.toLowerCase().includes(value)
    );
  }, [attendance, search]);

  // ---------------------------------------------
  // CALENDAR
  // ---------------------------------------------

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: totalDays }, (_, index) => index + 1),
    ];
  }, [calendarMonth]);

  const currentMonthHolidays = HOLIDAYS.filter((holiday) => {
    const date = new Date(`${holiday.date}T00:00:00`);

    return (
      date.getMonth() === calendarMonth.getMonth() &&
      date.getFullYear() === calendarMonth.getFullYear()
    );
  });

  const changeCalendarMonth = (amount) => {
    setCalendarMonth(
      new Date(
        calendarMonth.getFullYear(),
        calendarMonth.getMonth() + amount,
        1
      )
    );
  };

  const selectCalendarDate = (day) => {
    if (!day) return;

    const year = calendarMonth.getFullYear();
    const month = String(
      calendarMonth.getMonth() + 1
    ).padStart(2, "0");

    const date = String(day).padStart(2, "0");

    setSelectedDate(`${year}-${month}-${date}`);
  };

  // ---------------------------------------------
  // STYLES
  // ---------------------------------------------

  const statusStyle = {
    Present: "bg-green-100 text-green-700",
    Absent: "bg-red-100 text-red-700",
    Holiday: "bg-orange-100 text-orange-700",
  };

  return (
    <div className="flex h-[calc(100vh-105px)] min-h-[560px] w-full flex-col overflow-hidden">

      {/* PAGE HEADER */}

      <div className="flex items-center gap-2">
  <button
    onClick={() => setShowMonthlySheet(true)}
    className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
  >
    <CalendarDays size={15} />
    Monthly Attendance
  </button>

  <button
    onClick={() => {
      loadAttendance();
      loadTodaySummary();
    }}
    className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
  >
    <RefreshCw size={15} />
    Refresh
  </button>

  {showMonthlySheet && (
  <MonthlyAttendanceModal
    initialMonth={selectedDate.slice(0, 7)}
    onClose={() => setShowMonthlySheet(false)}
  />
)}
</div>

      {/* MAIN LAYOUT */}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)]">

        {/* LEFT: ATTENDANCE MANAGEMENT */}

        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          {/* DATE AND SEARCH */}

          <div className="shrink-0 border-b border-slate-200 p-3">

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

              <h2 className="font-semibold text-slate-800">
                Manage Attendance
              </h2>

              <div className="flex items-center gap-2">

                <button
                  onClick={() => changeDate(-1)}
                  className="rounded-md border p-2 hover:bg-slate-100"
                >
                  <ChevronLeft size={16} />
                </button>

                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-md border px-2 py-1.5 text-sm"
                />

                <button
                  onClick={() => changeDate(1)}
                  className="rounded-md border p-2 hover:bg-slate-100"
                >
                  <ChevronRight size={16} />
                </button>

                <button
                  onClick={() => setSelectedDate(today)}
                  className="rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Today
                </button>

              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className="text-sm font-medium text-slate-600">
                {formatDate(selectedDate)}
              </p>

              <div className="relative w-full sm:w-64">
                <Search
                  size={16}
                  className="absolute left-3 top-2.5 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search employee..."
                  className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

            </div>
          </div>

          {/* SCROLLABLE EMPLOYEE LIST */}

          <div className="min-h-0 flex-1 overflow-auto">

            <table className="w-full min-w-[650px] text-left text-sm">

              <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-3">Employee</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Check In</th>
                  <th className="px-3 py-3">Check Out</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-10 text-center text-slate-500">
                      Loading attendance...
                    </td>
                  </tr>
                ) : filteredAttendance.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-10 text-center text-slate-500">
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  filteredAttendance.map((employee) => (
                    <tr
                      key={employee.employeeId}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-slate-800">
                          {employee.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {employee.employeeCode}
                        </p>
                      </td>

                      <td className="px-3 py-2.5 text-slate-600">
                        {employee.department}
                      </td>

                      <td className="px-3 py-2.5">
                        <select
                          value={employee.status}
                          onChange={(e) =>
                            updateAttendance(
                              employee.employeeId,
                              "status",
                              e.target.value
                            )
                          }
                          className={`rounded-md border-0 px-2 py-1.5 text-xs font-semibold outline-none ${
                            statusStyle[employee.status]
                          }`}
                        >
                          <option value="Present">Present</option>
                          <option value="Absent">Absent</option>
                          <option value="Holiday">Holiday</option>
                        </select>
                      </td>

                      <td className="px-3 py-2.5">
                        <input
                          type="time"
                          value={employee.checkIn}
                          disabled={employee.status !== "Present"}
                          onChange={(e) =>
                            updateAttendance(
                              employee.employeeId,
                              "checkIn",
                              e.target.value
                            )
                          }
                          className="w-28 rounded-md border px-2 py-1.5 text-xs disabled:bg-slate-100"
                        />
                      </td>

                      <td className="px-3 py-2.5">
                        <input
                          type="time"
                          value={employee.checkOut}
                          disabled={employee.status !== "Present"}
                          onChange={(e) =>
                            updateAttendance(
                              employee.employeeId,
                              "checkOut",
                              e.target.value
                            )
                          }
                          className="w-28 rounded-md border px-2 py-1.5 text-xs disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  ))
                )}

              </tbody>
            </table>
          </div>

          {/* SAVE BUTTON */}

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 p-3">

            <p className="text-xs text-slate-500">
              {attendance.length} employees
            </p>

            <button
              onClick={saveAttendance}
              disabled={saving || loading}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Attendance"}
            </button>

          </div>
        </section>

        {/* RIGHT: SUMMARY AND CALENDAR */}

        <aside className="flex min-h-0 flex-col gap-2 overflow-hidden">

          {/* SUMMARY */}

          <section className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">

  <h2 className="mb-2 text-sm font-semibold text-slate-800">
    Today's Summary
  </h2>

  <div className="grid grid-cols-4 gap-2">

    <div className="rounded-lg bg-blue-50 p-2">
      <Users size={15} className="mb-1 text-blue-600" />
      <p className="text-xl font-bold text-slate-800">
        {summary.total}
      </p>
      <p className="text-[10px] text-slate-500">Total</p>
    </div>

    <div className="rounded-lg bg-green-50 p-2">
      <UserCheck size={15} className="mb-1 text-green-600" />
      <p className="text-xl font-bold text-slate-800">
        {summary.present}
      </p>
      <p className="text-[10px] text-slate-500">Present</p>
    </div>

    <div className="rounded-lg bg-red-50 p-2">
      <UserX size={15} className="mb-1 text-red-600" />
      <p className="text-xl font-bold text-slate-800">
        {summary.absent}
      </p>
      <p className="text-[10px] text-slate-500">Absent</p>
    </div>

    <div className="rounded-lg bg-orange-50 p-2">
      <PartyPopper size={15} className="mb-1 text-orange-600" />
      <p className="text-xl font-bold text-slate-800">
        {summary.holiday}
      </p>
      <p className="text-[10px] text-slate-500">Holiday</p>
    </div>

  </div>
</section>

            

          {/* CALENDAR */}

          <section className="min-h-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">

            <div className="mb-3 flex items-center justify-between">

              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                <CalendarDays size={18} />
                Holiday Calendar
              </h2>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => changeCalendarMonth(-1)}
                  className="rounded-md p-1.5 hover:bg-slate-100"
                >
                  <ChevronLeft size={16} />
                </button>

                <button
                  onClick={() => setCalendarMonth(new Date())}
                  className="rounded-md px-2 py-1 text-xs text-blue-600 hover:bg-blue-50"
                >
                  Today
                </button>

                <button
                  onClick={() => changeCalendarMonth(1)}
                  className="rounded-md p-1.5 hover:bg-slate-100"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

            </div>

            <div className="mb-3 text-center text-sm font-semibold text-slate-700">
              {calendarMonth.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </div>

            {/* WEEK DAYS */}

            <div className="mb-1 grid grid-cols-7 text-center">
              {["S", "M", "T", "W", "T", "F", "S"].map(
                (day, index) => (
                  <div
                    key={index}
                    className="py-1 text-xs font-semibold text-slate-400"
                  >
                    {day}
                  </div>
                )
              )}
            </div>

            {/* MONTH DATES */}

            <div className="grid grid-cols-7 gap-y-1 text-center">

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={index} />;
                }

                const year = calendarMonth.getFullYear();

                const month = String(
                  calendarMonth.getMonth() + 1
                ).padStart(2, "0");

                const date = String(day).padStart(2, "0");

                const fullDate = `${year}-${month}-${date}`;

                const holiday = getHoliday(fullDate);
                const isToday = fullDate === today;
                const isSelected = fullDate === selectedDate;

                return (
                  <button
                    key={index}
                    onClick={() => selectCalendarDate(day)}
                    title={holiday?.name || fullDate}
                    className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition ${
                      isSelected
                        ? "bg-blue-600 font-bold text-white"
                        : isToday
                        ? "border border-blue-500 font-bold text-blue-600"
                        : holiday
                        ? "bg-orange-100 font-semibold text-orange-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {day}

                    {holiday && !isSelected && (
                      <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-orange-500" />
                    )}
                  </button>
                );
              })}

            </div>

            {/* LEGEND */}

            <div className="mt-3 flex items-center justify-center gap-4 border-t border-slate-100 pt-2">

              <span className="flex items-center gap-1 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Selected
              </span>

              <span className="flex items-center gap-1 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-orange-500" />
                Holiday
              </span>

            </div>

            {/* MONTH HOLIDAYS */}

            <div className="mt-3 border-t border-slate-100 pt-3">

              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                This Month's Holidays & Festivals
              </h3>

              {currentMonthHolidays.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-3 text-center text-xs text-slate-500">
                  No holidays added for this month.
                </p>
              ) : (
                <div className="space-y-2">
                  {currentMonthHolidays.map((holiday) => (
                    <button
                      key={holiday.date}
                      onClick={() => {
                        setSelectedDate(holiday.date);
                      }}
                      className="flex w-full items-center justify-between rounded-lg bg-orange-50 px-3 py-2 text-left hover:bg-orange-100"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          {holiday.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {formatDate(holiday.date)}
                        </p>
                      </div>

                      <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-orange-700">
                        {holiday.type}
                      </span>
                    </button>
                  ))}
                </div>
              )}

            </div>
          </section>
        </aside>
      </div>

      {/* SUCCESS / ERROR MESSAGE */}

      {message && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
            message.includes("successfully")
              ? "bg-green-600"
              : "bg-red-600"
          }`}
        >
          {message}
        </div>
      )}

    </div>
  );
}