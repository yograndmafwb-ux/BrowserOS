import { describe, expect, it } from 'bun:test'
import { buildToolLabel } from '../../src/tools/tool-label-registry'

describe('buildToolLabel', () => {
  describe('verb overrides', () => {
    it('returns curated verb for known tools', () => {
      expect(buildToolLabel('navigate_page').label).toBe('Navigated to')
      expect(buildToolLabel('click').label).toBe('Clicked')
      expect(buildToolLabel('take_snapshot').label).toBe(
        'Captured page snapshot',
      )
      expect(buildToolLabel('web_search').label).toBe('Searched the web')
    })

    it('strips browseros__ prefix', () => {
      const result = buildToolLabel('browseros__navigate_page')
      expect(result.label).toBe('Navigated to')
    })

    it('strips mcp_ prefix', () => {
      const result = buildToolLabel('mcp_click')
      expect(result.label).toBe('Clicked')
    })
  })

  describe('humanized fallback', () => {
    it('humanizes unknown snake_case tool names', () => {
      const result = buildToolLabel('do_something_cool')
      expect(result.label).toBe('Do something cool')
    })

    it('humanizes single-word tool names', () => {
      const result = buildToolLabel('frobnicate')
      expect(result.label).toBe('Frobnicate')
    })

    it('humanizes hyphenated names', () => {
      const result = buildToolLabel('run-tests')
      expect(result.label).toBe('Run tests')
    })
  })

  describe('subject extraction', () => {
    it('extracts URL subject for navigate_page', () => {
      const result = buildToolLabel('navigate_page', {
        url: 'https://example.com/path',
      })
      expect(result.subject).toContain('example.com')
    })

    it('extracts action for navigate_page back/forward/reload', () => {
      expect(buildToolLabel('navigate_page', { action: 'back' }).subject).toBe(
        'back',
      )
      expect(
        buildToolLabel('navigate_page', { action: 'forward' }).subject,
      ).toBe('forward')
      expect(
        buildToolLabel('navigate_page', { action: 'reload' }).subject,
      ).toBe('reload')
    })

    it('extracts query for web_search', () => {
      const result = buildToolLabel('web_search', { query: 'bun test runner' })
      expect(result.subject).toContain('bun test runner')
    })

    it('extracts element for click', () => {
      const result = buildToolLabel('click', { element: 'e5' })
      expect(result.subject).toBe('e5')
    })

    it('extracts element and text for fill', () => {
      const result = buildToolLabel('fill', {
        element: 'e3',
        text: 'hello world',
      })
      expect(result.subject).toContain('e3')
      expect(result.subject).toContain('hello world')
    })

    it('extracts coordinates for click_at', () => {
      const result = buildToolLabel('click_at', { x: 100, y: 200 })
      expect(result.subject).toBe('100, 200')
    })

    it('extracts key for press_key', () => {
      const result = buildToolLabel('press_key', { key: 'Enter' })
      expect(result.subject).toBe('Enter')
    })

    it('extracts basename for read_file', () => {
      const result = buildToolLabel('read_file', {
        path: '/home/user/docs/readme.md',
      })
      expect(result.subject).toBe('readme.md')
    })

    it('extracts server and action for execute_action', () => {
      const result = buildToolLabel('execute_action', {
        server_name: 'github',
        action_name: 'create_issue',
      })
      expect(result.subject).toBe('github · create_issue')
    })

    it('extracts drag coordinates', () => {
      const result = buildToolLabel('drag_at', {
        fromX: 10,
        fromY: 20,
        toX: 100,
        toY: 200,
      })
      expect(result.subject).toBe('10, 20 → 100, 200')
    })

    it('returns undefined subject for unknown tools', () => {
      const result = buildToolLabel('unknown_tool', { foo: 'bar' })
      expect(result.subject).toBeUndefined()
    })

    it('returns undefined subject when no input provided', () => {
      const result = buildToolLabel('click')
      expect(result.subject).toBeUndefined()
    })
  })

  describe('URL formatting', () => {
    it('truncates long URLs', () => {
      const longPath = `/very/long/path/${'a'.repeat(100)}`
      const result = buildToolLabel('new_page', {
        url: `https://example.com${longPath}`,
      })
      expect(result.subject?.length).toBeLessThanOrEqual(60)
    })

    it('strips protocol from displayed URL', () => {
      const result = buildToolLabel('new_page', {
        url: 'https://example.com/page',
      })
      expect(result.subject).not.toContain('https://')
      expect(result.subject).toContain('example.com/page')
    })
  })
})
