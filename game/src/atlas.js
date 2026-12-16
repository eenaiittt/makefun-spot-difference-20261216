// Twin Atlas — the atlas itself: 24 worlds, 6 scenes each, 144 scenes.
//
// A world is pure data: a palette, a backdrop silhouette style, a ground
// style, and the pool of object kinds that live there. The generator and
// the painter share this table, so adding a world is adding a row, never
// adding code. Object kinds are catalogued once with display names; the
// in-game album collects them as the player finds differences on them.

/** Every drawable object kind, with the name the album shows. */
export const KINDS = {
  pine: 'Pine', oak: 'Oak', palm: 'Palm', flower: 'Flower', mushroom: 'Mushroom',
  rock: 'Boulder', house: 'Cottage', tower: 'Tower', lamp: 'Lantern',
  boat: 'Sailboat', fish: 'Fish', shell: 'Shell', star: 'Star', planet: 'Planet',
  rocket: 'Rocket', cactus: 'Cactus', snowman: 'Snowman', pumpkin: 'Pumpkin',
  balloon: 'Balloon', kite: 'Kite', cloud: 'Cloud', sun: 'Sun', moon: 'Moon',
  bird: 'Bird', butterfly: 'Butterfly', car: 'Car', tent: 'Tent', castle: 'Castle',
  crystal: 'Crystal', coral: 'Coral', umbrella: 'Umbrella', windmill: 'Windmill',
  lighthouse: 'Lighthouse', signpost: 'Signpost', bridge: 'Bridge', igloo: 'Igloo',
};

export const KIND_IDS = Object.keys(KINDS);

/**
 * One world. `sky` is a two-stop gradient, `far`/`near` are the backdrop
 * silhouette layers, `ground`/`groundDark` the floor, `ink` the outline
 * colour, `palette` the object colours, `backdrop` the silhouette style,
 * `floor` the ground pattern, `kinds` the resident object pool, and
 * `sparkle` the ambient particles (stars, snow, fireflies, bubbles...).
 */
