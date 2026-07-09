import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock3, Flame, GraduationCap, Play, Sparkles } from 'lucide-react'
import MainLayout from '../../layouts/MainLayout'
import { useAuth } from '../../hooks/useAuth'
import { learningApi } from '../../api/learningApi'
import { vocabApi } from '../../api/vocabApi'
import type { LearningDirection, LearningProgressResponse } from '../../types/learning'
import type { Band, Topic } from '../../types/vocabulary'

function SummaryTile({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail: string
}) {
  return (
    <div className="rounded-[22px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-5 shadow-[0_12px_28px_var(--voc-shadow-soft)]">
      <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--voc-text-soft)]">{label}</p>
      <p
        className="mt-3 text-3xl font-black text-[var(--voc-text)]"
        style={{ fontFamily: "'Montserrat', sans-serif" }}
      >
        {value}
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--voc-text-soft)]">{detail}</p>
    </div>
  )
}

function ChoiceCard({
  title,
  description,
  active,
  onClick,
}: {
  title: string
  description: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-[20px] border px-4 py-4 text-left transition-all duration-200 hover:-translate-y-0.5"
      style={{
        borderColor: active ? 'rgba(197,30,58,0.3)' : 'var(--voc-border)',
        background: active ? 'rgba(255,241,243,0.9)' : 'var(--voc-panel-muted)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--voc-text)]">{title}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--voc-text-soft)]">{description}</p>
        </div>
        {active && (
          <span className="rounded-full bg-[var(--voc-accent-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--voc-accent)]">
            Chọn
          </span>
        )}
      </div>
    </button>
  )
}

function StatRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[18px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-4 py-4">
      <div className="rounded-2xl bg-[var(--voc-surface-strong)] p-2.5 text-[var(--voc-accent)]">{icon}</div>
      <div>
        <p className="text-sm font-semibold text-[var(--voc-text)]">{label}</p>
        <p className="mt-1 text-sm text-[var(--voc-text-soft)]">{value}</p>
      </div>
    </div>
  )
}

const directionLabels: Record<LearningDirection, string> = {
  en_to_vi: 'Tiếng Anh sang tiếng Việt',
  vi_to_en: 'Tiếng Việt sang tiếng Anh',
}

export default function LearningPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [bands, setBands] = useState<Band[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [progress, setProgress] = useState<LearningProgressResponse | null>(null)
  const [mode, setMode] = useState<'mixed' | 'band' | 'topic'>('mixed')
  const [direction, setDirection] = useState<LearningDirection>('en_to_vi')
  const [bandId, setBandId] = useState<number | ''>('')
  const [topicId, setTopicId] = useState<number | ''>('')
  const [itemCount, setItemCount] = useState(8)
  const [isLoading, setIsLoading] = useState(true)
  const [isStarting, setIsStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const [progressResponse, bandsResponse, topicsResponse] = await Promise.all([
          learningApi.getProgress(),
          vocabApi.getBands('', 1, 100),
          vocabApi.getTopics('', 1, 100),
        ])

        setProgress(progressResponse)
        setBands(bandsResponse.items)
        setTopics(topicsResponse.items)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to load your learning overview.'
        setError(message)
      } finally {
        setIsLoading(false)
      }
    }

    void loadData()
  }, [])

  const startSession = async () => {
    setIsStarting(true)
    setError(null)

    try {
      const response = await learningApi.startSession({
        mode,
        direction,
        bandId: mode === 'band' && bandId !== '' ? bandId : undefined,
        topicId: mode === 'topic' && topicId !== '' ? topicId : undefined,
        itemCount,
      })

      navigate(`/learning/review/${response.session.id}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'We could not start your review right now.'
      setError(message)
    } finally {
      setIsStarting(false)
    }
  }

  const startDisabled = isStarting || (mode === 'band' && bandId === '') || (mode === 'topic' && topicId === '')

  const hero = (
    <div className="rounded-[28px] border border-[var(--voc-border)] bg-[linear-gradient(135deg,var(--voc-accent-strong)_0%,var(--voc-accent)_55%,var(--voc-accent-bright)_100%)] p-6 text-white shadow-[0_22px_44px_rgba(134,16,39,0.2)]">
      <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/10 px-4 py-2 backdrop-blur-md">
        <Sparkles size={14} />
        <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/85">
          Ôn tập từ vựng
        </span>
      </div>
      <h2
        className="mt-5 text-[32px] font-black leading-tight tracking-[-0.05em]"
        style={{ fontFamily: "'Montserrat', sans-serif" }}
      >
        Chọn phạm vi, chọn chiều trả lời, rồi bắt đầu một phiên gọn nhẹ.
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-white/86">
        Giao diện này được tối giản để bạn vào bài nhanh hơn, nhưng vẫn giữ phần hướng dẫn để không bị rối khi làm bài.
      </p>
    </div>
  )

  return (
    <MainLayout
      eyebrow="Learning"
      title="Bắt đầu một phiên ôn tập"
      description="Ôn tập từ vựng gọn hơn, rõ hơn, ít thao tác hơn."
      hero={hero}
      actionSlot={
        <button
          type="button"
          onClick={() => {
            void startSession()
          }}
          disabled={startDisabled}
          className="inline-flex items-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-4 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
        >
          <Play size={16} />
          {isStarting ? 'Đang chuẩn bị...' : 'Bắt đầu ôn tập'}
        </button>
      }
    >
      {error && (
        <div className="mb-6 rounded-3xl border border-[var(--voc-border)] bg-[var(--voc-accent-soft)] px-5 py-4 text-sm text-[var(--voc-accent)]">
          {error}
        </div>
      )}

      <section className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryTile
            label="Phiên học"
            value={String(progress?.overview.totalSessions ?? 0)}
            detail="Số phiên ôn tập bạn đã bắt đầu."
          />
          <SummaryTile
            label="Chuỗi tốt nhất"
            value={String(progress?.overview.bestAnswerStreak ?? 0)}
            detail="Số câu đúng liên tiếp cao nhất."
          />
          <SummaryTile
            label="Thành thạo"
            value={`${progress?.overview.averageMasteryScore ?? 0}%`}
            detail="Điểm thành thạo trung bình trên toàn bộ từ đã học."
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
          <div className="rounded-[30px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)] sm:p-7">
            <div className="rounded-[22px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] p-4">
              <p className="text-sm font-semibold text-[var(--voc-text)]">Hướng dẫn làm bài</p>
              <ol className="mt-3 space-y-2 pl-5 text-sm leading-6 text-[var(--voc-text-soft)] list-decimal">
                <li>Chọn phạm vi câu hỏi: tất cả, theo band, hoặc theo chủ đề.</li>
                <li>Chọn chiều trả lời để biết bạn sẽ thấy từ tiếng nào trước.</li>
                <li>Kéo số lượng câu rồi bấm bắt đầu để vào phiên ôn tập.</li>
              </ol>
            </div>

            <div className="mt-6 space-y-6">
              <div>
                <p className="text-sm font-semibold text-[var(--voc-text)]">1. Chọn phạm vi ôn tập</p>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <ChoiceCard
                    title="Tất cả từ"
                    description="Lấy từ toàn bộ thư viện của bạn."
                    active={mode === 'mixed'}
                    onClick={() => setMode('mixed')}
                  />
                  <ChoiceCard
                    title="Theo band"
                    description="Giới hạn trong một band cụ thể."
                    active={mode === 'band'}
                    onClick={() => setMode('band')}
                  />
                  <ChoiceCard
                    title="Theo chủ đề"
                    description="Chỉ học trong một topic duy nhất."
                    active={mode === 'topic'}
                    onClick={() => setMode('topic')}
                  />
                </div>
              </div>

              {mode === 'band' && (
                <div>
                  <label className="text-sm font-semibold text-[var(--voc-text)]">Band</label>
                  <select
                    value={bandId}
                    onChange={(event) => setBandId(event.target.value ? Number(event.target.value) : '')}
                    className="mt-3 w-full rounded-2xl border border-[var(--voc-border)] bg-white px-4 py-3.5 text-sm outline-none transition-all focus:border-[var(--voc-accent)]"
                  >
                    <option value="">Chọn band</option>
                    {bands.map((band) => (
                      <option key={band.id} value={band.id}>
                        {band.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {mode === 'topic' && (
                <div>
                  <label className="text-sm font-semibold text-[var(--voc-text)]">Chủ đề</label>
                  <select
                    value={topicId}
                    onChange={(event) => setTopicId(event.target.value ? Number(event.target.value) : '')}
                    className="mt-3 w-full rounded-2xl border border-[var(--voc-border)] bg-white px-4 py-3.5 text-sm outline-none transition-all focus:border-[var(--voc-accent)]"
                  >
                    <option value="">Chọn chủ đề</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-[var(--voc-text)]">2. Chọn chiều trả lời</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <ChoiceCard
                    title="Tiếng Anh sang tiếng Việt"
                    description="Thấy từ tiếng Anh trước, nhập nghĩa của nó."
                    active={direction === 'en_to_vi'}
                    onClick={() => setDirection('en_to_vi')}
                  />
                  <ChoiceCard
                    title="Tiếng Việt sang tiếng Anh"
                    description="Thấy nghĩa trước, nhập từ tiếng Anh."
                    active={direction === 'vi_to_en'}
                    onClick={() => setDirection('vi_to_en')}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--voc-text)]">3. Chọn số lượng câu</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--voc-text-soft)]">
                      Phiên ngắn giúp vào bài nhanh, phiên dài giúp ôn sâu hơn.
                    </p>
                  </div>
                  <div className="rounded-full bg-[var(--voc-accent-soft)] px-4 py-2 text-sm font-bold text-[var(--voc-accent)]">
                    {itemCount} cards
                  </div>
                </div>
                <input
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  value={itemCount}
                  onChange={(event) => setItemCount(Number(event.target.value))}
                  className="mt-4 w-full accent-[var(--voc-accent)]"
                />
                <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[var(--voc-text-soft)]">
                  <span>4</span>
                  <span>12</span>
                  <span>20</span>
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-[24px] bg-[var(--voc-panel-muted)] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--voc-accent)]/70">
                    Sẵn sàng bắt đầu
                  </p>
                  <p className="text-sm leading-7 text-[var(--voc-text-soft)]">
                    Phiên này sẽ dùng <span className="font-semibold text-[var(--voc-text)]">{directionLabels[direction]}</span>
                    {mode === 'mixed' && ', lấy từ toàn bộ thư viện.'}
                    {mode === 'band' && ', giới hạn trong band đã chọn.'}
                    {mode === 'topic' && ', giới hạn trong chủ đề đã chọn.'}
                    {' '}
                    Tổng cộng <span className="font-semibold text-[var(--voc-text)]">{itemCount} câu</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void startSession()
                  }}
                  disabled={startDisabled}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isStarting ? 'Đang chuẩn bị...' : 'Bắt đầu ôn tập'}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[30px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)] sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                    Thống kê nhanh
                  </p>
                  <h2
                    className="mt-2 text-2xl font-black tracking-[-0.04em] text-[var(--voc-text)]"
                    style={{ fontFamily: "'Montserrat', sans-serif" }}
                  >
                    Tiến độ học của bạn
                  </h2>
                </div>
                <div className="rounded-2xl bg-[var(--voc-surface-strong)] p-3 text-[var(--voc-accent)]">
                  <GraduationCap size={18} />
                </div>
              </div>

              <div className="space-y-3">
                <StatRow
                  icon={<Flame size={16} />}
                  label="Chuỗi ngày học"
                  value={`${progress?.overview.currentStudyStreakDays ?? 0} ngày`}
                />
                <StatRow
                  icon={<CheckCircle2 size={16} />}
                  label="Số từ đã thành thạo"
                  value={`${progress?.overview.masteredWords ?? 0} từ`}
                />
                <StatRow
                  icon={<Sparkles size={16} />}
                  label="Số từ đang tiến bộ"
                  value={`${progress?.overview.wordsInProgress ?? 0} từ`}
                />
              </div>
            </div>

            <div className="rounded-[30px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)] sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                    Lịch sử gần đây
                  </p>
                  <h2
                    className="mt-2 text-2xl font-black tracking-[-0.04em] text-[var(--voc-text)]"
                    style={{ fontFamily: "'Montserrat', sans-serif" }}
                  >
                    Các phiên đã chạy
                  </h2>
                </div>
                <div className="rounded-2xl bg-[var(--voc-surface-strong)] p-3 text-[var(--voc-accent)]">
                  <Clock3 size={18} />
                </div>
              </div>

              <div className="space-y-3">
                {isLoading ? (
                  <div className="rounded-[24px] border border-dashed border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-5 py-10 text-center text-sm text-[var(--voc-text-soft)]">
                    Đang tải dữ liệu...
                  </div>
                ) : progress?.recentSessions.length ? (
                  progress.recentSessions.map((session) => (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => navigate(`/learning/review/${session.id}`)}
                      className="flex w-full items-center justify-between rounded-[20px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-4 py-4 text-left transition-all hover:-translate-y-0.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--voc-text)]">Session #{session.id}</p>
                        <p className="mt-1 text-sm text-[var(--voc-text-soft)]">
                          {directionLabels[session.direction]} · {session.completedItems}/{session.totalItems} đã hoàn thành
                        </p>
                      </div>
                      <span className="rounded-full bg-[var(--voc-accent-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--voc-accent)]">
                        {session.status}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="rounded-[24px] border border-dashed border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-5 py-10 text-center text-sm text-[var(--voc-text-soft)]">
                    Lịch sử ôn tập sẽ xuất hiện ở đây sau khi bạn bắt đầu phiên đầu tiên.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  )
}
