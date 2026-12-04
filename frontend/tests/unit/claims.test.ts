import { describe, expect, it } from 'vitest';
import {
  alwaysShownClaims,
  buildDisclose,
  describeClaims,
  hasOpenRequest,
  roleLabel,
  sharedRows,
  toggleClaim,
  verdictWord,
} from '../../src/claims';
import type { DisclosableField } from '../../src/api';

describe('claim selection helpers', () => {
  const all: DisclosableField[] = ['role_scope', 'age_18_plus', 'photo_sha256'];

  it('builds the disclose list from the ticked claims, in the backend order', () => {
    expect(buildDisclose(all, ['photo_sha256', 'role_scope'])).toEqual(['role_scope', 'photo_sha256']);
    expect(buildDisclose(all, ['role_scope', 'photo_sha256'])).toEqual(['role_scope', 'photo_sha256']);
  });

  it('leaves out an unticked claim and anything the school did not ask for', () => {
    expect(buildDisclose(all, ['role_scope', 'photo_sha256'])).not.toContain('age_18_plus');
    expect(buildDisclose(['photo_sha256'], all)).toEqual(['photo_sha256']);
    expect(buildDisclose(all, [])).toEqual([]);
  });

  it('never puts an always-shown claim in the disclose list', () => {
    const sneaky = ['cleared_child_facing', 'valid_until', 'role_scope'] as unknown as DisclosableField[];
    expect(buildDisclose(all, sneaky)).toEqual(['role_scope']);
  });

  it('toggles a claim on and off', () => {
    expect(toggleClaim(all, 'age_18_plus')).toEqual(['role_scope', 'photo_sha256']);
    expect(toggleClaim(['role_scope'], 'age_18_plus')).toEqual(['role_scope', 'age_18_plus']);
  });

  it('lists the always-shown claims, adding the registry check only for v2', () => {
    expect(alwaysShownClaims('avita-clearance-v2')).toEqual([
      'cleared_child_facing',
      'national_registry_checked',
      'valid_until',
    ]);
    expect(alwaysShownClaims('avita-clearance-v1')).toEqual(['cleared_child_facing', 'valid_until']);
    expect(alwaysShownClaims(null)).toEqual(['cleared_child_facing', 'valid_until']);
  });
});

describe('school-side helpers', () => {
  it('shows only the disclosed claims in friendly labels, plus valid until', () => {
    const rows = sharedRows({
      disclosed: {
        cleared_child_facing: true,
        national_registry_checked: true,
        role_scope: 'school_transport',
        photo_sha256: '103efe8e26bd3e72eb3d985cd98fbba93415d7a59093087667f44d286038e33b',
      },
      valid_until: '2027-12-04T10:00:00Z',
    });
    const labels = rows.map((r) => r.label);
    expect(labels).toEqual([
      'Cleared for child-facing work',
      'National registry checked',
      'Role',
      'Photo fingerprint',
      'Valid until',
    ]);
    expect(labels.join(' ')).not.toContain('Over 18');
    expect(rows.find((r) => r.key === 'role_scope')?.value).toBe('Van driver');
    expect(rows.find((r) => r.key === 'photo_sha256')?.value).toBe('103efe8e26bd…');
  });

  it('a not-cleared request has nothing to show', () => {
    expect(sharedRows({ disclosed: {}, valid_until: null })).toEqual([]);
    expect(sharedRows({ disclosed: null, valid_until: null })).toEqual([]);
  });

  it('the verdict is one of two phrases, or nothing before a check', () => {
    expect(verdictWord('cleared')).toBe('Cleared');
    expect(verdictWord('not_cleared')).toBe('Not currently cleared');
    expect(verdictWord(null)).toBeNull();
  });

  it('an open request is pending or approved for that worker only', () => {
    const reqs = [
      { worker_ref: 'W-01', status: 'pending' as const },
      { worker_ref: 'W-02', status: 'approved' as const },
      { worker_ref: 'W-03', status: 'verified' as const },
    ];
    expect(hasOpenRequest(reqs, 'W-01')).toBe(true);
    expect(hasOpenRequest(reqs, 'W-02')).toBe(true);
    expect(hasOpenRequest(reqs, 'W-03')).toBe(false);
    expect(
      hasOpenRequest(
        [
          { worker_ref: 'W-01', status: 'declined' as const },
          { worker_ref: 'W-01', status: 'rejected' as const },
        ],
        'W-01'
      )
    ).toBe(false);
  });

  it('labels roles and claims without personal data', () => {
    expect(roleLabel('school_transport')).toBe('Van driver');
    expect(roleLabel('school_staff')).toBe('School staff');
    expect(roleLabel('some_new_role')).toBe('some new role');
    expect(describeClaims(['role_scope', 'age_18_plus', 'photo_sha256'])).toBe('Role, Over 18, Photo');
  });
});
