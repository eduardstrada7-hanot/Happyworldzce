// Page numbers refer to the scans. "words" contains short excerpts from
// the relaxation passages. Lesson notes and prompts are HappyWorld's own.
export const original =
  'https://iapsop.com/archive/materials/wing_lessons/1930__dingle___science_of_mentalphysics.pdf#page='
const teacher =
  'https://iapsop.com/archive/materials/wing_lessons/1948__dingle___mentalphysics_preceptor_course_1.pdf#page=178'
const player = 'https://player.vimeo.com/video/'
export const harmonicFilm = player + '906936139?h=fcd7fbd06c'
export const study = [
  {
    theme: 'Inner sight',
    page: 17,
    film: '906938306?h=2d53dd7d0d',
    words: 'I imagine a Great Light',
    lineage:
      'Dingle begins seated. The head follows the breath, then the hands turn upward in stillness. His meditation moves from softening the face to seeing light with the inner eye.',
    prompt:
      'Picture a point of light above your head. As your forehead softens, what do you notice behind closed eyes?',
  },
  {
    theme: 'Wholeness',
    page: 34,
    film: '906941794?h=284c0d8862',
    words: 'I AM WHOLE',
    lineage:
      'The second key, the Complete Breath, is the foundation for practice in stillness. Dingle follows the movement of breath from low to high and closes with a series of “I am” affirmations.',
    prompt:
      'Listen for the moment before you decide something about yourself needs fixing. What is already whole?',
  },
  {
    theme: 'Reverence',
    page: 44,
    film: '906943479?h=5c324aedf4',
    words: 'I stand in reverence',
    lineage:
      'In the Triangle Breath the hands meet overhead and descend in stages. Dingle treats the body as a sacred dwelling. His closing vow asks students to take care with their thoughts, words and actions.',
    prompt:
      'Imagine your body as a place entrusted to you. What small act of care could you offer it today?',
  },
  {
    theme: 'The creator within',
    page: 59,
    source: teacher,
    film: '907049791?h=53b0e6b8ac',
    words: 'WHATEVER THE CREATOR IS, I AM.',
    lineage:
      'The upright spine and outstretched arms form a cross. Dingle asks the student to look inward for the presence of the creator. The still center is the focus of this meditation.',
    prompt:
      'Rest your attention where your hands return to your chest. Where do you feel the impulse to create?',
  },
  {
    theme: 'Living memory',
    page: 72,
    film: '907052032?h=40c5c94b5f',
    words: 'giving thanks',
    lineage:
      'Dingle pairs circular arm movements with a vivid memory of beauty. He asks the student to see the image clearly, give thanks for memory itself and allow the picture to dissolve.',
    prompt:
      'Recall one beautiful thing. Stay with one detail, perhaps the color of the sky, before letting the image fade.',
  },
  {
    theme: 'Divine love',
    page: 86,
    film: '907054274?h=c104ab9a59',
    words: 'Divine Love',
    lineage:
      'The original arm sweep travels from behind the body to overhead. In the meditation, warmth becomes a flame and light spreads outward. These are images for contemplation.',
    prompt:
      'Imagine the glow of a candle expanding beyond your hands. Who could use a little of that warmth?',
  },
  {
    theme: 'Renewal',
    page: 96,
    film: '907056320?h=d3ab84b150',
    words: 'I am Youth!',
    lineage:
      'The historical sequence uses hands at the hips and a forward bow. Dingle’s affirmation evokes youth and courage. Here, youth means the openness to begin again.',
    prompt:
      'Remember the curiosity of trying something for the first time. What would you like to learn again?',
  },
  {
    theme: 'Oneness',
    page: 110,
    film: '907058512?h=01f96280b3',
    words: 'I embrace the Whole World',
    lineage:
      'Dingle closes with movement from side to side, followed by rest. The student imagines waves of light reaching a widening circle of people and returning from every direction.',
    prompt:
      'Begin with one person. Include your neighborhood, then the wider world. Allow yourself to receive the kindness you send.',
  },
].map((s) => ({ ...s, film: player + s.film, reading: s.source || original + s.page }))
