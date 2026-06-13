import { describe, expect, it } from 'bun:test'
import { serializeError } from '../../src/lib/serialize-error'

describe('serializeError', () => {
  it('serializes a basic Error', () => {
    const err = new Error('Something failed')
    const result = serializeError(err)
    expect(result.message).toBe('Something failed')
    expect(result.stack).toBeDefined()
    expect(typeof result.stack).toBe('string')
  })

  it('handles non-Error values by converting to string', () => {
    expect(serializeError('string error')).toEqual({ message: 'string error' })
    expect(serializeError(42)).toEqual({ message: '42' })
    expect(serializeError(null)).toEqual({ message: 'null' })
    expect(serializeError(undefined)).toEqual({ message: 'undefined' })
  })

  it('handles objects that are not Error instances', () => {
    const result = serializeError({ code: 'ERR' })
    expect(result.message).toBe('[object Object]')
  })

  it('recursively serializes error.cause', () => {
    const root = new Error('root cause')
    const wrapper = new Error('wrapper', { cause: root })
    const result = serializeError(wrapper)
    expect(result.message).toBe('wrapper')
    expect(result.cause).toBeDefined()
    const cause = result.cause as Record<string, unknown>
    expect(cause.message).toBe('root cause')
    expect(cause.stack).toBeDefined()
  })

  it('handles deeply nested causes', () => {
    const level0 = new Error('level 0')
    const level1 = new Error('level 1', { cause: level0 })
    const level2 = new Error('level 2', { cause: level1 })
    const result = serializeError(level2)
    expect(result.message).toBe('level 2')
    const cause1 = result.cause as Record<string, unknown>
    expect(cause1.message).toBe('level 1')
    const cause0 = cause1.cause as Record<string, unknown>
    expect(cause0.message).toBe('level 0')
    expect(cause0.cause).toBeUndefined()
  })

  it('handles Error with non-Error cause', () => {
    const err = new Error('with string cause', { cause: 'bad input' })
    const result = serializeError(err)
    const cause = result.cause as Record<string, unknown>
    expect(cause.message).toBe('bad input')
  })

  it('omits cause when not present', () => {
    const err = new Error('no cause')
    const result = serializeError(err)
    expect(result.cause).toBeUndefined()
  })
})
