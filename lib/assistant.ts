/** Shared by the chat window and the server route /api/assistant. */

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export const ASSISTANT_LIMITS = {
  /** Characters in one message from the person. */
  messageLength: 2000,
  /** Characters of an earlier answer sent back to the model. */
  answerLength: 4000,
  /** Messages in one request, the new one included (odd: user, assistant, …, user). */
  historyLength: 9,
  /** Characters of the open project's issue list given to the model. */
  contextLength: 12000,
  /** Requests per person per day. */
  requestsPerDay: 40,
}

export type AssistantErrorCode =
  | 'bad_request'
  | 'empty'
  | 'too_long'
  | 'unauthorized'
  | 'requests'
  | 'budget'
  | 'site_budget'
  | 'busy'
  | 'timeout'
  | 'not_ready'
  | 'broken'

export interface AssistantRequest {
  messages: ChatMessage[]
  /** Short text description of the open project (vessel, issues); optional. */
  context?: string
}

export type AssistantResponse =
  | { answer: string; remaining: number }
  | { error: AssistantErrorCode }

/** English text of each error; the chat translates it with t(). */
export const ASSISTANT_ERRORS: Record<AssistantErrorCode, string> = {
  bad_request: 'The assistant could not read this request. Please try again.',
  empty: 'Please type a question first.',
  too_long: 'The message is too long. Please shorten it to 2000 characters.',
  unauthorized: 'Please sign in again: your session has expired or access is not approved yet.',
  requests: 'You have used all 40 questions for today. The limit resets 24 hours after your first question.',
  budget: 'You have reached the monthly limit for the assistant. Please try again later.',
  site_budget: 'The assistant has reached its daily limit for the whole site. Please try again tomorrow.',
  busy: 'The AI service is busy right now. Please wait a minute and try again.',
  timeout: 'The answer took too long. Please try again or ask a shorter question.',
  not_ready: 'The assistant is not connected yet (the AI key is missing on the server).',
  broken: 'Something went wrong on the server. Please try again a little later.',
}
