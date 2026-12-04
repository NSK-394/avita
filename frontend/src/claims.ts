import type { DisclosableField, RequestStatus, VerificationRequest } from './api';

/** The three claims a worker may choose to show, in the order the backend lists them. */
export const OPTIONAL_CLAIMS: readonly DisclosableField[] = [
  'role_scope',
  'age_18_plus',
  'photo_sha256',
];

/** Friendly names used wherever a claim is listed (school result, worker choices). */
export const CLAIM_LABELS: Readonly<Record<string, string>> = {
  cleared_child_facing: 'Cleared for child-facing work',
  national_registry_checked: 'National registry checked',
  valid_until: 'Valid until',
  role_scope: 'Role',
  age_18_plus: 'Over 18 (derived without birth date)',
  photo_sha256: 'Photo fingerprint',
};

/** Short label + one-line hint for the worker's tick boxes. */
export const CLAIM_CHOICES: Readonly<Record<DisclosableField, { label: string; hint: string }>> = {
  role_scope: { label: 'Role', hint: 'Work category' },
  age_18_plus: { label: 'Over 18', hint: 'Derived without birth date' },
  photo_sha256: { label: 'Photo', hint: 'The school needs this to match you at the gate' },
};

export const ROLE_LABELS: Readonly<Record<string, string>> = {
  school_transport: 'Van driver',
  school_staff: 'School staff',
};

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role.replace(/_/g, ' ');
}

/** Static staff roster of the demo school. Nothing personal: a reference and a role label. */
export const SCHOOL_ROSTER: ReadonlyArray<{ worker_ref: string; role_scope: string }> = [
  { worker_ref: 'W-01', role_scope: 'school_transport' },
  { worker_ref: 'W-02', role_scope: 'school_staff' },
  { worker_ref: 'W-03', role_scope: 'school_staff' },
];

export const GREENFIELD = {
  school_id: 'greenfield-public-school',
  label: 'Greenfield Public School',
  audience: 'school:greenfield-public-school',
} as const;

export function claimLabel(key: string): string {
  return CLAIM_LABELS[key] ?? key;
}

/** "Role, Over 18, Photo" for a list of requested claims. */
export function describeClaims(claims: readonly string[]): string {
  if (claims.length === 0) return 'nothing optional';
  return claims
    .map((c) => CLAIM_CHOICES[c as DisclosableField]?.label ?? claimLabel(c))
    .join(', ');
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatClaimValue(key: string, val: unknown): string {
  if (key === 'role_scope' && typeof val === 'string') return roleLabel(val);
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (key === 'photo_sha256' && typeof val === 'string') return `${val.slice(0, 12)}…`;
  return String(val ?? '—');
}

const SHARED_ORDER = [
  'cleared_child_facing',
  'national_registry_checked',
  'role_scope',
  'age_18_plus',
  'photo_sha256',
];

export interface SharedRow {
  key: string;
  label: string;
  value: string;
}

/**
 * "What was shared" rows for a checked request: exactly the claims in `disclosed`
 * (the backend adds only what the worker chose), plus the always-shown valid_until.
 * A not-cleared request has `disclosed: {}` and no valid_until, so it has no rows.
 */
export function sharedRows(request: Pick<VerificationRequest, 'disclosed' | 'valid_until'>): SharedRow[] {
  const disclosed = request.disclosed ?? {};
  const keys = Object.keys(disclosed).sort((a, b) => {
    const ia = SHARED_ORDER.indexOf(a);
    const ib = SHARED_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const rows = keys.map((key) => ({
    key,
    label: claimLabel(key),
    value: formatClaimValue(key, disclosed[key]),
  }));
  if (request.valid_until) {
    rows.push({ key: 'valid_until', label: claimLabel('valid_until'), value: formatDate(request.valid_until) });
  }
  return rows;
}

/** Always shown to the school and cannot be chosen or hidden (a 422 if sent in `disclose`). */
export function alwaysShownClaims(schemaId?: string | null): string[] {
  const keys = ['cleared_child_facing'];
  if (schemaId && schemaId.endsWith('-v2')) keys.push('national_registry_checked');
  keys.push('valid_until');
  return keys;
}

/** Ticked claims as the `disclose` list: only requested ones, in the backend's canonical order. */
export function buildDisclose(
  requested: readonly DisclosableField[],
  selected: readonly DisclosableField[]
): DisclosableField[] {
  return OPTIONAL_CLAIMS.filter((c) => requested.includes(c) && selected.includes(c));
}

export function toggleClaim(
  selected: readonly DisclosableField[],
  claim: DisclosableField
): DisclosableField[] {
  return selected.includes(claim) ? selected.filter((c) => c !== claim) : [...selected, claim];
}

/** The school may ask again for a worker only when no request of its own is pending or approved. */
export function hasOpenRequest(
  requests: ReadonlyArray<Pick<VerificationRequest, 'worker_ref' | 'status'>>,
  workerRef: string
): boolean {
  return requests.some(
    (r) => r.worker_ref === workerRef && (r.status === 'pending' || r.status === 'approved')
  );
}

export const REQUEST_STATUS_LABELS: Readonly<Record<RequestStatus, string>> = {
  pending: 'Pending',
  approved: 'Approved',
  declined: 'Declined',
  verified: 'Verified',
  rejected: 'Rejected',
};

/** The one word a school sees after a check. Never a reason. */
export function verdictWord(result: VerificationRequest['result']): string | null {
  if (result === 'cleared') return 'Cleared';
  if (result === 'not_cleared') return 'Not currently cleared';
  return null;
}
