import { describe, expect, it } from 'bun:test'
import { sanitize, sanitizeEvent } from '../src/sentry/sanitize'

describe('sanitize', () => {
  it('returns null/undefined unchanged', () => {
    expect(sanitize(null)).toBeNull()
    expect(sanitize(undefined)).toBeUndefined()
  })

  it('returns primitives unchanged', () => {
    expect(sanitize('hello')).toBe('hello')
    expect(sanitize(42)).toBe(42)
    expect(sanitize(true)).toBe(true)
  })

  it('redacts keys matching sensitive patterns', () => {
    const input = {
      username: 'alice',
      apiKey: 'sk-secret-123',
      password: 'hunter2',
      Authorization: 'Bearer tok',
    }
    const result = sanitize(input)
    expect(result).toEqual({
      username: 'alice',
      apiKey: '[REDACTED]',
      password: '[REDACTED]',
      Authorization: '[REDACTED]',
    })
  })

  it('redacts case-insensitively', () => {
    const input = { AWS_SECRET_ACCESS_KEY: 'abc', SessionToken: '123' }
    const result = sanitize(input)
    expect(result.AWS_SECRET_ACCESS_KEY).toBe('[REDACTED]')
    expect(result.SessionToken).toBe('[REDACTED]')
  })

  it('recurses into nested objects', () => {
    const input = {
      outer: {
        safe: 'ok',
        inner: { token: 'leaked' },
      },
    }
    const result = sanitize(input) as typeof input
    expect(result.outer.safe).toBe('ok')
    expect(result.outer.inner.token).toBe('[REDACTED]')
  })

  it('recurses into arrays', () => {
    const input = [{ credential: 'x' }, { name: 'y' }]
    const result = sanitize(input)
    expect(result).toEqual([{ credential: '[REDACTED]' }, { name: 'y' }])
  })

  it('does not mutate the original object', () => {
    const input = { secret: 'value' }
    sanitize(input)
    expect(input.secret).toBe('value')
  })

  it('handles deeply nested structures', () => {
    const input = { a: { b: { c: { api_key: 'deep' } } } }
    const result = sanitize(input) as typeof input
    expect(result.a.b.c.api_key).toBe('[REDACTED]')
  })
})

describe('sanitizeEvent', () => {
  it('sanitizes breadcrumb data', () => {
    const event = {
      breadcrumbs: [
        { category: 'fetch', data: { url: 'http://x', authorization: 'tok' } },
        { category: 'console', data: { message: 'hello' } },
      ],
    }
    const result = sanitizeEvent(event)
    expect(result.breadcrumbs[0].data.authorization).toBe('[REDACTED]')
    expect(result.breadcrumbs[1].data.message).toBe('hello')
  })

  it('sanitizes contexts', () => {
    const event = {
      contexts: { request: { apiKey: 'secret', method: 'GET' } },
    }
    const result = sanitizeEvent(event) as typeof event
    expect(result.contexts.request.apiKey).toBe('[REDACTED]')
    expect(result.contexts.request.method).toBe('GET')
  })

  it('sanitizes extra data', () => {
    const event = { extra: { password: 'pw', debug: true } }
    const result = sanitizeEvent(event) as typeof event
    expect(result.extra.password).toBe('[REDACTED]')
    expect(result.extra.debug).toBe(true)
  })

  it('sanitizes stack frame vars', () => {
    const event = {
      exception: {
        values: [
          {
            stacktrace: {
              frames: [{ vars: { token: 'leak', count: 1 } }],
            },
          },
        ],
      },
    }
    const result = sanitizeEvent(event) as typeof event
    expect(result.exception.values[0].stacktrace.frames[0].vars.token).toBe(
      '[REDACTED]',
    )
    expect(result.exception.values[0].stacktrace.frames[0].vars.count).toBe(1)
  })

  it('handles events with no sensitive fields', () => {
    const event = { message: 'test', level: 'info' }
    const result = sanitizeEvent(event) as typeof event
    expect(result.message).toBe('test')
    expect(result.level).toBe('info')
  })

  it('handles events with missing optional fields', () => {
    const event = { breadcrumbs: [{ category: 'fetch' }] }
    const result = sanitizeEvent(event)
    expect(result.breadcrumbs[0].category).toBe('fetch')
  })
})
