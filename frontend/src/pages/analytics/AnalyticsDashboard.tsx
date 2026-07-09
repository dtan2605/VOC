import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { BookOpen, CheckCircle2, Flame, GraduationCap, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import { grammarApi } from '../../api/grammarApi'
import { learningApi } from '../../api/learningApi'
import type { LearningProgressResponse } from '../../types/learning'
import type { GrammarPracticeSummaryResponse } from '../../types/grammar'

function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-[22px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-5 shadow-[0_12px_28px_var(--voc-shadow-soft)]">
      <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--voc-text-soft)]">{label}</p>
      <p className="mt-3 text-3xl font-black text-[var(--voc-text)]" style={{ fontFamily: "'Montserrat', sans-serif" }}>
        {value}
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--voc-text-soft)]">{hint}</p>
    </div>
  )
}

function SectionPanel({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <section className="rounded-[30px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_18px_50px_var(--voc-shadow-soft)]">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[var(--voc-accent-soft)] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--voc-accent)]">
            {icon}
            {title}
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--voc-text-soft)]">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function buildLearningRemark(progress: LearningProgressResponse | null) {
  const sessions = progress?.overview.totalSessions ?? 0
  const accuracy = progress?.overview.averageMasteryScore ?? 0
  const streak = progress?.overview.currentStudyStreakDays ?? 0

  if (sessions === 0) {
    return 'Chưa có phiên learning nào, hãy bắt đầu một phiên để hệ thống bắt đầu học từ dữ liệu của bạn.'
  }

  if (accuracy >= 80) {
    return `Learning đang rất tốt với mức thành thạo trung bình ${accuracy}%. Chuỗi học hiện tại là ${streak} ngày, hãy giữ nhịp này.`
  }

  if (accuracy >= 50) {
    return `Bạn đã có nền tảng ổn với ${sessions} phiên học. Tiếp tục luyện đều để đẩy mức thành thạo lên cao hơn.`
  }

  return `Bạn đã bắt đầu ${sessions} phiên learning. Nên ưu tiên các từ còn yếu để kéo điểm thành thạo lên nhanh hơn.`
}

function buildGrammarRemark(progress: GrammarPracticeSummaryResponse | null) {
  const sessions = progress?.overview.totalSessions ?? 0
  const accuracy = progress?.overview.averageAccuracy ?? 0
  const streak = progress?.overview.currentStudyStreakDays ?? 0

  if (sessions === 0) {
    return 'Chưa có phiên grammar nào được lưu, nên phần này sẽ tự động cập nhật khi bạn hoàn thành một bài ôn tập.'
  }

  if (accuracy >= 80) {
    return `Grammar của bạn đang ổn với độ chính xác trung bình ${accuracy}%. Chuỗi hiện tại là ${streak} ngày và nên duy trì.`
  }

  if (accuracy >= 50) {
    return `Bạn đã làm ${sessions} phiên grammar. Hãy tập trung thêm vào các thì còn yếu để tăng độ chính xác.`
  }

  return `Grammar cần thêm nhịp luyện đều. Dữ liệu hiện có cho thấy mức chính xác còn thấp, nên ưu tiên luyện ngắn nhưng thường xuyên.`
}

