import axios, { AxiosError } from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const REQUEST_TIMEOUT_MS = 60_000;

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// One-line placeholder if P1 adds a backend role/auth token later:
// http.interceptors.request.use((cfg) => { const t = sessionStorage.getItem('avita-token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg; });

export type SethuMode = 'mock' | 'live';
export type CredentialStatus = 'active' | 'suspended' | 'revoked' | 'expired';
export type StatusAction = 'suspend' | 'reinstate' | 'revoke';
export type DisclosableField = 'role_scope' | 'age_18_plus' | 'photo_sha256';
export type AttackName =
  | 'edited-claim'
  | 'replay'
  | 'impostor'
  | 'unapproved-issuer'
  | 'forged';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  sethu_mode: SethuMode;
  db: string;
  version: string;
}

export interface WorkerCredential {
  credential_id: string;
  schema_id: string;
  issuer_did: string;
  issued_at: string;
  valid_until: string;
  status: CredentialStatus;
}

export interface LastSchoolCheck {
  kind: 'onboarding' | 'nightly';
  audience: string;
  result: 'cleared' | 'not_cleared';
  at: string;
}

export interface ApiWorker {
  worker_ref: string;
  display_name: string;
  role_scope: string;
  did: string;
  credential: WorkerCredential | null;
  last_school_check: LastSchoolCheck | null;
}

export interface ApiCase {
  case_id: string;
  worker_ref: string;
  event: string;
  reference: string;
  effect: 'flag' | 'suspend' | 'reinstate' | 'revoke';
  state: 'flag_only' | 'pending_review' | 'applied';
  decided_at: string | null;
}

export interface IssueResponse {
  worker_ref: string;
  credential: WorkerCredential;
}

export interface StatusChangeResponse {
  worker_ref: string;
  action: StatusAction;
  credential: WorkerCredential;
}

export interface ApproveCaseResponse {
  case: ApiCase;
  credential: WorkerCredential;
}

export interface ChallengeResponse {
  audience: string;
  nonce: string;
}

export interface PresentationResponse {
  worker_ref: string;
  audience: string;
  nonce: string;
  disclose: DisclosableField[];
  format: string;
  presentation: string;
}

export interface VerifyResponse {
  verification_id: number;
  worker_ref: string;
  audience: string;
  result: 'cleared' | 'not_cleared';
  disclosed: Record<string, unknown>;
  valid_until: string | null;
  checked_at: string;
}

export interface NightlyCheckResponse {
  checked_at: string;
  checked: number;
  results: Array<{
    audience: string;
    worker_ref: string;
    result: 'cleared' | 'not_cleared';
  }>;
}

export interface DisclosedRecord {
  audience: string;
  worker_ref: string;
  disclosed: Record<string, unknown>;
  verified_at: string;
}

export interface AttackResponse {
  attack: string;
  what: string;
  rejected: boolean;
  rejected_by: string[];
  stage: string;
  reasons: string[];
  school_view: 'cleared' | 'not_cleared';
}

export interface SethuCallEntry {
  id: number;
  at: string;
  mode: string;
  op: string;
  method: string;
  path: string;
  http_status: number;
  ok: boolean;
  error_code: string | null;
  summary: string | null;
  ref: string | null;
  duration_ms: number;
}

export interface ResetResponse {
  cleared: string[];
  kept: string[];
}

export type ApiErrorKind =
  | 'refusal'
  | 'timeout'
  | 'rate_limit'
  | 'sethu_unavailable'
  | 'unreachable'
  | 'server';

export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly code?: string;
  readonly userMessage: string;

  constructor(kind: ApiErrorKind, userMessage: string, code?: string) {
    super(userMessage);
    this.name = 'ApiClientError';
    this.kind = kind;
    this.code = code;
    this.userMessage = userMessage;
  }
}

interface BackendErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    source?: string;
  };
}

export function normalizeApiError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) return err;

  const ax = err as AxiosError<BackendErrorEnvelope>;
  if (!ax?.response) {
    if (ax?.code === 'ECONNABORTED') {
      return new ApiClientError(
        'timeout',
        'Request timed out. Refresh status before trying again.',
        'TIMEOUT'
      );
    }
    return new ApiClientError('unreachable', 'Backend not reachable');
  }

  const status = ax.response.status;
  const envelope = ax.response.data?.error;
  const code = envelope?.code;
  const message = envelope?.message;

  if (status === 409) {
    return new ApiClientError(
      'refusal',
      message || 'This action was refused by the current credential rules.',
      code
    );
  }
  if (status === 429) {
    return new ApiClientError('rate_limit', 'Sethu is busy, try again.', code);
  }
  if (status === 503) {
    return new ApiClientError('sethu_unavailable', 'Sethu is unreachable, try again.', code);
  }
  if (status === 504 || code === 'SETHU_TIMEOUT') {
    return new ApiClientError(
      'timeout',
      'Sethu timed out. Refreshing worker status before you try again.',
      code || 'SETHU_TIMEOUT'
    );
  }
  if (status >= 400 && status < 500 && message) {
    return new ApiClientError('refusal', message, code);
  }
  return new ApiClientError('server', 'Something went wrong. Nothing was changed.', code);
}

async function call<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try {
    const res = await fn();
    return res.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export const api = {
  getHealth: (): Promise<HealthResponse> => call(() => http.get<HealthResponse>('/health')),

  listWorkers: (): Promise<ApiWorker[]> => call(() => http.get<ApiWorker[]>('/workers')),

  listCases: (): Promise<ApiCase[]> => call(() => http.get<ApiCase[]>('/cases')),

  approveCase: (caseId: string): Promise<ApproveCaseResponse> =>
    call(() => http.post<ApproveCaseResponse>(`/cases/${encodeURIComponent(caseId)}/approve`)),

  issueCredential: (workerRef: string, schemaVersion: 'v1' | 'v2' = 'v2'): Promise<IssueResponse> =>
    call(() =>
      http.post<IssueResponse>('/credentials/issue', {
        worker_ref: workerRef,
        schema_version: schemaVersion,
      })
    ),

  changeStatus: (workerRef: string, action: StatusAction): Promise<StatusChangeResponse> =>
    call(() =>
      http.post<StatusChangeResponse>(
        `/status/${encodeURIComponent(workerRef)}/${encodeURIComponent(action)}`
      )
    ),

  createChallenge: (audience: string): Promise<ChallengeResponse> =>
    call(() => http.post<ChallengeResponse>('/challenges', { audience })),

  createPresentation: (body: {
    worker_ref: string;
    audience: string;
    disclose: DisclosableField[];
    nonce?: string;
  }): Promise<PresentationResponse> =>
    call(() => http.post<PresentationResponse>('/presentations', body)),

  verifyPresentation: (body: {
    presentation: string;
    audience: string;
    nonce: string;
    worker_ref: string;
  }): Promise<VerifyResponse> => call(() => http.post<VerifyResponse>('/verify', body)),

  runNightlyCheck: (): Promise<NightlyCheckResponse> =>
    call(() => http.post<NightlyCheckResponse>('/nightly-check')),

  listDisclosed: (): Promise<DisclosedRecord[]> =>
    call(() => http.get<DisclosedRecord[]>('/disclosed')),

  runAttack: (name: AttackName): Promise<AttackResponse> =>
    call(() => http.post<AttackResponse>(`/attacks/${encodeURIComponent(name)}`)),

  listCalls: (limit = 100): Promise<SethuCallEntry[]> =>
    call(() => http.get<SethuCallEntry[]>('/calls', { params: { limit } })),

  resetDemo: (): Promise<ResetResponse> => call(() => http.post<ResetResponse>('/reset')),
};
