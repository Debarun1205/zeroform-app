export type Role = 'admin' | 'teacher' | 'student';
export type ModuleId = 'cbcs' | 'teams' | 'exam' | 'tch';

export interface UserProfile {
  u: string;
  r: Role;
  n: string;
  prof?: string;
  roll?: string;
  teamRoll?: string;
}

export interface ValidationItem {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  affected: string[];
  fix: string;
}

export interface ValidationReport {
  module: ModuleId;
  items: ValidationItem[];
  counts: { errors: number; warnings: number };
  stats: { placed: number; total: number; unit: string };
  publishable: boolean;
}

export interface AiProposal {
  type: string;
  params: Record<string, unknown>;
  hard: boolean;
  confidence: number;
  plain: string;
}

export interface AiParseResponse {
  proposals: AiProposal[];
  message: string;
  provider: string;
  tier: 'llm' | 'regex';
  needsConfirmation: true;
  attempts: Array<{ provider: string; ok: boolean; status?: string | number; skipped?: string; ms?: number }>;
  latencyMs: number;
  examples: string[];
}

export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const token = sessionStorage.getItem('zf_t') || '';
  const res = await fetch(path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText);
  return data as T;
}
