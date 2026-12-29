import { expect, test } from '@playwright/test'
import { Mesh, Points } from 'three'
import { makeRoots, makeVine } from '../src/vine'

for (const [name, make] of [
  ['root', makeRoots],
  ['vine', makeVine],
] as const) {
  test(`${name} keeps its silhouette at both mesh densities`, () => {
    const counts = [true, false].map((low) => {
      const plant = make(low)
      const g = plant.geometry
      const pos = g.getAttribute('position')
      const part = g.getAttribute('part')
      const leafQuadrants = new Set<string>()
      const tips = new Set<number>()
      let leaves = 0
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i)
        if (part.getX(i) > 0) {
          leaves++
          if (Math.abs(y) > 4 && Math.abs(x) > 2) {
            leafQuadrants.add(`${Math.sign(x)},${Math.sign(y)}`)
          }
        } else if (y < -1.5 && Math.abs(x) > 2) {
          tips.add(Math.sign(x))
        }
      }
      if (name === 'root') {
        expect(leaves).toBe(0)
        expect(tips.size).toBe(2)
        const lights = plant.children[0] as Points
        expect(lights.isPoints).toBe(true)
        expect(lights.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
      } else {
        expect(leafQuadrants.size).toBe(4)
      }
      expect(
        Object.values(g.attributes).every(
          (a) => a.count === pos.count && a.array.every(Number.isFinite),
        ),
      ).toBe(true)
      expect(g.index?.array.every((i) => i >= 0 && i < pos.count)).toBe(true)
      plant.traverse((obj) => {
        if (obj instanceof Mesh || obj instanceof Points) {
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
      return pos.count
    })
    expect(counts[0]).toBeLessThan(counts[1])
  })
}
