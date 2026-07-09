import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Mic, MicOff, RefreshCcw, RotateCcw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../../layouts/MainLayout'
import { useAuth } from '../../hooks/useAuth'
import type {
  SpeakingPart,
  SpeakingSessionResponse,
  SpeakingTurnResponse,
  WebSocketInbound,
} from '../../types/speaking'

type Role = 'idle' | 'listening' | 'thinking' | 'speaking' | 'connecting'

interface SessionConfig {
  part: SpeakingPart
  topic: string
  userGoal: string
}

const DEFAULT_AUDIO_MIME_TYPE = 'audio/webm;codecs=opus'

function buildWebSocketUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim()

  if (!configuredBase) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${protocol}//${window.location.host}${normalizedPath}`
  }

  const baseUrl = new URL(configuredBase, window.location.origin)
  const protocol = baseUrl.protocol === 'https:' ? 'wss:' : 'ws:'
  const basePath = baseUrl.pathname.replace(/\/$/, '').replace(/\/api$/, '')

  return `${protocol}//${baseUrl.host}${basePath}${normalizedPath}`
}

function ensureAudioConstraints(): MediaStreamConstraints {
  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 48000,
      channelCount: 1,
    },
    video: false,
  }
}

async function getSupportedMimeType(): Promise<string> {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ]
  for (const type of types) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type
    }
  }
  return DEFAULT_AUDIO_MIME_TYPE
}

function RoleBadge({ role }: { role: Role }) {
  const label = {
    idle: 'Sẵn sàng',
    listening: 'Đang nghe',
    thinking: 'Đang suy nghĩ',
    speaking: 'Đang nói',
    connecting: 'Đang kết nối',
  }[role]

  const dotColor = {
    idle: 'bg-[var(--voc-text-soft)]',
    listening: 'bg-[#16a34a]',
    thinking: 'bg-[#eab308]',
    speaking: 'bg-[var(--voc-accent)]',
    connecting: 'bg-[#3b82f6]',
  }[role]

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[var(--voc-panel-muted)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.24em] text-[var(--voc-text-soft)]">
      <span className={`inline-flex h-2.5 w-2.5 rounded-full ${dotColor}`} />
      {label}
    </span>
  )
}

function SessionConfigPanel({
  onStart,
  disabled,
}: {
  onStart: (config: SessionConfig) => void
  disabled: boolean
}) {
  const [part, setPart] = useState<SpeakingPart>('part_1')
  const [topic, setTopic] = useState('')
  const [userGoal, setUserGoal] = useState('')

  return (
    <div className="rounded-[32px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)]">
      <h3 className="mb-4 text-sm font-semibold text-[var(--voc-text)]">Cấu hình phiên</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--voc-text-soft)] mb-1">
            Phần Speaking
          </label>
          <select
            value={part}
            onChange={(e) => setPart(e.target.value as SpeakingPart)}
            disabled={disabled}
            className="w-full rounded-xl border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-3 py-2 text-sm text-[var(--voc-text)]"
          >
            <option value="part_1">Part 1 - Giới thiệu & phỏng vấn</option>
            <option value="part_2">Part 2 - Bài nói dài</option>
            <option value="part_3">Part 3 - Thảo luận</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--voc-text-soft)] mb-1">
            Chủ đề (không bắt buộc)
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={disabled}
            placeholder="ví dụ: Travel, Technology, Education"
            className="w-full rounded-xl border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-3 py-2 text-sm text-[var(--voc-text)] placeholder:text-[var(--voc-text-soft)]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--voc-text-soft)] mb-1">
            Mục tiêu của bạn (không bắt buộc)
          </label>
          <input
            type="text"
            value={userGoal}
            onChange={(e) => setUserGoal(e.target.value)}
            disabled={disabled}
            placeholder="ví dụ: Improve fluency, Practice vocabulary"
            className="w-full rounded-xl border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-3 py-2 text-sm text-[var(--voc-text)] placeholder:text-[var(--voc-text-soft)]"
          />
        </div>

        <button
          type="button"
          onClick={() => onStart({ part, topic, userGoal })}
          disabled={disabled}
          className="w-full rounded-xl bg-[var(--voc-accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Bắt đầu phiên
        </button>
      </div>
    </div>
  )
}

