import { useMemo, useState, type FormEvent } from 'react'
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

type Task = {
  id: number
  title: string
  detail: string
  category: string
  due: string
  done: boolean
  color: string
}

const initialTasks: Task[] = [
  {
    id: 1,
    title: 'Prepare the project presentation',
    detail: 'Review the slides and practice the presentation',
    category: 'Studies',
    due: 'Today',
    done: false,
    color: 'violet',
  },
  {
    id: 2,
    title: 'Finish the website design',
    detail: 'Adjust the mobile layout and review the colors',
    category: 'Project',
    due: 'Today',
    done: false,
    color: 'blue',
  },
  {
    id: 3,
    title: 'Read the database chapter',
    detail: 'Chapter 4 · Relationships and queries',
    category: 'Studies',
    due: 'Tomorrow',
    done: false,
    color: 'amber',
  },
  {
    id: 4,
    title: 'Email the instructor',
    detail: 'Ask a question about the final submission',
    category: 'Personal',
    due: 'Tomorrow',
    done: true,
    color: 'green',
  },
]

const navItems = [
  { label: 'Home', icon: Home },
  { label: 'My tasks', icon: Check },
  { label: 'Calendar', icon: CalendarDays },
  { label: 'Pending', icon: Clock3 },
]

function App() {
  const [tasks, setTasks] = useState(initialTasks)
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [mobileNav, setMobileNav] = useState(false)

  const remaining = tasks.filter((task) => !task.done).length
  const completed = tasks.filter((task) => task.done).length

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

  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const matchesFilter =
          filter === 'All' ||
          (filter === 'Completed' ? task.done : !task.done)

        return (
          matchesFilter &&
          `${task.title} ${task.detail} ${task.category}`
            .toLowerCase()
            .includes(query.toLowerCase())
        )
      }),
    [filter, query, tasks],
  )

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!title.trim()) return

    setTasks((current) => [
      {
        id: Date.now(),
        title: title.trim(),
        detail: 'Added to your tasks',
        category: 'Personal',
        due: 'Today',
        done: false,
        color: 'violet',
      },
      ...current,
    ])

    setTitle('')
    setShowForm(false)
  }

  function toggleTask(id: number) {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    )
  }

  function deleteTask(id: number) {
    setTasks((current) => current.filter((task) => task.id !== id))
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
          {navItems.map(({ label, icon: Icon }, index) => (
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
          <small>
            {completed} of {tasks.length} tasks completed
          </small>
        </div>

        <button className="profile">
          <span className="profile-avatar">O</span>
          <span className="profile-info">
            <strong>Oscar</strong>
            <small>Free plan</small>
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
                Good morning, Oscar <span>☀️</span>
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
                  <small> tasks</small>
                </strong>
              </div>
              <span className="summary-note">for today</span>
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
                  <small> tasks</small>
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
                <h2>Your day</h2>
                <p>
                  You have <strong>{remaining} tasks</strong> left to complete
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
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="What do you need to do?"
                  aria-label="Task title"
                />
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
                    onClick={() => setFilter(item)}
                  >
                    {item}
                    {item === 'All' && <span>{tasks.length}</span>}
                  </button>
                ))}
              </div>

              <div className="toolbar-actions">
                <label className="search-box">
                  <Search size={16} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search tasks..."
                  />
                </label>
                <button
                  className="icon-button filter-button"
                  aria-label="Filters"
                >
                  <SlidersHorizontal size={17} />
                </button>
              </div>
            </div>

            <div className="task-list">
              {visibleTasks.length ? (
                visibleTasks.map((task) => (
                  <article
                    className={`task-row ${task.done ? 'task-done' : ''}`}
                    key={task.id}
                  >
                    <button
                      className={`check-circle ${task.done ? 'checked' : ''}`}
                      aria-label={
                        task.done ? 'Mark as pending' : 'Complete task'
                      }
                      onClick={() => toggleTask(task.id)}
                    >
                      {task.done && <Check size={13} strokeWidth={3} />}
                    </button>

                    <div className="task-copy">
                      <strong>{task.title}</strong>
                      <span>{task.detail}</span>
                    </div>

                    <span className={`category-pill ${task.color}`}>
                      <i />
                      {task.category}
                    </span>

                    <span
                      className={`due-label ${
                        task.due === 'Today' ? 'due-today' : ''
                      }`}
                    >
                      <Clock3 size={14} />
                      {task.due}
                    </span>

                    <button
                      className="delete-task"
                      aria-label="Delete task"
                      onClick={() => deleteTask(task.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                ))
              ) : (
                <div className="empty-state">
                  <span>✨</span>
                  <strong>You’re all caught up!</strong>
                  <p>
                    No matching tasks. Enjoy the moment or add a new one.
                  </p>
                </div>
              )}
            </div>

            <button
              className="add-inline"
              onClick={() => setShowForm(true)}
            >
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
            <button>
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