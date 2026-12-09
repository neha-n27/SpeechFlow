import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  AudioLines,
  AlertCircle,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileAudio,
  FileText,
  Headphones,
  Info,
  LayoutDashboard,
  LoaderCircle,
  Menu,
  Mic,
  MoreHorizontal,
  Plus,
  Search,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { deleteTranscript, getAllTranscripts } from './services/transcriptService'
import './App.css'

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'history', label: 'Transcription History', icon: AudioLines },
  { id: 'settings', label: 'Settings', icon: Settings },
]

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [transcriptions, setTranscriptions] = useState([])
  const [transcriptsLoading, setTranscriptsLoading] = useState(true)
  const [transcriptsError, setTranscriptsError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [deletingTranscriptId, setDeletingTranscriptId] = useState(null)
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('English (US)')
  const [notice, setNotice] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const sortedTranscriptions = useMemo(() => (
    [...transcriptions].sort((first, second) =>
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
    )
  ), [transcriptions])

  const filteredTranscriptions = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return sortedTranscriptions
    return sortedTranscriptions.filter((item) =>
      `${item.transcriptText} ${item.language} ${item.createdAt} ${item.durationSeconds}`.toLowerCase().includes(query),
    )
  }, [search, sortedTranscriptions])

  const refreshTranscripts = useCallback(() => {
    setTranscriptsLoading(true)
    setTranscriptsError('')
    setRefreshKey((current) => current + 1)
  }, [])

  useEffect(() => {
    let cancelled = false

    getAllTranscripts()
      .then((items) => {
        if (!cancelled) setTranscriptions(items)
      })
      .catch((error) => {
        if (!cancelled) setTranscriptsError(error.message)
      })
      .finally(() => {
        if (!cancelled) setTranscriptsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  useEffect(() => {
    const handleTranscriptsChanged = () => refreshTranscripts()
    window.addEventListener('speechflow:transcripts-changed', handleTranscriptsChanged)
    return () => window.removeEventListener('speechflow:transcripts-changed', handleTranscriptsChanged)
  }, [refreshTranscripts])

  useEffect(() => {
    if (!notice) return undefined
    const timeoutId = window.setTimeout(() => setNotice(''), 4200)
    return () => window.clearTimeout(timeoutId)
  }, [notice])

  const showNotice = (message) => {
    setNotice(message)
  }

  const handleDeleteTranscript = async (id) => {
    setDeletingTranscriptId(id)
    try {
      await deleteTranscript(id)
    } catch (error) {
      showNotice(`Could not delete transcript: ${error.message}`)
    } finally {
      setDeletingTranscriptId(null)
    }
  }

  const selectPage = (page) => {
    setActivePage(page)
    setMobileMenuOpen(false)
  }

  const pageTitle = {
    dashboard: 'Dashboard',
    history: 'Transcription history',
    settings: 'Settings',
  }[activePage]

  const transcriptionStats = useMemo(() => {
    const now = new Date()
    const totalSeconds = sortedTranscriptions.reduce(
      (total, transcript) => total + Math.max(0, Number(transcript.durationSeconds) || 0),
      0,
    )
    const thisMonthSeconds = sortedTranscriptions.reduce((total, transcript) => {
      const createdAt = new Date(transcript.createdAt)
      if (createdAt.getFullYear() !== now.getFullYear() || createdAt.getMonth() !== now.getMonth()) {
        return total
      }
      return total + Math.max(0, Number(transcript.durationSeconds) || 0)
    }, 0)
    const wordCount = sortedTranscriptions.reduce(
      (total, transcript) => total + countWords(transcript.transcriptText),
      0,
    )

    return {
      totalSeconds,
      thisMonthSeconds,
      wordCount,
    }
  }, [sortedTranscriptions])

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#" onClick={() => selectPage('dashboard')}>
          <span className="brand-mark"><AudioLines size={21} strokeWidth={2.5} /></span>
          <span>speech<span className="brand-light">flow</span></span>
        </a>

        <div className="workspace-switcher">
          <div className="workspace-avatar">S</div>
          <div className="workspace-copy">
            <span className="workspace-label">WORKSPACE</span>
            <strong>Studio workspace</strong>
          </div>
          <ChevronDown size={16} />
        </div>

        <span className="nav-label">MENU</span>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              className={`nav-item ${activePage === id ? 'nav-item-active' : ''}`}
              key={id}
              onClick={() => selectPage(id)}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
              {id === 'history' && transcriptions.length > 0 && (
                <span className="nav-count">{transcriptions.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="upgrade-icon"><Sparkles size={16} /></span>
            <strong>Make more with Pro</strong>
            <p>Get unlimited transcriptions and more.</p>
            <button onClick={() => showNotice('Plan upgrades will be available soon.')}>
              Explore plans <ArrowUpRight size={14} />
            </button>
          </div>
          <button className="help-link" onClick={() => showNotice('Help center is coming soon.')}>
            <CircleHelp size={17} /> Help &amp; support
          </button>
          <div className="profile">
            <div className="profile-avatar">JD</div>
            <div className="profile-copy">
              <strong>Jamie Davis</strong>
              <span>Free plan</span>
            </div>
            <MoreHorizontal size={19} className="profile-more" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu-button icon-button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{pageTitle}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search transcriptions..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search transcriptions"
              />
              <kbd>⌘ K</kbd>
            </label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => showNotice('You’re all caught up.')}>
              <Bell size={18} />
              <span className="notification-dot" />
            </button>
            <div className="topbar-avatar" aria-label="Jamie Davis">JD</div>
          </div>
        </header>

        <div className="page-content">
          {activePage === 'settings' ? (
            <SettingsPage language={language} setLanguage={setLanguage} showNotice={showNotice} />
          ) : (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow">{activePage === 'history' ? 'YOUR LIBRARY' : 'MONDAY, OCTOBER 21, 2024'}</p>
                  <h1>{activePage === 'history' ? 'Your transcriptions' : 'Good morning, Jamie'} <span className="wave-emoji" aria-hidden="true">✦</span></h1>
                  <p className="welcome-subtitle">
                    {activePage === 'history'
                      ? 'All your conversations, organized in one place.'
                      : 'Ready to turn your conversations into clear notes?'}
                  </p>
                </div>
                {activePage === 'history' && (
                  <button className="primary-button" onClick={() => selectPage('dashboard')}>
                    <Plus size={17} /> New transcription
                  </button>
                )}
              </section>

              {activePage === 'dashboard' && (
                <>
                  <section className="stats-grid" aria-label="Transcription statistics">
                    <StatCard
                      label="Total transcriptions"
                      value={transcriptsLoading || transcriptsError ? '—' : String(transcriptions.length)}
                      detail="Saved in your workspace"
                      icon={FileText}
                      tone="blue"
                    />
                    <StatCard label="Hours transcribed" value={transcriptsLoading || transcriptsError ? '—' : (transcriptionStats.totalSeconds / 3600).toFixed(1)} detail="Across saved transcripts" icon={Clock3} tone="violet" />
                    <StatCard label="Words captured" value={transcriptsLoading || transcriptsError ? '—' : transcriptionStats.wordCount.toLocaleString()} detail="From transcript text" icon={AudioLines} tone="green" />
                    <StatCard label="Minutes this month" value={transcriptsLoading || transcriptsError ? '—' : String(Math.round(transcriptionStats.thisMonthSeconds / 60))} detail="Saved this calendar month" icon={Headphones} tone="amber" />
                  </section>

                  <RecordingPanel language={language} setLanguage={setLanguage} showNotice={showNotice} />
                </>
              )}

              <section className="history-section">
                <div className="history-heading">
                  <div>
                    <span className="eyebrow">{activePage === 'history' ? 'ALL FILES' : 'PICK UP WHERE YOU LEFT OFF'}</span>
                    <h2>{activePage === 'history' ? 'Transcription history' : 'Recent transcriptions'}</h2>
                  </div>
                  <div className="history-actions">
                    {activePage === 'history' && <span className="results-count">{filteredTranscriptions.length} files</span>}
                    <button className="text-button refresh-button" onClick={refreshTranscripts} disabled={transcriptsLoading} aria-label="Refresh transcript history">
                      <RefreshCw size={14} className={transcriptsLoading ? 'refresh-spinning' : ''} /> Refresh
                    </button>
                    <button className="text-button" onClick={() => selectPage('history')}>View all <ArrowUpRight size={15} /></button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>NAME</th><th>DATE CREATED</th><th>DURATION</th><th>LANGUAGE</th><th>STATUS</th><th aria-label="Actions" /></tr>
                    </thead>
                    <tbody>
                      {transcriptsLoading ? (
                        <tr><td className="empty-state" colSpan="6"><span className="table-state"><LoaderCircle size={16} className="refresh-spinning" /> Loading transcripts…</span></td></tr>
                      ) : transcriptsError ? (
                        <tr><td className="empty-state table-error-state" colSpan="6">
                          <span><AlertCircle size={16} /> Could not load transcript history: {transcriptsError}</span>
                          <button className="text-button" onClick={refreshTranscripts}>Try again <RefreshCw size={14} /></button>
                        </td></tr>
                      ) : filteredTranscriptions.length > 0 ? (activePage === 'dashboard' ? filteredTranscriptions.slice(0, 5) : filteredTranscriptions).map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="file-name-cell">
                              <span className={`file-icon file-icon-${getTranscriptColor(item.id)}`}><FileAudio size={17} /></span>
                              <span className="file-title" title={item.transcriptText}>{getTranscriptTitle(item.transcriptText)}</span>
                            </div>
                          </td>
                          <td className="date-cell">{formatCreatedAt(item.createdAt)}</td>
                          <td className="duration-cell">{formatDuration(item.durationSeconds)}</td>
                          <td><span className={`language-avatar avatar-${getTranscriptColor(item.id)}`}>{getLanguageInitials(item.language)}</span><span className="table-language">{item.language}</span></td>
                          <td><span className="status-pill"><Check size={12} /> Saved</span></td>
                          <td>
                            <button
                              className="delete-button"
                              aria-label={`Delete ${getTranscriptTitle(item.transcriptText)}`}
                              title="Delete transcription"
                              onClick={() => handleDeleteTranscript(item.id)}
                              disabled={deletingTranscriptId === item.id}
                            ><Trash2 size={16} /></button>
                          </td>
                        </tr>
                      )) : (
                        <tr><td className="empty-state" colSpan="6">
                          {search ? `No transcriptions found for “${search}”.` : 'No transcripts yet. Create one through the transcript API to see it here.'}
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {activePage === 'dashboard' && (
                  <button className="mobile-view-all" onClick={() => selectPage('history')}>View all transcriptions <ArrowUpRight size={15} /></button>
                )}
              </section>

              <footer className="page-footer">
                <span>© 2024 SpeechFlow AI</span>
                <div><button onClick={() => showNotice('Privacy information is coming soon.')}>Privacy</button><button onClick={() => showNotice('Terms of service are coming soon.')}>Terms</button><span className="system-status"><span /> All systems operational</span></div>
              </footer>
            </>
          )}
        </div>
      </main>
      {notice && <div className="toast" role="status"><Info size={17} /><span>{notice}</span><button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={15} /></button></div>}
    </div>
  )
}

function RecordingPanel({ language, setLanguage, showNotice }) {
  const [phase, setPhase] = useState('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [recordingError, setRecordingError] = useState('')
  const [savedRecording, setSavedRecording] = useState(null)
  const recorderRef = useRef(null)
  const audioRef = useRef(null)
  const streamRef = useRef(null)
  const chunksRef = useRef([])
  const recordingUrlRef = useRef(null)
  const mountedRef = useRef(false)
  const startingRef = useRef(false)
  const failedRef = useRef(false)
  const elapsedBeforeSegmentRef = useRef(0)
  const segmentStartedAtRef = useRef(null)
  const timerRef = useRef(null)

  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }

  const clearSavedRecording = () => {
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current)
      recordingUrlRef.current = null
    }
    setSavedRecording(null)
  }

  const failActiveRecording = (message) => {
    failedRef.current = true
    if (mountedRef.current) setRecordingError(message)
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      if (mountedRef.current) setPhase('stopping')
      try {
        recorder.stop()
      } catch {
        releaseStream()
        if (mountedRef.current) setPhase('error')
      }
    } else {
      releaseStream()
      if (mountedRef.current) setPhase('error')
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
      }
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop()
        } catch {
          // The stream is still released below if the browser has already stopped it.
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current)
        recordingUrlRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (phase !== 'recording') return undefined
    const timerId = window.setInterval(() => {
      const segmentStartedAt = segmentStartedAtRef.current
      if (segmentStartedAt !== null) {
        setElapsedSeconds(Math.floor(
          (elapsedBeforeSegmentRef.current + Date.now() - segmentStartedAt) / 1000,
        ))
      }
    }, 250)
    timerRef.current = timerId
    return () => {
      window.clearInterval(timerId)
      if (timerRef.current === timerId) timerRef.current = null
    }
  }, [phase])

  const startRecording = async () => {
    if (startingRef.current) return
    if (savedRecording && !window.confirm('Starting a new recording will discard the saved recording. Continue?')) {
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setPhase('error')
      setRecordingError('Microphone recording is not supported in this browser. Try a current version of Chrome, Edge, Firefox or Safari.')
      return
    }

    startingRef.current = true
    setPhase('requesting')
    setRecordingError('')
    setElapsedSeconds(0)
    elapsedBeforeSegmentRef.current = 0
    segmentStartedAtRef.current = null
    failedRef.current = false
    chunksRef.current = []
    clearSavedRecording()

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      const recorder = new MediaRecorder(stream)
      streamRef.current = stream
      recorderRef.current = recorder
      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onerror = (event) => {
        failActiveRecording(event.error?.message
          ? `The browser could not record audio: ${event.error.message}`
          : 'The browser encountered an error while recording audio.')
      }
      recorder.onstop = () => {
        const segmentStartedAt = segmentStartedAtRef.current
        if (segmentStartedAt !== null) {
          elapsedBeforeSegmentRef.current += Date.now() - segmentStartedAt
          segmentStartedAtRef.current = null
        }
        if (mountedRef.current) {
          setElapsedSeconds(Math.floor(elapsedBeforeSegmentRef.current / 1000))
        }
        releaseStream()

        if (!mountedRef.current) return
        if (failedRef.current) {
          setPhase('error')
          return
        }

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || chunksRef.current[0]?.type || 'application/octet-stream',
        })
        chunksRef.current = []
        if (blob.size === 0) {
          setRecordingError('No audio data was captured. Check your microphone and try recording again.')
          setPhase('error')
          return
        }

        const url = URL.createObjectURL(blob)
        recordingUrlRef.current = url
        setSavedRecording({
          blob,
          url,
          extension: getRecordingExtension(blob.type),
        })
        setPhase('recorded')
      }

      recorder.start(250)
      segmentStartedAtRef.current = Date.now()
      setPhase('recording')
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop())
      releaseStream()
      if (mountedRef.current) {
        const message = getMicrophoneErrorMessage(error)
        const recorder = recorderRef.current
        if (recorder && recorder.state !== 'inactive') {
          failActiveRecording(message)
        } else {
          setRecordingError(message)
          setPhase('error')
        }
      }
    } finally {
      startingRef.current = false
    }
  }

  const discardRecording = () => {
    if (!savedRecording || !window.confirm('Discard this saved recording? This action cannot be undone.')) {
      return
    }

    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.ondataavailable = null
      recorder.onerror = null
      recorder.onstop = null
      recorder.stop()
    }
    releaseStream()
    recorderRef.current = null
    chunksRef.current = []
    clearSavedRecording()
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    elapsedBeforeSegmentRef.current = 0
    segmentStartedAtRef.current = null
    failedRef.current = false
    setElapsedSeconds(0)
    setRecordingError('')
    setPhase('idle')
    showNotice('Recording discarded.')
  }

  const pauseRecording = () => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state !== 'recording') return
    try {
      recorder.pause()
      const segmentStartedAt = segmentStartedAtRef.current
      if (segmentStartedAt !== null) {
        elapsedBeforeSegmentRef.current += Date.now() - segmentStartedAt
        segmentStartedAtRef.current = null
      }
      setElapsedSeconds(Math.floor(elapsedBeforeSegmentRef.current / 1000))
      setPhase('paused')
    } catch (error) {
      failActiveRecording(`Could not pause the recording: ${error.message || 'Please try again.'}`)
    }
  }

  const resumeRecording = () => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state !== 'paused') return
    try {
      recorder.resume()
      segmentStartedAtRef.current = Date.now()
      setPhase('recording')
    } catch (error) {
      failActiveRecording(`Could not resume the recording: ${error.message || 'Please try again.'}`)
    }
  }

  const stopRecording = () => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') return
    try {
      setPhase('stopping')
      recorder.stop()
    } catch (error) {
      failActiveRecording(`Could not stop the recording: ${error.message || 'Please try again.'}`)
    }
  }

  const isRecording = phase === 'recording'
  const hasStarted = ['recording', 'paused', 'stopping', 'recorded'].includes(phase)
  const formattedDuration = formatRecordingDuration(elapsedSeconds)

  return (
    <section className="workspace-grid">
      <div className="recording-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">GET STARTED</span>
            <h2>New transcription</h2>
          </div>
          <span className={`recording-badge ${isRecording ? 'recording-badge-active' : ''}`}>
            <span /> {isRecording ? 'RECORDING' : 'MICROPHONE AUDIO'}
          </span>
        </div>
        <div className="recording-inner">
          <div className={`record-orbit ${isRecording ? 'record-orbit-active' : ''}`}>
            <div className="record-ring record-ring-one" />
            <div className="record-ring record-ring-two" />
            <div className={`record-button ${isRecording ? 'record-button-active' : ''}`} aria-hidden="true">
              <Mic size={27} strokeWidth={1.8} />
            </div>
          </div>
          <h3>
            {phase === 'requesting' ? 'Requesting microphone access' :
              isRecording ? 'Recording in progress' :
                phase === 'paused' ? 'Recording paused' :
                  phase === 'stopping' ? 'Saving your recording' :
                    phase === 'recorded' ? 'Recording saved' :
                      phase === 'error' ? 'Recording unavailable' : 'Start with your voice'}
          </h3>
          <p className="record-description">
            {isRecording || phase === 'paused'
              ? 'Audio is captured locally in this browser. Speech-to-text is not running.'
              : phase === 'recorded'
                ? 'Your audio is ready to play back or download. No transcript has been generated.'
                : phase === 'error'
                  ? 'Check the microphone message below, then try again.'
                  : 'Record audio from your microphone. No speech recognition service is connected.'}
          </p>

          {(isRecording || phase === 'paused') && (
            <div className={`audio-waveform ${isRecording ? 'audio-waveform-active' : ''}`} role="img" aria-label={isRecording ? 'Audio recording waveform' : 'Recording paused'}>
              {Array.from({ length: 25 }, (_, index) => (
                <span
                  key={index}
                  style={{
                    '--bar-height': `${10 + ((index * 17) % 25)}px`,
                    '--bar-delay': `${(index % 9) * -0.13}s`,
                  }}
                />
              ))}
            </div>
          )}

          {hasStarted && (
            <div className={`recording-timer ${isRecording ? 'recording-timer-active' : ''}`}>
              <span className="recording-indicator" />
              <span>{phase === 'paused' ? 'PAUSED' : phase === 'recorded' ? 'SAVED' : phase === 'stopping' ? 'SAVING' : 'REC'}</span>
              <time aria-live="off">{formattedDuration}</time>
            </div>
          )}

          {recordingError && <div className="recording-error" role="alert"><Info size={15} /><span>{recordingError}</span></div>}

          <div className="language-control">
            <label htmlFor="recording-language"><span className="language-icon"><SlidersHorizontal size={15} /></span> Transcription language</label>
            <div className="select-wrap">
              <select id="recording-language" value={language} onChange={(event) => setLanguage(event.target.value)} disabled={isRecording || phase === 'paused' || phase === 'requesting' || phase === 'stopping'}>
                <option>English (US)</option>
                <option>English (UK)</option>
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
                <option>Japanese</option>
              </select>
              <ChevronDown size={15} />
            </div>
          </div>

          <div className="recording-controls">
            {phase === 'recording' ? (
              <>
                <button className="record-cta" onClick={pauseRecording}><Mic size={17} /> Pause recording</button>
                <button className="stop-recording-button" onClick={stopRecording} aria-label="Stop recording"><span /> Stop</button>
              </>
            ) : phase === 'paused' ? (
              <>
                <button className="record-cta" onClick={resumeRecording}><Mic size={17} /> Resume recording</button>
                <button className="stop-recording-button" onClick={stopRecording} aria-label="Stop recording"><span /> Stop</button>
              </>
            ) : (
              <button className="record-cta" onClick={startRecording} disabled={phase === 'requesting' || phase === 'stopping'}>
                <Mic size={17} /> {phase === 'requesting' ? 'Requesting permission…' : phase === 'stopping' ? 'Saving recording…' : 'Start recording'}
              </button>
            )}
          </div>
          <div className="divider-label"><span /> or <span /></div>
          <button className="upload-button" onClick={() => setRecordingError('File uploads are not part of this microphone recording preview.')}>
            <ArrowDownToLine size={17} /> Upload an audio file
          </button>
          <p className="supported-formats">Microphone recording stays in this browser</p>
        </div>
      </div>

      <div className="transcript-card">
        <div className="section-heading transcript-heading">
          <div>
            <span className="eyebrow">AUDIO CAPTURE</span>
            <h2>Recording preview</h2>
          </div>
          <span className={`live-indicator audio-capture-status ${isRecording ? 'audio-capture-active' : ''}`}>
            <span /> {isRecording ? 'RECORDING' : phase === 'paused' ? 'PAUSED' : 'NO TRANSCRIPT'}
          </span>
        </div>
        <div className="transcript-meta">
          <span>Local microphone audio</span>
          <span className="meta-divider" />
          <span>{language}</span>
          <span className="meta-time"><Clock3 size={14} /> {formattedDuration}</span>
        </div>
        <div className="transcript-body audio-preview-body">
          {savedRecording ? (
            <div className="saved-audio">
              <p>Your audio recording is ready. Speech-to-text has not been connected.</p>
              <audio ref={audioRef} controls preload="metadata" src={savedRecording.url} aria-label="Recorded audio playback">
                Your browser does not support audio playback.
              </audio>
              <div className="saved-audio-actions">
                <a
                  className="download-recording"
                  href={savedRecording.url}
                  download={`speechflow-recording-${formattedDuration.replace(':', '-')}.${savedRecording.extension}`}
                >
                  <ArrowDownToLine size={15} /> Download recording
                </a>
                <button
                  className="discard-recording-button"
                  type="button"
                  aria-label="Discard saved recording"
                  onClick={discardRecording}
                >
                  <Trash2 size={14} /> Discard recording
                </button>
              </div>
            </div>
          ) : (
            <div className="transcript-empty">
              <span className="transcript-empty-icon"><AudioLines size={19} /></span>
              <strong>{isRecording ? 'Audio is being recorded locally' : phase === 'paused' ? 'Recording is paused' : 'No transcript generated'}</strong>
              <p>{isRecording || phase === 'paused'
                ? 'This app is capturing audio only; it is not listening for or generating words.'
                : 'Start a microphone recording to save an audio clip. Speech-to-text is not connected.'}</p>
            </div>
          )}
        </div>
        <div className="preview-note"><Info size={15} /><span>Microphone audio is processed only by your browser. No speech recognition is performed.</span></div>
        <div className="transcript-footer">
          <span><span className={`ready-dot ${isRecording ? 'recording-ready-dot' : ''}`} /> {isRecording ? 'Recording microphone audio' : savedRecording ? 'Audio ready for playback' : 'Ready when you are'}</span>
          {savedRecording && <span className="saved-duration">{formattedDuration}</span>}
        </div>
      </div>
    </section>
  )
}

function formatRecordingDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

function getRecordingExtension(mimeType) {
  if (mimeType.includes('mp4')) return 'm4a'
  if (mimeType.includes('ogg')) return 'ogg'
  if (mimeType.includes('wav')) return 'wav'
  return 'webm'
}

function getMicrophoneErrorMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'Microphone permission was denied. Allow microphone access in your browser’s site settings, then try again.'
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No microphone was found. Connect a microphone and try again.'
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The microphone could not be opened. It may be in use by another application.'
  }
  return error?.message
    ? `Could not start microphone recording: ${error.message}`
    : 'Could not start microphone recording. Check your microphone and browser permissions.'
}

function getTranscriptTitle(text) {
  const normalizedText = text?.trim().replace(/\s+/g, ' ')
  if (!normalizedText) return 'Untitled transcript'
  return normalizedText.length > 78 ? `${normalizedText.slice(0, 77)}…` : normalizedText
}

function getTranscriptColor(id) {
  const colors = ['blue', 'purple', 'orange', 'green']
  const numericId = Number(id)
  return colors[Number.isFinite(numericId) ? Math.abs(numericId) % colors.length : 0]
}

function getLanguageInitials(language) {
  return language?.trim().slice(0, 2).toUpperCase() || '—'
}

function formatCreatedAt(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function formatDuration(value) {
  const seconds = Math.max(0, Number(value) || 0)
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}

function countWords(text) {
  const normalizedText = text?.trim()
  return normalizedText ? normalizedText.split(/\s+/).length : 0
}

function StatCard({ label, value, detail, icon: Icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}><Icon size={19} strokeWidth={1.9} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </article>
  )
}

