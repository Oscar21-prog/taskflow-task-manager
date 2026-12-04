import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import App from './App'
import TaskPage from './TaskPage'
import './styles.css'
import AuthPage from './AuthPage'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/tasks/new" element={<TaskPage />} />
        <Route path="/tasks/:id" element={<TaskPage />} />
        <Route path="/tasks/:id/edit" element={<TaskPage />} />
        <Route
          path="*"
          element={
            <main style={{ padding: 32, textAlign: 'center' }}>
              <h1>Page not found</h1>
              <Link to="/">Back to tasks</Link>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
