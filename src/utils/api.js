import { firebaseAuth } from '../lib/firebase.js'

async function getBearerToken(explicitToken) {
  if (explicitToken) return explicitToken
  if (!firebaseAuth?.currentUser) return null
  return firebaseAuth.currentUser.getIdToken()
}

async function request(path, options = {}, explicitToken = null) {
  const isFormData = options.body instanceof FormData
  const token = await getBearerToken(explicitToken)

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  let response
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...options,
      headers,
    })
  } catch {
    throw new Error('Backend API server is unreachable. Make sure FastAPI is running.')
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null)
  }

  if (!response.ok) {
    const detail =
      typeof data?.detail === 'string'
        ? data.detail
        : typeof data?.detail?.message === 'string'
          ? data.detail.message
          : Array.isArray(data?.detail)
            ? data.detail[0]?.msg || 'Validation failed.'
            : `Request failed (${response.status}).`
    const err = new Error(detail)
    err.status = response.status
    throw err
  }

  return data
}

export const authApi = {
  me: (token = null) => request('/api/auth/me', {}, token),
  updateAccount: (payload, token = null) =>
    request(
      '/api/auth/me',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    ),
}

export const voicesApi = {
  list: () => request('/api/voices'),
  create: (formData) =>
    request('/api/voices', {
      method: 'POST',
      body: formData,
    }),
  rename: (id, name) =>
    request(`/api/voices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  remove: (id) =>
    request(`/api/voices/${id}`, {
      method: 'DELETE',
    }),
  clearAll: () =>
    request('/api/voices', {
      method: 'DELETE',
    }),
  activity: async () => {
    try {
      return await request('/api/horizon/activity')
    } catch {
      return { activity: [] }
    }
  },
}
