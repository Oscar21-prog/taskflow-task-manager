import { useEffect, useRef, useState, type FormEvent } from 'react'
import { API_URL } from './api'
import {
  CalendarDays,
  Check,
  Clock3,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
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

type TaskStats = {
  pending: number
  completed: number
  total: number
}

type Category = {
  id: string
  name: string
}

type CategoriesResponse = {
  categories: Category[]
}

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
    const fieldErrors = body.details?.fieldErrors as
      Record<string, string[]> | undefined
    const firstFieldError = Object.values(fieldErrors ?? {}).flat()[0]

    throw new Error(firstFieldError ?? body.error ?? 'The request failed')
  }

  return body as T
}

function parseDueDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function getDueDateClass(value: string | null) {
  if (!value) return ''

  const date = parseDueDate(value)
  const today = new Date()

  today.setHours(0, 0, 0, 0)

  if (date < today) return 'due-overdue'
  if (date.getTime() === today.getTime()) return 'due-today'
  return 'due-future'
}

function formatDueDate(value: string | null) {
  if (!value) return 'No date'

  const date = parseDueDate(value)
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
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const [filter, setFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [titleError, setTitleError] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Personal')
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, string>>(
    {},
  )
  const [newCategoryName, setNewCategoryName] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('createdAt')
  const [order, setOrder] = useState('desc')
  const [total, setTotal] = useState(0)
  const [taskStats, setTaskStats] = useState<TaskStats>({
    pending: 0,
    completed: 0,
    total: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'authenticated' | 'anonymous'
  >('loading')
  const [userName, setUserName] = useState('User')
  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const avatarInitial = userName.trim().charAt(0).toUpperCase() || 'U'

  const remaining = taskStats.pending
  const completed = taskStats.completed

  const today = new Date()
  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
    .format(today)
    .toUpperCase()

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const currentPage = Math.min(page, pageCount)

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
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [query])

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
        page: String(currentPage),
        limit: String(PAGE_SIZE),
        sort,
        order,
      })

      if (debouncedQuery.trim()) params.set('search', debouncedQuery.trim())
      if (filter === 'Pending') params.set('status', 'PENDING')
      if (filter === 'Completed') params.set('status', 'COMPLETED')
      if (categoryFilter) params.set('category', categoryFilter)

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
  }, [
    authStatus,
    currentPage,
    filter,
    debouncedQuery,
    sort,
    order,
    categoryFilter,
    refreshKey,
  ])

  useEffect(() => {
    if (authStatus !== 'authenticated') return

    let active = true

    async function loadTaskStats() {
      try {
        const result = await apiRequest<TaskStats>('/api/items/stats')
        if (active) setTaskStats(result)
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Could not load task statistics',
          )
        }
      }
    }

    void loadTaskStats()

    return () => {
      active = false
    }
  }, [authStatus, refreshKey])

  useEffect(() => {
    if (authStatus !== 'authenticated') return

    let active = true

    async function loadCategories() {
      try {
        const result = await apiRequest<CategoriesResponse>('/api/categories')
        if (active) setCategories(result.categories)
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Could not load categories',
          )
        }
      }
    }

    void loadCategories()

    return () => {
      active = false
    }
  }, [authStatus, refreshKey])

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    setTitleError('')

    if (!title.trim()) {
      setTitleError('Enter a task title.')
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

  async function addCategory() {
    setError('')

    const name = newCategoryName.trim()
    if (!name) return

    try {
      const result = await apiRequest<{ category: Category }>(
        '/api/categories',
        {
          method: 'POST',
          body: JSON.stringify({ name }),
        },
      )

      setCategories((current) => [...current, result.category])
      setCategory(result.category.name)
      setNewCategoryName('')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not create category',
      )
    }
  }

  async function renameCategory(id: string) {
    const name = (categoryDrafts[id] ?? '').trim()
    if (!name) return

    setError('')

    const previousName = categories.find((item) => item.id === id)?.name

    try {
      const result = await apiRequest<{ category: Category }>(
        `/api/categories/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ name }),
        },
      )

      setCategories((current) =>
        current.map((item) => (item.id === id ? result.category : item)),
      )
      setCategoryDrafts((current) => ({
        ...current,
        [id]: result.category.name,
      }))

      if (categoryFilter === previousName) {
        setCategoryFilter(result.category.name)
      }
      if (category === previousName) {
        setCategory(result.category.name)
      }

      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not rename category',
      )
    }
  }

  async function deleteCategory(id: string) {
    setError('')

    const categoryToDelete = categories.find((item) => item.id === id)
    if (!categoryToDelete) return

    try {
      await apiRequest<void>(`/api/categories/${id}`, {
        method: 'DELETE',
      })

      setCategories((current) => current.filter((item) => item.id !== id))
      setCategoryDrafts((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })

      if (categoryFilter === categoryToDelete.name) {
        setCategoryFilter('')
      }
      if (category === categoryToDelete.name) {
        setCategory('Personal')
      }

      setRefreshKey((current) => current + 1)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not delete category',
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

  function requestDelete(task: Task) {
    setTaskToDelete(task)
    deleteDialogRef.current?.showModal()
  }

  async function deleteTask(id: string) {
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

        <nav className="main-nav">
          {[
            { label: 'Home', filter: 'All', icon: Home },
            { label: 'Pending', filter: 'Pending', icon: Clock3 },
          ].map(({ label, filter: targetFilter, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${filter === targetFilter ? 'active' : ''}`}
              onClick={() => {
                changeFilter(targetFilter)
                setMobileNav(false)
              }}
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
          <small>{completed} tasks completed</small>
        </div>

        <div className="profile">
          <span className="profile-avatar">{avatarInitial}</span>
          <span className="profile-info">
            <strong>{userName}</strong>
            <small>Taskflow account</small>
          </span>
        </div>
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
                {greeting}, {userName} <span>☀️</span>
              </h1>
              <p className="welcome-subtitle">
                One step at a time. You’ve got this today.
              </p>
            </div>

            <Link className="primary-button" to="/tasks/new">
              <Plus size={18} />
              New task
            </Link>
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
                  <small> total</small>
                </strong>
              </div>
              <span className="summary-note">all tasks: {taskStats.total}</span>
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
                  <small> total</small>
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
            </div>

            {showForm && (
              <form className="task-form" onSubmit={addTask}>
                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    setTitleError('')
                  }}
                  placeholder="Task title"
                  aria-label="Task title"
                  aria-invalid={Boolean(titleError)}
                />
                {titleError && (
                  <span role="alert" style={{ color: '#b42318', fontSize: 12 }}>
                    {titleError}
                  </span>
                )}

                <textarea
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Description (optional)"
                  aria-label="Task description"
                />

                <select
                  required
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Task category"
                >
                  <option value="Personal">Personal</option>
                  {categories
                    .filter((item) => item.name !== 'Personal')
                    .map((item) => (
                      <option key={item.id} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                </select>

                <input
                  maxLength={40}
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  placeholder="New category"
                  aria-label="New category"
                />
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => void addCategory()}
                >
                  Add category
                </button>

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
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value)
                    setPage(1)
                  }}
                >
                  <option value="">All categories</option>
                  {categories.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>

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

            <details className="category-manager">
              <summary>Manage categories</summary>
              <div className="category-manager-list">
                {categories.map((item) => (
                  <div className="category-manager-row" key={item.id}>
                    <input
                      maxLength={40}
                      value={categoryDrafts[item.id] ?? item.name}
                      onChange={(event) =>
                        setCategoryDrafts((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      aria-label={`Name for ${item.name}`}
                    />
                    <button
                      className="cancel-button"
                      type="button"
                      onClick={() => void renameCategory(item.id)}
                    >
                      Rename
                    </button>
                    <button
                      className="cancel-button"
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete category "${item.name}"?`)) {
                          void deleteCategory(item.id)
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </details>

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
                        <strong>{task.title}</strong>
                      </Link>
                      <span>{task.description ?? 'No description'}</span>
                    </div>

                    <span className="category-pill violet">
                      <i />
                      {task.category}
                    </span>

                    <span
                      className={`due-label ${
                        task.status === 'COMPLETED'
                          ? ''
                          : getDueDateClass(task.dueDate)
                      }`}
                    >
                      <Clock3 size={14} />
                      {formatDueDate(task.dueDate)}
                    </span>

                    <button
                      className="delete-task"
                      aria-label="Delete task"
                      onClick={() => requestDelete(task)}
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
                disabled={currentPage <= 1}
                onClick={() => setPage(Math.max(1, currentPage - 1))}
              >
                Previous
              </button>
              <span>
                Page {currentPage} of {pageCount}
              </span>
              <button
                className="cancel-button"
                disabled={currentPage >= pageCount}
                onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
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
      <dialog
        ref={deleteDialogRef}
        className="task-confirm-dialog"
        aria-labelledby="delete-task-title"
        aria-describedby="delete-task-description"
        onCancel={() => setTaskToDelete(null)}
      >
        <h2 id="delete-task-title">Delete task?</h2>
        <p id="delete-task-description">
          Delete “{taskToDelete?.title}”? This action cannot be undone.
        </p>
        <div className="dialog-actions">
          <button
            className="cancel-button"
            type="button"
            onClick={() => {
              deleteDialogRef.current?.close()
              setTaskToDelete(null)
            }}
          >
            Cancel
          </button>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              const taskId = taskToDelete?.id
              deleteDialogRef.current?.close()
              setTaskToDelete(null)
              if (taskId) void deleteTask(taskId)
            }}
          >
            Delete task
          </button>
        </div>
      </dialog>
    </div>
  )
}

export default App
