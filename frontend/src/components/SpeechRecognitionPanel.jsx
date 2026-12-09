import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Copy, Info, Languages, LoaderCircle, Mic, Save, Square, Trash2 } from 'lucide-react'
import { SPEECH_LANGUAGES } from '../constants/speechLanguages.js'
import { createTranscript } from '../services/transcriptService.js'

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

function getRecognitionErrorMessage(error) {
  const errorCode = typeof error === 'string'
    ? error
    : error?.error || (error?.name === 'NotAllowedError' ? 'not-allowed' : '')
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied or speech recognition is blocked. Check your browser permissions and try again.'
    case 'audio-capture':
      return 'No microphone could be accessed. Connect a microphone and try again.'
    case 'network':
      return 'The browser speech recognition service encountered a network error.'
    case 'no-speech':
      return 'No speech was detected. Try speaking after recognition starts.'
    case 'language-not-supported':
      return 'This browser does not support recognition for the selected language.'
    case 'aborted':
      return 'Speech recognition was interrupted. Start it again when ready.'
    default:
      return 'Speech recognition encountered an error. Check your microphone and browser settings, then try again.'
  }
}

export default function SpeechRecognitionPanel({ language, setLanguage, showNotice }) {
  const [recognitionState, setRecognitionState] = useState('idle')
  const [finalTranscript, setFinalTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [recognitionError, setRecognitionError] = useState('')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const recognitionRef = useRef(null)
  const shouldContinueRef = useRef(false)
  const recognitionErrorRef = useRef(false)
  const finalTranscriptRef = useRef('')
  const elapsedMillisecondsRef = useRef(0)
  const recognitionStartedAtRef = useRef(null)
  const SpeechRecognition = getSpeechRecognitionConstructor()
  const isSupported = Boolean(SpeechRecognition)
  const isBusy = ['starting', 'listening', 'stopping'].includes(recognitionState)
  const hasTranscript = Boolean(finalTranscript || interimTranscript)

  useEffect(() => {
    if (recognitionState !== 'listening') return undefined

    const timerId = window.setInterval(() => {
      if (recognitionStartedAtRef.current !== null) {
        setElapsedSeconds(Math.floor(
          (elapsedMillisecondsRef.current + Date.now() - recognitionStartedAtRef.current) / 1000,
        ))
      }
    }, 250)

    return () => window.clearInterval(timerId)
  }, [recognitionState])

  useEffect(() => () => {
    const recognition = recognitionRef.current
    if (!recognition) return

    recognition.onstart = null
    recognition.onresult = null
    recognition.onerror = null
    recognition.onend = null
    try {
      recognition.abort()
    } catch (error) {
      console.error('Could not abort speech recognition during cleanup.', error)
    }
    recognitionRef.current = null
  }, [])

  const startRecognition = () => {
    if (recognitionRef.current || isBusy) return
    const RecognitionConstructor = getSpeechRecognitionConstructor()
    if (!RecognitionConstructor) {
      const message = 'Speech recognition is not supported in this browser. Try a supported version of Chrome or Edge.'
      setRecognitionError(message)
      showNotice(message)
      return
    }

    setRecognitionError('')
    recognitionErrorRef.current = false
    shouldContinueRef.current = true
    setRecognitionState('starting')

    let recognition
    try {
      recognition = new RecognitionConstructor()
      recognition.lang = language
      recognition.continuous = true
      recognition.interimResults = true
      recognition.maxAlternatives = 1
      recognitionRef.current = recognition

      recognition.onstart = () => {
        if (!shouldContinueRef.current) {
          try {
            recognition.stop()
          } catch (error) {
            const message = getRecognitionErrorMessage(error)
            setRecognitionError(message)
            setRecognitionState('idle')
            showNotice(message)
            recognitionRef.current = null
          }
          return
        }
        recognitionStartedAtRef.current = Date.now()
        setRecognitionState('listening')
      }

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return
        const finalResults = []
        let interimResults = ''

        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index]
          const text = result[0]?.transcript?.trim()
          if (!text) continue
          if (result.isFinal) {
            finalResults.push(text)
          } else {
            interimResults = `${interimResults} ${text}`.trim()
          }
        }

        if (finalResults.length > 0) {
          finalTranscriptRef.current = [finalTranscriptRef.current, ...finalResults]
            .filter(Boolean)
            .join(' ')
          setFinalTranscript(finalTranscriptRef.current)
        }
        setInterimTranscript(interimResults)
      }

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return
        shouldContinueRef.current = false
        recognitionErrorRef.current = true
        const message = getRecognitionErrorMessage(event.error)
        setRecognitionError(message)
        setRecognitionState('stopping')
        showNotice(message)
      }

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return
        recognitionRef.current = null
        const startedAt = recognitionStartedAtRef.current
        if (startedAt !== null) {
          elapsedMillisecondsRef.current += Date.now() - startedAt
          recognitionStartedAtRef.current = null
        }
        setElapsedSeconds(Math.floor(elapsedMillisecondsRef.current / 1000))
        setInterimTranscript('')
        setRecognitionState('idle')

        if (shouldContinueRef.current && !recognitionErrorRef.current) {
          const message = 'Speech recognition ended unexpectedly. Start it again to continue.'
          setRecognitionError(message)
          showNotice(message)
        }
        shouldContinueRef.current = false
      }

      recognition.start()
    } catch (error) {
      recognitionRef.current = null
      shouldContinueRef.current = false
      const message = getRecognitionErrorMessage(error)
      setRecognitionError(message)
      setRecognitionState('idle')
      showNotice(message)
    }
  }

  const stopRecognition = () => {
    const recognition = recognitionRef.current
    if (!recognition) return

    shouldContinueRef.current = false
    setRecognitionState('stopping')
    try {
      recognition.stop()
    } catch (error) {
      let message = getRecognitionErrorMessage(error)
      try {
        recognition.abort()
      } catch (abortError) {
        message = `Could not stop speech recognition: ${abortError.message || message}`
      }
      const startedAt = recognitionStartedAtRef.current
      if (startedAt !== null) {
        elapsedMillisecondsRef.current += Date.now() - startedAt
        recognitionStartedAtRef.current = null
      }
      setElapsedSeconds(Math.floor(elapsedMillisecondsRef.current / 1000))
      setInterimTranscript('')
      setRecognitionError(message)
      showNotice(message)
      recognitionRef.current = null
      setRecognitionState('idle')
    }
  }

  const copyTranscript = async () => {
    const transcript = [finalTranscript, interimTranscript].filter(Boolean).join(' ').trim()
    if (!transcript) return
    if (!navigator.clipboard?.writeText) {
      showNotice('Clipboard access is unavailable in this browser context.')
      return
    }

    try {
      await navigator.clipboard.writeText(transcript)
      showNotice('Transcript copied to clipboard.')
    } catch (error) {
      showNotice(`Could not copy transcript: ${error.message || 'Clipboard access was denied.'}`)
    }
  }

  const clearTranscript = () => {
    if (isBusy) return
    finalTranscriptRef.current = ''
    elapsedMillisecondsRef.current = 0
    recognitionStartedAtRef.current = null
    setFinalTranscript('')
    setInterimTranscript('')
    setRecognitionError('')
    setElapsedSeconds(0)
  }

  const saveTranscript = async () => {
    const transcriptText = finalTranscriptRef.current.trim()
    if (!transcriptText || isBusy || isSaving) return

    setIsSaving(true)
    try {
      await createTranscript({
        transcriptText,
        language,
        durationSeconds: Math.floor(elapsedMillisecondsRef.current / 1000),
      })
      showNotice('Transcript saved to your history.')
    } catch (error) {
      showNotice(`Could not save transcript: ${error.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  const statusLabel = !isSupported
    ? 'UNSUPPORTED'
    : recognitionState === 'listening'
      ? 'LISTENING'
      : recognitionState === 'starting'
        ? 'STARTING'
        : recognitionState === 'stopping'
          ? 'STOPPING'
          : 'READY'

  return (
    <section className="transcript-card speech-recognition-card" aria-labelledby="speech-recognition-heading">
      <div className="section-heading transcript-heading">
        <div>
          <span className="eyebrow">BROWSER SPEECH RECOGNITION</span>
          <h2 id="speech-recognition-heading">Live speech-to-text</h2>
        </div>
        <span
          className={`recognition-status ${recognitionState === 'listening' ? 'recognition-status-active' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span /> {statusLabel}
        </span>
      </div>
      <div className="speech-recognition-content">
        <div className="speech-recognition-toolbar">
          <div className="recognition-language-control">
            <label htmlFor="speech-recognition-language">
              <Languages size={15} /> Recognition language
            </label>
            <div className="select-wrap">
              <select
                id="speech-recognition-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={isBusy || hasTranscript}
              >
                {SPEECH_LANGUAGES.map(({ code, label }) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
          </div>
          <div className="recognition-duration" aria-label={`Recognition duration ${formatDuration(elapsedSeconds)}`}>
            <span className={recognitionState === 'listening' ? 'recognition-recording-dot' : ''} />
            {formatDuration(elapsedSeconds)}
          </div>
        </div>

        <p className="recognition-browser-note">
          Recognition and available languages depend on your browser. Hindi-English code-switching is not guaranteed.
          Clear the transcript before changing its language.
        </p>

        {!isSupported && (
          <div className="recording-error" role="alert">
            <Info size={15} />
            <span>Web Speech API is not supported here. Try a supported version of Chrome or Edge.</span>
          </div>
        )}
        {recognitionError && (
          <div className="recording-error" role="alert">
            <Info size={15} />
            <span>{recognitionError}</span>
          </div>
        )}

        <label className="recognized-transcript-label" htmlFor="recognized-transcript">
          Recognized transcript
        </label>
        <textarea
          id="recognized-transcript"
          className="recognized-transcript-textarea"
          value={finalTranscript}
          readOnly
          rows={7}
          aria-live="polite"
          placeholder={isSupported
            ? 'Final recognized words will appear here.'
            : 'Speech recognition is unavailable in this browser.'}
        />
        {interimTranscript && (
          <p className="recognition-interim" aria-live="polite">
            <strong>Interim:</strong> {interimTranscript}
          </p>
        )}

        <div className="recognition-controls">
          {isBusy ? (
            <button
              className="recognition-stop-button"
              type="button"
              onClick={stopRecognition}
              disabled={recognitionState === 'stopping'}
              aria-label="Stop speech recognition"
            >
              <Square size={15} /> {recognitionState === 'stopping' ? 'Stopping…' : 'Stop recognition'}
            </button>
          ) : (
            <button
              className="recognition-start-button"
              type="button"
              onClick={startRecognition}
              disabled={!isSupported || isSaving}
            >
              <Mic size={16} />
              Start recognition
            </button>
          )}
          <div className="recognition-transcript-actions">
            <button
              className="recognition-secondary-button"
              type="button"
              onClick={copyTranscript}
              disabled={!hasTranscript}
              aria-label="Copy recognized transcript"
            >
              <Copy size={15} /> Copy
            </button>
            <button
              className="recognition-secondary-button"
              type="button"
              onClick={clearTranscript}
              disabled={isBusy || (!hasTranscript && elapsedSeconds === 0 && !recognitionError)}
              aria-label="Clear recognized transcript"
            >
              <Trash2 size={15} /> Clear
            </button>
            <button
              className="recognition-save-button"
              type="button"
              onClick={saveTranscript}
              disabled={!finalTranscript.trim() || isBusy || isSaving}
            >
              {isSaving ? <LoaderCircle size={15} className="refresh-spinning" /> : <Save size={15} />}
              {isSaving ? 'Saving…' : 'Save transcript'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
