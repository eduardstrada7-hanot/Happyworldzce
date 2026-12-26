// Polar coordinates and colors sampled from the layered HappyWorld artwork.
const palette = [
  ['75e05c', '8a5ae1', '5bbbe1', '5ccce0', 'e15b64', '755be0'],
  ['0a72ef', 'e1755b', 'c1ef09', '0befa2', 'ee8b0a', '0aef56'],
  ['5be06b', 'a95ce0', '5b9ae1', '5be0cf', 'e05baa', '5a62df'],
  ['0ab7ef', 'e05b5c', '71ee0a', '09efe2', 'ef560a', '26ef0b'],
  ['5be08f', 'c55be1', '5b84e0', '5be0b3', 'e15bd6', '5b71e0'],
]
export const rings = [168, 124, 31]
export const bands = palette.map((row, j) =>
  row.map((color, i) => {
    const a = ((i + (j % 2) * 0.5) * Math.PI) / 3,
      r = [168, 153, 124, 95, 55][j]
    return {
      x: +(r * Math.cos(a)).toFixed(2),
      y: +(r * Math.sin(a)).toFixed(2),
      color: '#' + color,
      radius: [7.75, 10, 12, 14, 24][j],
    }
  }),
)
export const links = bands.slice(0, 4).flatMap((row, j) =>
  row.flatMap((from, i) => {
    const ends = [row[(i + 2) % 6]]
    if (j === 0) ends.push(bands[1][i], bands[1][(i + 5) % 6])
    if (j === 2) ends.push(row[(i + 1) % 6])
    return ends.map((to) => ({ from, to }))
  }),
)
export const lines = links
  .map(({ from, to }) => 'M' + from.x + ' ' + from.y + 'L' + to.x + ' ' + to.y)
  .join('')
