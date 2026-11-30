import React, { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import TodoModal from "./TodoModal";

const API_URL = "http://localhost:5000/todos";

const SEEDS = [
  { id: "violet", color: "#6750a4", label: "Violet" },
  { id: "ocean", color: "#0061a4", label: "Ocean" },
  { id: "terracotta", color: "#9c4146", label: "Terracotta" },
  { id: "emerald", color: "#006d3b", label: "Emerald" },
];

const NAV_VIEWS = [
  { key: "all", label: "Semua", icon: "inbox" },
  { key: "active", label: "Aktif", icon: "pending_actions" },
  { key: "completed", label: "Selesai", icon: "task_alt" },
  { key: "high", label: "Penting", icon: "flag" },
];

const CATEGORIES = ["All", "Personal", "Work", "Study", "Health", "Shopping"];
const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

const isOverdue = (dueDate, completed) => {
  if (!dueDate || completed) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const TodoApp = () => {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const [quickTitle, setQuickTitle] = useState("");
  const [search, setSearch] = useState("");
  const [navView, setNavView] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [snackbar, setSnackbar] = useState(null);

  const [seed, setSeed] = useState(
    () => localStorage.getItem("m3-seed") || "violet"
  );
  const [theme, setTheme] = useState(
    () => localStorage.getItem("m3-theme") || "dark"
  );

  useEffect(() => {
    localStorage.setItem("m3-seed", seed);
    localStorage.setItem("m3-theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-seed", seed);
    document.body.style.backgroundColor =
      theme === "dark" ? "#141317" : "#fef7ff";
  }, [theme, seed]);

  const showSnackbar = useCallback((message, icon = "check_circle") => {
    setSnackbar({ message, icon });
  }, []);

  useEffect(() => {
    if (!snackbar) return;
    const timer = setTimeout(() => setSnackbar(null), 3000);
    return () => clearTimeout(timer);
  }, [snackbar]);

  const fetchTodos = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const res = await axios.get(API_URL);
      setTodos(res.data);
    } catch {
      setErrorMsg(
        "Tidak bisa terhubung ke server backend (localhost:5000). Pastikan server sudah dijalankan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim() || saving) return;
    try {
      setSaving(true);
      const res = await axios.post(API_URL, {
        title: quickTitle.trim(),
        priority: navView === "high" ? "high" : "medium",
        category: categoryFilter !== "All" ? categoryFilter : "Personal",
      });
      setTodos((prev) => [res.data, ...prev]);
      setQuickTitle("");
      showSnackbar("Task berhasil ditambahkan", "add_task");
    } catch {
      showSnackbar("Gagal menambahkan task", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveModal = async (payload) => {
    try {
      setSaving(true);
      if (editingTodo) {
        const res = await axios.patch(`${API_URL}/${editingTodo.id}`, payload);
        setTodos((prev) =>
          prev.map((item) => (item.id === editingTodo.id ? res.data : item))
        );
        showSnackbar("Task berhasil diperbarui", "edit");
      } else {
        const res = await axios.post(API_URL, payload);
        setTodos((prev) => [res.data, ...prev]);
        showSnackbar("Task baru dibuat", "add_task");
      }
      setModalOpen(false);
      setEditingTodo(null);
    } catch {
      showSnackbar("Gagal menyimpan task", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (todo) => {
    const nextCompleted = !todo.completed;
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, completed: nextCompleted } : item
      )
    );
    try {
      await axios.patch(`${API_URL}/${todo.id}`, { completed: nextCompleted });
      showSnackbar(
        nextCompleted ? "Task selesai!" : "Task dibuka kembali",
        nextCompleted ? "task_alt" : "undo"
      );
    } catch {
      setTodos((prev) =>
        prev.map((item) =>
          item.id === todo.id ? { ...item, completed: todo.completed } : item
        )
      );
      showSnackbar("Gagal mengubah status task", "error");
    }
  };

  const handleDelete = async (id) => {
    const previous = todos;
    setTodos((prev) => prev.filter((item) => item.id !== id));
    try {
      await axios.delete(`${API_URL}/${id}`);
      showSnackbar("Task dihapus", "delete");
    } catch {
      setTodos(previous);
      showSnackbar("Gagal menghapus task", "error");
    }
  };

  const handleClearCompleted = async () => {
    const previous = todos;
    setTodos((prev) => prev.filter((item) => !item.completed));
    try {
      await axios.delete(`${API_URL}/completed`);
      showSnackbar("Semua task selesai dibersihkan", "cleaning_services");
    } catch {
      setTodos(previous);
      showSnackbar("Gagal membersihkan task selesai", "error");
    }
  };

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const active = total - completed;
    const high = todos.filter((t) => !t.completed && t.priority === "high").length;
    const overdue = todos.filter((t) => isOverdue(t.dueDate, t.completed)).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, active, high, overdue, percent };
  }, [todos]);

  const filteredTodos = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = todos.filter((todo) => {
      if (navView === "active" && todo.completed) return false;
      if (navView === "completed" && !todo.completed) return false;
      if (navView === "high" && (todo.completed || todo.priority !== "high")) {
        return false;
      }
      if (categoryFilter !== "All" && todo.category !== categoryFilter) {
        return false;
      }
      if (query) {
        const hay = `${todo.title} ${todo.description || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (sortBy === "priority") {
        return (
          (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0)
        );
      }
      if (sortBy === "dueDate") {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [todos, search, navView, categoryFilter, sortBy]);

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const padTwo = (n) => String(n).padStart(2, "0");

  return (
    <div className="m3-shell" data-seed={seed} data-theme={theme}>
      {/* Desktop Navigation Rail */}
      <aside className="m3-rail" aria-label="Navigasi utama">
        <div className="m3-rail-top">
          <button
            type="button"
            className="m3-rail-fab"
            onClick={() => {
              setEditingTodo(null);
              setModalOpen(true);
            }}
            aria-label="Buat task baru"
            title="Buat task baru"
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              add
            </span>
          </button>

          <nav className="m3-rail-nav" aria-label="Filter tampilan task">
            {NAV_VIEWS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`m3-rail-item ${
                  navView === item.key ? "active" : ""
                }`}
                onClick={() => setNavView(item.key)}
                aria-current={navView === item.key ? "page" : undefined}
              >
                <span className="m3-rail-pill">
                  <span
                    className={`material-symbols-rounded ${
                      navView === item.key ? "filled" : ""
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="m3-rail-bottom">
          <div className="m3-seed-stack" role="group" aria-label="Pilih warna aksen">
            {SEEDS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`m3-seed-dot ${seed === s.id ? "active" : ""}`}
                style={{ backgroundColor: s.color }}
                onClick={() => setSeed(s.id)}
                aria-label={`Warna ${s.label}`}
                aria-pressed={seed === s.id}
              />
            ))}
          </div>

          <button
            type="button"
            className="m3-icon-btn"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            aria-label={
              theme === "light" ? "Aktifkan mode gelap" : "Aktifkan mode terang"
            }
            title={theme === "light" ? "Mode Gelap" : "Mode Terang"}
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              {theme === "light" ? "dark_mode" : "light_mode"}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="m3-main">
        {/* Mobile Header */}
        <header className="m3-mobile-header">
          <div className="m3-mobile-brand">
            <span className="material-symbols-rounded filled" aria-hidden="true">
              checklist_rtl
            </span>
            <strong>TaskFlow</strong>
          </div>
          <div className="m3-mobile-actions">
            <div className="m3-seed-row" role="group" aria-label="Pilih warna aksen">
              {SEEDS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`m3-seed-dot ${seed === s.id ? "active" : ""}`}
                  style={{ backgroundColor: s.color }}
                  onClick={() => setSeed(s.id)}
                  aria-label={`Warna ${s.label}`}
                  aria-pressed={seed === s.id}
                />
              ))}
            </div>
            <button
              type="button"
              className="m3-icon-btn"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label={
                theme === "light" ? "Aktifkan mode gelap" : "Aktifkan mode terang"
              }
            >
              <span className="material-symbols-rounded" aria-hidden="true">
                {theme === "light" ? "dark_mode" : "light_mode"}
              </span>
            </button>
          </div>
        </header>

        {/* Expressive Two-Panel Hero */}
        <section className="m3-hero-grid" aria-label="Ringkasan Task">
          <div className="m3-hero-editorial">
            <div>
              <p className="m3-hero-date">{todayLabel}</p>
              <h1 className="m3-hero-title">
                {stats.total === 0
                  ? "Mulai susun fokus harianmu"
                  : stats.active === 0
                  ? "Semua task hari ini tuntas"
                  : `${stats.active} task siap dikerjakan`}
              </h1>
              <p className="m3-hero-subtitle">
                Kelola daftar pekerjaan, prioritas, dan tenggat waktumu secara
                langsung dengan database MySQL.
              </p>
            </div>

            <div className="m3-hero-metrics">
              <span className="m3-metric-tag">
                <span className="material-symbols-rounded" aria-hidden="true">
                  pending_actions
                </span>
                {stats.active} Aktif
              </span>
              <span className="m3-metric-tag">
                <span className="material-symbols-rounded" aria-hidden="true">
                  flag
                </span>
                {stats.high} Prioritas Tinggi
              </span>
              {stats.overdue > 0 && (
                <span className="m3-metric-tag overdue">
                  <span className="material-symbols-rounded" aria-hidden="true">
                    event_busy
                  </span>
                  {stats.overdue} Terlambat
                </span>
              )}
            </div>
          </div>

          <div className="m3-hero-expressive">
            <div className="m3-expressive-top">
              <div>
                <p className="m3-expressive-label">Progres Selesai</p>
                <div className="m3-expressive-clock">
                  <span className="m3-clock-big">{padTwo(stats.completed)}</span>
                  <span className="m3-clock-sub">/ {padTwo(stats.total)}</span>
                </div>
              </div>
              <span className="m3-clock-sub">{stats.percent}%</span>
            </div>

            <div
              className="m3-expressive-bar"
              role="progressbar"
              aria-valuenow={stats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Persentase task selesai"
            >
              <div
                className="m3-expressive-bar-fill"
                style={{ width: `${stats.percent}%` }}
              />
            </div>

            <button
              type="button"
              className="m3-expressive-cta"
              onClick={() => {
                setEditingTodo(null);
                setModalOpen(true);
              }}
            >
              <span className="material-symbols-rounded" aria-hidden="true">
                add_task
              </span>
              Buat Task Baru
            </button>
          </div>
        </section>

        {/* Error State */}
        {errorMsg && (
          <div className="m3-error-banner" role="alert">
            <span>{errorMsg}</span>
            <button type="button" className="m3-btn-tonal" onClick={fetchTodos}>
              <span className="material-symbols-rounded" aria-hidden="true">
                refresh
              </span>
              Coba Lagi
            </button>
          </div>
        )}

        {/* Quick Add */}
        <form className="m3-quick-add" onSubmit={handleQuickAdd}>
          <span className="material-symbols-rounded" aria-hidden="true">
            add_circle
          </span>
          <input
            type="text"
            className="m3-quick-input"
            aria-label="Tambah task cepat"
            placeholder="Tambah task cepat lalu tekan Enter..."
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />
          <button
            type="submit"
            className="m3-btn-filled"
            disabled={!quickTitle.trim() || saving}
          >
            Tambah
          </button>
        </form>

        {/* Search & Filters */}
        <section className="m3-toolbar" aria-label="Pencarian dan filter">
          <div className="m3-search-row">
            <div className="m3-search-box">
              <span className="material-symbols-rounded" aria-hidden="true">
                search
              </span>
              <input
                type="text"
                aria-label="Cari task atau deskripsi"
                placeholder="Cari task atau deskripsi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="m3-action-icon"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                >
                  <span className="material-symbols-rounded" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>

            <select
              className="m3-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan task"
            >
              <option value="newest">Terbaru</option>
              <option value="priority">Prioritas Tertinggi</option>
              <option value="dueDate">Tenggat Terdekat</option>
            </select>
          </div>

          <div className="m3-chip-bar">
            <div className="m3-chips" role="group" aria-label="Filter kategori">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`m3-chip ${
                    categoryFilter === cat ? "selected" : ""
                  }`}
                  onClick={() => setCategoryFilter(cat)}
                  aria-pressed={categoryFilter === cat}
                >
                  {cat}
                </button>
              ))}
            </div>

            {stats.completed > 0 && (
              <button
                type="button"
                className="m3-btn-tonal"
                onClick={handleClearCompleted}
              >
                <span className="material-symbols-rounded" aria-hidden="true">
                  cleaning_services
                </span>
                Hapus Selesai ({stats.completed})
              </button>
            )}
          </div>
        </section>

        {/* Task List / Loading / Empty */}
        {loading ? (
          <div className="m3-state-card" role="status">
            <div className="m3-state-icon">
              <span className="material-symbols-rounded" aria-hidden="true">
                hourglass_top
              </span>
            </div>
            <h2 className="m3-task-title">Memuat daftar task...</h2>
            <p className="m3-task-desc">
              Mengambil data terbaru dari server backend.
            </p>
          </div>
        ) : filteredTodos.length === 0 ? (
          <div className="m3-state-card">
            <div className="m3-state-icon">
              <span className="material-symbols-rounded" aria-hidden="true">
                inbox
              </span>
            </div>
            <h2 className="m3-task-title">
              {todos.length === 0
                ? "Belum ada task tersimpan"
                : "Tidak ada task yang cocok"}
            </h2>
            <p className="m3-task-desc">
              {todos.length === 0
                ? "Tambahkan task pertamamu lewat kolom di atas atau tombol Buat Task Baru."
                : "Coba ubah filter kategori atau kata kunci pencarianmu."}
            </p>
            {todos.length === 0 && (
              <button
                type="button"
                className="m3-btn-filled"
                onClick={() => {
                  setEditingTodo(null);
                  setModalOpen(true);
                }}
              >
                <span className="material-symbols-rounded" aria-hidden="true">
                  add_task
                </span>
                Buat Task Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="m3-task-list">
            {filteredTodos.map((todo, index) => {
              const overdue = isOverdue(todo.dueDate, todo.completed);
              return (
                <article
                  key={todo.id}
                  style={{ "--i": Math.min(index, 8) }}
                  className={`m3-task-card ${todo.completed ? "completed" : ""}`}
                >
                  <button
                    type="button"
                    className={`m3-checkbox-wrap ${
                      todo.completed ? "checked" : ""
                    }`}
                    onClick={() => handleToggle(todo)}
                    aria-label={
                      todo.completed
                        ? `Tandai ${todo.title} belum selesai`
                        : `Tandai ${todo.title} selesai`
                    }
                    aria-pressed={todo.completed}
                  >
                    <span className="m3-checkbox-box">
                      {todo.completed && (
                        <span
                          className="material-symbols-rounded"
                          style={{ fontSize: "16px" }}
                          aria-hidden="true"
                        >
                          check
                        </span>
                      )}
                    </span>
                  </button>

                  <div className="m3-task-body">
                    <h3 className="m3-task-title">{todo.title}</h3>
                    {todo.description && (
                      <p className="m3-task-desc">{todo.description}</p>
                    )}

                    <div className="m3-task-meta">
                      <span
                        className={`m3-badge priority-${
                          todo.priority || "medium"
                        }`}
                      >
                        <span
                          className="material-symbols-rounded"
                          style={{ fontSize: "14px" }}
                          aria-hidden="true"
                        >
                          flag
                        </span>
                        {(todo.priority || "medium").toUpperCase()}
                      </span>

                      <span className="m3-badge category">
                        {todo.category || "Personal"}
                      </span>

                      {todo.dueDate && (
                        <span
                          className={`m3-badge due ${
                            overdue ? "overdue" : ""
                          }`}
                        >
                          <span
                            className="material-symbols-rounded"
                            style={{ fontSize: "14px" }}
                            aria-hidden="true"
                          >
                            {overdue ? "warning" : "calendar_today"}
                          </span>
                          {formatDate(todo.dueDate)}
                          {overdue ? " (Terlambat)" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="m3-task-actions">
                    <button
                      type="button"
                      className="m3-action-icon"
                      onClick={() => {
                        setEditingTodo(todo);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${todo.title}`}
                      title="Edit"
                    >
                      <span className="material-symbols-rounded" aria-hidden="true">
                        edit
                      </span>
                    </button>
                    <button
                      type="button"
                      className="m3-action-icon danger"
                      onClick={() => handleDelete(todo.id)}
                      aria-label={`Hapus ${todo.title}`}
                      title="Hapus"
                    >
                      <span className="material-symbols-rounded" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="m3-bottom-nav" aria-label="Navigasi bawah">
        {NAV_VIEWS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`m3-bottom-item ${navView === item.key ? "active" : ""}`}
            onClick={() => setNavView(item.key)}
            aria-current={navView === item.key ? "page" : undefined}
          >
            <span
              className={`material-symbols-rounded ${
                navView === item.key ? "filled" : ""
              }`}
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Create / Edit Modal */}
      <TodoModal
        isOpen={modalOpen}
        initialTodo={editingTodo}
        onClose={() => {
          setModalOpen(false);
          setEditingTodo(null);
        }}
        onSave={handleSaveModal}
        saving={saving}
      />

      {/* Snackbar */}
      {snackbar && (
        <div className="m3-snackbar" role="status">
          <span className="material-symbols-rounded" aria-hidden="true">
            {snackbar.icon}
          </span>
          <span>{snackbar.message}</span>
        </div>
      )}
    </div>
  );
};

export default TodoApp;
