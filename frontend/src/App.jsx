import { useEffect, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

const statusOptions = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

const emptyForm = {
  title: "",
  description: "",
  status: "todo",
  priority: 3,
};

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong while talking to the server.";
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.detail || "Request failed.");
  }

  return data;
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [activeFilter, setActiveFilter] = useState("all");
  const [editingId, setEditingId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void loadTasks();
  }, []);

  async function loadTasks() {
    try {
      setIsLoading(true);
      setError("");
      const data = await request("/tasks");
      setTasks(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError("");

      const payload = {
        ...form,
        priority: Number(form.priority),
      };

      if (editingId) {
        const updatedTask = await request(`/tasks/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setTasks((current) =>
          current.map((task) => (task.id === editingId ? updatedTask : task)),
        );
      } else {
        const createdTask = await request("/tasks", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setTasks((current) => [createdTask, ...current]);
      }

      resetForm();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleEdit(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
    });
  }

  async function handleQuickStatusUpdate(taskId, status) {
    try {
      const updatedTask = await request(`/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });

      setTasks((current) =>
        current.map((task) => (task.id === taskId ? updatedTask : task)),
      );
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    }
  }

  async function handleDelete(taskId) {
    try {
      setError("");
      await request(`/tasks/${taskId}`, { method: "DELETE" });
      setTasks((current) => current.filter((task) => task.id !== taskId));

      if (editingId === taskId) {
        resetForm();
      }
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId("");
  }

  const filteredTasks =
    activeFilter === "all"
      ? tasks
      : tasks.filter((task) => task.status === activeFilter);

  const stats = {
    total: tasks.length,
    todo: tasks.filter((task) => task.status === "todo").length,
    in_progress: tasks.filter((task) => task.status === "in_progress").length,
    done: tasks.filter((task) => task.status === "done").length,
  };

  return (
    <div className="app-shell">
      <div className="background-orb orb-one" />
      <div className="background-orb orb-two" />

      <main className="layout">
        <section className="hero-card">
          <div className="hero-copy">
            <p className="eyebrow">React Frontend</p>
            <h1>Keep your tasks moving with clarity.</h1>
            <p className="hero-text">
              A clean dashboard for planning work, updating status, and keeping the
              FastAPI backend in sync.
            </p>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <span>Total</span>
              <strong>{stats.total}</strong>
            </article>
            <article className="stat-card">
              <span>To Do</span>
              <strong>{stats.todo}</strong>
            </article>
            <article className="stat-card">
              <span>In Progress</span>
              <strong>{stats.in_progress}</strong>
            </article>
            <article className="stat-card">
              <span>Done</span>
              <strong>{stats.done}</strong>
            </article>
          </div>
        </section>

        <section className="content-grid">
          <article className="panel form-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">{editingId ? "Update task" : "New task"}</p>
                <h2>{editingId ? "Edit selected task" : "Create a task"}</h2>
              </div>
              {editingId ? (
                <button type="button" className="ghost-button" onClick={resetForm}>
                  Cancel edit
                </button>
              ) : null}
            </div>

            <form className="task-form" onSubmit={handleSubmit}>
              <label>
                <span>Title</span>
                <input
                  type="text"
                  placeholder="Prepare sprint summary"
                  value={form.title}
                  onChange={(event) => updateForm("title", event.target.value)}
                  required
                />
              </label>

              <label>
                <span>Description</span>
                <textarea
                  rows="5"
                  placeholder="Add a useful description for the team..."
                  value={form.description}
                  onChange={(event) => updateForm("description", event.target.value)}
                />
              </label>

              <div className="form-row">
                <label>
                  <span>Status</span>
                  <select
                    value={form.status}
                    onChange={(event) => updateForm("status", event.target.value)}
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Priority</span>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={form.priority}
                    onChange={(event) => updateForm("priority", event.target.value)}
                    required
                  />
                </label>
              </div>

              <button type="submit" className="primary-button" disabled={isSubmitting}>
                {isSubmitting
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create task"}
              </button>
            </form>
          </article>

          <article className="panel list-panel">
            <div className="panel-header list-header">
              <div>
                <p className="panel-kicker">Task board</p>
                <h2>Project snapshot</h2>
              </div>

              <div className="filter-group" role="tablist" aria-label="Task filters">
                {["all", "todo", "in_progress", "done"].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    className={activeFilter === filter ? "filter-button active" : "filter-button"}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter === "all"
                      ? "All"
                      : filter === "in_progress"
                        ? "In Progress"
                        : filter === "todo"
                          ? "To Do"
                          : "Done"}
                  </button>
                ))}
              </div>
            </div>

            {error ? <p className="error-banner">{error}</p> : null}

            {isLoading ? (
              <div className="empty-state">
                <h3>Loading tasks...</h3>
                <p>The dashboard is fetching data from your backend.</p>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <h3>No tasks here yet</h3>
                <p>Create a task or switch filters to see more work items.</p>
              </div>
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => (
                  <article key={task.id} className="task-card">
                    <div className="task-card-top">
                      <div>
                        <span className={`status-pill ${task.status}`}>{task.status.replace("_", " ")}</span>
                        <h3>{task.title}</h3>
                      </div>
                      <span className="priority-badge">P{task.priority}</span>
                    </div>

                    <p className="task-description">
                      {task.description || "No description added for this task yet."}
                    </p>

                    <div className="task-meta">
                      <span>Created {formatDate(task.created_at)}</span>
                      <span>Updated {formatDate(task.updated_at)}</span>
                    </div>

                    <div className="task-actions">
                      <select
                        aria-label={`Update status for ${task.title}`}
                        value={task.status}
                        onChange={(event) =>
                          void handleQuickStatusUpdate(task.id, event.target.value)
                        }
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => handleEdit(task)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => void handleDelete(task.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </article>
        </section>
      </main>
    </div>
  );
}
