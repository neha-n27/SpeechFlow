const API_BASE_URL = 'http://localhost:8081/api/transcripts'
const TRANSCRIPTS_CHANGED_EVENT = 'speechflow:transcripts-changed'

async function request(path = '', options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = `Transcript request failed with status ${response.status}.`
    try {
      const errorBody = await response.json()
      message = errorBody.detail || errorBody.message || errorBody.title || message
    } catch {
      // Keep the HTTP status message when the server does not return JSON.
    }
    throw new Error(message)
  }

  if (response.status === 204) return null

  try {
    return await response.json()
  } catch {
    throw new Error('The transcript API returned an invalid response.')
  }
}

function notifyTranscriptsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TRANSCRIPTS_CHANGED_EVENT))
  }
}

export async function getAllTranscripts() {
  const transcripts = await request()
  if (!Array.isArray(transcripts)) {
    throw new Error('The transcript API returned an unexpected list response.')
  }
  return transcripts
}

export function getTranscriptById(id) {
  return request(`/${encodeURIComponent(id)}`)
}

export async function createTranscript(transcript) {
  const created = await request('', {
    method: 'POST',
    body: JSON.stringify(transcript),
  })
  notifyTranscriptsChanged()
  return created
}

export async function updateTranscript(id, transcript) {
  const updated = await request(`/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(transcript),
  })
  notifyTranscriptsChanged()
  return updated
}

export async function deleteTranscript(id) {
  await request(`/${encodeURIComponent(id)}`, { method: 'DELETE' })
  notifyTranscriptsChanged()
}
