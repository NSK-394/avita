import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import type { VerificationRequest } from '../../src/api';
import { AppStateProvider } from '../../src/appState';
import LoginPage from '../../src/login/LoginPage';
import {
  ClaimChoice,
  ConsentPanel,
  approveBlockedMessage,
} from '../../src/console/components/ConsentPanel';
import { VerdictPanel } from '../../src/console/components/SchoolRequests';

// No DOM here (node environment): components are rendered to static markup and the markup is checked.

function request(over: Partial<VerificationRequest> = {}): VerificationRequest {
  return {
    request_id: 7,
    school_id: 'greenfield-public-school',
    school_label: 'Greenfield Public School',
    audience: 'school:greenfield-public-school',
    worker_ref: 'W-01',
    requested_claims: ['role_scope', 'age_18_plus', 'photo_sha256'],
    status: 'pending',
    disclose: null,
    result: null,
    disclosed: null,
    valid_until: null,
    created_at: '2026-12-04T10:00:00+00:00',
    decided_at: null,
    verified_at: null,
    ...over,
  };
}

/** The <input ...> tag that carries a given data attribute. */
function inputTag(html: string, attr: string): string {
  const m = html.match(new RegExp(`<input[^>]*${attr}[^>]*>`));
  if (!m) throw new Error(`no input with ${attr} in: ${html}`);
  return m[0];
}

describe('worker claim choice', () => {
  const html = renderToStaticMarkup(
    <ClaimChoice
      requested={['role_scope', 'age_18_plus', 'photo_sha256']}
      selected={['role_scope', 'photo_sha256']}
      alwaysShown={['cleared_child_facing', 'national_registry_checked', 'valid_until']}
      onToggle={() => undefined}
    />
  );

  it('shows the always-shown claims ticked and locked', () => {
    for (const key of ['cleared_child_facing', 'national_registry_checked', 'valid_until']) {
      const tag = inputTag(html, `data-consent-locked="${key}"`);
      expect(tag).toContain('checked=""');
      expect(tag).toContain('disabled=""');
    }
    expect(html).toContain('Cleared for child-facing work');
    expect(html).toContain('Valid until');
  });

  it('shows one tick box per requested optional claim, ticked as selected, and none of them locked', () => {
    expect(inputTag(html, 'data-consent-claim="role_scope"')).toContain('checked=""');
    expect(inputTag(html, 'data-consent-claim="photo_sha256"')).toContain('checked=""');
    const over18 = inputTag(html, 'data-consent-claim="age_18_plus"');
    expect(over18).not.toContain('checked=""');
    for (const key of ['role_scope', 'age_18_plus', 'photo_sha256']) {
      expect(inputTag(html, `data-consent-claim="${key}"`)).not.toContain('disabled=""');
    }
  });

  it('only offers the claims the school asked for', () => {
    const only = renderToStaticMarkup(
      <ClaimChoice
        requested={['photo_sha256']}
        selected={['photo_sha256']}
        alwaysShown={['cleared_child_facing', 'valid_until']}
        onToggle={() => undefined}
      />
    );
    expect(only).toContain('data-consent-claim="photo_sha256"');
    expect(only).not.toContain('data-consent-claim="role_scope"');
    expect(only).not.toContain('data-consent-claim="age_18_plus"');
  });
});

