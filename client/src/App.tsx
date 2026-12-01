import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
type TaskStatus = 'PENDING' | 'COMPLETED'

type Task = {
  id: string
  title: string
  description: string | null
  category: string
  status: TaskStatus
  dueDate: string | null
}

type TaskResponse = {
  items: Task[]
  total: number
  page: number
  limit: number
}

const API_URL = 'http://localhost:3000'
const PAGE_SIZE = 5

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })

  if (response.status === 204) return undefined as T

  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(body.error ?? 'The request failed')
  }

  return body as T
}

function formatDueDate(value: string | null) {
  if (!value) return 'No date'

  const date = new Date(value)
  const today = new Date()
  const tomorrow = new Date()
  tomorrow.setDate(today.getDate() + 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow'

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
const [category, setCategory] = useState('Personal')
const [dueDate, setDueDate] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('createdAt')
  const [order, setOrder] = useState('desc')
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'authenticated' | 'anonymous'
  >('loading')
  const [userName, setUserName] = useState('User')

  const remaining = useMemo(
    () => tasks.filter((task) => task.status === 'PENDING').length,
    [tasks],
  )
  const completed = useMemo(
    () => tasks.filter((task) => task.status === 'COMPLETED').length,
    [tasks],
  )

  const today = new Date()
  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
    .format(today)
    .toUpperCase()
  const shortDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(today)

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    let active = true

    fetch(`${API_URL}/auth/session`, { credentials: 'include' })
      .then((response) => response.json())
      .then((session) => {
        if (!active) return

        if (session?.user) {
          setUserName(session.user.name ?? session.user.email ?? 'User')
          setAuthStatus('authenticated')
        } else {
          setAuthStatus('anonymous')
        }
      })
      .catch(() => {
        if (active) setAuthStatus('anonymous')
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadTasks() {
      if (authStatus !== 'authenticated') {
        setLoading(authStatus === 'loading')
        return
      }

      setLoading(true)
      setError('')

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort,
        order,
      })

      if (query.trim()) params.set('search', query.trim())
      if (filter === 'Pending') params.set('status', 'PENDING')
      if (filter === 'Completed') params.set('status', 'COMPLETED')

      try {
        const result = await apiRequest<TaskResponse>(
          `/api/items?${params.toString()}`,
        )

        if (active) {
          setTasks(result.items)
          setTotal(result.total)
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Could not load tasks',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadTasks()

    return () => {
      active = false
    }
  }, [authStatus, page, filter, query, sort, order, refreshKey])

  async function addTask(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  setError('')

  if (!title.trim()) {
    setError('Enter a task title.')
    return
  }

  try {
    await apiRequest<Task>('/api/items', {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || 'Personal',
        dueDate: dueDate || null,
      }),
    })

    setTitle('')
    setDescription('')
    setCategory('Personal')
    setDueDate('')
    setShowForm(false)
    setPage(1)
    setRefreshKey((current) => current + 1)
  } catch (requestError) {
    setError(
      requestError instanceof Error
        ? requestError.message
        : 'Could not add task',
    )
  }
}

  async function toggleTask(task: Task) {
    setError('')

    try {
      await apiRequest<Task>(`/api/items/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED',
        }),
      })

      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not update task',
      )
    }
  }

  async function deleteTask(id: string) {
      if (!window.confirm('Are you sure you want to delete this task?')) return
    setError('')

    try {
      await apiRequest<void>(`/api/items/${id}`, { method: 'DELETE' })
      if (tasks.length === 1 && page > 1) setPage((current) => current - 1)
      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not delete task',
      )
    }
  }

  function changeFilter(value: string) {
    setFilter(value)
    setPage(1)
  }

  function changeSearch(value: string) {
    setQuery(value)
    setPage(1)
  }

  if (authStatus === 'loading') {
    return <div style={{ padding: 40 }}>Checking your session...</div>
  }

  if (authStatus === 'anonymous') {
  return <Navigate to="/login" replace />
}

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#home">
          <span className="brand-mark">
            <Check size={20} strokeWidth={3} />
          </span>
          <span>
            taskflow<span className="brand-dot">.</span>
          </span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch">
          <span className="workspace-avatar">O</span>
          <span className="workspace-name">My workspace</span>
          <ChevronDown size={15} />
        </button>

        <div className="nav-label">MENU</div>
        <nav className="main-nav">
          {[
            { label: 'Home', icon: Home },
            { label: 'My tasks', icon: Check },
            { label: 'Calendar', icon: CalendarDays },
            { label: 'Pending', icon: Clock3 },
          ].map(({ label, icon: Icon }, index) => (
            <button
              key={label}
              className={`nav-item ${index === 0 ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === 'Pending' && (
                <span className="nav-count">{remaining}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-divider" />

        <div className="nav-label">
          YOUR LISTS
          <button className="tiny-plus" aria-label="Add list">
            <Plus size={15} />
          </button>
        </div>

        <button className="list-item">
          <i className="list-dot dot-violet" />
          Studies
        </button>
        <button className="list-item">
          <i className="list-dot dot-blue" />
          Project
        </button>
        <button className="list-item">
          <i className="list-dot dot-amber" />
          Personal
        </button>

        <div className="sidebar-spacer" />

        <div className="upgrade-card">
          <div className="upgrade-icon">
            <Sparkles size={16} />
          </div>
          <strong>A more organized day</strong>
          <p>Small steps, big achievements.</p>
          <div className="upgrade-progress">
            <span />
          </div>
          <small>{completed} tasks completed on this page</small>
        </div>

        <button className="profile">
          <span className="profile-avatar">O</span>
          <span className="profile-info">
            <strong>{userName}</strong>
            <small>Taskflow account</small>
          </span>
          <ChevronDown size={16} />
        </button>
      </aside>

      {mobileNav && (
        <button
          className="mobile-overlay"
          aria-label="Close menu"
          onClick={() => setMobileNav(false)}
        />
      )}

      <main className="main-area" id="home">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            aria-label="Open menu"
            onClick={() => setMobileNav(true)}
          >
            <Menu size={20} />
          </button>

          <div className="breadcrumb">
            My workspace <span>/</span> <strong>Home</strong>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Help">
              <CircleHelp size={19} />
            </button>
            <button
              className="icon-button notification"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <i />
            </button>
            <span className="top-avatar">O</span>
          </div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div>
              <div className="date-label">
                <CalendarDays size={14} />
                {todayLabel}
              </div>
              <h1>
                Good morning, {userName} <span>☀️</span>
              </h1>
              <p className="welcome-subtitle">
                One step at a time. You’ve got this today.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setShowForm((open) => !open)}
            >
              <Plus size={18} />
              New task
            </button>
          </section>

          <section className="summary-grid">
            <article className="summary-card summary-main">
              <div className="summary-icon purple">
                <Check size={18} />
              </div>
              <div>
                <span>Pending tasks</span>
                <strong>
                  {remaining}
                  <small> on this page</small>
                </strong>
              </div>
              <span className="summary-note">across all pages: {total}</span>
              <div className="summary-decoration">✳</div>
            </article>

            <article className="summary-card">
              <div className="summary-icon mint">
                <Sparkles size={18} />
              </div>
              <div>
                <span>Completed</span>
                <strong>
                  {completed}
                  <small> on this page</small>
                </strong>
              </div>
              <span className="mini-chart">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </article>

            <article className="summary-card focus-card">
              <div className="summary-icon peach">
                <Clock3 size={18} />
              </div>
              <div>
                <span>Your focus</span>
                <strong>Looking good!</strong>
              </div>
              <span className="focus-emoji">🌱</span>
            </article>
          </section>

          <section className="task-panel">
            <div className="panel-heading">
              <div>
                <h2>Your tasks</h2>
                <p>
                  Showing <strong>{tasks.length} tasks</strong> of {total}
                </p>
              </div>
              <button className="date-picker">
                <CalendarDays size={16} />
                {shortDate}
                <ChevronDown size={14} />
              </button>
            </div>

            {showForm && (
  <form className="task-form" onSubmit={addTask}>
    <input
      autoFocus
      required
      maxLength={120}
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      placeholder="Task title"
      aria-label="Task title"
    />

    <textarea
      maxLength={1000}
      value={description}
      onChange={(event) => setDescription(event.target.value)}
      placeholder="Description (optional)"
      aria-label="Task description"
    />

    <input
      maxLength={40}
      value={category}
      onChange={(event) => setCategory(event.target.value)}
      placeholder="Category"
      aria-label="Task category"
    />

    <label className="task-date-field">
      Due date
      <input
        type="date"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
        aria-label="Due date"
      />
    </label>

    <button className="primary-button" type="submit">
      <Plus size={17} />
      Add
    </button>

    <button
      className="cancel-button"
      type="button"
      onClick={() => setShowForm(false)}
    >
      Cancel
    </button>
  </form>
)}

            <div className="task-toolbar">
              <div className="filter-tabs">
                {['All', 'Pending', 'Completed'].map((item) => (
                  <button
                    key={item}
                    className={filter === item ? 'selected' : ''}
                    onClick={() => changeFilter(item)}
                  >
                    {item}
                    {item === 'All' && <span>{total}</span>}
                  </button>
                ))}
              </div>

              <div className="toolbar-actions">
                <label className="search-box">
                  <Search size={16} />
                  <input
                    value={query}
                    onChange={(event) => changeSearch(event.target.value)}
                    placeholder="Search tasks..."
                  />
                </label>

                <select
                  aria-label="Sort tasks"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  
                >
                  <option value="dueDate">Due date</option>
                  <option value="createdAt">Newest</option>
                  <option value="updatedAt">Recently updated</option>
                  <option value="title">Title</option>
                </select>

                <button
                  className="icon-button filter-button"
                  aria-label="Change sort direction"
                  onClick={() =>
                    setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
                  }
                >
                  <SlidersHorizontal size={17} />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" style={{ color: '#b42318', fontSize: 12 }}>
                {error}
              </p>
            )}

            <div className="task-list">
              {loading ? (
                <div className="empty-state">
                  <strong>Loading tasks...</strong>
                </div>
              ) : tasks.length ? (
                tasks.map((task) => (
                  <article
                    className={`task-row ${
                      task.status === 'COMPLETED' ? 'task-done' : ''
                    }`}
                    key={task.id}
                  >
                    <button
                      className={`check-circle ${
                        task.status === 'COMPLETED' ? 'checked' : ''
                      }`}
                      aria-label={
                        task.status === 'COMPLETED'
                          ? 'Mark as pending'
                          : 'Complete task'
                      }
                      onClick={() => void toggleTask(task)}
                    >
                      {task.status === 'COMPLETED' && (
                        <Check size={13} strokeWidth={3} />
                      )}
                    </button>

                    <div className="task-copy">
                      <Link
  to={`/tasks/${task.id}`}
  style={{ color: 'inherit', textDecoration: 'none' }}
>
  {task.title}
</Link>
                      <span>{task.description ?? 'No description'}</span>
                    </div>

                    <span className="category-pill violet">
                      <i />
                      {task.category}
                    </span>

                    <span
                      className={`due-label ${
                        task.dueDate ? 'due-today' : ''
                      }`}
                    >
                      <Clock3 size={14} />
                      {formatDueDate(task.dueDate)}
                    </span>

                    <button
                      className="delete-task"
                      aria-label="Delete task"
                      onClick={() => void deleteTask(task.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <span>✨</span>
                  <strong>No tasks found</strong>
                  <p>Add a task or change your search and filters.</p>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                fontSize: 11,
                color: '#777588',
              }}
            >
              <button
                className="cancel-button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>
              <span>
                Page {page} of {pageCount}
              </span>
              <button
                className="cancel-button"
                disabled={page >= pageCount}
                onClick={() =>
                  setPage((current) => Math.min(pageCount, current + 1))
                }
              >
                Next
              </button>
            </div>

            <button className="add-inline" onClick={() => setShowForm(true)}>
              <Plus size={17} />
              Add a task
            </button>
          </section>

          <footer className="page-footer">
            <span>Made with care to help you organize your days.</span>
            <button>
              <Settings size={14} />
              Settings
            </button>
            <button
              onClick={() =>
                window.location.assign(
                  `${API_URL}/auth/signout?callbackUrl=${encodeURIComponent(
                    window.location.origin,
                  )}`,
                )
              }
            >
              <LogOut size={14} />
              Sign out
            </button>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App