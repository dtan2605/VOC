export interface GrammarPracticeSessionSummary {
  id: string
  tenseId: string
  tenseName: string
  totalQuestions: number
  correctAnswers: number
  accuracy: number
  durationSeconds: number
  createdAtUtc: string
  questionTypeSummary: Record<string, number>
}

export interface GrammarPracticeOverview {
  totalSessions: number
  totalQuestions: number
  correctAnswers: number
  averageAccuracy: number
  currentStudyStreakDays: number
  bestStudyStreakDays: number
  lastPracticedAtUtc?: string | null
}

export interface GrammarTenseProgress {
  tenseId: string
  tenseName: string
  totalSessions: number
  totalQuestions: number
  correctAnswers: number
  averageAccuracy: number
}

export interface GrammarPracticeSummaryResponse {
  overview: GrammarPracticeOverview
  recentSessions: GrammarPracticeSessionSummary[]
  tenseProgress: GrammarTenseProgress[]
}

export interface SaveGrammarPracticeSessionRequest {
  tenseId: string
  tenseName: string
  totalQuestions: number
  correctAnswers: number
  durationSeconds: number
  questionTypeCounts: Record<string, number>
}