describe('worker consent panel', () => {
  const render = (status: Parameters<typeof approveBlockedMessage>[0], selected = ['role_scope', 'photo_sha256'] as const) =>
    renderToStaticMarkup(
      <ConsentPanel
        request={request()}
        schemaId="avita-clearance-v2"
        credentialStatus={status}
        selected={selected}
        onToggle={() => undefined}
        onApprove={() => undefined}
        onDecline={() => undefined}
      />
    );

  it('names the school, says what is shared and withheld, and notes the school needs the photo', () => {
    const html = render('active');
    expect(html).toContain('Greenfield Public School');
    expect(html).toContain('Will share:</strong> Role, Photo');
    expect(html).toContain('Withheld:</strong> Over 18');
    expect(html).toContain('needs the photo');
  });

  it('enables Approve only for an active clearance', () => {
    const approve = (html: string) => html.match(/<button[^>]*data-consent-approve[^>]*>/)![0];
    expect(approve(render('active'))).not.toContain('disabled');
    for (const status of ['suspended', 'revoked', 'expired', null] as const) {
      expect(approve(render(status)), String(status)).toContain('disabled=""');
    }
  });

  it('keeps Decline available and says plainly why Approve is off', () => {
    const html = render('suspended');
    expect(html.match(/<button[^>]*data-consent-decline[^>]*>/)![0]).not.toContain('disabled');
    expect(html).toContain('Your clearance is currently suspended');
    expect(approveBlockedMessage('revoked')).toContain('revoked');
    expect(approveBlockedMessage('expired')).toContain('expired');
    expect(approveBlockedMessage(null)).toContain('no clearance yet');
    expect(approveBlockedMessage('active')).toBeNull();
  });

  it('shows no block message for an active clearance', () => {
    expect(render('active')).not.toContain('data-consent-blocked');
  });
});

describe('school result: one word, no reason', () => {
  it('Cleared shows only the disclosed claims in friendly labels', () => {
    const html = renderToStaticMarkup(
      <VerdictPanel
        request={request({
          status: 'verified',
          disclose: ['role_scope', 'photo_sha256'],
          result: 'cleared',
          disclosed: {
            cleared_child_facing: true,
            national_registry_checked: true,
            role_scope: 'school_transport',
            photo_sha256: '103efe8e26bd3e72eb3d985cd98fbba93415d7a59093087667f44d286038e33b',
          },
          valid_until: '2027-12-04T10:00:00Z',
        })}
      />
    );
    expect(html).toContain('data-request-banner="cleared"');
    expect(html).toContain('>Cleared<');
    expect(html).not.toContain('Not currently cleared');
    expect(html).toContain('What was shared');
    expect(html).toContain('Role');
    expect(html).toContain('Van driver');
    expect(html).toContain('Photo fingerprint');
    expect(html).toContain('Valid until');
    expect(html).not.toContain('Over 18');
    expect(html).not.toContain('age_18_plus');
  });

  it('Not currently cleared says nothing was kept, and gives no reason or case detail', () => {
    const html = renderToStaticMarkup(
      <VerdictPanel
        request={request({
          status: 'rejected',
          disclose: ['role_scope'],
          result: 'not_cleared',
          disclosed: {},
          valid_until: null,
        })}
      />
    );
    expect(html).toContain('data-request-banner="not_cleared"');
    expect(html).toContain('>Not currently cleared<');
    expect(html).toContain('Nothing was kept.');
    expect(html).not.toContain('>Cleared<');
    expect(html).not.toMatch(/suspend|revok|expire|chargesheet|conviction|FIR|reason|urn:uuid|did:sethu/i);
    expect(html).not.toContain('data-shared-claim');
  });

  it('never prints the worker\'s name: only the ref and a role label', () => {
    const html = renderToStaticMarkup(<VerdictPanel request={request({ status: 'rejected', result: 'not_cleared', disclosed: {} })} />);
    expect(html).toContain('W-01');
    expect(html).toContain('Van driver');
    expect(html).not.toMatch(/Test Driver|display_name/);
  });
});

describe('login screen', () => {
  const html = renderToStaticMarkup(
    <StaticRouter location="/login">
      <AppStateProvider>
        <LoginPage />
      </AppStateProvider>
    </StaticRouter>
  );

  it('keeps the simulated strip and lists every demo account with its visible credentials', () => {
    expect(html).toContain('SIMULATED police unit, synthetic data');
    for (const id of ['police', 'W-01', 'W-02', 'W-03', 'school']) {
      expect(html).toContain(`data-demo-account="${id}"`);
    }
    expect(html).toContain('police.reviewer / demo');
    expect(html).toContain('greenfield.school / demo');
    expect(html).toContain('Greenfield Public School');
  });

  it('starts with an empty form, a password field, and Log in off until an account is chosen', () => {
    expect(inputTag(html, 'data-login-password')).toContain('type="password"');
    expect(html.match(/<button[^>]*data-login-submit[^>]*>/)![0]).toContain('disabled=""');
  });
});
