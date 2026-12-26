// Stable rotation. Do not reorder or extend v1 after launch. Use a dated cutover for v2.
const reflections = [
  'A hand held out in kindness changes the shape of a day.',
  'Even the moon takes its time becoming whole.',
  'Leave a little room in your plans for wonder.',
  'A soft word can travel farther than you will ever know.',
  'The sky makes space for every kind of weather.',
  'I can begin again in the middle of a sentence.',
  'Some days the kindest thing I carry home is silence.',
  'Rest is a place you can visit before the work is done.',
  'Notice one small thing that stayed when the day got hard.',
  'Let the next person you meet feel a little less alone.',
  'There is a quiet courage in asking someone to stay.',
  'The lake holds the whole sky without reaching for it.',
  'Offer yourself the patience you give a growing seed.',
  'Make one corner of the world gentler today.',
  'You can put a worry down without losing what you love.',
  'A slower step might show you who is walking beside you.',
  'Sometimes a gift begins with an empty hour and a full ear.',
  'Give the people you love a little of your unhurried time.',
  'The light on the water begins with a single ripple.',
  'I can be grateful for today and still hope for tomorrow.',
  'A small act of care can outlive the moment that made it.',
  'Leave a light on for the part of you still finding its way.',
  'Listen long enough for the quietest voice in the room.',
  'You are allowed to grow in a direction you never planned.',
  'The evening asks for nothing except that you arrive.',
  'There is space between what happened and what I choose next.',
  'A seat at your table can be a whole world to someone.',
  'Let one beautiful thing interrupt your hurry.',
  'We learn the weight of kindness when someone shares a load.',
  'The first breath of the morning belongs entirely to you.',
  'Hold a little sunlight in reserve for someone on the road.',
  'A moment of attention is a gift with no wrapping.',
]
const calendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
export function easternDay(time = new Date()) {
  return calendar.format(time)
}
export function shiftDay(day: string, n: number) {
  return new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10)
}
export function longDate(day: string) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function edition(day: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(day) || shiftDay(day, 0) !== day) throw Error('Invalid edition date')
  const serial = Date.parse(day + 'T00:00:00Z') / 86400000
  return {
    tokenname: 'HWSoul' + day.replaceAll('-', ''),
    displayname: 'HappyWorld Soul • ' + day,
    description: reflections[serial % reflections.length],
    serial,
  }
}

// Self-contained vector print. No external images, scripts or font requests.
export function printSvg(day: string) {
  const { description, serial } = edition(day)
  let seed = serial
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const hue = (serial * 137) % 360
  const tone = (delta: number, light: number) =>
    'hsl(' + ((hue + delta) % 360) + ', 66%, ' + light + '%)'
  const lines = ['']
  for (const word of description.split(' ')) {
    if (lines.at(-1)!.length + word.length > 22) lines.push('')
    lines[lines.length - 1] = (lines.at(-1) + ' ' + word).trim()
  }
  const stars = Array.from(
    { length: 125 },
    () =>
      '<circle cx="' +
      Math.floor(random() * 1200) +
      '" cy="' +
      Math.floor(random() * 830) +
      '" r="' +
      (1 + random() * 1.6).toFixed(1) +
      '" opacity="' +
      (0.2 + 0.6 * random()).toFixed(1) +
      '"/>',
  )
  const hills = Array.from({ length: 7 }, (_, j) => {
    let d = 'M0 1200'
    const a = random() * 6,
      b = random() * 8
    for (let i = 0; i <= 1200; i += 6) {
      const y =
        797 +
        j * 43 +
        65 * Math.sin(i / 203 + a) +
        28 * Math.sin(i / 93 + b) +
        10 * Math.cos(i / 24 + a) +
        random() * 7
      d += ' L' + i + ' ' + Math.round(y)
    }
    return '<path d="' + d + 'L1200 1200Z" fill="' + tone(9 * j, 33 - 4 * j) + '"/>'
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200">
  <title>HappyWorld Soul • ${day}</title><defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#03061c"/><stop offset=".4" stop-color="${tone(12, 21)}"/><stop offset=".73" stop-color="${tone(66, 77)}"/></linearGradient>
  <radialGradient id="sun"><stop stop-color="#fffac7"/><stop offset="1" stop-color="#ffcca9" stop-opacity="0"/></radialGradient>
  </defs><rect width="1200" height="1200" fill="url(#sky)"/>
  <g fill="#fffcf8" text-anchor="middle">${stars.join('')}
  <circle cx="600" cy="799" r="335" fill="url(#sun)"/><circle cx="600" cy="799" r="143" fill="#fff6cf"/>
  ${[170, 196, 238, 312].map((r) => '<circle cx="600" cy="799" fill="none" stroke="#fff" stroke-opacity=".45" r="' + r + '"/>').join('')}
  ${hills.join('')}
  <g font-family="monospace" letter-spacing="7" font-size="25">
  <text x="600" y="111">HAPPYWORLD  /  SOUL</text><text x="600" y="1145">${day}</text></g>
  <g font-family="Georgia,serif" font-size="74" font-style="italic">
  ${lines.map((line, i) => '<text x="600" y="' + (343 + (i - (lines.length - 1) / 2) * 84) + '">' + line + '</text>').join('')}</g>
  </g></svg>`
}

export function studioDraft(day: string, svgBase64: string) {
  const { tokenname, displayname, description } = edition(day)
  return {
    tokenname,
    displayname,
    description,
    previewImageNft: { mimetype: 'image/svg+xml', fileFromBase64: svgBase64 },
  }
}