function SettingsPage({ language, setLanguage, showNotice }) {
  return (
    <>
      <section className="welcome-row settings-welcome">
        <div>
          <p className="eyebrow">PREFERENCES</p>
          <h1>Settings</h1>
          <p className="welcome-subtitle">Manage your workspace and transcription preferences.</p>
        </div>
      </section>
      <section className="settings-card">
        <div className="settings-title">
          <div className="settings-icon"><SlidersHorizontal size={19} /></div>
          <div><h2>Transcription defaults</h2><p>Choose how new transcriptions are set up.</p></div>
        </div>
        <div className="settings-row">
          <div><strong>Default language</strong><p>Used when starting a new transcription.</p></div>
          <div className="select-wrap settings-select">
            <select value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option>English (US)</option><option>English (UK)</option><option>Spanish</option><option>French</option><option>German</option><option>Japanese</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>
        <div className="settings-row">
          <div><strong>Speaker identification</strong><p>Speaker detection will be available with speech recognition.</p></div>
          <span className="coming-soon">COMING SOON</span>
        </div>
        <div className="settings-footer">
          <span><Info size={15} /> Settings are saved in this preview session only.</span>
          <button className="primary-button" onClick={() => showNotice('Your preferences are saved for this session.')}><Check size={16} /> Save changes</button>
        </div>
      </section>
      <div className="settings-help"><CircleHelp size={17} /><span>Need help with your account?</span><button onClick={() => showNotice('Help center is coming soon.')}>Contact support <ArrowUpRight size={14} /></button></div>
    </>
  )
}

export default App
