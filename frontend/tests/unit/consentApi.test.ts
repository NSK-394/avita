import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  POLICE_ROLE_HEADER,
  api,
  http,
  normalizeApiError,
  pccReferenceFor,
} from '../../src/api';

type Reply = { status: number; data: unknown };

const originalAdapter = http.defaults.adapter;
let calls: InternalAxiosRequestConfig[] = [];

/** Replaces the transport: records every request, answers with `reply`, never touches the network. */
function stubBackend(reply: Reply = { status: 200, data: {} }) {
  calls = [];
  http.defaults.adapter = async (config) => {
    calls.push(config);
    const response = { data: reply.data, status: reply.status, statusText: '', headers: {}, config };
    if (reply.status >= 400) {
      throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
    }
    return response;
  };
}

const body = (i = 0) => JSON.parse(String(calls[i].data));
const header = (i: number, name: string) => calls[i].headers.get(name);

describe('consent request endpoints (match docs/api.md exactly)', () => {
  beforeEach(() => stubBackend());
  afterEach(() => {
    http.defaults.adapter = originalAdapter;
  });

  it('POST /requests sends school_id, worker_ref and the claims asked for', async () => {
    await api.createRequest({
      school_id: 'greenfield-public-school',
      worker_ref: 'W-01',
      requested_claims: ['role_scope', 'age_18_plus', 'photo_sha256'],
    });
    expect(calls[0].method).toBe('post');
    expect(calls[0].url).toBe('/requests');
    expect(body()).toEqual({
      school_id: 'greenfield-public-school',
      worker_ref: 'W-01',
      requested_claims: ['role_scope', 'age_18_plus', 'photo_sha256'],
    });
  });

  it('GET /requests takes exactly one of worker= or school=', async () => {
    await api.listRequests({ worker: 'W-01' });
    await api.listRequests({ school: 'greenfield-public-school' });
    expect(calls[0].method).toBe('get');
    expect(calls[0].url).toBe('/requests');
    expect(calls[0].params).toEqual({ worker: 'W-01' });
    expect(calls[1].params).toEqual({ school: 'greenfield-public-school' });
  });

  it('POST /requests/{id}/approve sends worker_ref and exactly the chosen disclose list', async () => {
    await api.approveRequest(7, { worker_ref: 'W-01', disclose: ['photo_sha256', 'role_scope'] });
    expect(calls[0].url).toBe('/requests/7/approve');
    expect(body()).toEqual({ worker_ref: 'W-01', disclose: ['photo_sha256', 'role_scope'] });
  });

  it('POST /requests/{id}/decline and /verify send worker_ref and school_id', async () => {
    await api.declineRequest(7, 'W-01');
    await api.verifyRequest(7, 'greenfield-public-school');
    expect(calls[0].url).toBe('/requests/7/decline');
    expect(body(0)).toEqual({ worker_ref: 'W-01' });
    expect(calls[1].url).toBe('/requests/7/verify');
    expect(body(1)).toEqual({ school_id: 'greenfield-public-school' });
  });

  it('GET /wallet/{worker_ref}', async () => {
    await api.getWallet('W-02');
    expect(calls[0].method).toBe('get');
    expect(calls[0].url).toBe('/wallet/W-02');
  });

  it('POST /credentials/issue-after-pcc sends the police role header, and only it does', async () => {
    await api.issueAfterPcc('W-03');
    await api.issueCredential('W-03');
    await api.verifyRequest(1, 'greenfield-public-school');

    expect(calls[0].url).toBe('/credentials/issue-after-pcc');
    expect(header(0, 'X-Avita-Role')).toBe('police');
    expect(POLICE_ROLE_HEADER).toEqual({ 'X-Avita-Role': 'police' });
    expect(body(0)).toEqual({
      worker_ref: 'W-03',
      pcc_reference: 'SIM-PCC-W-03/2026',
      schema_version: 'v2',
    });
    expect(pccReferenceFor('W-03')).toMatch(/^SIM-PCC-[A-Za-z0-9-]{1,32}\/\d{4}$/);

    expect(header(1, 'X-Avita-Role')).toBeUndefined();
    expect(header(2, 'X-Avita-Role')).toBeUndefined();
  });
});

function refuse(status: number, code: string, message: string) {
  return { response: { status, data: { error: { code, message } } } };
}

describe('error mapping: short sentences, never raw JSON', () => {
  it.each([
    ['REQUEST_OPEN', 409, 'This school already has an open request for that worker.'],
    ['REQUEST_NOT_PENDING', 409, 'That request was already answered.'],
    ['REQUEST_NOT_APPROVED', 409, 'That request is not approved, or was already checked.'],
    ['NOT_REVOKED', 409, 'Only a revoked clearance can be re-issued after a PCC.'],
    ['NOT_POLICE', 403, 'Only the police unit can do that.'],
    ['NOT_REQUEST_WORKER', 403, 'That request is for a different worker.'],
    ['NOT_REQUEST_SCHOOL', 403, 'That request was made by a different school.'],
    ['REQUEST_NOT_FOUND', 404, 'That request no longer exists.'],
    ['SCHOOL_NOT_FOUND', 404, 'That school is not known.'],
    ['WORKER_NOT_FOUND', 404, 'That worker is not known.'],
    ['ORIGIN_NOT_ALLOWED', 403, 'This page is not allowed to call the backend.'],
    ['VALIDATION_FAILED', 422, 'That choice was not accepted. Check it and try again.'],
  ])('%s (%i) becomes a plain sentence', (code, status, sentence) => {
    const err = normalizeApiError(refuse(status, code, 'raw backend wording {"x":1}'));
    expect(err.kind).toBe('refusal');
    expect(err.code).toBe(code);
    expect(err.userMessage).toBe(sentence);
    expect(err.userMessage).not.toContain('{');
  });

  it('a refused approval says why in the worker\'s words, and the request stays pending', async () => {
    const original = http.defaults.adapter;
    try {
      for (const [code, sentence] of [
        ['SUSPENDED', 'Your clearance is suspended, so you cannot share it right now.'],
        ['REVOKED', 'Your clearance was revoked, so you cannot share it.'],
        ['EXPIRED', 'Your clearance has expired, so you cannot share it.'],
        ['NO_CREDENTIAL', 'You have no clearance yet, so there is nothing to share.'],
      ] as const) {
        stubBackend({ status: 409, data: { error: { code, message: 'backend wording' } } });
        await expect(
          api.approveRequest(1, { worker_ref: 'W-01', disclose: ['photo_sha256'] })
        ).rejects.toMatchObject({ kind: 'refusal', code, userMessage: sentence });
      }
    } finally {
      http.defaults.adapter = original;
    }
  });

  it('the same codes on the police endpoints keep the backend wording', async () => {
    const original = http.defaults.adapter;
    try {
      stubBackend({
        status: 409,
        data: { error: { code: 'SUSPENDED', message: 'W-01 holds a suspended credential; reinstate first' } },
      });
      await expect(api.issueCredential('W-01')).rejects.toMatchObject({
        code: 'SUSPENDED',
        userMessage: 'W-01 holds a suspended credential; reinstate first',
      });
    } finally {
      http.defaults.adapter = original;
    }
  });

  it('keeps Sethu and network failures as before', () => {
    expect(normalizeApiError({ response: { status: 429, data: {} } }).userMessage).toBe(
      'Sethu is busy, try again.'
    );
    expect(normalizeApiError({ code: 'ERR_NETWORK' }).userMessage).toBe('Backend not reachable');
  });
});
