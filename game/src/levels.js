// Stage data for Last Gobble. Three stages of growing danger on the way from
// the farmyard to the kitchen and out to the forest: each stage names its look,
// its farmer, and what spawns in it.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'Farmyard — dawn',
    from: 0,
    to: 300,
    sky: ['#ffd9a0', '#ffe9c4', '#fff3d6'],
    sun: '#ffcf5c',
    ground: '#b5773a',
    groundTop: '#d99a4e',
    grass: '#7fae4c',
    farmerSpeed: 400,
    farmerPatrol: 285,
    vision: 280,
    chaseTime: 3.0,
    spawnGap: [520, 900],
    knivesPerMinute: 0,
    ovens: false,
    haystacks: true,
    hint: 'Jump the fences. Hold DOWN by a haystack to hide.',
  },
  {
    id: 'barn',
    name: 'Barn — dusk',
    from: 300,
    to: 650,
    sky: ['#e8935a', '#c96f4a', '#8a4a3a'],
    sun: '#ff9a4d',
    ground: '#6b4a2f',
    groundTop: '#8a613c',
    grass: '#5d7a35',
    farmerSpeed: 450,
    farmerPatrol: 300,
    vision: 360,
    chaseTime: 3.6,
    spawnGap: [460, 820],
    knivesPerMinute: 7,
    ovens: false,
    haystacks: true,
    hint: 'The farmer searches the haystacks. Watch his lantern!',
  },
  {
    id: 'kitchen',
    name: 'Kitchen — night',
    from: 650,
    to: 900,
    sky: ['#3a2b4a', '#54344a', '#6e3f45'],
    sun: '#ffd27a',
    ground: '#4a3230',
    groundTop: '#6b4a3c',
    grass: '#4a5a2c',
    farmerSpeed: 480,
    farmerPatrol: 315,
    vision: 330,
    chaseTime: 4.2,
    spawnGap: [420, 760],
    knivesPerMinute: 12,
    ovens: true,
    haystacks: false,
    hint: 'Ovens breathe fire — jump them while the flame is down!',
  },
];

export function stageAt(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return STAGES[i];
  }
  return STAGES[0];
}

export function stageIndexAt(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}
