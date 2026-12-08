import { useEffect, useState } from "react";
import api from "../api";
import { Link, useSearchParams } from "react-router";
import TaskForm from "./TaskForm";
import { createWorkspaceSocket } from "../socket";

const API_URL = "http://localhost:3000/api/tasks";
const statusFilters = ["All", "To do", "In progress", "Done"];

const Tasks = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [statusFilter, setStatusFilter] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceIdInput, setWorkspaceIdInput] = useState(
    () => localStorage.getItem("pulseworksWorkspaceId") ?? ""
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    () => localStorage.getItem("pulseworksWorkspaceId") ?? ""
  );
  const [workspaceTaskMode, setWorkspaceTaskMode] = useState(false);
  const [socketStatus, setSocketStatus] = useState("Disconnected");
  const [workspaceNotice, setWorkspaceNotice] = useState("");

  useEffect(() => {
    api
      .get(API_URL)
      .then(({ data }) => setTasks(data))
      .catch((requestError) =>
        setError(
          requestError.response?.data?.message ??
            "Unable to load tasks. Check that the API server is running."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setSocketStatus("Disconnected");
      return undefined;
    }

    const token = localStorage.getItem("pulseworksToken");
    if (!token) {
      setSocketStatus("Log in to connect");
      return undefined;
    }

    const socket = createWorkspaceSocket(token);
    setSocketStatus("Connecting...");

    socket.on("connect", () => {
      socket.emit("workspace:join", { workspaceId: activeWorkspaceId }, (result) => {
        setSocketStatus(result?.ok ? "Connected" : result?.message ?? "Could not join workspace");
      });
    });

    socket.on("new_task", (task) => {
      setTasks((items) =>
        items.some((item) => item._id === task._id) ? items : [...items, task]
      );
      setWorkspaceNotice(`New workspace task: ${task.title}`);
    });

    socket.on("connect_error", (connectionError) => {
      setSocketStatus(connectionError.message || "Connection failed");
    });
    socket.on("disconnect", () => setSocketStatus("Disconnected"));
    socket.connect();

    return () => socket.disconnect();
  }, [activeWorkspaceId]);

  const closeForm = () => {
    setEditingTask(null);
    setWorkspaceTaskMode(false);
    setIsFormOpen(false);
  };

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");

    try {
      const { data } = await api.post("api/workspace/add", { name: workspaceName });
      const newWorkspaceId = data.workspace._id;
      localStorage.setItem("pulseworksWorkspaceId", newWorkspaceId);
      setWorkspaceIdInput(newWorkspaceId);
      setActiveWorkspaceId(newWorkspaceId);
      setWorkspaceName("");
      setWorkspaceNotice(`Created workspace: ${data.workspace.name}`);
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to create workspace.");
    }
  };

  const connectToWorkspace = () => {
    const workspaceId = workspaceIdInput.trim();
    if (!workspaceId) return;
    localStorage.setItem("pulseworksWorkspaceId", workspaceId);
    setActiveWorkspaceId(workspaceId);
    setWorkspaceNotice("");
  };

  const disconnectFromWorkspace = () => {
    localStorage.removeItem("pulseworksWorkspaceId");
    setActiveWorkspaceId("");
    setWorkspaceNotice("");
  };

  const handleSave = async (formData) => {
    setError("");

    try {
      if (editingTask) {
        const { data } = await api.put(`${API_URL}/${editingTask._id}`, formData);

        setTasks((items) =>
          items.map((item) =>
            item._id === data.task._id ? data.task : item
          )
        );
      } else {
        const { data } = workspaceTaskMode
          ? await api.post(`${API_URL}/wsTask`, {
              ...formData,
              workspaceId: activeWorkspaceId,
            })
          : await api.post(API_URL, formData);
        const newTask = data.task ?? data;
        setTasks((items) =>
          items.some((item) => item._id === newTask._id)
            ? items
            : [...items, newTask]
        );
      }

      closeForm();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          requestError.response?.data?.error ??
          "Unable to save the task."
      );
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    try {
      await api.delete(`${API_URL}/${task._id}`);
      setTasks((items) => items.filter((item) => item._id !== task._id));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to delete the task."
      );
    }
  };

  const filteredTasks = tasks.filter(
    (task) =>
      (statusFilter === "All" || task.status === statusFilter) &&
      [task.title, task.description, task.owner, task.status].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      )
  );

  const statusClass = {
    "To do": "bg-[#5d6970]",
    "In progress": "bg-[#315477]",
    Done: "bg-[#2f865c]",
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#203b5e]">Tasks</h1>
        {!isFormOpen && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setWorkspaceTaskMode(false);
                setIsFormOpen(true);
              }}
              className="rounded-lg bg-[#203b5e] px-6 py-4 text-sm font-bold text-white hover:bg-[#182f4d]"
            >
              + New Task
            </button>
            {activeWorkspaceId && (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setWorkspaceTaskMode(true);
                  setIsFormOpen(true);
                }}
                className="rounded-lg border-2 border-[#203b5e] px-6 py-4 text-sm font-bold text-[#203b5e]"
              >
                + New Workspace Task
              </button>
            )}
          </div>
        )}
      </div>

      <section className="mb-6 rounded-xl border-2 border-[#929db0] bg-white p-4" aria-label="Workspace live updates">
        <h2 className="mb-3 text-lg font-semibold text-[#203b5e]">Workspace live updates</h2>
        <div className="flex flex-wrap items-end gap-3">
          <form onSubmit={handleCreateWorkspace} className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-sm">
              Create workspace
              <input
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                placeholder="Workspace name"
                className="h-10 rounded-md border border-[#929db0] px-3"
              />
            </label>
            <button type="submit" className="h-10 rounded-md bg-[#203b5e] px-4 text-sm font-semibold text-white">
              Create
            </button>
          </form>

          <label className="flex min-w-[260px] flex-col gap-1 text-sm">
            Workspace ID
            <input
              value={workspaceIdInput}
              onChange={(event) => setWorkspaceIdInput(event.target.value)}
              placeholder="Paste a workspace ID"
              className="h-10 rounded-md border border-[#929db0] px-3"
            />
          </label>
          <button type="button" onClick={connectToWorkspace} className="h-10 rounded-md border border-[#929db0] px-4 text-sm font-semibold text-[#203b5e]">
            Connect
          </button>
          {activeWorkspaceId && (
            <button type="button" onClick={disconnectFromWorkspace} className="h-10 rounded-md border border-[#929db0] px-4 text-sm text-[#203b5e]">
              Disconnect
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-[#65758b]">Socket: {socketStatus}</p>
        {workspaceNotice && <p role="status" className="mt-2 text-sm text-[#315477]">{workspaceNotice}</p>}
      </section>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-black">
          {error}
        </p>
      )}

      {isFormOpen && (
        <>
          {workspaceTaskMode && (
            <p className="mb-3 text-sm text-[#315477]">
              This task will be shared with the connected workspace.
            </p>
          )}
          <TaskForm
            key={editingTask?._id ?? "new"}
            task={editingTask}
            onSubmit={handleSave}
            onCancel={closeForm}
          />
        </>
      )}

      {!isFormOpen && (
        <>
          <div className="mb-8 flex flex-wrap gap-3" aria-label="Filter tasks by status">
            {statusFilters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-w-[122px] rounded-full border border-[#929db0] px-5 py-2 text-sm ${statusFilter === status ? "bg-[#dce5f0] text-[#243b59]" : "bg-[#f0f3f8] text-[#243b59]"}`}
              >
                {status}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-[#65758b]">Loading tasks...</p>
          ) : filteredTasks.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTasks.map((task) => (
                <article
                  key={task._id}
                  className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#929db0] bg-white p-4"
                >
                  <Link to={`/tasks/${task._id}`} className="group flex flex-1 flex-col">
                    <h2 className="mb-3 text-base font-semibold text-[#242424] group-hover:underline">
                      {task.title}
                    </h2>
                    <span
                      className={`mb-3 w-fit rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${statusClass[task.status] ?? "bg-[#5d6970]"}`}
                    >
                      {task.status}
                    </span>
                    {task.description && (
                      <p className="mb-3 line-clamp-2 text-sm text-[#65758b]">
                        {task.description}
                      </p>
                    )}
                    <p className="mt-auto text-sm text-[#8290a5]">
                      Owner: {task.owner || "Unassigned"}
                    </p>
                  </Link>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setIsFormOpen(true);
                      }}
                      className="rounded-md border border-[#929db0] px-2.5 py-1 text-xs text-[#315477]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      className="rounded-md border border-red-200 px-2.5 py-1 text-xs text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !error && (
              <p className="text-sm text-[#65758b]">
                {tasks.length ? "No tasks match these filters." : "No tasks yet."}
              </p>
            )
          )}
        </>
      )}
    </main>
  );
};

export default Tasks;
