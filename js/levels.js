// The ten shifts. World units: the cab is about 70 wide, a screen is about 1500 x 850. y points down.
// Every upward solid is authored clockwise, so its top edges run left to right.
const isl = (x, y, w, d, seed = 1) => {            // floating island: flat top, ragged keel
  const r = rng(seed * 97 + x | 0), pts = [[x - w / 2, y], [x + w / 2, y]];
  for (let i = 0; i <= 11; i++) { const t = i / 11; pts.push([x + w / 2 * (1 - 2 * t) * (i === 0 || i === 11 ? 1.03 : .95), y + 14 + Math.sin(t * Math.PI) ** .75 * d * (.68 + r() * .36)]); }
  return { pts, kind: 'isl' };
};
const rock = (x, y, r, seed = 1, flat = 0) => {     // asteroid; flat shaves a landing shelf off the top
  const f = rng(seed * 131 + 7), pts = [], n = 20;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (.88 + f() * .2); pts.push([x + Math.cos(a) * q, flat ? Math.max(y + Math.sin(a) * q, y - r * .8) : y + Math.sin(a) * q]); }
  return { pts, kind: 'rock' };
};
const box = (x, y, w, h, kind = 'box') => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], kind });
const ground = (H, p) => ({ pts: [...p, [p[p.length - 1][0], H + 60], [p[0][0], H + 60]], kind: 'ground' });
const ceiling = p => ({ pts: [[p[0][0], -500], [p[p.length - 1][0], -500], ...p.slice().reverse()], kind: 'ceil' });
const trunk = (x, w, top) => ({ pts: [[x - w / 2, top], [x + w / 2, top], [x + w / 2 + 8, 1400], [x + w / 2 + 70, 1650], [x - w / 2 - 70, 1650], [x - w / 2 - 8, 1400]], kind: 'trunk' });
const S = (n, x, y, w = 190, o = {}) => ({ n, x, y, w, ...o });