export default function AnalyticsDashboard() {
  const [learning, setLearning] = useState<LearningProgressResponse | null>(null)
  const [grammar, setGrammar] = useState<GrammarPracticeSummaryResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setIsLoading(true)
      try {
        const [learningProgress, grammarProgress] = await Promise.allSettled([
          learningApi.getProgress(),
          grammarApi.getPracticeSummary(),
        ])

        if (learningProgress.status === 'fulfilled') {
          setLearning(learningProgress.value)
        }

        if (grammarProgress.status === 'fulfilled') {
          setGrammar(grammarProgress.value)
        }
      } catch {
        // Keep the dashboard usable even if one downstream service is slow.
      } finally {
        setIsLoading(false)
      }
    }

    void load()
  }, [])

  const topGrammarTense = useMemo(() => {
    return grammar?.tenseProgress?.[0] ?? null
  }, [grammar])

  const topLearningFocus = useMemo(() => {
    return learning?.focusWords?.[0] ?? null
  }, [learning])

  return (
    <div className="space-y-6">
      {isLoading && (
        <div className="flex items-center gap-3 rounded-[24px] border border-[var(--voc-border)] bg-[var(--voc-panel)] px-5 py-4 text-sm text-[var(--voc-text-soft)]">
          <Loader2 className="animate-spin" size={16} />
          Đang tổng hợp dữ liệu học tập...
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionPanel
          icon={<BookOpen size={14} />}
          title="Learning / Session"
          subtitle="Khu vực này tổng hợp các phiên ôn tập từ vựng, mức thành thạo và nhịp học gần đây."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <StatCard
              label="Phiên học"
              value={String(learning?.overview.totalSessions ?? 0)}
              hint="Tổng số session từ vựng đã bắt đầu."
            />
            <StatCard
              label="Từ đã ôn"
              value={String(learning?.overview.totalReviews ?? 0)}
              hint="Tổng số lượt trả lời trong learning."
            />
            <StatCard
              label="Thành thạo"
              value={`${learning?.overview.averageMasteryScore ?? 0}%`}
              hint="Điểm thành thạo trung bình trên toàn bộ kho từ."
            />
            <StatCard
              label="Chuỗi tốt nhất"
              value={String(learning?.overview.bestAnswerStreak ?? 0)}
              hint="Số câu đúng liên tiếp cao nhất."
            />
          </div>

          <div className="mt-5 rounded-[24px] bg-[var(--voc-panel-muted)] p-5">
            <div className="flex items-center gap-2 text-[var(--voc-accent)]">
              <ShieldCheck size={16} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Nhận xét</p>
            </div>
            <p className="mt-3 text-sm leading-7 text-[var(--voc-text-soft)]">
              {buildLearningRemark(learning)}
            </p>
          </div>

          <div className="mt-5 rounded-[24px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] p-5">
            <div className="flex items-center gap-2 text-[var(--voc-accent)]">
              <Sparkles size={16} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Điểm cần chú ý</p>
            </div>
            <p className="mt-3 text-sm leading-7 text-[var(--voc-text-soft)]">
              {topLearningFocus
                ? `Từ nên ưu tiên tiếp theo: ${topLearningFocus.word} - ${topLearningFocus.meaning}.`
                : 'Khi bạn làm thêm session, hệ thống sẽ tự chọn các từ đang yếu để gợi ý.'}
            </p>
          </div>
        </SectionPanel>

        <SectionPanel
          icon={<GraduationCap size={14} />}
          title="Grammar / Practice"
          subtitle="Khu vực này tổng hợp các phiên grammar đã lưu trong database, không còn phụ thuộc vào localStorage."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <StatCard
              label="Phiên grammar"
              value={String(grammar?.overview.totalSessions ?? 0)}
              hint="Tổng số bài grammar đã hoàn thành."
            />
            <StatCard
              label="Tổng câu"
              value={String(grammar?.overview.totalQuestions ?? 0)}
              hint="Tất cả câu hỏi grammar đã làm."
            />
            <StatCard
              label="Độ chính xác"
              value={`${grammar?.overview.averageAccuracy ?? 0}%`}
              hint="Tỉ lệ đúng trung bình trên toàn bộ grammar."
            />
            <StatCard
              label="Chuỗi hiện tại"
              value={String(grammar?.overview.currentStudyStreakDays ?? 0)}
              hint="Số ngày liên tiếp có phiên grammar."
            />
          </div>

          <div className="mt-5 rounded-[24px] bg-[var(--voc-panel-muted)] p-5">
            <div className="flex items-center gap-2 text-[var(--voc-accent)]">
              <CheckCircle2 size={16} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Nhận xét</p>
            </div>
            <p className="mt-3 text-sm leading-7 text-[var(--voc-text-soft)]">
              {buildGrammarRemark(grammar)}
            </p>
          </div>

          <div className="mt-5 rounded-[24px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] p-5">
            <div className="flex items-center gap-2 text-[var(--voc-accent)]">
              <Flame size={16} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em]">Thì mạnh nhất</p>
            </div>
            <p className="mt-3 text-sm leading-7 text-[var(--voc-text-soft)]">
              {topGrammarTense
                ? `${topGrammarTense.tenseName} đang có độ chính xác trung bình ${topGrammarTense.averageAccuracy}%.`
                : 'Chưa đủ dữ liệu grammar để xếp hạng thì mạnh nhất.'}
            </p>
          </div>
        </SectionPanel>
      </div>
    </div>
  )
}