export default function AISpeakingPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [role, setRole] = useState<Role>('connecting')
  const [transcript, setTranscript] = useState('')
  const [assistant, setAssistant] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sessionConfig, setSessionConfig] = useState<SessionConfig | null>(null)
  const [receivingAudio, setReceivingAudio] = useState(false)

  const wsRef = useRef<WebSocket | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const assistantAudioRef = useRef<HTMLAudioElement | null>(null)
  const recordingRef = useRef(false)
  const assistantFinalRef = useRef(false)
  const retryCountRef = useRef(0)
  const reconnectTimerRef = useRef<number | null>(null)
  const recvTimerRef = useRef<number | null>(null)

  const clearReconnectTimer = useCallback(() => {
    if (typeof window !== 'undefined' && reconnectTimerRef.current != null) {
      window.clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }, [])

  const markReceiving = useCallback(() => {
    if (typeof window !== 'undefined' && recvTimerRef.current != null) {
      window.clearTimeout(recvTimerRef.current)
    }
    setReceivingAudio(true)
    recvTimerRef.current = window.setTimeout(() => {
      setReceivingAudio(false)
      recvTimerRef.current = null
    }, 300)
  }, [])

  const resetState = useCallback(() => {
    setTranscript('')
    setAssistant('')
    assistantFinalRef.current = false
  }, [])

  const playAssistantAudio = useCallback((audioBase64?: string | null, mimeType?: string | null) => {
    if (!audioBase64) return
    try {
      assistantAudioRef.current?.pause()
      const audio = new Audio(`data:${mimeType || 'audio/wav'};base64,${audioBase64}`)
      assistantAudioRef.current = audio
      void audio.play().catch(() => {
        setError('Âm thanh AI đã sẵn sàng, nhưng trình duyệt đã chặn tự phát. Hãy chạm vào trang và thử lại.')
      })
    } catch {
      setError('Không thể phát phản hồi âm thanh từ AI.')
    }
  }, [])

  const sendRecordedAudio = useCallback(async (recorder: MediaRecorder) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return
    const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || DEFAULT_AUDIO_MIME_TYPE })
    audioChunksRef.current = []
    if (audioBlob.size === 0) {
      setRole('idle')
      return
    }

    try {
      wsRef.current.send(JSON.stringify({ type: 'audio_start', mimeType: audioBlob.type }))
      const arrayBuffer = await audioBlob.arrayBuffer()
      wsRef.current.send(arrayBuffer)
      wsRef.current.send(JSON.stringify({ type: 'audio_end' }))
      markReceiving()
      setRole('thinking')
    } catch {
      setError('Không thể gửi âm thanh đã ghi đến dịch vụ nói.')
      setRole('idle')
    }
  }, [markReceiving])

  const startRecording = useCallback(async () => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      setError('WebSocket chưa kết nối. Vui lòng tải lại trang.')
      return
    }
    if (recordingRef.current) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia(ensureAudioConstraints())
      mediaStreamRef.current = stream

      const mimeType = await getSupportedMimeType()
      const recorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []
      recordingRef.current = true

      recorder.addEventListener('dataavailable', (event: BlobEvent) => {
        if (!event.data || event.data.size === 0) return
        audioChunksRef.current.push(event.data)
      })

      recorder.addEventListener('stop', () => {
        void sendRecordedAudio(recorder)
      })

      recorder.addEventListener('error', (e: Event) => {
        const errorEvent = e as ErrorEvent
        setError('Lỗi ghi âm: ' + (errorEvent.message || 'không xác định'))
        recordingRef.current = false
        setRole('idle')
      })

      recorder.start()
      setRole('listening')
    } catch (err) {
      recordingRef.current = false

      if (err instanceof Error) {
        switch (err.name) {
          case 'NotAllowedError':
            setError('Quyền truy cập micro bị từ chối. Vui lòng cho phép micro trong cài đặt trình duyệt.')
            break
          case 'NotFoundError':
            setError('Không tìm thấy micro trên thiết bị này.')
            break
          case 'SecurityError':
            setError('Cần HTTPS để truy cập micro (trừ localhost).')
            break
          default:
            setError(`Truy cập micro thất bại: ${err.message}`)
        }
      } else {
        setError('Truy cập micro thất bại: lỗi không xác định')
      }

      setRole('idle')
    }
  }, [sendRecordedAudio])

  const stopRecording = useCallback(() => {
    if (!recordingRef.current) return
    recordingRef.current = false

    try {
      mediaRecorderRef.current?.stop()
    } catch {
      // ignore
    }
    mediaRecorderRef.current = null
  }, [])

  const releaseMedia = useCallback(() => {
    stopRecording()
    mediaStreamRef.current?.getAudioTracks().forEach((track) => track.stop())
    mediaStreamRef.current = null
    audioChunksRef.current = []
    assistantAudioRef.current?.pause()
    assistantAudioRef.current = null
    recordingRef.current = false
    setReceivingAudio(false)
    if (typeof window !== 'undefined' && recvTimerRef.current != null) {
      window.clearTimeout(recvTimerRef.current)
    }
    recvTimerRef.current = null
  }, [stopRecording])

  const connect = useCallback((config?: SessionConfig) => {
    clearReconnectTimer()
    setRole('connecting')

    const socket = new WebSocket(buildWebSocketUrl('/api/speaking/ws'))
    socket.binaryType = 'arraybuffer'
    wsRef.current = socket
    assistantFinalRef.current = false

    socket.onopen = () => {
      if (config) {
        socket.send(
          JSON.stringify({
            type: 'start',
            part: config.part,
            topic: config.topic,
            autoSpeak: true,
            userGoal: config.userGoal || undefined,
          })
        )
      }
      setRole('idle')
      setError(null)
    }

    socket.onmessage = (event: MessageEvent<string>) => {
      let payload: WebSocketInbound
      try {
        payload = JSON.parse(event.data) as WebSocketInbound
      } catch {
        return
      }

      if (payload.type === 'assistant_sentence') {
        setAssistant(payload.text || '')
        playAssistantAudio(payload.audioBase64, payload.mimeType)
        assistantFinalRef.current = payload.final
        setRole('speaking')
        return
      }

      if (payload.type === 'segment_started') {
        setRole('thinking')
        return
      }

      if (payload.type === 'segment_empty') {
        setRole('listening')
        return
      }

      if (payload.type === 'transcript' && payload.text) {
        setTranscript((prev) => (prev ? `${prev} ${payload.text}` : payload.text))
        setRole('thinking')
        return
      }

      if (payload.type === 'turn_complete') {
        const session = payload.session as SpeakingSessionResponse
        const turn = payload.turn as SpeakingTurnResponse
        if (session?.sessionId) setSessionId(session.sessionId)
        const assistantText = [turn?.assistantReply, turn?.followUpQuestion]
          .filter((text) => typeof text === 'string' && text?.trim())
          .join('\n\n')
        if (assistantText) {
          setAssistant(assistantText)
        }
        if (turn?.userTranscript) setTranscript(turn.userTranscript)
        assistantFinalRef.current = true
        setRole('idle')
        return
      }

      if (payload.type === 'analysis') {
        setRole('thinking')
        return
      }

      if (payload.type === 'session_started') {
        const session = payload.session as SpeakingSessionResponse
        if (session?.sessionId) setSessionId(session.sessionId)
        if (session?.currentQuestion) setAssistant(session.currentQuestion)
        assistantFinalRef.current = true
        setRole('idle')
        return
      }

      if (payload.type === 'reset_ack') {
        resetState()
        setRole('idle')
        return
      }

      if (payload.type === 'turn_skipped') {
        setRole('idle')
        return
      }

      if (payload.type === 'error') {
        setError(payload.message || 'Lỗi dịch vụ nói.')
        assistantFinalRef.current = true
        setRole('idle')
      }
    }

    socket.onerror = () => {
      setError('Kết nối đến dịch vụ nói thất bại.')
      setRole('idle')
    }

    socket.onclose = (event) => {
      wsRef.current = null
      if (assistantFinalRef.current && !event.wasClean) {
        retryCountRef.current = Math.min(retryCountRef.current + 1, 4)
        const timeout = 1200 * Math.pow(2, retryCountRef.current - 1)
        reconnectTimerRef.current = window.setTimeout(() => {
          connect(config)
        }, timeout)
        return
      }
      retryCountRef.current = 0
    }
  }, [clearReconnectTimer, playAssistantAudio, resetState])

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true })
      return
    }
    resetState()
    retryCountRef.current = 0
    connect()

    return () => {
      clearReconnectTimer()
      releaseMedia()
      try { wsRef.current?.close() } catch { /* ignore */ }
      wsRef.current = null
    }
  }, [isAuthenticated, navigate, clearReconnectTimer, releaseMedia, resetState, connect])

  const handleStartSession = useCallback((config: SessionConfig) => {
    setSessionConfig(config)
    resetState()
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'start',
          part: config.part,
          topic: config.topic,
          autoSpeak: true,
          userGoal: config.userGoal || undefined,
        })
      )
    } else {
      connect(config)
    }
  }, [connect, resetState])

  const reset = useCallback(() => {
    retryCountRef.current = 0
    clearReconnectTimer()
    releaseMedia()
    try {
      wsRef.current?.send(JSON.stringify({ type: 'reset' }))
    } catch {
      // ignore
    }
    try { wsRef.current?.close() } catch { /* okay */ }
    wsRef.current = null
    resetState()
    setSessionId(null)
    setSessionConfig(null)
    setRole('idle')
  }, [clearReconnectTimer, releaseMedia, resetState])

  const close = useCallback(() => {
    clearReconnectTimer()
    releaseMedia()
    try { wsRef.current?.close() } catch { /* okay */ }
    wsRef.current = null
    setRole('idle')
    setSessionConfig(null)
    setSessionId(null)
    resetState()
  }, [clearReconnectTimer, releaseMedia, resetState])

  const toggleMic = useCallback(async () => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return
    if (recordingRef.current || role === 'listening') {
      stopRecording()
      return
    }
    await startRecording()
  }, [role, startRecording, stopRecording])

  const hero = useMemo(
    () => (
      <div className="flex flex-col items-center justify-center gap-10 py-8">
        <div className="flex flex-col items-center gap-3">
          <RoleBadge role={role} />
          <p className="mt-2 text-sm font-semibold text-[var(--voc-text-soft)]">
            {role === 'connecting'
              ? 'Đang kết nối đến dịch vụ nói...'
              : sessionConfig
                ? 'Chạm vào quả cầu để nói tự do.'
                : 'Cấu hình và bắt đầu một phiên để khởi động.'}
          </p>
        </div>

        {sessionConfig && (
          <div className="relative inline-flex h-56 w-56 items-center justify-center">
            <button
              type="button"
              onClick={toggleMic}
              disabled={!sessionId || role === 'connecting'}
              className={`inline-flex h-56 w-56 items-center justify-center rounded-full border-4 bg-white shadow-[0_22px_60px_rgba(145,34,54,0.12)] transition-transform duration-300 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-55 ${receivingAudio ? 'animate-[scale-breath_1.4s_ease-in-out_infinite]' : ''}`}
              style={{ borderColor: 'var(--voc-border)' }}
              aria-label={role === 'listening' ? 'Dừng ghi âm' : 'Bắt đầu ghi âm'}
            >
              <span
                className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
                  ['listening', 'thinking', 'speaking'].includes(role) || recordingRef.current === true ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    role === 'thinking'
                      ? 'radial-gradient(circle at center, rgba(234,179,8,0.22) 0%, transparent 70%)'
                      : role === 'speaking'
                        ? 'radial-gradient(circle at center, rgba(197,30,58,0.22) 0%, transparent 70%)'
                        : 'radial-gradient(circle at center, rgba(22,163,74,0.22) 0%, transparent 70%)',
                }}
              />
              <span
                className={`relative inline-flex h-24 w-24 items-center justify-center rounded-full transition-colors duration-300 ${
                  role === 'listening' || recordingRef.current === true ? 'bg-[var(--voc-accent)] text-white' : 'bg-[var(--voc-panel-muted)] text-[var(--voc-accent)]'
                }`}
              >
                {role === 'listening' || recordingRef.current === true ? <Mic size={32} /> : <MicOff size={32} />}
              </span>
              {(role === 'listening' || recordingRef.current === true) && (
                <span className="absolute -inset-3 rounded-full border-2 border-[var(--voc-accent)]/35 animate-ping" />
              )}
              {['thinking', 'speaking'].includes(role) && !recordingRef.current && (
                <span className="absolute inset-0 voc-spin-pulse rounded-full border-4 border-dashed border-[var(--voc-accent)]/40" />
              )}
            </button>
          </div>
        )}

        {role === 'connecting' && (
          <div className="flex items-center gap-2 text-[var(--voc-text-soft)]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Đang thiết lập kết nối...</span>
          </div>
        )}

        {error && (
          <p className="text-xs text-[var(--voc-accent)]">
            {error}
          </p>
        )}
      </div>
    ),
    [role, sessionId, receivingAudio, error, sessionConfig, toggleMic]
  )

  return (
    <MainLayout
      eyebrow="Nói"
      title="Bạn đồng hành Speaking AI"
      description="Nói tự nhiên: chạm vào quả cầu để trò chuyện liên tục."
      hero={hero}
      actionSlot={
        sessionConfig && (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--voc-border)] px-4 py-2.5 text-sm font-semibold text-[var(--voc-text)] hover:-translate-y-0.5"
            >
              <RefreshCcw size={15} />
              Đặt lại
            </button>
            <button
              type="button"
              onClick={close}
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--voc-border)] px-4 py-2.5 text-sm font-semibold text-[var(--voc-text)] hover:-translate-y-0.5"
            >
              <RotateCcw size={15} />
              Đóng
            </button>
          </div>
        )
      }
    >
      {error && (
        <div className="mb-6 rounded-3xl border border-[var(--voc-border)] bg-[var(--voc-accent-soft)] px-5 py-4 text-sm text-[var(--voc-accent)]">
          {error}
        </div>
      )}

      {!sessionConfig ? (
        <SessionConfigPanel onStart={handleStartSession} disabled={role === 'connecting'} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-[32px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)] sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">Người hướng dẫn</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[var(--voc-text)]">{assistant || 'Đang khởi động...'}</p>
          </section>
          <section className="rounded-[32px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)] sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">Bạn</p>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[var(--voc-text)]">{transcript || 'Nói để thấy lời của bạn ở đây.'}</p>
          </section>
        </div>
      )}
    </MainLayout>
  )
}
