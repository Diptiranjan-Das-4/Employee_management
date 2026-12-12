
import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Plus,
  Trash2,
  MapPin,
  HardHat,
  CalendarDays,
  Clock,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import api from "../../services/api";

const getLocalDate = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatProjectDate = (date) => {
  if (!date) return "Not set";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function Dashboard() {
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  const [stats, setStats] = useState({
    totalWorkers: 0,
    presentToday: 0,
    absentToday: 0,
  });

  const [attendanceData, setAttendanceData] = useState([]);

  // LOAD PROJECTS FROM LOCAL STORAGE
  const [projects, setProjects] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("constructionProjects") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [showModal, setShowModal] = useState(false);

  const [newProject, setNewProject] = useState({
    name: "",
    location: "",
    workers: "",
    startDate: getLocalDate(),
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LIVE DATE AND TIME
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // FETCH TODAY'S WORKER STATISTICS
  const fetchDashboardStats = async () => {
    try {
      const response = await api.get(
        `/attendance/summary?date=${getLocalDate()}`
      );

      setStats(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load attendance statistics."
      );
    }
  };

  // FETCH MONTHLY ATTENDANCE GRAPH DATA
  const fetchMonthlyAttendance = async () => {
    try {
      const year = new Date().getFullYear();

      const response = await api.get(
        `/attendance/monthly-summary?year=${year}`
      );

      setAttendanceData(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load monthly attendance."
      );
    }
  };

  // LOAD DASHBOARD DATA
  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);

      await Promise.all([
        fetchDashboardStats(),
        fetchMonthlyAttendance(),
      ]);

      setLoading(false);
    };

    loadDashboard();

    const interval = setInterval(fetchDashboardStats, 60000);

    return () => clearInterval(interval);
  }, []);

  // SAVE PROJECTS IN LOCAL STORAGE
  useEffect(() => {
    localStorage.setItem(
      "constructionProjects",
      JSON.stringify(projects)
    );
  }, [projects]);

  // ADD PROJECT - NEW PROJECT ALWAYS APPEARS AT THE TOP
  const handleAddProject = (e) => {
    e.preventDefault();

    if (
      !newProject.name.trim() ||
      !newProject.location.trim() ||
      !newProject.startDate
    ) {
      return;
    }

    const project = {
      id: Date.now(),
      name: newProject.name.trim(),
      location: newProject.location.trim(),
      workers: Number(newProject.workers) || 0,
      startDate: newProject.startDate,
    };

    // ADD NEW PROJECT AT THE BEGINNING
    setProjects((previous) => [
      project,
      ...previous,
    ]);

    setNewProject({
      name: "",
      location: "",
      workers: "",
      startDate: getLocalDate(),
    });

    setShowModal(false);
  };

  // REMOVE PROJECT
  const handleDeleteProject = (id) => {
    setProjects((previous) =>
      previous.filter((project) => project.id !== id)
    );
  };

  const statCards = [
    {
      title: "Total Workers",
      value: stats.totalWorkers ?? 0,
      icon: Users,
      description: "Active employees",
      iconStyle: "bg-blue-50 text-blue-600",
    },
    {
      title: "Present Today",
      value: stats.presentToday ?? 0,
      icon: UserCheck,
      description: "Workers present",
      iconStyle: "bg-green-50 text-green-600",
    },
    {
      title: "Absent Today",
      value: stats.absentToday ?? 0,
      icon: UserX,
      description: "Workers absent",
      iconStyle: "bg-red-50 text-red-600",
    },
  ];

  return (
    <div className="mx-auto flex h-[calc(100vh-120px)] min-h-[560px] w-full max-w-7xl flex-col gap-4 overflow-hidden">

      {/* DASHBOARD HEADER */}
      <div className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Construction workforce overview
          </p>
        </div>

        {/* LIVE DATE AND TIME */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-sm">
          <div className="rounded-lg bg-slate-100 p-2">
            <Clock size={20} className="text-slate-700" />
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500">
              Today's Date
            </p>

            <p className="text-sm font-semibold text-slate-800">
              {currentDateTime.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </p>

            <p className="text-xs font-medium text-slate-500">
              {currentDateTime.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
              })}
            </p>
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2 className="mt-1 text-2xl font-bold text-slate-800">
                    {loading ? "..." : card.value}
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-400">
                    {card.description}
                  </p>
                </div>

                <div className={`rounded-lg p-3 ${card.iconStyle}`}>
                  <Icon size={23} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PROJECTS LEFT + GRAPH RIGHT */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">

        {/* ACTIVE PROJECTS */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                Active Projects
              </h2>

              <p className="mt-0.5 text-xs text-slate-500">
                {projects.length} active projects
              </p>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              <Plus size={16} />
              Add Project
            </button>
          </div>

          {/* SCROLLABLE PROJECT LIST */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {projects.length === 0 ? (
              <div className="flex h-full min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 text-center">
                <HardHat
                  size={35}
                  className="text-slate-400"
                />

                <p className="mt-3 text-sm text-slate-500">
                  No projects added yet.
                </p>

                <button
                  onClick={() => setShowModal(true)}
                  className="mt-2 text-sm font-medium text-slate-700 hover:underline"
                >
                  Add your first project
                </button>
              </div>
            ) : (
              <div className="space-y-3">

                {/* IMPORTANT: NO ALPHABETICAL SORTING */}
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="rounded-lg border border-slate-200 p-3 transition hover:border-slate-300 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="shrink-0 rounded-lg bg-slate-100 p-2">
                          <HardHat
                            size={21}
                            className="text-slate-700"
                          />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-slate-800">
                            {project.name}
                          </h3>

                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin size={13} />

                            <span className="truncate">
                              {project.location}
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteProject(project.id)}
                        className="shrink-0 rounded-md p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                        title="Remove project"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* WORK START DATE */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <span className="flex items-center gap-2 text-xs text-slate-500">
                        <CalendarDays size={14} />
                        Work Start Day
                      </span>

                      <span className="text-xs font-semibold text-slate-700">
                        {formatProjectDate(project.startDate)}
                      </span>
                    </div>

                    {/* WORKERS */}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        Assigned Workers
                      </span>

                      <span className="text-sm font-semibold text-slate-700">
                        {project.workers} Workers
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* MONTHLY ATTENDANCE GRAPH */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="shrink-0">
            <h2 className="text-lg font-semibold text-slate-800">
              Monthly Attendance
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Average daily workers present in {new Date().getFullYear()}
            </p>
          </div>

          <div className="mt-4 min-h-[200px] flex-1">
            {attendanceData.length === 0 && !loading ? (
              <div className="flex h-full items-center justify-center text-center text-sm text-slate-400">
                No attendance data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={attendanceData}
                  margin={{
                    top: 10,
                    right: 5,
                    left: -22,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />

                  <Bar
                    dataKey="presentWorkers"
                    name="Average workers present"
                    fill="#475569"
                    radius={[4, 4, 0, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-3 shrink-0 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-400">
              Monthly average attendance based on recorded attendance.
            </p>
          </div>
        </section>
      </div>

      {/* ADD PROJECT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-800">
                Add New Project
              </h2>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-md px-2 py-1 text-xl text-slate-400 hover:bg-slate-100"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={handleAddProject}
              className="mt-5 space-y-4"
            >
              {/* PROJECT NAME */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Project Name
                </label>

                <input
                  type="text"
                  value={newProject.name}
                  onChange={(e) =>
                    setNewProject({
                      ...newProject,
                      name: e.target.value,
                    })
                  }
                  placeholder="Enter project name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                  required
                />
              </div>

              {/* LOCATION */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Location
                </label>

                <input
                  type="text"
                  value={newProject.location}
                  onChange={(e) =>
                    setNewProject({
                      ...newProject,
                      location: e.target.value,
                    })
                  }
                  placeholder="Enter project location"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                  required
                />
              </div>

              {/* WORK START DAY */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Work Start Day
                </label>

                <input
                  type="date"
                  value={newProject.startDate}
                  onChange={(e) =>
                    setNewProject({
                      ...newProject,
                      startDate: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                  required
                />
              </div>

              {/* NUMBER OF WORKERS */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Number of Workers
                </label>

                <input
                  type="number"
                  min="0"
                  value={newProject.workers}
                  onChange={(e) =>
                    setNewProject({
                      ...newProject,
                      workers: e.target.value,
                    })
                  }
                  placeholder="Enter number of workers"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                />
              </div>

              {/* BUTTONS */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Add Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
