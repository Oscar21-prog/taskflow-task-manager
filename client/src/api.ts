export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ??
  (import.meta.env.PROD ? '' : 'http://localhost:3000')
