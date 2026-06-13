import { describe, expect, it } from 'bun:test'
import { RefMap } from '../../src/browser/core/snapshot/refs'

describe('RefMap', () => {
  it('mints sequential refs starting at e1', () => {
    const refs = new RefMap()
    const r1 = refs.mint({ backendNodeId: 1, role: 'button', name: 'OK' })
    const r2 = refs.mint({ backendNodeId: 2, role: 'link', name: 'Home' })
    expect(r1).toBe('e1')
    expect(r2).toBe('e2')
  })

  it('stores and retrieves entries by ref', () => {
    const refs = new RefMap()
    refs.mint({ backendNodeId: 42, role: 'button', name: 'Submit' })
    const entry = refs.get('e1')
    expect(entry).toBeDefined()
    expect(entry?.backendNodeId).toBe(42)
    expect(entry?.role).toBe('button')
    expect(entry?.name).toBe('Submit')
    expect(entry?.nth).toBe(0)
    expect(entry?.frameId).toBeUndefined()
  })

  it('returns undefined for unknown ref', () => {
    const refs = new RefMap()
    expect(refs.get('e999')).toBeUndefined()
  })

  it('tracks size', () => {
    const refs = new RefMap()
    expect(refs.size).toBe(0)
    refs.mint({ backendNodeId: 1, role: 'button', name: 'A' })
    refs.mint({ backendNodeId: 2, role: 'button', name: 'B' })
    expect(refs.size).toBe(2)
  })

  it('assigns incrementing nth for duplicate (frameId, role, name)', () => {
    const refs = new RefMap()
    const r1 = refs.mint({ backendNodeId: 1, role: 'button', name: 'Save' })
    const r2 = refs.mint({ backendNodeId: 2, role: 'button', name: 'Save' })
    const r3 = refs.mint({ backendNodeId: 3, role: 'button', name: 'Save' })

    expect(refs.get(r1)?.nth).toBe(0)
    expect(refs.get(r2)?.nth).toBe(1)
    expect(refs.get(r3)?.nth).toBe(2)
  })

  it('scopes nth counter by frameId', () => {
    const refs = new RefMap()
    refs.mint({
      backendNodeId: 1,
      role: 'button',
      name: 'OK',
      frameId: 'frame-a',
    })
    refs.mint({
      backendNodeId: 2,
      role: 'button',
      name: 'OK',
      frameId: 'frame-b',
    })

    const entry1 = refs.get('e1')
    const entry2 = refs.get('e2')
    expect(entry1?.nth).toBe(0)
    expect(entry1?.frameId).toBe('frame-a')
    expect(entry2?.nth).toBe(0)
    expect(entry2?.frameId).toBe('frame-b')
  })

  it('scopes nth counter by role', () => {
    const refs = new RefMap()
    refs.mint({ backendNodeId: 1, role: 'button', name: 'X' })
    refs.mint({ backendNodeId: 2, role: 'link', name: 'X' })

    expect(refs.get('e1')?.nth).toBe(0)
    expect(refs.get('e2')?.nth).toBe(0)
  })

  it('exposes byRef map for iteration', () => {
    const refs = new RefMap()
    refs.mint({ backendNodeId: 1, role: 'button', name: 'A' })
    refs.mint({ backendNodeId: 2, role: 'link', name: 'B' })

    const entries = [...refs.byRef.values()]
    expect(entries).toHaveLength(2)
    expect(entries.map((e) => e.ref)).toEqual(['e1', 'e2'])
  })
})
