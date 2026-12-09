const API_BASE_URL = 'http://localhost:8081/api/transcripts'
const TRANSCRIPTS_CHANGED_EVENT = 'speechflow:transcripts-changed'
const TRANSCRIPT_PAGE_SIZE = 10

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
  const firstPage = await getTranscriptPage(0)
  const transcripts = [...firstPage.content]

  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const nextPage = await getTranscriptPage(page)
    transcripts.push(...nextPage.content)
  }

  return transcripts
}

async function getTranscriptPage(page) {
  const result = await request(`?page=${page}&size=${TRANSCRIPT_PAGE_SIZE}`)
  if (
    !result
    || !Array.isArray(result.content)
    || !Number.isInteger(result.totalPages)
    || result.totalPages < 0
  ) {
    throw new Error('The transcript API returned an unexpected page response.')
  }
  return result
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