const LEVELS = [
  { name: 'Tidewater Steps', act: 'Planetside', blurb: 'Sunrise over the sea stacks. Calm air, long pads, friendly locals.',
    tip: 'Touch down gently: slow landings light your Glow, and Glow multiplies every fare.',
    W: 2600, H: 1400, g: 150, drag: .38, hours: [5.6, 9.6], sky: { clouds: .55, back: 'hills' }, quota: 4,
    mat: { a: '#d99a7c', b: '#93546a', c: '#3a2348', cap: '#7fcf8a', pat: 'strata', deco: 'reeds' }, lay: ['#7d8fc0', '#5d6fa8', '#40538c'],
    liquid: { y: 1310, kind: 'water' }, traits: ['easy', 'easy', 'thrill'], start: 0,
    solids: [{ pts: [[-60, 900], [330, 900], [380, 960], [360, 1100], [430, 1250], [450, 1460], [-60, 1460]], kind: 'ground' },
      isl(820, 1010, 340, 190, 2), isl(1340, 690, 360, 170, 3), rock(1320, 1190, 120, 4), isl(1900, 1010, 340, 200, 5),
      { pts: [[2250, 620], [2660, 620], [2660, 1460], [2170, 1460], [2230, 1100], [2190, 900]], kind: 'ground' }],
    stops: [S('Ferry Stairs', 200, 890, 200), S('Kelp Garden', 820, 1000, 200), S('Lighthouse Row', 1340, 680, 210, { charge: 1 }), S('Pearl Works', 1900, 1000, 200), S('Cliff Hotel', 2420, 610, 220)],
    motes: [[580, 640], [1080, 1160], [1560, 1150], [2060, 640], [1340, 380]],
    movers: [{ kind: 'gull', y: 480, sp: 90, n: 3, amp: 60 }] },

  { name: 'Canopy Market', act: 'Planetside', blurb: 'High noon in the giant grove. Spore vents throw warm air at the sky.',
    tip: 'Vents rumble before they blow. Ride one up and save your charge.',
    W: 2800, H: 1700, g: 155, drag: .4, hours: [11, 16.4], sky: { clouds: .7, back: 'forest', tint: [.95, 1.08, .95] }, quota: 5,
    mat: { a: '#a9794e', b: '#6b4539', c: '#2b1f33', cap: '#a7d65a', pat: 'bark', deco: 'mushroom' }, lay: ['#6fb39a', '#3f8578', '#255c5c'],
    traits: ['easy', 'cargo', 'thrill', 'rush'], start: 6, weather: 'spores',
    solids: [ground(1700, [[-60, 1500], [400, 1480], [700, 1540], [850, 1510], [1150, 1510], [1250, 1500], [1700, 1560], [2200, 1490], [2860, 1520]]),
      trunk(620, 110, 530), trunk(1400, 150, 770), trunk(2150, 120, 440),
      isl(470, 940, 330, 70, 1), isl(620, 520, 420, 100, 2), isl(1570, 1120, 350, 70, 3), isl(1400, 760, 440, 110, 4), isl(2000, 930, 330, 70, 5), isl(2150, 430, 400, 100, 6)],
    stops: [S('Honey Stall', 420, 930, 170), S('Owl Post', 620, 510, 210), S('Spice Rung', 1630, 1110, 180), S('Grand Bough', 1400, 750, 220, { charge: 1 }), S('Drum Loft', 1940, 920, 170), S('Cloud Nest', 2150, 420, 210), S('Root Plaza', 1000, 1500, 220)],
    motes: [[980, 330], [240, 1220], [1010, 1080], [1800, 420], [2520, 980]],
    vents: [{ x: 240, y: 1490, w: 150, h: 1050, per: 6, on: 2.6 }, { x: 1880, y: 1540, w: 0, h: 0, per: 6, on: 0 }, { x: 2480, y: 1500, w: 170, h: 1200, per: 7, on: 3, ph: 2 }],
    movers: [{ kind: 'moth', y: 640, sp: 70, n: 4, amp: 90 }] },

  { name: 'Copper Narrows', act: 'Planetside', blurb: 'Golden hour in the canyon. Gusts, turbines and a crane that never sleeps.',
    tip: 'Dust streaks show where the wind pushes. The canyon floor is calmer.',
    W: 3400, H: 1500, g: 160, drag: .36, hours: [16.4, 19.6], sky: { clouds: .35, back: 'mesa', tint: [1.08, .97, .9] }, quota: 6,
    mat: { a: '#f0955c', b: '#a8433f', c: '#3d1a3a', cap: '#ffc27a', pat: 'strata', deco: 'spire' }, lay: ['#c97a78', '#9c4f64', '#6b3357'],
    traits: ['easy', 'cargo', 'rush', 'heavy', 'thrill'], start: 0, weather: 'dust',
    solids: [ground(1500, [[-60, 1180], [380, 1180], [460, 1320], [760, 1380], [900, 1200], [960, 900], [1240, 900], [1300, 1180], [1420, 1340], [1900, 1360], [1980, 1100], [2040, 780], [2340, 780], [2400, 1050], [2500, 1300], [2900, 1330], [3000, 1010], [3460, 1010]]),
      ceiling([[-60, 0], [500, 60], [900, 180], [1300, 120], [1500, 380], [1760, 420], [1900, 200], [2300, 120], [2650, 330], [2850, 350], [3000, 150], [3460, 100]]), isl(1640, 830, 280, 90, 4)],
    stops: [S('Tin Camp', 200, 1170, 200), S('Dry Well', 640, 1300, 180), S('Mesa Chapel', 1100, 890, 200), S('Smelter', 1660, 1325, 210, { charge: 1 }), S('Hanging Inn', 1640, 820, 190), S('Radio Hill', 2190, 770, 200), S('Fossil Dig', 2700, 1290, 190), S('Last Water', 3220, 1000, 210)],
    motes: [[800, 420], [1380, 1050], [1830, 1200], [2500, 900], [3080, 420]],
    winds: [{ x: 0, y: 0, w: 3400, h: 820, fx: 190, fy: 0, per: 8 }], rotors: [{ x: 770, y: 780, len: 150, arms: 3, sp: .9 }, { x: 2560, y: 700, len: 150, arms: 3, sp: -1.1 }],
    blocks: [{ x: 1840, y: 640, w: 90, h: 90, ax: 0, ay: 170, per: 7 }] },

  { name: 'Rainlight Borough', act: 'Planetside', blurb: 'Night, neon and a thunderstorm. Mind the traffic, and get off the roofs when it hums.',
    tip: 'A glowing column means lightning is coming down there. Pulse shoves traffic aside.',
    W: 3000, H: 2000, g: 160, drag: .4, hours: [20.2, 24.6], sky: { clouds: .95, back: 'city', tint: [.8, .85, 1.15] }, quota: 6,
    mat: { a: '#5a5f94', b: '#33335f', c: '#17153a', cap: '#8fa0e8', pat: 'windows', deco: 'antenna' }, lay: ['#4b4a86', '#342f6b', '#221d50'],
    traits: ['easy', 'rush', 'cargo', 'sleeper', 'heavy'], start: 2, weather: 'rain', night: 1,
    solids: [box(-60, 1900, 3120, 160, 'ground'), box(-60, 1300, 320, 640), box(420, 900, 240, 1040), box(860, 1400, 360, 540), box(1400, 700, 260, 1240), box(1920, 1000, 260, 940), box(2400, 1350, 220, 590), box(2740, 800, 320, 1140), box(960, 640, 190, 90, 'sign'), box(2280, 560, 200, 90, 'sign')],
    stops: [S('Noodle Roof', 130, 1290, 190), S('Opera Deck', 540, 890, 190), S('Central Rank', 1040, 1390, 230, { charge: 1 }), S('Violet Tower', 1530, 690, 200), S('Alley Clinic', 1790, 1885, 180), S('Arcade Top', 2050, 990, 200), S('Tram Yard', 2510, 1340, 180), S('Moonview', 2870, 790, 190)],
    motes: [[340, 1700], [760, 1650], [1310, 1100], [1790, 1300], [2660, 1700]],
    movers: [{ kind: 'car', y: 450, sp: 190, n: 5, amp: 0 }, { kind: 'car', y: 330, sp: -230, n: 5, amp: 0 }, { kind: 'car', y: 1120, sp: 120, n: 2, amp: 0, x0: 700, x1: 1360 }], bolt: { per: 8 } },

  { name: 'Polar Vesper', act: 'Planetside', blurb: 'The long night under the aurora. Slick pads, blizzards, and ice that listens for engines.',
    tip: 'Icy pads keep you sliding. Land slow and centred, or slide right off the far side.',
    W: 3000, H: 1700, g: 150, drag: .3, hours: [22.5, 29.8], sky: { clouds: .15, back: 'peaks', aurora: 1, tint: [.85, 1, 1.15] }, quota: 6,
    mat: { a: '#a9d3ec', b: '#5a86bd', c: '#22305f', cap: '#ffffff', pat: 'facet', deco: 'pine' }, lay: ['#6d8fc4', '#4668a4', '#2c477e'],
    traits: ['easy', 'cargo', 'sleeper', 'rush', 'heavy'], start: 0, weather: 'snow', night: 1,
    solids: [ground(1700, [[-60, 1250], [420, 1250], [520, 1420], [900, 1480], [1050, 1300], [1350, 1300], [1450, 1500], [1950, 1520], [2050, 1200], [2100, 980], [2420, 980], [2500, 1240], [2600, 1400], [3060, 1400]]),
      { pts: [[560, 720], [850, 650], [1450, 650], [1850, 730], [1800, 810], [1500, 850], [1200, 870], [900, 830], [620, 800]], kind: 'isl' }, isl(2620, 620, 300, 110, 2), isl(250, 620, 300, 110, 3)],
    stops: [S('Base Camp', 200, 1240, 210, { charge: 1 }), S('Ice Library', 700, 1395, 180), S('Frozen Pier', 1200, 1290, 210, { ice: 1 }), S('Glacier Top', 1150, 640, 230, { ice: 1 }), S('Observatory', 2260, 970, 200), S('Whale Song', 2810, 1390, 210, { ice: 1 }), S('Aurora Lodge', 2620, 610, 190), S('Weather Mast', 250, 610, 190)],
    motes: [[800, 1050], [1480, 1100], [1750, 1380], [1950, 420], [2900, 1000]],
    winds: [{ x: 0, y: 0, w: 3000, h: 1700, fx: -130, fy: 0, per: 10 }], icicles: [[760, 812], [950, 835], [1200, 868], [1400, 855], [1650, 828]],
    movers: [{ kind: 'gull', y: 440, sp: -110, n: 3, amp: 50 }] },

  { name: 'Halo Station', act: 'Orbit', blurb: 'No gravity, no brakes, and a star with a temper. Watch the sun come round the planet.',
    tip: 'When the flare siren sounds, land or hide in the blue shadow of something solid.',
    W: 3200, H: 1800, g: 0, drag: .22, hours: [5, 9], sky: { space: 1, stars: 1, top: '#04050f', mid: '#0a1230', bot: '#16285a', planet: [.42, -.95, 1.35, 1], sun: [.86, .78], neb: [.12, '#2a4a9a', '#7a3f8f'] }, quota: 6,
    mat: { a: '#d9dcea', b: '#8088a8', c: '#33385c', cap: '#ffffff', pat: 'panel', deco: 'dish' }, amb: [.62, .66, .82], lay: null,
    traits: ['easy', 'cargo', 'rush', 'sleeper', 'thrill'], start: 6,
    solids: [box(1470, 800, 260, 200, 'metal'), box(700, 500, 360, 60, 'metal'), box(890, 560, 60, 420, 'metal'), box(700, 980, 360, 60, 'metal'), box(2250, 360, 420, 60, 'metal'), box(2440, 420, 60, 500, 'metal'), box(2250, 920, 420, 60, 'metal'), box(1350, 1480, 500, 70, 'metal'), box(200, 1390, 340, 60, 'metal'), box(2800, 1400, 300, 60, 'metal')],
    stops: [S('Hub Atrium', 1600, 790, 190), S('North Array', 870, 490, 210), S('Hydro Bay', 785, 970, 150), S('Glass Farm', 2460, 350, 220), S('Med Ring', 2340, 910, 150), S('Cargo Nook', 370, 1380, 210), S('Dock Zero', 1600, 1470, 230, { charge: 1 }), S('Star Chapel', 2950, 1390, 200)],
    motes: [[1010, 760], [2380, 660], [1600, 500], [420, 380], [2950, 780]],
    rotors: [{ x: 1600, y: 900, r0: 330, len: 380, arms: 5, sp: .28, arc: 1 }], rocks: { n: 6, r: [16, 34], v: 45 }, flare: { per: 24, warn: 4, dur: 2.4, dx: .82, dy: -.57 } },

  { name: 'The Rubble Choir', act: 'Deep space', blurb: 'A shattered moon still humming. Every big rock tugs on you.',
    tip: 'Large asteroids have gravity. Let them do your braking.',
    W: 3600, H: 2000, g: 0, drag: .2, hours: [0, 3], sky: { space: 1, stars: 1, top: '#0b0614', mid: '#1d0d2b', bot: '#35143c', planet: [.8, .72, .2, 2], sun: [.12, .85], neb: [.7, '#a13f5c', '#e08a4a'] }, quota: 7,
    mat: { a: '#c98f86', b: '#74475f', c: '#271a3a', cap: '#ffc9a0', pat: 'crater', deco: 'crystal' }, amb: [.6, .5, .6], lay: null,
    traits: ['easy', 'heavy', 'thrill', 'rush', 'cargo'], start: 0, weather: 'drift',
    solids: [rock(520, 1050, 230, 1, 1), rock(1250, 540, 190, 2, 1), rock(1350, 1500, 240, 3, 1), rock(2150, 960, 280, 4, 1), rock(2900, 460, 180, 5, 1), rock(3050, 1480, 230, 6, 1), rock(900, 1650, 90, 7), rock(1740, 400, 80, 8), rock(2500, 1620, 110, 9), rock(1760, 1240, 60, 10)],
    stops: [S('Low Chorus', 520, 858, 190), S('Alto Rock', 1250, 380, 180), S('Miner\u2019s Rest', 1350, 1300, 200), S('The Bell', 2150, 728, 220, { charge: 1 }), S('Soprano', 2900, 308, 170), S('Echo Bay', 3050, 1288, 190)],
    motes: [[870, 1200], [1700, 800], [2560, 1050], [3350, 850], [2080, 1660]],
    wells: [{ x: 520, y: 1050, r: 230, a: 120 }, { x: 1250, y: 540, r: 190, a: 105 }, { x: 1350, y: 1500, r: 240, a: 120 }, { x: 2150, y: 960, r: 280, a: 140 }, { x: 2900, y: 460, r: 180, a: 100 }, { x: 3050, y: 1480, r: 230, a: 120 }],
    rocks: { n: 13, r: [18, 46], v: 70 }, shower: { kind: 'meteor', per: 2.6, vx: -210, vy: 330 } },

  { name: 'The Jelly Veil', act: 'Deep space', blurb: 'A living nebula. Folded doorways, humming fences and curious stingers.',
    tip: 'Matching rings are two ends of one doorway. Pulse sends jellies drifting off.',
    W: 3400, H: 2000, g: 0, drag: .3, hours: [0, 3], sky: { space: 1, stars: .7, top: '#041218', mid: '#07303a', bot: '#1c1c52', neb: [1.1, '#17b39a', '#c13fa8'] }, quota: 7,
    mat: { a: '#8f7be0', b: '#46409c', c: '#171a4a', cap: '#7ff5d8', pat: 'facet', deco: 'coral' }, amb: [.5, .56, .74], lay: null,
    traits: ['easy', 'cargo', 'sleeper', 'rush', 'thrill', 'heavy'], start: 4, weather: 'plankton',
    solids: [isl(300, 1000, 360, 160, 1), isl(1000, 500, 340, 150, 2), isl(1000, 1500, 360, 160, 3),
      { pts: [[1630, -500], [1780, -500], [1760, 400], [1735, 760], [1675, 760], [1640, 420]], kind: 'ceil' }, { pts: [[1675, 1180], [1735, 1180], [1770, 1600], [1800, 2060], [1610, 2060], [1650, 1560]], kind: 'isl' },
      isl(2250, 950, 360, 160, 4), isl(2900, 520, 340, 150, 5), isl(2850, 1450, 360, 160, 6), isl(2200, 1620, 300, 140, 7)],
    stops: [S('Soft Harbor', 300, 990, 210), S('Lumen School', 1000, 490, 200), S('Drift Bakery', 1000, 1490, 210), S('Veil Exchange', 2250, 940, 220, { charge: 1 }), S('Quiet Room', 2900, 510, 200), S('Tendril Spa', 2850, 1440, 210), S('Pollen Bank', 2200, 1610, 180)],
    motes: [[560, 1620], [1380, 970], [1990, 560], [2560, 1180], [3220, 980]],
    portals: [[560, 430, 2560, 1800], [1340, 1760, 2160, 300]], gates: [{ x0: 1705, y0: 760, x1: 1705, y1: 1180, per: 5, on: 2.2 }],
    jellies: [[650, 760], [1330, 1180], [1950, 1250], [2560, 740], [2550, 1500], [3150, 1150]] },

  { name: 'Long Comet', act: 'Deep space', blurb: 'Fly upstream through a comet\u2019s tail to a town built on its nose.',
    tip: 'Ice shards ride the tail toward you. Tuck in behind islands, or Pulse them away.',
    W: 4200, H: 1500, g: 0, drag: .3, hours: [0, 3], sky: { space: 1, stars: 1, top: '#030818', mid: '#0a2348', bot: '#155070', planet: [.18, .75, .13, 3], sun: [.95, .55], neb: [.55, '#3fa8e0', '#8fe8e0'], comet: 1 }, quota: 7,
    mat: { a: '#c9f1f5', b: '#5fa3c4', c: '#1f3a66', cap: '#ffffff', pat: 'facet', deco: 'crystal' }, amb: [.66, .76, .9], lay: null,
    traits: ['rush', 'cargo', 'thrill', 'heavy', 'sleeper', 'easy'], start: 0, weather: 'ion',
    solids: [isl(300, 900, 340, 140, 1), isl(900, 460, 330, 140, 2), isl(2000, 720, 360, 150, 3), isl(2560, 1150, 360, 150, 4), rock(3800, 800, 320, 5, 1), rock(1380, 480, 60, 6), rock(3150, 950, 80, 7), rock(1700, 1230, 90, 8)],
    stops: [S('Tail End', 300, 890, 200), S('Frost Cafe', 900, 450, 190), S('Tram One', 1430, 960, 190, { ay: 200, per: 11 }), S('Mirror Lake', 2000, 710, 210), S('Heat Lamp', 2560, 1140, 210, { charge: 1 }), S('Tram Two', 2950, 520, 190, { ax: 200, per: 13 }), S('Comet Nose', 3800, 536, 250, { ice: 1 })],
    motes: [[640, 1220], [1650, 420], [2280, 1000], [3350, 1250], [4080, 1300]],
    winds: [{ x: 0, y: 0, w: 4200, h: 1500, fx: -120, fy: 0, per: 0 }], shower: { kind: 'shard', per: .75, vx: -430, vy: 30 }, wells: [{ x: 3800, y: 800, r: 320, a: 110 }] },

  { name: 'Event Horizon', act: 'Deep space', blurb: 'The last stop there is. Everything here is falling, very slowly, except you.',
    tip: 'Close to the hole time runs slow, so tips last longer. Do not touch the dark.',
    W: 3400, H: 2400, g: 0, drag: .2, hours: [0, 3], sky: { space: 1, stars: 1, top: '#050308', mid: '#120718', bot: '#1f0b1c', neb: [.4, '#b0402f', '#4a2f9a'] }, quota: 8,
    mat: { a: '#e3b7a0', b: '#7d4660', c: '#23122f', cap: '#ffe2b8', pat: 'panel', deco: 'dish' }, amb: [.62, .5, .54], lay: null,
    traits: ['rush', 'cargo', 'thrill', 'heavy', 'sleeper'], start: 6, weather: 'infall',
    solids: [isl(300, 1210, 360, 160, 1), isl(700, 430, 340, 150, 2), isl(1700, 260, 380, 120, 3), isl(2750, 490, 340, 150, 4), isl(3100, 1310, 360, 160, 5), isl(2600, 2060, 360, 150, 6), isl(1250, 2110, 380, 150, 7)],
    stops: [S('Patience', 300, 1200, 210), S('Redshift Bar', 700, 420, 200), S('Upper Limit', 1700, 250, 220), S('Slow Clock', 2750, 480, 200), S('Museum of Now', 3100, 1300, 210), S('Tide Lab', 2600, 2050, 210), S('Anchor Rank', 1250, 2100, 230, { charge: 1 }), S('The Swing', 1700, 1200, 200, { orbit: 600, per: 38 })],
    motes: [[1120, 1200], [1700, 760], [2280, 1240], [1720, 1680], [3180, 2050]],
    hole: { x: 1700, y: 1200, r: 115, m: 2.6e7 }, orbiters: [{ R: 400, n: 5, sp: .42, r: 24 }, { R: 830, n: 7, sp: -.16, r: 30 }], jellies: [[900, 1650], [2450, 850]] }
];
