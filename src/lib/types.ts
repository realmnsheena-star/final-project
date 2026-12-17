export interface DocumentSummary {
  id: string;
  filename: string;
  size: number;
  pages?: number;
  status: 'processing' | 'ready' | 'failed';
  uploaded_at: string;
}

export interface SearchMatch {
  page: number;
  snippet: string;
  score?: number;
  document_id: string;
  document_name?: string;
}

export interface NoteSection {
  heading: string;
  content: string;
  key_concepts: string[];
  examples: string[];
  source_pages: number[];
}

export interface GeneratedNotes {
  title: string;
  sections: NoteSection[];
  source_pages?: number[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
  source_page?: number;
}

export interface GeneratedQuiz {
  id?: string;
  title: string;
  questions: QuizQuestion[];
}

export interface AccuracyClaim {
  claim: string;
  verdict: 'verified' | 'unsupported' | 'potential_error';
  explanation?: string;
  source_page?: number;
  human_review_status?: 'pending' | 'approved' | 'rejected';
}

export interface AccuracyReport {
  document_id?: string;
  document_name?: string;
  claims: AccuracyClaim[];
}

export interface QuizHistoryEntry {
  id: string;
  quiz_title: string;
  score: number;
  total: number;
  accuracy: number;
  completed_at: string;
  weak_topics?: string[];
}

export interface HistoryResponse {
  documents: number;
  sessions: number;
  quiz_history: QuizHistoryEntry[];
  weak_topics: string[];
  recent_activity: ActivityEvent[];
}

export interface ActivityEvent {
  id: string;
  type: 'upload' | 'notes' | 'quiz' | 'review';
  title: string;
  detail?: string;
  timestamp: string;
}

export interface ChatCitation {
  document_id: string;
  document_name: string;
  page: number;
  snippet: string;
}

export interface ChatResponse {
  answer: string;
  citations: ChatCitation[];
}

export interface HealthResponse {
  status: string;
  version?: string;
  model?: string;
  uptime_seconds?: number;
}

export interface ApiError {
  message: string;
  offline: boolean;
  status?: number;
}
