import { describe, expect, it } from 'bun:test'
import {
  AgentExecutionError,
  HttpAgentError,
  SessionNotFoundError,
} from '../../src/agent/errors'

describe('HttpAgentError', () => {
  it('creates error with default statusCode 500', () => {
    const err = new HttpAgentError('Something went wrong')
    expect(err.message).toBe('Something went wrong')
    expect(err.statusCode).toBe(500)
    expect(err.code).toBeUndefined()
    expect(err).toBeInstanceOf(Error)
  })

  it('accepts custom statusCode and code', () => {
    const err = new HttpAgentError('Not found', 404, 'RESOURCE_NOT_FOUND')
    expect(err.statusCode).toBe(404)
    expect(err.code).toBe('RESOURCE_NOT_FOUND')
  })

  it('serializes to JSON', () => {
    const err = new HttpAgentError('Bad request', 400, 'BAD_REQUEST')
    const json = err.toJSON()
    expect(json).toEqual({
      error: {
        name: 'HttpAgentError',
        message: 'Bad request',
        code: 'BAD_REQUEST',
        statusCode: 400,
      },
    })
  })

  it('has correct name', () => {
    const err = new HttpAgentError('test')
    expect(err.name).toBe('HttpAgentError')
  })
})

describe('SessionNotFoundError', () => {
  it('creates error with 404 status and session id', () => {
    const err = new SessionNotFoundError('conv-abc')
    expect(err.statusCode).toBe(404)
    expect(err.code).toBe('SESSION_NOT_FOUND')
    expect(err.conversationId).toBe('conv-abc')
    expect(err.message).toContain('conv-abc')
    expect(err.message).toContain('not found')
  })

  it('is an instance of HttpAgentError', () => {
    const err = new SessionNotFoundError('x')
    expect(err).toBeInstanceOf(HttpAgentError)
    expect(err).toBeInstanceOf(Error)
  })

  it('serializes to JSON with correct fields', () => {
    const err = new SessionNotFoundError('conv-123')
    const json = err.toJSON()
    expect(json.error.statusCode).toBe(404)
    expect(json.error.code).toBe('SESSION_NOT_FOUND')
  })
})

describe('AgentExecutionError', () => {
  it('creates error with 500 status and execution error code', () => {
    const err = new AgentExecutionError('Agent crashed')
    expect(err.statusCode).toBe(500)
    expect(err.code).toBe('AGENT_EXECUTION_ERROR')
    expect(err.message).toBe('Agent crashed')
    expect(err.originalError).toBeUndefined()
  })

  it('preserves original error', () => {
    const original = new Error('root cause')
    const err = new AgentExecutionError('Wrapper', original)
    expect(err.originalError).toBe(original)
  })

  it('serializes to JSON with originalError message', () => {
    const original = new Error('underlying failure')
    const err = new AgentExecutionError('Execution failed', original)
    const json = err.toJSON()
    expect(json.error.originalError).toBe('underlying failure')
    expect(json.error.code).toBe('AGENT_EXECUTION_ERROR')
    expect(json.error.statusCode).toBe(500)
  })

  it('serializes to JSON without originalError when absent', () => {
    const err = new AgentExecutionError('failure')
    const json = err.toJSON()
    expect(json.error.originalError).toBeUndefined()
  })

  it('is an instance of HttpAgentError', () => {
    const err = new AgentExecutionError('test')
    expect(err).toBeInstanceOf(HttpAgentError)
    expect(err).toBeInstanceOf(Error)
  })
})
