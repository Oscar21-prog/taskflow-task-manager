import { useEffect, useRef, useState, type FormEvent } from 'react'
import { API_URL } from './api'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
type Task = {
  id: string
  title: string
  description: string | null
  category: string
  status: 'PENDING' | 'COMPLETED'
  dueDate: string | null
}

type Category = {
  id: string
  name: string
}

function parseDueDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

export default function TaskPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const isEditing = location.pathname.endsWith('/edit')
  const isCreating = location.pathname === '/tasks/new'

  const [task, setTask] = useState<Task | null>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'authenticated' | 'anonymous'
  >('loading')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string
    category?: string
  }>({})

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [status, setStatus] = useState<Task['status']>('PENDING')
  const [dueDate, setDueDate] = useState('')

  useEffect(() => {
    let active = true

    async function loadTask() {
      try {
        const sessionResponse = await fetch(`${API_URL}/auth/session`, {
          credentials: 'include',
        })
        const session = await sessionResponse.json()

        if (!active) return

        if (!session?.user) {
          setAuthStatus('anonymous')
          setLoading(false)
          return
        }

        setAuthStatus('authenticated')

        const categoriesResponse = await fetch(`${API_URL}/api/categories`, {
          credentials: 'include',
        })
        const categoriesResult = await categoriesResponse.json()

        if (!categoriesResponse.ok) {
          throw new Error(categoriesResult.error ?? 'Could not load categories')
        }

        if (!active) return
        const availableCategories = categoriesResult.categories as Category[]
        setCategories(availableCategories)

        if (isCreating) {
          setTitle('')
          setDescription('')
          setCategory(
            availableCategories.find((item) => item.name === 'Personal')
              ?.name ??
              categoriesResult.categories[0]?.name ??
              'Personal',
          )
          setStatus('PENDING')
          setDueDate('')
          return
        }

        if (!id) throw new Error('Task ID is missing')

        const response = await fetch(`${API_URL}/api/items/${id}`, {
          credentials: 'include',
        })
        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error ?? 'Could not load task')
        }

        if (!active) return

        const loadedTask = result as Task
        setTask(loadedTask)
        setTitle(loadedTask.title)
        setDescription(loadedTask.description ?? '')
        setCategory(loadedTask.category)
        setStatus(loadedTask.status)
        setDueDate(loadedTask.dueDate ? loadedTask.dueDate.slice(0, 10) : '')
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Could not load task',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadTask()

    return () => {
      active = false
    }
  }, [id, isCreating])

  async function deleteTask() {
    if (!task) return
    setError('')

    try {
      const response = await fetch(`${API_URL}/api/items/${task.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error ?? 'Could not delete task')
      }

      navigate('/')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not delete task',
      )
    }
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const validationErrors: { title?: string; category?: string } = {}

    if (!title.trim()) validationErrors.title = 'Enter a task title.'
    if (!category.trim()) validationErrors.category = 'Enter a category.'

    setFieldErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) return

    setSaving(true)

    try {
      const response = await fetch(
        isCreating ? `${API_URL}/api/items` : `${API_URL}/api/items/${id}`,
        {
          method: isCreating ? 'POST' : 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim() || null,
            category: category.trim(),
            status,
            dueDate: dueDate || null,
          }),
        },
      )
      const result = await response.json()

      if (!response.ok) {
        const serverFieldErrors = result.details?.fieldErrors ?? {}
        const nextFieldErrors = {
          title: serverFieldErrors.title?.[0] as string | undefined,
          category: serverFieldErrors.category?.[0] as string | undefined,
        }
        setFieldErrors(nextFieldErrors)

        const firstFieldError = Object.values(nextFieldErrors).find(Boolean)
        setError(firstFieldError ?? result.error ?? 'Could not save task')
        return
      }

      const savedTask = result as Task
      setTask(savedTask)
      navigate(isCreating ? `/tasks/${savedTask.id}` : `/tasks/${id}`)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not save task',
      )
    } finally {
      setSaving(false)
    }
  }

  if (authStatus === 'anonymous') {
    return <Navigate to="/login" replace />
  }
  if (loading) {
    return (
      <main style={pageStyle}>
        <p>Loading task...</p>
      </main>
    )
  }

  if (!task && !isCreating) {
    return (
      <main style={pageStyle}>
        <p role="alert">{error || 'Task not found.'}</p>
        <Link to="/">Back to tasks</Link>
      </main>
    )
  }

  return (
    <main style={pageStyle}>
      <section style={cardStyle}>
        <Link to="/">← Back to tasks</Link>

        {isEditing || isCreating ? (
          <>
            <h1>{isCreating ? 'Create task' : 'Edit task'}</h1>
            {error && (
              <p role="alert" style={{ color: '#b42318' }}>
                {error}
              </p>
            )}

            <form onSubmit={saveTask} style={{ display: 'grid', gap: 14 }}>
              <label style={labelStyle}>
                Title
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value)
                    setFieldErrors((current) => ({
                      ...current,
                      title: undefined,
                    }))
                  }}
                  style={inputStyle}
                  aria-invalid={Boolean(fieldErrors.title)}
                />
                {fieldErrors.title && (
                  <span role="alert" style={{ color: '#b42318', fontSize: 12 }}>
                    {fieldErrors.title}
                  </span>
                )}
              </label>

              <label style={labelStyle}>
                Description
                <textarea
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Category
                <select
                  required
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value)
                    setFieldErrors((current) => ({
                      ...current,
                      category: undefined,
                    }))
                  }}
                  style={inputStyle}
                  aria-invalid={Boolean(fieldErrors.category)}
                >
                  {!categories.some((item) => item.name === category) && (
                    <option value={category}>{category}</option>
                  )}
                  {categories.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <span role="alert" style={{ color: '#b42318', fontSize: 12 }}>
                    {fieldErrors.category}
                  </span>
                )}
              </label>

              <label style={labelStyle}>
                Status
                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as Task['status'])
                  }
                  style={inputStyle}
                >
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </label>

              <label style={labelStyle}>
                Due date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  style={inputStyle}
                />
              </label>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : isCreating
                    ? 'Creating task...'
                    : 'Save changes'}
              </button>
            </form>
          </>
        ) : task ? (
          <>
            <h1>{task.title}</h1>
            <p>{task.description || 'No description'}</p>
            <p>
              <strong>Category:</strong> {task.category}
            </p>
            <p>
              <strong>Status:</strong>{' '}
              {task.status === 'PENDING' ? 'Pending' : 'Completed'}
            </p>
            <p>
              <strong>Due date:</strong>{' '}
              {task.dueDate
                ? parseDueDate(task.dueDate).toLocaleDateString()
                : 'No date'}
            </p>
            <Link
              className="primary-button"
              to={`/tasks/${task.id}/edit`}
              style={{
                display: 'inline-flex',
                textDecoration: 'none',
                marginTop: 12,
              }}
            >
              Edit task
            </Link>
            <button
              className="delete-detail-button"
              type="button"
              onClick={() => deleteDialogRef.current?.showModal()}
            >
              Delete task
            </button>

            <dialog
              ref={deleteDialogRef}
              className="task-confirm-dialog"
              aria-labelledby="detail-delete-title"
              aria-describedby="detail-delete-description"
            >
              <h2 id="detail-delete-title">Delete task?</h2>
              <p id="detail-delete-description">
                Delete “{task.title}”? This action cannot be undone.
              </p>
              <div className="dialog-actions">
                <button
                  className="cancel-button"
                  type="button"
                  onClick={() => deleteDialogRef.current?.close()}
                >
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    deleteDialogRef.current?.close()
                    void deleteTask()
                  }}
                >
                  Delete task
                </button>
              </div>
            </dialog>
          </>
        ) : null}
      </section>
    </main>
  )
}

const pageStyle = {
  minHeight: '100vh',
  padding: 24,
  background: '#f7f8fc',
  fontFamily: 'DM Sans, sans-serif',
}

const cardStyle = {
  maxWidth: 620,
  margin: '30px auto',
  padding: 28,
  border: '1px solid #edecf3',
  borderRadius: 16,
  background: '#fff',
}

const labelStyle = {
  display: 'grid',
  gap: 6,
  fontSize: 14,
}

const inputStyle = {
  width: '100%',
  padding: 10,
  border: '1px solid #d8d6e1',
  borderRadius: 8,
  font: 'inherit',
}
