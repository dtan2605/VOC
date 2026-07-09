import axiosInstance from './axiosInstance'
import type {
  GrammarPracticeSummaryResponse,
  GrammarPracticeSessionSummary,
  SaveGrammarPracticeSessionRequest,
} from '../types/grammar'

export const grammarApi = {
  savePracticeSession: async (data: SaveGrammarPracticeSessionRequest) => {
    const response = await axiosInstance.post<GrammarPracticeSessionSummary>('/api/grammar/practice-sessions', data)
    return response.data
  },

  getPracticeSummary: async () => {
    const response = await axiosInstance.get<GrammarPracticeSummaryResponse>('/api/grammar/practice-sessions/summary')
    return response.data
  },
}
