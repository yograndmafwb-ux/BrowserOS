import { describe, expect, it } from 'bun:test'
import {
  ConversationIdParamSchema,
  SessionIdParamSchema,
  SessionIdSchema,
} from '../../../src/api/utils/validation'

describe('SessionIdSchema', () => {
  it('accepts valid alphanumeric session ids', () => {
    expect(SessionIdSchema.parse('abc123')).toBe('abc123')
    expect(SessionIdSchema.parse('session-1')).toBe('session-1')
    expect(SessionIdSchema.parse('test_id')).toBe('test_id')
    expect(SessionIdSchema.parse('A-z_0')).toBe('A-z_0')
  })

  it('rejects empty string', () => {
    expect(() => SessionIdSchema.parse('')).toThrow()
  })

  it('rejects strings with invalid characters', () => {
    expect(() => SessionIdSchema.parse('foo bar')).toThrow()
    expect(() => SessionIdSchema.parse('foo/bar')).toThrow()
    expect(() => SessionIdSchema.parse('id@#$')).toThrow()
    expect(() => SessionIdSchema.parse('<script>')).toThrow()
  })

  it('rejects strings exceeding max length', () => {
    const longId = 'a'.repeat(129)
    expect(() => SessionIdSchema.parse(longId)).toThrow()
  })

  it('accepts strings at max length', () => {
    const maxId = 'a'.repeat(128)
    expect(SessionIdSchema.parse(maxId)).toBe(maxId)
  })

  it('rejects non-string inputs', () => {
    expect(() => SessionIdSchema.parse(123)).toThrow()
    expect(() => SessionIdSchema.parse(null)).toThrow()
    expect(() => SessionIdSchema.parse(undefined)).toThrow()
  })
})

describe('SessionIdParamSchema', () => {
  it('accepts valid param object', () => {
    const result = SessionIdParamSchema.parse({ id: 'valid-id' })
    expect(result.id).toBe('valid-id')
  })

  it('rejects missing id field', () => {
    expect(() => SessionIdParamSchema.parse({})).toThrow()
  })

  it('rejects invalid id', () => {
    expect(() => SessionIdParamSchema.parse({ id: '' })).toThrow()
  })
})

describe('ConversationIdParamSchema', () => {
  it('accepts valid UUID', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000'
    const result = ConversationIdParamSchema.parse({ conversationId: uuid })
    expect(result.conversationId).toBe(uuid)
  })

  it('rejects non-UUID strings', () => {
    expect(() =>
      ConversationIdParamSchema.parse({ conversationId: 'not-a-uuid' }),
    ).toThrow()
  })

  it('rejects missing conversationId', () => {
    expect(() => ConversationIdParamSchema.parse({})).toThrow()
  })
})
