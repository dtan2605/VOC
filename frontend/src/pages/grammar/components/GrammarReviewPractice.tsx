import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Clock, RefreshCw, Sparkles, XCircle } from 'lucide-react'
import axiosInstance from '../../../api/axiosInstance'
import { grammarApi } from '../../../api/grammarApi'

type Tense = {
  id: string
  name: string
  desc: string
  group: string
}

type TenseGroup = {
  id: string
  label: string
  tenseIds: string[]
}

type ReviewQuestion = {
  id: string
  question: string
  hint: string
  explanation: string
  choices: string[]
  answerIndex: number
  answer: string
  tense: string
  focusType: string
  sourceSentence: string
  baseVerb: string
  questionType: string
  isSynthetic: boolean
  qualityScore: number
}

type CheckResponse = {
  isCorrect: boolean
  matchedAnswer: string | null
  expectedAnswer: string
  normalizedUserAnswer: string
  feedback: string
  confidence: number
  source: string
}

type ReviewBatchResponse = {
  questions: ReviewQuestion[]
  tense: string
  count: number
}

type AnswerRecord = {
  question: ReviewQuestion
  selectedIndex: number
  selectedAnswer: string
  isCorrect: boolean
}

type SavedResult = {
  id: string
  date: string
  tenseName: string
  total: number
  correct: number
  answers: AnswerRecord[]
}

const QUESTION_COUNT_MIN = 10
const QUESTION_COUNT_MAX = 50

