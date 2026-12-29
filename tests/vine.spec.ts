import { expect, test } from '@playwright/test'
import { makeVine } from '../src/vine'

test('both vine meshes have spreading roots and a leafy upper crown', () => {
  const densities = [true, false].map((low) => {
    const vine = makeVine(low)
    const g = vine.geometry
    const position = g.getAttribute('position')
    const part = g.getAttribute('part')
    let leftRoot = false,
      rightRoot = false,
      leftLeaf = false,
      rightLeaf = false
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i)
      if (part.getX(i) > 0 && y > 4) {
        if (x > 4) rightLeaf = true
        if (x < -4) leftLeaf = true
      } else if (y < -4) {
        if (x > 4) rightRoot = true
        if (x < -4) leftRoot = true
      }
    }
    expect(leftRoot && rightRoot && leftLeaf && rightLeaf).toBeTruthy()
    expect(Object.values(g.attributes).every((a) => a.array.every(Number.isFinite))).toBeTruthy()
    expect(g.index?.array.every((i) => i >= 0 && i < position.count)).toBeTruthy()
    const result = position.count
    g.dispose()
    vine.material.dispose()
    return result
  })
  expect(densities[0]).toBeLessThan(densities[1])
})
