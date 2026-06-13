import { describe, expect, it } from 'bun:test'
import { diffSnapshots } from '../../src/browser/core/snapshot/diff'

describe('diffSnapshots', () => {
  it('returns empty diff for identical input', () => {
    const snapshot = '- heading "Title"\n- button "OK" [ref=e1]'
    const result = diffSnapshots(snapshot, snapshot)
    expect(result.changed).toBe(false)
    expect(result.text).toBe('')
    expect(result.added).toBe(0)
    expect(result.removed).toBe(0)
  })

  it('returns empty diff for two empty strings', () => {
    const result = diffSnapshots('', '')
    expect(result.changed).toBe(false)
  })

  it('detects added lines', () => {
    const before = '- heading "Title"'
    const after = '- heading "Title"\n- button "New" [ref=e1]'
    const result = diffSnapshots(before, after)
    expect(result.changed).toBe(true)
    expect(result.added).toBe(1)
    expect(result.removed).toBe(0)
    expect(result.text).toContain('+ ')
    expect(result.text).toContain('1 added, 0 removed')
  })

  it('detects removed lines', () => {
    const before = '- heading "Title"\n- button "Gone" [ref=e1]'
    const after = '- heading "Title"'
    const result = diffSnapshots(before, after)
    expect(result.changed).toBe(true)
    expect(result.added).toBe(0)
    expect(result.removed).toBe(1)
    expect(result.text).toContain('- ')
    expect(result.text).toContain('0 added, 1 removed')
  })

  it('detects both added and removed lines', () => {
    const before = '- heading "Old Title"\n- button "Submit"'
    const after = '- heading "New Title"\n- button "Submit"'
    const result = diffSnapshots(before, after)
    expect(result.changed).toBe(true)
    expect(result.added).toBeGreaterThanOrEqual(1)
    expect(result.removed).toBeGreaterThanOrEqual(1)
  })

  it('collapses long unchanged regions with ellipsis', () => {
    const lines = Array.from({ length: 40 }, (_, i) => `- item "line ${i}"`)
    const before = lines.join('\n')
    const modified = [...lines]
    modified[5] = '- item "CHANGED-A"'
    modified[35] = '- item "CHANGED-B"'
    const after = modified.join('\n')

    const result = diffSnapshots(before, after, { contextRadius: 2 })
    expect(result.changed).toBe(true)
    expect(result.text).toContain('…')
  })

  it('respects custom contextRadius', () => {
    const lines = Array.from({ length: 20 }, (_, i) => `- item "line ${i}"`)
    const before = lines.join('\n')
    const modified = [...lines]
    modified[10] = '- item "CHANGED"'
    const after = modified.join('\n')

    const smallRadius = diffSnapshots(before, after, { contextRadius: 1 })
    const largeRadius = diffSnapshots(before, after, { contextRadius: 5 })
    expect(smallRadius.text.length).toBeLessThan(largeRadius.text.length)
  })

  it('handles completely different snapshots', () => {
    const before = '- heading "A"\n- button "B"'
    const after = '- link "X"\n- textbox "Y"'
    const result = diffSnapshots(before, after)
    expect(result.changed).toBe(true)
    expect(result.added).toBe(2)
    expect(result.removed).toBe(2)
  })

  it('handles adding to empty snapshot', () => {
    const result = diffSnapshots('', '- heading "New"')
    expect(result.changed).toBe(true)
    expect(result.added).toBe(1)
    expect(result.removed).toBe(0)
  })

  it('handles removing everything', () => {
    const result = diffSnapshots('- heading "Old"', '')
    expect(result.changed).toBe(true)
    expect(result.added).toBe(0)
    expect(result.removed).toBe(1)
  })

  it('includes a summary line with counts', () => {
    const before = '- a\n- b'
    const after = '- a\n- c'
    const result = diffSnapshots(before, after)
    const lastLine = result.text.split('\n').pop()
    expect(lastLine).toMatch(/\d+ added, \d+ removed/)
  })
})
