import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Lightbulb,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import axiosInstance from '../../api/axiosInstance'
import MainLayout from '../../layouts/MainLayout'
import { useAuth } from '../../hooks/useAuth'
import GrammarReviewPractice from './components/GrammarReviewPractice'

type TabType = 'theory' | 'practice'
type QuestionFormType = 'affirmative' | 'negative' | 'interrogative'

interface Tense {
  id: string
  name: string
  desc: string
  group: string
}

interface TenseGroup {
  id: string
  label: string
  tenseIds: string[]
}

interface QuestionData {
  question: string
  hint: string
  explanation: string
  acceptedAnswers: string[]
  tense: string
  difficulty: number
}

interface BatchResponse {
  questions: QuestionData[]
  tense: string
  count: number
}

interface CheckResponse {
  isCorrect: boolean
  matchedAnswer?: string | null
  expectedAnswer: string
  normalizedUserAnswer: string
  feedback: string
  confidence?: number
  source?: 'local' | 'llm'
}

interface AnswerRecord {
  question: QuestionData
  userAnswer: string
  result: CheckResponse
}

interface SavedResult {
  id: string
  date: string
  tenseName: string
  total: number
  correct: number
  answers: AnswerRecord[]
}

const QUESTION_TYPE_LABELS: Record<QuestionFormType, string> = {
  affirmative: 'Khẳng định',
  negative: 'Phủ định',
  interrogative: 'Câu hỏi',
}

