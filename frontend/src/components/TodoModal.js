import React, { useState, useEffect } from "react";

const CATEGORIES = ["Personal", "Work", "Study", "Health", "Shopping"];
const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const TodoModal = ({ isOpen, initialTodo, onClose, onSave, saving }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("Personal");
  const [dueDate, setDueDate] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (initialTodo) {
      setTitle(initialTodo.title || "");
      setDescription(initialTodo.description || "");
      setPriority(initialTodo.priority || "medium");
      setCategory(initialTodo.category || "Personal");
      setDueDate(initialTodo.dueDate || "");
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setCategory("Personal");
      setDueDate("");
    }
  }, [isOpen, initialTodo]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim() || null,
      priority,
      category,
      dueDate: dueDate || null,
    });
  };

  return (
    <div
      className="m3-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="todo-modal-title"
    >
      <div className="m3-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="m3-dialog-header">
          <h2 id="todo-modal-title" className="m3-dialog-title">
            {initialTodo ? "Edit Task" : "Tambah Task Baru"}
          </h2>
          <button
            type="button"
            className="m3-action-icon"
            onClick={onClose}
            aria-label="Tutup dialog"
          >
            <span className="material-symbols-rounded" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="m3-field">
            <label className="m3-label" htmlFor="todo-title">
              Judul Task *
            </label>
            <input
              id="todo-title"
              type="text"
              className="m3-input"
              placeholder="Contoh: Selesaikan laporan mingguan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="m3-field">
            <label className="m3-label" htmlFor="todo-desc">
              Deskripsi (opsional)
            </label>
            <textarea
              id="todo-desc"
              className="m3-textarea"
              placeholder="Tambahkan catatan atau detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="m3-field">
            <span className="m3-label">Prioritas</span>
            <div className="m3-segmented">
              {PRIORITIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`m3-seg-btn ${
                    priority === item.value ? "active" : ""
                  }`}
                  onClick={() => setPriority(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="m3-field">
            <span className="m3-label">Kategori</span>
            <div className="m3-chips">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`m3-chip ${category === cat ? "selected" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="m3-field">
            <label className="m3-label" htmlFor="todo-due">
              Tenggat Waktu (opsional)
            </label>
            <input
              id="todo-due"
              type="date"
              className="m3-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="m3-dialog-footer">
            <button type="button" className="m3-btn-text" onClick={onClose}>
              Batal
            </button>
            <button
              type="submit"
              className="m3-btn-filled"
              disabled={saving || !title.trim()}
            >
              <span className="material-symbols-rounded" aria-hidden="true">
                {initialTodo ? "save" : "add_task"}
              </span>
              {saving ? "Menyimpan..." : initialTodo ? "Update Task" : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TodoModal;
