// Editorial tags describe a featured program, not every activity of an organization.
// Source: the profile's website in roster.json, plus the program links below.
export const methods = {
  crisis: 'Emergency response',
  aid: 'Direct services',
  build: 'Building & repairs',
  teach: 'Training & education',
  fund: 'Funding & loans',
  policy: 'Advocacy & policy',
  study: 'Research & monitoring',
  prevent: 'Prevention',
  protect: 'Conservation',
}
export const groups = {
  children: 'Children & youth',
  women: 'Women & girls',
  families: 'Families',
  displaced: 'Displaced people',
  seniors: 'Older adults',
  patients: 'Patients',
  students: 'Students',
  communities: 'Local communities',
  workers: 'Health workers',
  wildlife: 'Animals',
  nature: 'Habitats',
}
export type Method = keyof typeof methods
export type Group = keyof typeof groups
export type Program = {
  how: Method[]
  who: Group[]
  terms: string
  evidence?: { text: string; url: string }
}
const program = (
  how: Method[],
  who: Group[],
  terms: string,
  evidence?: Program['evidence'],
): Program => ({ how, who, terms, evidence })

export const programs: Record<string, Program> = {
  'charity-water': program(
    ['build', 'study'],
    ['families', 'communities'],
    'drilling wells filters taps safe drinking water maintenance partners',
    {
      text: 'Local partners build water systems and check that they continue to work.',
      url: 'https://www.charitywater.org/our-approach',
    },
  ),
  'water-org': program(
    ['fund'],
    ['families', 'communities'],
    'household financing loans toilets taps microfinance watercredit sanitation',
    {
      text: 'WaterCredit uses small loans to finance household water and sanitation.',
      url: 'https://water.org/faq/',
    },
  ),
  wateraid: program(
    ['build', 'prevent'],
    ['communities', 'students', 'families'],
    'toilets sanitation hygiene drinking water schools handwashing',
  ),
  'water-project': program(
    ['build', 'study'],
    ['communities', 'children', 'students'],
    'school drilling wells pump repair maintenance drinking water africa kenya boreholes',
    {
      text: 'At Fuvale Primary School in Kenya, the project includes a borehole, a hand pump and ongoing checks.',
      url: 'https://thewaterproject.org/community/projects/kenya/new-borehole-wash-project-410027/',
    },
  ),
  'water-for-people': program(
    ['build', 'prevent'],
    ['communities'],
    'district sanitation local government infrastructure long term',
  ),
  'water-for-good': program(
    ['build', 'prevent'],
    ['communities'],
    'africa rural well maintenance repair drinking water pump',
    {
      text: 'Maintenance networks help keep rural water points functioning after installation.',
      url: 'https://www.waterforgood.org/sustainability-models/',
    },
  ),
  'water-mission': program(
    ['crisis', 'build'],
    ['displaced', 'communities'],
    'disaster drinking water refugee camps engineering emergency',
    {
      text: 'Response teams bring safe water and sanitation to communities after disasters.',
      url: 'https://watermission.org/disaster-response',
    },
  ),
  water4: program(
    ['teach', 'build'],
    ['communities'],
    'water businesses entrepreneurs local jobs africa',
  ),
  'water-is-life': program(
    ['teach', 'prevent'],
    ['communities'],
    'drinking water hygiene education africa latin america',
  ),
  water1st: program(
    ['build'],
    ['families', 'communities'],
    'household pipes taps clean drinking water homes',
  ),
  msf: program(
    ['crisis', 'aid'],
    ['patients', 'displaced'],
    'outbreaks field doctors conflict disaster treatment medical care medecins sans frontieres',
  ),
  'direct-relief': program(
    ['crisis', 'aid'],
    ['workers', 'patients'],
    'medicines medical supplies protective equipment clinics first responders',
  ),
  americares: program(['crisis', 'aid'], ['patients', 'workers'], 'disaster clinic medicine recovery'),
  pih: program(
    ['aid', 'teach'],
    ['workers', 'communities', 'patients'],
    'health systems community clinics access training staff',
  ),
  imc: program(
    ['crisis', 'teach', 'aid'],
    ['workers', 'patients'],
    'first responders emergency medicine local training',
  ),
  'project-hope': program(
    ['teach', 'crisis'],
    ['workers', 'women', 'children'],
    'newborn infant maternal health mothers supplies disaster',
  ),
  'mercy-ships': program(
    ['aid', 'teach'],
    ['patients', 'workers'],
    'hospital ships surgery volunteer surgeons',
  ),
  'operation-smile': program(
    ['aid', 'teach'],
    ['patients', 'children', 'workers'],
    'cleft lip palate surgery children',
  ),
  'fistula-foundation': program(
    ['fund', 'aid'],
    ['patients', 'women'],
    'surgery fistula childbirth maternal health mothers',
  ),
  orbis: program(['teach', 'prevent'], ['patients', 'workers'], 'eye care blindness sight vision'),
  wwf: program(
    ['protect', 'prevent'],
    ['wildlife', 'nature', 'communities'],
    'wildlife biodiversity forests rivers oceans endangered species',
  ),
  wcs: program(
    ['protect', 'study'],
    ['wildlife', 'nature'],
    'wildlife science habitat field conservation sea',
  ),
  awf: program(
    ['protect'],
    ['wildlife', 'nature', 'communities'],
    'africa habitat corridors livelihoods',
  ),
  panthera: program(
    ['protect', 'study'],
    ['wildlife', 'nature'],
    'wild cats tigers lions habitats conflict',
  ),
  'save-the-elephants': program(
    ['study', 'protect'],
    ['wildlife', 'communities'],
    'elephants movement herds coexistence',
  ),
  'jane-goodall': program(
    ['study', 'protect', 'teach'],
    ['wildlife', 'nature', 'children'],
    'chimpanzees forest primates youth education',
  ),
  defenders: program(
    ['policy', 'protect'],
    ['wildlife', 'nature'],
    'species recovery habitat north america endangered protection',
  ),
  ifaw: program(['aid', 'protect'], ['wildlife', 'nature'], 'injured animal rescue rehabilitation'),
  wildnet: program(
    ['fund', 'protect'],
    ['communities', 'wildlife'],
    'local conservationists field projects endangered species',
  ),
  fossey: program(
    ['study', 'protect'],
    ['wildlife', 'nature'],
    'mountain gorillas great apes primates forest research',
  ),
  unicef: program(
    ['crisis', 'fund', 'policy'],
    ['children', 'students'],
    'vaccines nutrition clean water emergency education',
  ),
  'save-the-children': program(
    ['crisis', 'aid', 'teach'],
    ['children', 'students'],
    'education early learning safety emergency relief child health united states',
  ),
  childfund: program(
    ['prevent', 'teach'],
    ['children', 'communities'],
    'child protection learning safety skills',
  ),
  sos: program(
    ['aid', 'prevent'],
    ['children', 'families'],
    'family separation alternative care parents',
  ),
  'make-a-wish': program(
    ['aid'],
    ['children', 'patients', 'families'],
    'wish critical illness children',
  ),
  cdf: program(
    ['policy', 'teach'],
    ['children', 'communities'],
    'rights child protection youth leadership learning policy',
  ),
  bbbs: program(['teach', 'prevent'], ['children'], 'youth mentoring mentors big brothers sisters'),
  plan: program(
    ['teach', 'policy'],
    ['women', 'children', 'students'],
    'girls education safety equality',
  ),
  'world-vision': program(
    ['crisis', 'aid'],
    ['families', 'children', 'communities'],
    'nutrition clean water child health livelihoods',
  ),
  'covenant-house': program(
    ['aid', 'crisis'],
    ['children', 'displaced'],
    'youth homelessness shelter meals jobs housing',
  ),
  irc: program(
    ['crisis', 'aid'],
    ['displaced', 'families'],
    'refugees resettlement disaster conflict health services',
  ),
  asap: program(['policy', 'teach'], ['displaced'], 'asylum seekers legal information united states'),
  hias: program(['aid', 'prevent'], ['displaced'], 'mental health legal help refugee protection'),
  'refugees-international': program(
    ['study', 'policy'],
    ['displaced'],
    'refugee rights displacement policy governments',
  ),
  nrc: program(
    ['crisis', 'aid'],
    ['displaced', 'students'],
    'legal information shelter education clean water refugees',
  ),
  drc: program(
    ['aid', 'crisis'],
    ['displaced', 'communities'],
    'refugees safety emergency relief livelihoods employment',
  ),
  wrc: program(
    ['study', 'policy'],
    ['displaced', 'women'],
    'refugee women girls safety health economic opportunities',
  ),
  'global-refuge': program(
    ['aid'],
    ['displaced', 'families'],
    'immigration refugee resettlement jobs housing',
  ),
  refugepoint: program(['aid'], ['displaced'], 'refugees resettlement independent livelihoods'),
  uscri: program(
    ['aid'],
    ['displaced', 'families', 'children'],
    'immigrants refugees settlement resettlement legal help',
  ),
  wck: program(
    ['crisis', 'aid'],
    ['displaced', 'communities'],
    'disaster kitchens emergency fresh meals food volunteer cooking',
  ),
  'feeding-america': program(
    ['aid'],
    ['families', 'communities'],
    'united states local food banks pantries hunger',
  ),
  'action-against-hunger': program(
    ['aid', 'prevent'],
    ['children', 'families'],
    'malnutrition treatment food farming clean water',
  ),
  'wfp-usa': program(
    ['crisis', 'fund'],
    ['communities', 'children', 'students'],
    'school meals emergency food farmers world food programme',
  ),
  'hunger-project': program(
    ['teach', 'prevent'],
    ['women', 'communities'],
    'food security farming leadership nutrition women',
  ),
  'rise-against-hunger': program(
    ['aid', 'teach'],
    ['families', 'communities'],
    'volunteer meal packing farming local food production',
  ),
  gfng: program(
    ['aid', 'prevent'],
    ['communities'],
    'food rescue food banks waste surplus distribution',
  ),
  'meals-on-wheels': program(
    ['aid'],
    ['seniors'],
    'food meal delivery home loneliness elderly seniors',
  ),
  fmsc: program(['aid'], ['children', 'communities'], 'food volunteer packing meals hungry children'),
  'marys-meals': program(
    ['aid'],
    ['children', 'students'],
    'school meals education nutrition food kenya africa',
    {
      text: 'The Kenya program serves food to children at school.',
      url: 'https://www.marysmealsusa.org/what-we-do/where-we-work/kenya?page=0',
    },
  ),
  'room-to-read': program(
    ['teach'],
    ['women', 'children', 'students'],
    'literacy reading books girls secondary school',
  ),
  'pencils-of-promise': program(
    ['build', 'teach'],
    ['students', 'children'],
    'classroom construction schools sanitation clean water teachers',
  ),
  donorschoose: program(
    ['fund'],
    ['children', 'students'],
    'school teachers classroom supplies books materials',
  ),
  malala: program(
    ['policy', 'fund'],
    ['women', 'students', 'children'],
    'girls secondary education school advocacy',
  ),
  khan: program(['teach'], ['students'], 'online free classes learning lessons digital education'),
  pratham: program(['teach'], ['children', 'students'], 'india literacy reading math job skills'),
  tfa: program(
    ['teach'],
    ['students', 'children'],
    'teachers tutoring public schools community education',
  ),
  worldreader: program(
    ['teach'],
    ['children', 'families'],
    'literacy online digital books reading booksmart',
  ),
  'first-book': program(
    ['aid'],
    ['children', 'students'],
    'teachers supplies books low income classroom',
  ),
  camfed: program(
    ['teach', 'prevent'],
    ['women', 'students', 'children'],
    'rural africa girls school education mentoring',
  ),
  habitat: program(
    ['build'],
    ['families', 'communities'],
    'affordable housing home building repairs volunteers',
  ),
  shelterbox: program(
    ['crisis', 'aid'],
    ['families', 'displaced'],
    'emergency shelter disaster conflict refugee families',
  ),
  enterprise: program(
    ['fund', 'policy'],
    ['communities'],
    'affordable housing financing community development',
  ),
  rebuilding: program(
    ['build', 'prevent'],
    ['families', 'communities'],
    'home repair accessible housing accessibility volunteering',
  ),
  csh: program(['fund', 'build'], ['communities'], 'permanent supportive housing services'),
  'community-solutions': program(
    ['study', 'aid'],
    ['communities'],
    'homelessness housing outreach data',
  ),
  nlihc: program(
    ['study', 'policy'],
    ['families', 'communities'],
    'housing affordability low income advocacy research',
  ),
  'mercy-housing': program(
    ['build', 'aid'],
    ['families', 'communities'],
    'affordable housing construction resident services',
  ),
  'family-promise': program(
    ['crisis', 'prevent', 'aid'],
    ['families', 'children'],
    'family homelessness prevention housing emergency shelter',
  ),
  'new-story': program(['build'], ['families', 'communities'], 'low income land ownership homes'),
  oceana: program(
    ['policy', 'protect', 'study'],
    ['nature', 'wildlife'],
    'ocean plastic pollution overfishing marine policy',
  ),
  'ocean-conservancy': program(
    ['study', 'policy', 'protect'],
    ['nature', 'communities'],
    'ocean debris plastic pollution cleanup volunteers',
  ),
  surfrider: program(
    ['study', 'protect'],
    ['nature', 'communities'],
    'beach coastal protection water quality',
  ),
  coral: program(
    ['protect', 'prevent'],
    ['nature', 'communities'],
    'coral reef pollution water quality restoration',
    {
      text: 'The program works on reducing wastewater pollution that reaches reefs.',
      url: 'https://coral.org/what-we-do/local-engagement/clean-water-for-reefs/',
    },
  ),
  'ocean-cleanup': program(
    ['aid', 'protect'],
    ['nature'],
    'remove ocean plastic cleanup river trash waste',
  ),
  'see-turtles': program(
    ['protect', 'fund'],
    ['wildlife', 'nature'],
    'sea turtles nesting beaches wildlife trade plastic',
  ),
  mcs: program(
    ['policy', 'study', 'protect'],
    ['nature', 'communities'],
    'uk united kingdom marine conservation beach litter',
  ),
  'marine-mammals': program(
    ['aid', 'study', 'protect'],
    ['wildlife'],
    'marine animal rescue sick injured mammals veterinary care',
  ),
  'oceanic-society': program(
    ['study', 'protect'],
    ['nature', 'wildlife'],
    'marine wildlife research travel plastic waste',
  ),
  reef: program(
    ['study', 'teach'],
    ['wildlife', 'nature'],
    'reef fish citizen science snorkeling divers sightings',
  ),
}