const TENSE_THEORY: Record<string, {
  formula: string
  usage: string
  signals: string
  beginnerNote: string
  ieltsNote: string
}> = {
  'present-simple': {
    formula: 'S + V(s/es)\nS + don\'t/doesn\'t + V\nDo/Does + S + V?',
    usage: 'Thói quen, sự thật hiển nhiên, lịch trình cố định.',
    signals: 'always, usually, every day, often, sometimes, never',
    beginnerNote: 'Nhớ thêm -s/-es với chủ ngữ ngôi thứ 3 số ít (he/she/it).',
    ieltsNote: 'Dùng trong Writing Task 1 để mô tả biểu đồ, process. Trong Speaking Part 1 cho thói quen hằng ngày.',
  },
  'present-continuous': {
    formula: 'S + am/is/are + V-ing\nS + am/is/are + not + V-ing\nAm/Is/Are + S + V-ing?',
    usage: 'Đang xảy ra tại thời điểm nói, kế hoạch tương lai gần, phàn nàn với "always".',
    signals: 'now, right now, at the moment, today, this week, Look!, Listen!',
    beginnerNote: 'Không dùng với stative verbs (know, believe, love, hate, want).',
    ieltsNote: 'Writing Task 1 mô tả xu hướng thay đổi (is increasing). Speaking Part 2 tả hành động đang diễn ra.',
  },
  'present-perfect': {
    formula: 'S + have/has + V3/ed\nS + have/has + not + V3/ed\nHave/Has + S + V3/ed?',
    usage: 'Kinh nghiệm, hành động vừa xảy ra, kết quả ở hiện tại, từ quá khứ đến nay.',
    signals: 'ever, never, already, yet, just, since, for, recently, so far',
    beginnerNote: 'Phân biệt với Past Simple: không có thời gian cụ thể → Present Perfect.',
    ieltsNote: 'Speaking Part 1 nói về kinh nghiệm (Have you ever...?). Writing Task 2 mở bài giới thiệu vấn đề.',
  },
  'present-perfect-continuous': {
    formula: 'S + have/has + been + V-ing\nS + have/has + not + been + V-ing\nHave/Has + S + been + V-ing?',
    usage: 'Hành động bắt đầu trong quá khứ, kéo dài đến hiện tại và vẫn tiếp diễn hoặc vừa kết thúc để lại dấu hiệu.',
    signals: 'for, since, all day, lately, recently, how long',
    beginnerNote: 'Nhấn mạnh quá trình/độ dài của hành động, không phải kết quả.',
    ieltsNote: 'Writing Task 2 giải thích nguyên nhân kéo dài. Speaking Part 2 tả hoạt động đang diễn ra gần đây.',
  },
  'past-simple': {
    formula: 'S + V2/ed\nS + didn\'t + V\nDid + S + V?',
    usage: 'Hành động đã kết thúc trong quá khứ, thói quen trong quá khứ.',
    signals: 'yesterday, ago, last week, in 2020, when I was...',
    beginnerNote: 'Học thuộc động từ bất quy tắc (V2).',
    ieltsNote: 'Speaking Part 2 kể chuyện quá khứ. Writing Task 1 mô tả số liệu quá khứ.',
  },
  'past-continuous': {
    formula: 'S + was/were + V-ing\nS + was/were + not + V-ing\nWas/Were + S + V-ing?',
    usage: 'Hành động đang xảy ra tại thời điểm trong quá khứ, hành động nền bị ngắt quãng.',
    signals: 'at 8pm yesterday, while, when, at that time',
    beginnerNote: 'Thường kết hợp với Past Simple: "When I called, she was sleeping."',
    ieltsNote: 'Writing Task 1 tả bối cảnh trong biểu đồ. Speaking Part 2 kể câu chuyện chi tiết.',
  },
  'past-perfect': {
    formula: 'S + had + V3/ed\nS + had + not + V3/ed\nHad + S + V3/ed?',
    usage: 'Hành động xảy ra trước một hành động khác trong quá khứ.',
    signals: 'after, before, by the time, already, until then, never...before',
    beginnerNote: 'Dùng để chỉ thứ tự: hành động nào xảy ra trước trong quá khứ.',
    ieltsNote: 'Writing Task 2 câu điều kiện loại 3 (If I had known). Speaking Part 2 kể chuyện phức tạp.',
  },
  'past-perfect-continuous': {
    formula: 'S + had + been + V-ing\nS + had + not + been + V-ing\nHad + S + been + V-ing?',
    usage: 'Hành động kéo dài trước một thời điểm/hành động khác trong quá khứ.',
    signals: 'for, since, before, by the time, how long',
    beginnerNote: 'Nhấn mạnh độ dài của hành động xảy ra trước.',
    ieltsNote: 'Reading: thường gặp trong câu phức. Writing Task 2 mô tả nguyên nhân dài hạn.',
  },
  'future-simple': {
    formula: 'S + will + V\nS + won\'t + V\nWill + S + V?',
    usage: 'Quyết định tại thời điểm nói, dự đoán không có căn cứ, lời hứa.',
    signals: 'tomorrow, next week, soon, in the future, I think, probably',
    beginnerNote: "'Will' không thay đổi theo chủ ngữ.",
    ieltsNote: 'Speaking Part 3 dự đoán tương lai. Writing Task 2 đề xuất giải pháp.',
  },
  'going-to': {
    formula: 'S + am/is/are + going to + V\nS + am/is/are + not + going to + V\nAm/Is/Are + S + going to + V?',
    usage: 'Kế hoạch từ trước, dự đoán có bằng chứng.',
    signals: 'tonight, tomorrow, next year, I\'ve decided, look at the clouds',
    beginnerNote: 'Phân biệt: "will" = quyết định ngay, "going to" = đã lên kế hoạch.',
    ieltsNote: 'Speaking Part 1: kế hoạch tương lai gần. Writing Task 2 đề xuất hành động.',
  },
  'future-continuous': {
    formula: 'S + will + be + V-ing\nS + won\'t + be + V-ing\nWill + S + be + V-ing?',
    usage: 'Hành động sẽ đang xảy ra tại thời điểm trong tương lai.',
    signals: 'at 10am tomorrow, this time next week, in 2030',
    beginnerNote: 'Thường dùng để hỏi lịch trình tương lai một cách lịch sự.',
    ieltsNote: 'Speaking Part 3 mô tả dự đoán sống động. Writing Task 2 xu hướng tương lai.',
  },
  'future-perfect': {
    formula: 'S + will + have + V3/ed\nS + won\'t + have + V3/ed\nWill + S + have + V3/ed?',
    usage: 'Hành động sẽ hoàn thành trước thời điểm trong tương lai.',
    signals: 'by 2030, by the time, by then, in 5 years',
    beginnerNote: 'Nhấn mạnh sự hoàn thành, không phải quá trình.',
    ieltsNote: 'Writing Task 2 dự báo trạng thái tương lai. Reading: phổ biến trong đoạn văn học thuật.',
  },
  'future-perfect-continuous': {
    formula: 'S + will + have + been + V-ing\nS + won\'t + have + been + V-ing\nWill + S + have + been + V-ing?',
    usage: 'Hành động kéo dài đến một thời điểm trong tương lai.',
    signals: 'by... for..., by then, for 5 years by 2030',
    beginnerNote: 'Nhấn mạnh độ dài của hành động kéo dài đến tương lai.',
    ieltsNote: 'Writing Task 2 dự đoán xu hướng dài hạn. Thường gặp trong bài báo học thuật.',
  },
}