function hashString(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createSeededRandom(seed: string) {
  let state = hashString(seed) || 1
  return () => {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleChoices(choices: string[], seed: string) {
  const nextChoices = [...choices]
  const random = createSeededRandom(seed)
  for (let i = nextChoices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[nextChoices[i], nextChoices[j]] = [nextChoices[j], nextChoices[i]]
  }
  return nextChoices
}

function getAccuracy(correct: number, total: number) {
  if (total <= 0) {
    return 0
  }

  return Math.round((correct / total) * 100)
}

function getResultTone(correct: number, total: number) {
  const ratio = total <= 0 ? 0 : correct / total
  if (ratio >= 0.8) {
    return 'Tuyệt vời'
  }
  if (ratio >= 0.6) {
    return 'Khá tốt'
  }
  return 'Cần cải thiện'
}

export default function GrammarReviewPractice({
  tenses,
  groups,
  mode = 'practice',
}: {
  tenses: Tense[]
  groups: TenseGroup[]
  mode?: 'practice' | 'test'
}) {
  const isTestMode = mode === 'test'
  const [selectedTense, setSelectedTense] = useState<string | null>(null)
  const [questionCount, setQuestionCount] = useState(10)
  const [batch, setBatch] = useState<ReviewQuestion[] | null>(null)
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0)
  const [phase, setPhase] = useState<'setup' | 'answering' | 'results'>('setup')
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState<number | null>(null)
  const [typedAnswer, setTypedAnswer] = useState('')
  const [isCheckingAnswer, setIsCheckingAnswer] = useState(false)
  const [currentIsCorrect, setCurrentIsCorrect] = useState<boolean | null>(null)
  const [answers, setAnswers] = useState<AnswerRecord[]>([])
  const [showPastResults, setShowPastResults] = useState(false)
  const [pastResultDetail, setPastResultDetail] = useState<SavedResult | null>(null)
  const answerInputRef = useRef<HTMLInputElement | null>(null)
  const sessionStartedAtRef = useRef<number>(Date.now())
  const [savedResults, setSavedResults] = useState<SavedResult[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('grammar_results') ?? '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    setSavedResults(() => {
      try {
        return JSON.parse(localStorage.getItem('grammar_results') ?? '[]')
      } catch {
        return []
      }
    })
  }, [])

  const activeTenseInfo = useMemo(
    () => tenses.find((t) => t.id === selectedTense) ?? null,
    [selectedTense, tenses],
  )

  const groupedTenses = useMemo(() => {
    const groupMap = new Map(groups.map((g) => [g.id, g]))
    return ['basic', 'past', 'future'].map((gid) => ({
      group: groupMap.get(gid) ?? null,
      items: (groupMap.get(gid)?.tenseIds ?? []).map((id) => tenses.find((t) => t.id === id)).filter(Boolean) as Tense[],
    }))
  }, [groups, tenses])

  const currentQuestion = batch?.[currentQuestionIdx] ?? null
  const correctCount = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers])
  const displayedChoices = useMemo(() => {
    if (!currentQuestion || currentQuestion.questionType === 'fill_in_blank') {
      return []
    }

    return shuffleChoices(currentQuestion.choices, `${currentQuestion.id}:${currentQuestion.answer}`)
  }, [currentQuestion])

  useEffect(() => {
    if (phase !== 'answering' || currentQuestion?.questionType !== 'fill_in_blank') {
      return
    }

    const timer = window.setTimeout(() => {
      answerInputRef.current?.focus()
      answerInputRef.current?.select()
    }, 0)

    return () => window.clearTimeout(timer)
  }, [phase, currentQuestion?.questionType, currentQuestionIdx, selectedChoiceIndex])

  const resetPractice = () => {
    setBatch(null)
    setCurrentQuestionIdx(0)
    setSelectedChoiceIndex(null)
    setTypedAnswer('')
    setIsCheckingAnswer(false)
    setCurrentIsCorrect(null)
    setAnswers([])
    setPhase('setup')
  }

  const generateBatch = async () => {
    if (!selectedTense && !isTestMode) return

    setIsGenerating(true)
    sessionStartedAtRef.current = Date.now()
    setBatch(null)
    setCurrentQuestionIdx(0)
    setSelectedChoiceIndex(null)
    setTypedAnswer('')
    setIsCheckingAnswer(false)
    setCurrentIsCorrect(null)
    setAnswers([])
    setPhase('setup')

    try {
      const res = await axiosInstance.post<ReviewBatchResponse>('/api/grammar/generate-batch', {
        tense: isTestMode ? 'all' : selectedTense,
        count: questionCount,
      }, { timeout: 600000 })

      setBatch(res.data.questions ?? [])
      setPhase('answering')
    } catch {
      setBatch([])
      setPhase('results')
    } finally {
      setIsGenerating(false)
    }
  }

  const saveResult = (questionList: ReviewQuestion[], answerList: AnswerRecord[]) => {
    const correct = answerList.filter((a) => a.isCorrect).length
    const durationSeconds = Math.max(1, Math.round((Date.now() - sessionStartedAtRef.current) / 1000))
    const result: SavedResult = {
      id: Date.now().toString(36),
      date: new Date().toLocaleString('vi-VN'),
      tenseName: isTestMode ? 'Tổng hợp tất cả thì' : activeTenseInfo?.name ?? selectedTense ?? '',
      total: questionList.length,
      correct,
      answers: [...answerList],
    }

    const saved = JSON.parse(localStorage.getItem('grammar_results') ?? '[]')
    saved.unshift(result)
    localStorage.setItem('grammar_results', JSON.stringify(saved.slice(0, 50)))
    setSavedResults(saved.slice(0, 50))

    void grammarApi.savePracticeSession({
      tenseId: isTestMode ? 'all' : selectedTense ?? questionList[0]?.tense ?? '',
      tenseName: isTestMode ? 'Tổng hợp tất cả thì' : activeTenseInfo?.name ?? selectedTense ?? '',
      totalQuestions: questionList.length,
      correctAnswers: correct,
      durationSeconds,
      questionTypeCounts: answerList.reduce((acc, entry) => {
        const key = entry.question.questionType || 'multiple_choice'
        acc[key] = (acc[key] ?? 0) + 1
        return acc
      }, {} as Record<string, number>),
    }).catch(() => {})

    return result
  }

  const submitAnswer = async (selectedAnswer: string, selectedIndex: number) => {
    if (!currentQuestion || selectedChoiceIndex !== null || isCheckingAnswer) return

    setIsCheckingAnswer(true)
    try {
      const res = await axiosInstance.post<CheckResponse>('/api/grammar/check', {
        userAnswer: selectedAnswer,
        acceptedAnswers: [currentQuestion.answer],
      })

      setSelectedChoiceIndex(selectedIndex)
      setCurrentIsCorrect(res.data.isCorrect)
      setAnswers((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIndex,
          selectedAnswer,
          isCorrect: res.data.isCorrect,
        },
      ])
    } finally {
      setIsCheckingAnswer(false)
    }
  }

  const nextQuestion = () => {
    if (!batch) return

    if (currentQuestionIdx + 1 >= batch.length) {
      saveResult(batch, answers)
      setPhase('results')
      return
    }

    setCurrentQuestionIdx((idx) => idx + 1)
    setSelectedChoiceIndex(null)
    setTypedAnswer('')
    setCurrentIsCorrect(null)
  }

  const restartPractice = () => {
    resetPractice()
    if (!isTestMode) {
      setSelectedTense(null)
    }
  }

  const progress = batch && batch.length > 0 ? ((currentQuestionIdx + (selectedChoiceIndex !== null ? 1 : 0)) / batch.length) * 100 : 0
  const isFillBlank = currentQuestion?.questionType === 'fill_in_blank'

  return (
    <section className="space-y-6">
      {phase === 'setup' && (
        <>
          {!isTestMode && (
            <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Chọn thì để luyện tập
              </p>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {groupedTenses.map(({ group, items }) =>
                  group ? (
                    <div key={group.id}>
                      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--voc-text-soft)]">
                        {group.label}
                      </p>
                      <div className="space-y-2">
                        {items.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTense(t.id)}
                            className={`w-full rounded-[20px] border px-4 py-4 text-left transition-all ${
                              selectedTense === t.id
                                ? 'border-[var(--voc-accent)] bg-[var(--voc-accent)]/8 shadow-lg'
                                : 'border-[var(--voc-border)] bg-[var(--voc-panel-muted)] hover:-translate-y-0.5 hover:border-[var(--voc-accent)]/30 hover:shadow-lg'
                            }`}
                          >
                            <p className={`text-sm font-bold ${selectedTense === t.id ? 'text-[var(--voc-accent)]' : 'text-[var(--voc-text)]'}`}>
                              {t.name}
                            </p>
                            <p className="mt-1 text-sm text-[var(--voc-text-soft)]">{t.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          )}

          {isTestMode && (
            <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Làm bài kiểm tra
              </p>
              <p className="mt-4 text-sm leading-7 text-[var(--voc-text-soft)]">
                Hệ thống sẽ trộn ngẫu nhiên câu hỏi từ tất cả các thì. Số lượng câu vẫn lấy theo thanh kéo bên dưới.
              </p>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-5 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Số câu hỏi
              </p>
              <div className="mt-4 space-y-4">
                <input
                  type="range"
                  min={QUESTION_COUNT_MIN}
                  max={QUESTION_COUNT_MAX}
                  step={1}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--voc-panel-muted)] accent-[var(--voc-accent)]"
                />
                <div className="flex items-center justify-between text-sm text-[var(--voc-text-soft)]">
                  <span>{QUESTION_COUNT_MIN}</span>
                  <span className="text-lg font-black text-[var(--voc-accent)]">{questionCount}</span>
                  <span>{QUESTION_COUNT_MAX}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-5 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Ghi chú
              </p>
              <div className="mt-4 rounded-[20px] bg-[var(--voc-panel-muted)] p-4 text-sm leading-7 text-[var(--voc-text-soft)]">
                Hệ thống sẽ lấy câu hỏi trực tiếp từ <code>data/grammar_tense_questions_jsonl</code>, ưu tiên câu chất lượng cao và hạn chế câu synthetic ở các thì hiếm.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-[20px] bg-[var(--voc-panel-muted)] p-4">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-[var(--voc-accent)]" />
              <span className="text-sm font-semibold text-[var(--voc-text)]">Làm bài theo thì</span>
            </div>
            <div className="text-sm text-[var(--voc-text-soft)]">
              Chỉ chọn một thì, kéo số lượng câu hỏi từ 10 đến 50, rồi bắt đầu làm bài ngay.
            </div>
          </div>

          <div className="flex gap-4">
              <button
                type="button"
                onClick={generateBatch}
                disabled={(!selectedTense && !isTestMode) || isGenerating}
                className="inline-flex items-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-6 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isGenerating ? (
                  <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Đang lấy đề...</>
                ) : (
                  <><Sparkles size={16} /> {isTestMode ? 'Bắt đầu kiểm tra' : 'Bắt đầu ôn tập'}</>
                )}
              </button>
            {savedResults.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPastResults(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--voc-border)] bg-[var(--voc-panel)] px-4 py-3 text-sm font-semibold text-[var(--voc-text)]"
              >
                <Clock size={15} /> Lịch sử làm bài
              </button>
            )}
          </div>
        </>
      )}

      {phase === 'answering' && currentQuestion && (
        <>
          <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-5 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                {(isTestMode ? 'Kiểm tra tổng hợp' : activeTenseInfo?.name)} - Câu {currentQuestionIdx + 1}/{batch?.length ?? '?'}
              </p>
              <span className="text-sm text-[var(--voc-text-soft)]">
                Đúng: {correctCount}/{answers.length}
              </span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-[var(--voc-panel-muted)]">
              <div
                className="h-full rounded-full bg-[linear-gradient(135deg,var(--voc-accent),var(--voc-accent-bright))] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_14px_40px_var(--voc-shadow-soft)]">
              <div className="flex items-center justify-between gap-4">
                <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                  Câu hỏi {currentQuestionIdx + 1}
                </p>
                <h2 className="mt-2 text-2xl font-black leading-tight tracking-[-0.04em] text-[var(--voc-text)]" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                  {currentQuestion.question}
                </h2>
              </div>
              <span className="rounded-full bg-[var(--voc-panel-muted)] px-3 py-1 text-xs font-semibold text-[var(--voc-text-soft)]">
                {isFillBlank ? 'Fill in the blank' : 'Multiple choice'}
              </span>
            </div>

            <div className="mt-4 rounded-[20px] bg-[var(--voc-panel-muted)] p-4 text-sm leading-6 text-[var(--voc-text-soft)]">
              {currentQuestion.hint}
            </div>

            {isFillBlank && currentQuestion.baseVerb && (
              <div className="mt-3 rounded-[20px] border border-dashed border-[var(--voc-accent)]/30 bg-[var(--voc-accent)]/6 p-4 text-sm text-[var(--voc-text)]">
                <span className="font-semibold text-[var(--voc-accent)]">Base verb:</span> {currentQuestion.baseVerb}
              </div>
            )}

            {isFillBlank ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-[20px] border border-[var(--voc-border)] bg-white p-4">
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--voc-text-soft)]">
                    Your answer
                  </label>
                  <input
                    ref={answerInputRef}
                    type="text"
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') {
                        return
                      }

                      e.preventDefault()
                      if (selectedChoiceIndex !== null) {
                        nextQuestion()
                        return
                      }

                      if (typedAnswer.trim()) {
                        void submitAnswer(typedAnswer.trim(), -1)
                      }
                    }}
                    readOnly={selectedChoiceIndex !== null || isCheckingAnswer}
                    placeholder="Type the missing word or phrase"
                    className="w-full rounded-2xl border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] px-4 py-3 text-sm text-[var(--voc-text)] outline-none transition focus:border-[var(--voc-accent)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void submitAnswer(typedAnswer.trim(), -1)}
                  disabled={!typedAnswer.trim() || selectedChoiceIndex !== null || isCheckingAnswer}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isCheckingAnswer ? 'Checking...' : 'Submit answer'}
                </button>
              </div>
            ) : (
              <div className="mt-6 grid gap-3">
                {displayedChoices.map((choice, index) => {
                  const isSelected = selectedChoiceIndex === index
                  const choiceLabel = ['A', 'B', 'C', 'D'][index] ?? String(index + 1)
                  return (
                    <button
                      key={`${currentQuestion.id}-${index}`}
                      type="button"
                      onClick={() => void submitAnswer(choice, index)}
                      disabled={selectedChoiceIndex !== null || isCheckingAnswer}
                      className={`rounded-[20px] border px-4 py-4 text-left transition-all ${
                        isSelected
                          ? 'border-[var(--voc-border)] bg-[var(--voc-panel-muted)] text-[var(--voc-text)] ring-1 ring-[var(--voc-border)]/40'
                          : 'border-[var(--voc-border)] bg-[var(--voc-panel-muted)] text-[var(--voc-text)] hover:border-[var(--voc-accent)]/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black text-[var(--voc-text-soft)]">
                          {choiceLabel}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-semibold">{choice}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedChoiceIndex !== null && (
              <div
                className={`mt-5 rounded-[24px] border p-5 ${
                  currentIsCorrect === true
                    ? 'border-green-200 bg-green-50/40'
                    : 'border-red-200 bg-red-50/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  {currentIsCorrect === true ? (
                    <CheckCircle2 size={20} className="text-[#1F7A4D]" />
                  ) : (
                    <XCircle size={20} className="text-red-600" />
                  )}
                  <p className="text-sm font-bold text-[var(--voc-text)]">
                    {currentIsCorrect === true
                      ? 'Đúng rồi!'
                      : 'Chưa đúng'}
                  </p>
                </div>
                <p className="mt-3 text-sm leading-6 text-[var(--voc-text-soft)]">{currentQuestion.explanation}</p>
                <p className="mt-2 text-sm text-[var(--voc-text-soft)]">
                  Đáp án đúng: <span className="font-semibold text-[var(--voc-text)]">{currentQuestion.answer}</span>
                </p>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)] transition-all hover:-translate-y-0.5"
                >
                  {currentQuestionIdx + 1 >= (batch?.length ?? 0) ? <>Xem kết quả <ChevronRight size={15} /></> : <>Câu tiếp <ArrowRight size={15} /></>}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {phase === 'results' && (
        <div className="mx-auto max-w-3xl">
          <div className="rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-8 text-center shadow-[0_14px_40px_var(--voc-shadow-soft)]">
            {batch && (
              <>
                <div
                  className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-4xl font-black"
                  style={{ background: `${correctCount / batch.length >= 0.6 ? '#2E7D32' : '#E65100'}18`, color: correctCount / batch.length >= 0.6 ? '#2E7D32' : '#E65100' }}
                >
                  {Math.round((correctCount / batch.length) * 100)}%
                </div>
                <h2 className="mt-6 text-2xl font-black text-[var(--voc-text)]">
                  {correctCount / batch.length >= 0.8 ? 'Tuyệt vời!' : correctCount / batch.length >= 0.6 ? 'Khá tốt!' : 'Cần cố gắng thêm'}
                </h2>
                <p className="mt-2 text-sm text-[var(--voc-text-soft)]">
                  {(isTestMode ? 'Kiểm tra tổng hợp' : activeTenseInfo?.name)} - Đúng {correctCount}/{batch.length}
                </p>
              </>
            )}
            <div className="mt-8 flex justify-center gap-4">
              <button
                type="button"
                onClick={restartPractice}
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--voc-border)] bg-[var(--voc-panel)] px-4 py-3 text-sm font-semibold text-[var(--voc-text)]"
              >
                <ChevronLeft size={15} /> Chọn thì khác
              </button>
              <button
                type="button"
                onClick={generateBatch}
                className="inline-flex items-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--voc-accent)_0%,var(--voc-accent-strong)_100%)] px-5 py-3 text-sm font-bold text-white shadow-[0_14px_28px_var(--voc-shadow-soft)]"
              >
                <RefreshCw size={15} /> Làm lại
              </button>
            </div>
          </div>

          {batch && answers.length > 0 && (
            <div className="mt-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--voc-text-soft)]">
                Chi tiết câu trả lời
              </p>
              {answers.map((a, i) => (
                <div
                  key={i}
                  className={`rounded-[20px] border p-5 ${
                    a.isCorrect
                      ? 'border-green-200 bg-green-50/40'
                      : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      a.isCorrect ? 'bg-green-500' : 'bg-red-500'
                    }`}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--voc-text)]">{a.question.question}</p>
                      <p className="mt-1 text-sm text-[var(--voc-text-soft)]">
                        Bạn chọn: <span className={a.isCorrect ? 'text-green-700' : 'text-red-700'}>{a.selectedAnswer}</span>
                      </p>
                      {!a.isCorrect && (
                        <p className="mt-1 text-sm text-[var(--voc-text-soft)]">
                          Đáp án đúng: <span className="font-semibold text-green-700">{a.question.answer}</span>
                        </p>
                      )}
                      <p className="mt-2 text-sm leading-6 text-[var(--voc-text-soft)]">{a.question.explanation}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showPastResults && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 pt-12">
          <div className="mx-4 w-full max-w-4xl rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_24px_50px_var(--voc-shadow-strong)]">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                Lịch sử làm bài grammar
              </p>
              <button type="button" onClick={() => setShowPastResults(false)} className="text-sm text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]">
                ✕
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {savedResults.length === 0 && <p className="text-sm text-[var(--voc-text-soft)]">Chưa có kết quả nào.</p>}
              {savedResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setPastResultDetail(r)}
                  className="rounded-[22px] border border-[var(--voc-border)] bg-[var(--voc-panel-muted)] p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--voc-accent)]/30 hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--voc-text)]">{r.tenseName}</p>
                      <p className="mt-1 text-xs text-[var(--voc-text-soft)]">{r.date}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                        r.correct / Math.max(1, r.total) >= 0.8
                          ? 'bg-green-500/10 text-green-700'
                          : r.correct / Math.max(1, r.total) >= 0.6
                            ? 'bg-amber-500/10 text-amber-700'
                            : 'bg-red-500/10 text-red-700'
                      }`}>
                        {getAccuracy(r.correct, r.total)}%
                      </span>
                      <p className="mt-2 text-sm font-black text-[var(--voc-text)]">
                        {r.correct}/{r.total}
                      </p>
                      <p className="text-xs text-[var(--voc-text-soft)]">{getResultTone(r.correct, r.total)}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[var(--voc-text-soft)]">
                    <div className="rounded-2xl bg-white/60 px-3 py-2">
                      Đúng: <span className="font-semibold text-[var(--voc-text)]">{r.correct}</span>
                    </div>
                    <div className="rounded-2xl bg-white/60 px-3 py-2">
                      Sai: <span className="font-semibold text-[var(--voc-text)]">{Math.max(0, r.total - r.correct)}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {pastResultDetail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 pt-12">
          <div className="mx-4 w-full max-w-4xl rounded-[28px] border border-[var(--voc-border)] bg-[var(--voc-panel)] p-6 shadow-[0_24px_50px_var(--voc-shadow-strong)]">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--voc-accent)]/70">
                {pastResultDetail.tenseName} - {pastResultDetail.date}
              </p>
              <button type="button" onClick={() => setPastResultDetail(null)} className="text-sm text-[var(--voc-text-soft)] hover:text-[var(--voc-text)]">
                ✕
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[22px] bg-[var(--voc-panel-muted)] p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--voc-text-soft)]">Đúng</p>
                <p className="mt-2 text-2xl font-black text-[var(--voc-text)]">{pastResultDetail.correct}</p>
              </div>
              <div className="rounded-[22px] bg-[var(--voc-panel-muted)] p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--voc-text-soft)]">Tổng câu</p>
                <p className="mt-2 text-2xl font-black text-[var(--voc-text)]">{pastResultDetail.total}</p>
              </div>
              <div className="rounded-[22px] bg-[var(--voc-panel-muted)] p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-[var(--voc-text-soft)]">Tỉ lệ</p>
                <p className="mt-2 text-2xl font-black text-[var(--voc-text)]">
                  {getAccuracy(pastResultDetail.correct, pastResultDetail.total)}%
                </p>
              </div>
            </div>
            <div className="mt-4 max-h-[62vh] space-y-3 overflow-y-auto pr-1">
              {pastResultDetail.answers.map((a, i) => (
                <div
                  key={i}
                  className={`rounded-[20px] border p-4 ${
                    a.isCorrect ? 'border-green-200 bg-green-50/40' : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      a.isCorrect ? 'bg-green-500' : 'bg-red-500'
                    }`}>{i + 1}</span>
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--voc-text-soft)]">
                          {a.question.questionType.replaceAll('_', ' ')}
                        </span>
                        <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          a.isCorrect ? 'bg-green-500/10 text-green-700' : 'bg-red-500/10 text-red-700'
                        }`}>
                          {a.isCorrect ? 'Đúng' : 'Sai'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold leading-6 text-[var(--voc-text)]">{a.question.question}</p>
                      <div className="grid gap-2 md:grid-cols-3">
                        <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm text-[var(--voc-text-soft)]">
                          <span className="block text-[11px] uppercase tracking-[0.16em]">Bạn đã chọn</span>
                          <span className={`mt-1 block font-semibold ${a.isCorrect ? 'text-green-700' : 'text-red-700'}`}>{a.selectedAnswer}</span>
                        </div>
                        <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm text-[var(--voc-text-soft)]">
                          <span className="block text-[11px] uppercase tracking-[0.16em]">Đáp án đúng</span>
                          <span className="mt-1 block font-semibold text-green-700">{a.question.answer}</span>
                        </div>
                        <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm text-[var(--voc-text-soft)]">
                          <span className="block text-[11px] uppercase tracking-[0.16em]">Ghi chú</span>
                          <span className="mt-1 block font-medium">{a.question.hint}</span>
                        </div>
                      </div>
                      <p className="rounded-2xl bg-white/70 px-3 py-3 text-sm leading-6 text-[var(--voc-text-soft)]">
                        {a.question.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
