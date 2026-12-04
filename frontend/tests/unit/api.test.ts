import { describe, expect, it } from 'vitest';
import { API_BASE_URL, REQUEST_TIMEOUT_MS, normalizeApiError } from '../../src/api';

describe('api client configuration & error normalization', () => {
  it('uses http://localhost:8000 by default and >= 60s timeout', () => {
    expect(API_BASE_URL).toBe('http://localhost:8000');
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThanOrEqual(60_000);
  });

  it('normalizes 409 deliberate refusals without exposing raw status codes', () => {
    const err = normalizeApiError({
      response: {
        status: 409,
        data: {
          error: {
            code: 'FLAG_ONLY',
            message: 'an FIR only flags the worker for review; it never changes the clearance',
          },
        },
      },
    });
    expect(err.kind).toBe('refusal');
    expect(err.code).toBe('FLAG_ONLY');
    expect(err.userMessage).toBe(
      'an FIR only flags the worker for review; it never changes the clearance'
    );
  });

  it('normalizes 504 SETHU_TIMEOUT, 429, 503, 500, and network unreachable', () => {
    expect(
      normalizeApiError({
        response: { status: 504, data: { error: { code: 'SETHU_TIMEOUT' } } },
      }).kind
    ).toBe('timeout');

    expect(
      normalizeApiError({
        response: { status: 429, data: {} },
      }).userMessage
    ).toBe('Sethu is busy, try again.');

    expect(
      normalizeApiError({
        response: { status: 503, data: {} },
      }).userMessage
    ).toBe('Sethu is unreachable, try again.');

    expect(
      normalizeApiError({
        response: { status: 500, data: {} },
      }).userMessage
    ).toBe('Something went wrong. Nothing was changed.');

    expect(normalizeApiError({ code: 'ERR_NETWORK' }).userMessage).toBe(
      'Backend not reachable'
    );
  });
});