export const WORLDS = [
  { name: 'Emerald Vale', tag: 'rolling green hills', sky: ['#aee3ff', '#e8fbff'], far: '#8fd0a0', near: '#5cab72', ground: '#79c47e', groundDark: '#57a35f', ink: '#23402c', palette: ['#e4572e', '#f2a541', '#d64570', '#7b5ea7', '#2e86ab', '#f6f0e6'], backdrop: 'hills', floor: 'grass', sparkle: 'petals', kinds: ['oak', 'pine', 'flower', 'mushroom', 'house', 'bird', 'butterfly', 'rock', 'signpost', 'cloud'] },
  { name: 'Coral Reef', tag: 'a garden under the sea', sky: ['#0b5e8a', '#37b6c9'], far: '#14779c', near: '#0d5f7d', ground: '#e8d8a8', groundDark: '#cdb47e', ink: '#08384a', palette: ['#ff7b6b', '#ffb35c', '#ff5d8f', '#9b5de5', '#00c2a8', '#f9f871'], backdrop: 'waves', floor: 'sand', sparkle: 'bubbles', kinds: ['coral', 'fish', 'shell', 'star', 'rock', 'boat', 'crystal', 'flower', 'lamp', 'castle'] },
  { name: 'Starfall Reach', tag: 'orbiting the quiet dark', sky: ['#141b3d', '#3b2d6b'], far: '#232a55', near: '#1a2044', ground: '#2c3260', groundDark: '#21264a', ink: '#0c0f26', palette: ['#ffd166', '#ef476f', '#06d6a0', '#8ecae6', '#c77dff', '#f4f1de'], backdrop: 'peaks', floor: 'crater', sparkle: 'stars', kinds: ['planet', 'rocket', 'star', 'moon', 'crystal', 'tower', 'lamp', 'kite', 'rock', 'castle'] },
  { name: 'Lantern Market', tag: 'dusk over the old town', sky: ['#3a2b5c', '#e88ca0'], far: '#5b4370', near: '#463258', ground: '#6b4a63', groundDark: '#543a4e', ink: '#2a1c33', palette: ['#ffb35c', '#ff7b6b', '#ffd166', '#7bd0c9', '#f6f0e6', '#d64570'], backdrop: 'roofs', floor: 'cobble', sparkle: 'fireflies', kinds: ['house', 'lamp', 'tower', 'signpost', 'umbrella', 'car', 'kite', 'bird', 'flower', 'castle'] },
  { name: 'Frostpine', tag: 'snow hush and pine shadow', sky: ['#bfe3f5', '#f4fbff'], far: '#a8c8dc', near: '#7fa8c4', ground: '#eef7fc', groundDark: '#cfe4f0', ink: '#2c4a5e', palette: ['#d64550', '#2e86ab', '#f2a541', '#3f7d5c', '#7b5ea7', '#ffffff'], backdrop: 'peaks', floor: 'snow', sparkle: 'snow', kinds: ['pine', 'snowman', 'igloo', 'lamp', 'house', 'rock', 'bird', 'star', 'tent', 'crystal'] },
  { name: 'Ember Dunes', tag: 'heat, mirage and old stone', sky: ['#ffd9a0', '#fff3d6'], far: '#e8b478', near: '#d69a58', ground: '#f0c98a', groundDark: '#dda964', ink: '#5e3c1c', palette: ['#c1443c', '#2e7d6b', '#f2a541', '#7b5ea7', '#f6f0e6', '#38618c'], backdrop: 'dunes', floor: 'sand', sparkle: 'petals', kinds: ['cactus', 'tent', 'rock', 'sun', 'signpost', 'tower', 'bird', 'flower', 'castle', 'lamp'] },
  { name: 'Harbour Lights', tag: 'tide, gulls and lamplight', sky: ['#7fc4de', '#e6f7f2'], far: '#5b93ad', near: '#40748f', ground: '#4f9db8', groundDark: '#3d7f96', ink: '#17384a', palette: ['#e4572e', '#f6f0e6', '#ffd166', '#2e86ab', '#d64570', '#3f7d5c'], backdrop: 'waves', floor: 'water', sparkle: 'bubbles', kinds: ['boat', 'lighthouse', 'fish', 'shell', 'bird', 'cloud', 'umbrella', 'rock', 'star', 'lamp'] },
  { name: 'Autumn Hollow', tag: 'amber leaves, woodsmoke', sky: ['#f7c98b', '#ffeeda'], far: '#d98e5f', near: '#b96f45', ground: '#c97e4e', groundDark: '#a86438', ink: '#4a2c18', palette: ['#c1443c', '#e8873a', '#f2c14e', '#7d4a2d', '#5c7a3a', '#f6ead6'], backdrop: 'hills', floor: 'leaves', sparkle: 'petals', kinds: ['oak', 'pumpkin', 'mushroom', 'house', 'lamp', 'bird', 'rock', 'signpost', 'tent', 'flower'] },
  { name: 'Neon District', tag: 'rain-slick midnight streets', sky: ['#191932', '#3d2b5c'], far: '#2a2a4a', near: '#1f1f38', ground: '#26264a', groundDark: '#1a1a36', ink: '#0d0d20', palette: ['#ff5d8f', '#00e5ff', '#ffe74c', '#7c4dff', '#00e676', '#f4f1de'], backdrop: 'roofs', floor: 'cobble', sparkle: 'stars', kinds: ['car', 'lamp', 'tower', 'house', 'signpost', 'umbrella', 'kite', 'star', 'bird', 'castle'] },
  { name: 'Bamboo Mist', tag: 'green rain in the grove', sky: ['#cfe8d8', '#f2fbf0'], far: '#8fbf9f', near: '#639a72', ground: '#7db287', groundDark: '#5d9467', ink: '#24402e', palette: ['#e4572e', '#f2c14e', '#d64570', '#38618c', '#f6f0e6', '#7b5ea7'], backdrop: 'hills', floor: 'grass', sparkle: 'fireflies', kinds: ['pine', 'house', 'lamp', 'bridge', 'bird', 'flower', 'rock', 'mushroom', 'kite', 'butterfly'] },
  { name: 'Crystal Cavern', tag: 'a cathedral of stone light', sky: ['#241a3d', '#4a2d6b'], far: '#35245a', near: '#2a1c48', ground: '#3d2a63', groundDark: '#2f2050', ink: '#150e2a', palette: ['#7ce7ff', '#c77dff', '#ff8fab', '#ffe74c', '#8affd1', '#f4f1de'], backdrop: 'peaks', floor: 'crater', sparkle: 'stars', kinds: ['crystal', 'mushroom', 'rock', 'lamp', 'castle', 'star', 'tent', 'signpost', 'flower', 'tower'] },
  { name: 'Kite Festival', tag: 'a hundred colours aloft', sky: ['#8fd3ff', '#eafcff'], far: '#a5d6a7', near: '#77b57e', ground: '#8fce8a', groundDark: '#6cae68', ink: '#2c4a2e', palette: ['#e4572e', '#f2c14e', '#d64570', '#2e86ab', '#7b5ea7', '#00a878'], backdrop: 'hills', floor: 'grass', sparkle: 'petals', kinds: ['kite', 'balloon', 'cloud', 'bird', 'oak', 'flower', 'tent', 'umbrella', 'butterfly', 'sun'] },
  { name: 'Palm Atoll', tag: 'salt wind and white sand', sky: ['#7fe0e8', '#eafff5'], far: '#5cc4b8', near: '#3fa79c', ground: '#f7e8b8', groundDark: '#ecd194', ink: '#1c4a44', palette: ['#ff7b6b', '#ffb35c', '#00a8a8', '#d64570', '#f6f0e6', '#2e86ab'], backdrop: 'waves', floor: 'sand', sparkle: 'bubbles', kinds: ['palm', 'umbrella', 'boat', 'shell', 'star', 'sun', 'bird', 'flower', 'rock', 'tent'] },
  { name: 'Clockwork Town', tag: 'gears, steam and brass', sky: ['#d8c9a8', '#f7efdc'], far: '#b09a72', near: '#8a7554', ground: '#a68a62', groundDark: '#876e4c', ink: '#40341f', palette: ['#b87333', '#38618c', '#c1443c', '#3f7d5c', '#f2c14e', '#f6f0e6'], backdrop: 'roofs', floor: 'cobble', sparkle: 'fireflies', kinds: ['tower', 'windmill', 'house', 'car', 'lamp', 'signpost', 'bridge', 'kite', 'bird', 'castle'] },
  { name: 'Aurora Fjord', tag: 'green fire over black water', sky: ['#0d2137', '#1d4a5c'], far: '#1a3a4f', near: '#122a3a', ground: '#dfeef5', groundDark: '#bcd6e2', ink: '#0a1c28', palette: ['#7dffcb', '#ffd166', '#ff8fab', '#8ecae6', '#f4f1de', '#c77dff'], backdrop: 'peaks', floor: 'snow', sparkle: 'stars', kinds: ['pine', 'igloo', 'boat', 'lamp', 'moon', 'star', 'rock', 'tent', 'bird', 'crystal'] },
  { name: 'Rose Garden', tag: 'hedges, arches and bees', sky: ['#ffd9e2', '#fff5ee'], far: '#b5d99a', near: '#8abd74', ground: '#9ccb7e', groundDark: '#7cae60', ink: '#3c4a24', palette: ['#e5486c', '#f28bb4', '#f2c14e', '#7b5ea7', '#ffffff', '#e4572e'], backdrop: 'hills', floor: 'grass', sparkle: 'petals', kinds: ['flower', 'butterfly', 'lamp', 'bridge', 'house', 'bird', 'mushroom', 'umbrella', 'signpost', 'oak'] },
  { name: 'Volcano Isle', tag: 'ash, ember and brave palms', sky: ['#5c2e3d', '#c96f4a'], far: '#6e3a44', near: '#522a34', ground: '#7a4a44', groundDark: '#5f382f', ink: '#2e171c', palette: ['#ffb35c', '#ff7b6b', '#ffe74c', '#3fa79c', '#f6f0e6', '#38618c'], backdrop: 'peaks', floor: 'crater', sparkle: 'fireflies', kinds: ['palm', 'rock', 'tent', 'boat', 'crystal', 'lamp', 'bird', 'flower', 'castle', 'sun'] },
  { name: 'Mushroom Glen', tag: 'spores drifting at twilight', sky: ['#4a3a6b', '#9a7bb8'], far: '#5c4a80', near: '#463664', ground: '#5a7a52', groundDark: '#46603f', ink: '#241c38', palette: ['#ff8fab', '#ffd166', '#8affd1', '#c77dff', '#f6f0e6', '#ff7b6b'], backdrop: 'hills', floor: 'grass', sparkle: 'fireflies', kinds: ['mushroom', 'oak', 'lamp', 'flower', 'butterfly', 'rock', 'house', 'crystal', 'bird', 'signpost'] },
  { name: 'Sahara Caravan', tag: 'a slow road of lanterns', sky: ['#f2b880', '#ffe8c9'], far: '#dd9a5e', near: '#c47f45', ground: '#eebd85', groundDark: '#d9a35f', ink: '#57371a', palette: ['#38618c', '#c1443c', '#2e7d6b', '#f2c14e', '#f6f0e6', '#7b5ea7'], backdrop: 'dunes', floor: 'sand', sparkle: 'petals', kinds: ['tent', 'cactus', 'lamp', 'signpost', 'sun', 'bird', 'rock', 'tower', 'kite', 'flower'] },
  { name: 'Winter Fair', tag: 'cocoa, carols and ice', sky: ['#a8d4f0', '#fdf6ec'], far: '#8fb8d8', near: '#6a96ba', ground: '#f2f8fc', groundDark: '#d4e6f2', ink: '#2c445e', palette: ['#d64550', '#2e7d5c', '#f2c14e', '#38618c', '#f28bb4', '#ffffff'], backdrop: 'roofs', floor: 'snow', sparkle: 'snow', kinds: ['snowman', 'pine', 'house', 'lamp', 'tent', 'star', 'car', 'signpost', 'bird', 'castle'] },
  { name: 'Deep Space Dock', tag: 'freighters at the rim', sky: ['#10142e', '#2d3a6b'], far: '#1c2347', near: '#141a38', ground: '#39406e', groundDark: '#2b3054', ink: '#0a0d20', palette: ['#ffd166', '#7ce7ff', '#ff8fab', '#8affd1', '#f4f1de', '#c77dff'], backdrop: 'peaks', floor: 'crater', sparkle: 'stars', kinds: ['rocket', 'planet', 'tower', 'lamp', 'star', 'moon', 'crystal', 'kite', 'castle', 'signpost'] },
  { name: 'Sunflower Fields', tag: 'a sea of turning faces', sky: ['#9adcff', '#fff8dc'], far: '#b8d97a', near: '#92bc54', ground: '#a8cc62', groundDark: '#87ab48', ink: '#3c4a1c', palette: ['#f2c14e', '#e8873a', '#c1443c', '#38618c', '#f6f0e6', '#d64570'], backdrop: 'hills', floor: 'grass', sparkle: 'petals', kinds: ['flower', 'windmill', 'house', 'bird', 'butterfly', 'sun', 'signpost', 'oak', 'kite', 'rock'] },
  { name: 'Moonlit Manor', tag: 'hedges, owls and secrets', sky: ['#232a4d', '#4a5a8a'], far: '#2f3a63', near: '#232c4d', ground: '#3d5a4a', groundDark: '#2f463a', ink: '#12182e', palette: ['#ffd166', '#c77dff', '#8ecae6', '#f4f1de', '#ff8fab', '#8affd1'], backdrop: 'roofs', floor: 'grass', sparkle: 'fireflies', kinds: ['castle', 'moon', 'lamp', 'pine', 'pumpkin', 'bird', 'signpost', 'house', 'star', 'mushroom'] },
  { name: 'Rainbow Falls', tag: 'mist over the gorge', sky: ['#a8e6ff', '#f0fff8'], far: '#7ab8a8', near: '#54967f', ground: '#6cb88a', groundDark: '#4f9468', ink: '#1f4034', palette: ['#e4572e', '#f2c14e', '#00a878', '#2e86ab', '#d64570', '#7b5ea7'], backdrop: 'peaks', floor: 'grass', sparkle: 'bubbles', kinds: ['bridge', 'pine', 'flower', 'bird', 'butterfly', 'rock', 'tent', 'kite', 'lamp', 'mushroom'] },
];

export const SCENES_PER_WORLD = 6;
export const WORLD_COUNT = WORLDS.length;
export const SCENE_COUNT = WORLD_COUNT * SCENES_PER_WORLD;

/** Differences hidden in a scene: later scenes in a world hide more. */
export function differencesFor(sceneInWorld) {
  return 7 + sceneInWorld;
}

/** Scene difficulty label shown on the atlas and in the HUD. */
export function difficultyLabel(sceneInWorld) {
  return ['Gentle', 'Easy', 'Steady', 'Tricky', 'Sharp', 'Master'][sceneInWorld] || 'Steady';
}