function normalizeText(value: string) {
  return value.trim().toLowerCase().replace(/[.,!?;:"'()[\]{}]/g, '').replace(/\s+/g, ' ')
}

function formatFormula(f: string) {
  return f.split('\n').map((line, i) => <p key={i} className="text-sm leading-7">{line}</p>)
}

const QUESTION_COUNT_MIN = 10
const QUESTION_COUNT_MAX = 50

export default function GrammarPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] = useState<TabType>('theory')
  const [tenses, setTenses] = useState<Tense[]>([])
  const [groups, setGroups] = useState<TenseGroup[]>([])
  const [selectedTense, setSelectedTense] = useState<string | null>(null)
  const [questionCount, setQuestionCount] = useState(10)
  const [practiceMode, setPracticeMode] = useState<'practice' | 'test'>('practice')

  const [batch, setBatch] = useState<QuestionData[] | null>(null)
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [answers, setAnswers] = useState<AnswerRecord[]>([])
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [currentFeedback, setCurrentFeedback] = useState<CheckResponse | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [phase, setPhase] = useState<'setup' | 'answering' | 'results'>('setup')

  const [savedResults, setSavedResults] = useState<SavedResult[]>(() => {
    try { return JSON.parse(localStorage.getItem('grammar_results') ?? '[]') } catch { return [] }
  })
  const [showPastResults, setShowPastResults] = useState(false)
  const [pastResultDetail, setPastResultDetail] = useState<SavedResult | null>(null)

  useEffect(() => {
    if (!isAuthenticated) navigate('/auth', { replace: true })
  }, [isAuthenticated, navigate])

  useEffect(() => {
    axiosInstance.get('/api/grammar/tenses').then((res) => {
      setTenses(res.data.tenses ?? [])
      setGroups(res.data.groups ?? [])
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (phase === 'answering') inputRef.current?.focus()
  }, [currentQuestionIdx, phase])

  const activeTenseInfo = useMemo(() => tenses.find((t) => t.id === selectedTense), [tenses, selectedTense])

  const theory = selectedTense ? TENSE_THEORY[selectedTense] : null

  const currentQuestion = batch?.[currentQuestionIdx]

  const generateBatch = useCallback(async () => {
    if (!selectedTense) return
    setIsGenerating(true)
    setPhase('setup')
    setBatch(null)
    setAnswers([])
    setCurrentFeedback(null)
    setCurrentAnswer('')

    try {
      const res = await axiosInstance.post<BatchResponse>('/api/grammar/generate-batch', {
        tense: selectedTense,
        count: questionCount,
      }, { timeout: 600000 })
      setBatch(res.data.questions)
      setCurrentQuestionIdx(0)
      setPhase('answering')
    } catch {
      setBatch([])
      setPhase('results')
    } finally {
      setIsGenerating(false)
    }
  }, [selectedTense, questionCount])

  const checkAnswer = useCallback(async () => {
    if (!currentQuestion || !currentAnswer.trim() || isChecking) return
    setIsChecking(true)
    setCurrentFeedback(null)

    const q = currentQuestion
    try {
      const res = await axiosInstance.post<CheckResponse>('/api/grammar/check', {
        question: q.question,
        tense: q.tense,
        hint: q.hint,
        explanation: q.explanation,
        acceptedAnswers: q.acceptedAnswers,
        userAnswer: currentAnswer.trim(),
      })
      setCurrentFeedback(res.data)
      setAnswers((prev) => [...prev, { question: q, userAnswer: currentAnswer.trim(), result: res.data }])
    } catch {
      const norm = normalizeText(currentAnswer)
      const match = q.acceptedAnswers.some((a) => normalizeText(a) === norm)
      const fb: CheckResponse = {
        isCorrect: match,
        matchedAnswer: match ? currentAnswer.trim() : null,
        expectedAnswer: q.acceptedAnswers.join(' / '),
        normalizedUserAnswer: norm,
        feedback: match ? 'Đúng rồi!' : 'Chưa chính xác. Kiểm tra lại công thức thì này.',
        source: 'local',
      }
      setCurrentFeedback(fb)
      setAnswers((prev) => [...prev, { question: q, userAnswer: currentAnswer.trim(), result: fb }])
    } finally {
      setIsChecking(false)
    }
  }, [currentQuestion, currentAnswer, isChecking])

  const nextQuestionInBatch = useCallback(() => {
    if (!batch) return
    if (currentQuestionIdx + 1 >= batch.length) {
      // Save results
      const correct = answers.filter((a) => a.result.isCorrect).length
      const result: SavedResult = {
        id: Date.now().toString(36),
        date: new Date().toLocaleString('vi-VN'),
        tenseName: activeTenseInfo?.name ?? selectedTense ?? '',
        total: batch.length,
        correct,
        answers: [...answers],
      }
      const saved = JSON.parse(localStorage.getItem('grammar_results') ?? '[]')
      saved.unshift(result)
      localStorage.setItem('grammar_results', JSON.stringify(saved.slice(0, 50)))
      setSavedResults(saved)
      setPhase('results')
      return
    }
    setCurrentQuestionIdx((i) => i + 1)
    setCurrentAnswer('')
    setCurrentFeedback(null)
    setShowHint(false)
    setPhase('answering')
  }, [batch, currentQuestionIdx, answers, activeTenseInfo, selectedTense])

  const resetPractice = () => {
    setBatch(null)
    setCurrentQuestionIdx(0)
    setAnswers([])
    setCurrentAnswer('')
    setCurrentFeedback(null)
    setShowHint(false)
    setPhase('setup')
  }

  const theoryTenseList = useMemo(() => {
    const groupMap = new Map(groups.map((g) => [g.id, g]))
    return ['basic', 'past', 'future'].map((gid) => ({
      group: groupMap.get(gid),
      items: (groupMap.get(gid)?.tenseIds ?? []).map((id) => tenses.find((t) => t.id === id)).filter(Boolean) as Tense[],
    }))
  }, [groups, tenses])

  const correctCount = useMemo(() => answers.filter((a) => a.result.isCorrect).length, [answers])

  void [
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    ChevronRight,
    Lightbulb,
    RefreshCw,
    Sparkles,
    XCircle,
    QUESTION_TYPE_LABELS,
    QUESTION_COUNT_MIN,
    QUESTION_COUNT_MAX,
    setQuestionCount,
    isGenerating,
    currentFeedback,
    showHint,
    savedResults,
    showPastResults,
    setShowPastResults,
    pastResultDetail,
    setPastResultDetail,
    generateBatch,
    checkAnswer,
    nextQuestionInBatch,
    correctCount,
  ]

  return (
    <MainLayout
      eyebrow="Ngữ pháp"
      title={activeTab === 'theory' ? 'Lý thuyết thì tiếng Anh' : 'Ôn tập ngữ pháp với AI'}
      description={
        activeTab === 'theory'
          ? 'Tổng hợp công thức, cách dùng và lưu ý cho từng thì'
          : practiceMode === 'practice'
            ? 'Luyện tập với câu hỏi do AI tạo riêng cho bạn'
            : 'Làm bài kiểm tra tổng hợp từ tất cả các thì'
      }
      actionSlot={
        <button
          type="button"
          onClick={() => { setActiveTab(activeTab === 'theory' ? 'practice' : 'theory'); resetPractice() }}
          className="inline-flex items-center gap-2 rounded-2xl border border-[var(--voc-border)] bg-[var(--voc-panel)] px-4 py-3 text-sm font-semibold text-[var(--voc-text)] shadow-[0_10px_24px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5"
        >
          {activeTab === 'theory' ? <Edit3 size={15} /> : <BookOpen size={15} />}
          {activeTab === 'theory' ? 'Luyện tập' : 'Lý thuyết'}
        </button>
      }
    >
      {/* Tab navigation */}
      <div className="flex gap-2 rounded-[20px] bg-[var(--voc-panel-muted)] p-1.5">
        <button type="button" onClick={() => { setActiveTab('theory'); resetPractice() }}
          className={`flex-1 rounded-2xl px-5 py-3 text-sm font-bold transition-all ${
            activeTab === 'theory'
              ? 'bg-white text-[var(--voc-accent)] shadow-md'
              : 'text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]'
          }`}
        >
          <BookOpen size={16} className="inline-block align-text-bottom mr-1.5" />
          Lý thuyết
        </button>
        <button type="button" onClick={() => setActiveTab('practice')}
          className={`flex-1 rounded-2xl px-5 py-3 text-sm font-bold transition-all ${
            activeTab === 'practice'
              ? 'bg-white text-[var(--voc-accent)] shadow-md'
              : 'text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]'
          }`}
        >
          <Edit3 size={16} className="inline-block align-text-bottom mr-1.5" />
          Ôn tập
        </button>
      </div>

      {/* Theory tab */}
      {activeTab === 'theory' && (
        <section className="space-y-6">
          {!selectedTense && (
            <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Chọn thì để xem lý thuyết
              </p>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {theoryTenseList.map(({ group, items }) =>
                  group ? (
                    <div key={group.id}>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--voc-text-soft)]">{group.label}</p>
                      <div className="space-y-2">
                        {items.map((t) => (
                          <button key={t.id} type="button" onClick={() => setSelectedTense(t.id)}
                            className="w-full rounded-[20px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-4 py-4 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--voc-accent)]/30 hover:shadow-lg"
                          >
                            <p className="text-sm font-bold text-[var(--voc-text)]">{t.name}</p>
                            <p className="mt-1 text-sm text-[var(--voc-text-soft)]">{t.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          )}

          {selectedTense && theory && (
            <>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setSelectedTense(null)}
                  className="inline-flex items-center gap-1 rounded-2xl border border-[var(--voc-border)] bg-[var(--voc-panel)] px-4 py-2 text-sm font-semibold text-[var(--voc-text)] transition-all hover:-translate-y-0.5"
                >
                  <ChevronLeft size={14} /> Danh sách thì
                </button>
                <p className="text-lg font-bold text-[var(--voc-text)]">{activeTenseInfo?.name}</p>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
                  <div className="flex items-center gap-2 text-[var(--voc-accent)]">
                    <FileText size={16} />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em]">Công thức</p>
                  </div>
                  <div className="mt-4 rounded-[20px] bg-[var(--voc-panel-muted)] p-4 font-mono text-sm">
                    {formatFormula(theory.formula)}
                  </div>
                </div>

                <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
                  <div className="flex items-center gap-2 text-[var(--voc-accent)]">
                    <BookOpen size={16} />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em]">Cách dùng</p>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-[var(--voc-text)]">{theory.usage}</p>
                  <div className="mt-4 flex items-center gap-2 text-[var(--voc-accent)]">
                    <Clock size={16} />
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em]">Dấu hiệu nhận biết</p>
                  </div>
                  <p className="mt-2 text-sm leading-7 text-[var(--voc-text)]">{theory.signals}</p>
                </div>

                <div className="rounded-[28px] border border-green-200 bg-green-50/60 p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-green-700">
                    🌱 Lưu ý cho người mới học
                  </p>
                  <p className="mt-4 text-sm leading-7 text-green-800">{theory.beginnerNote}</p>
                </div>

                <div className="rounded-[28px] border border-blue-200 bg-blue-50/60 p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-700">
                    🎯 Lưu ý cho IELTS
                  </p>
                  <p className="mt-4 text-sm leading-7 text-blue-800">{theory.ieltsNote}</p>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* Practice tab */}
      {activeTab === 'practice' && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-[20px] bg-[var(--voc-panel-muted)] p-2">
            <button
              type="button"
              onClick={() => setPracticeMode('practice')}
              className={`rounded-2xl px-4 py-3 text-sm font-bold transition-all ${
                practiceMode === 'practice'
                  ? 'bg-white text-[var(--voc-accent)] shadow-md'
                  : 'text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]'
              }`}
            >
              Ôn tập
            </button>
            <button
              type="button"
              onClick={() => setPracticeMode('test')}
              className={`rounded-2xl px-4 py-3 text-sm font-bold transition-all ${
                practiceMode === 'test'
                  ? 'bg-white text-[var(--voc-accent)] shadow-md'
                  : 'text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]'
              }`}
            >
              Làm bài kiểm tra
            </button>
          </div>
          <GrammarReviewPractice tenses={tenses} groups={groups} mode={practiceMode} />
        </section>
      )}
    </MainLayout>
  )
}
