// Four Seasons Garden — shared constants: crops, seasons, weather, layout.
// A slow, warm garden: nothing dies, nothing times out, every day is a good day.

export const VIEW = { width: 1280, height: 720 };

// The garden bed grid: 8 columns x 5 rows of plots.
export const GRID = { cols: 8, rows: 5, x: 96, y: 168, cell: 76, gap: 10 };

// Growth stages every crop passes through: seed, sprout, growing, ripe.
export const STAGES = ['seed', 'sprout', 'growing', 'ripe'];

// Crops: days to ripen at one watered day per stage step, best season, prices.
export const CROPS = {
  lettuce: {
    name: 'Lettuce', zh: '生菜', color: '#7fb069', fruit: '#a8d08d',
    days: 2, season: 'spring', seedPrice: 2, sellPrice: 6, height: 26,
  },
  carrot: {
    name: 'Carrot', zh: '胡萝卜', color: '#e07a2f', fruit: '#f08c3c',
    days: 3, season: 'spring', seedPrice: 3, sellPrice: 9, height: 30,
  },
  sunflower: {
    name: 'Sunflower', zh: '向日葵', color: '#f2b705', fruit: '#ffd23f',
    days: 3, season: 'summer', seedPrice: 3, sellPrice: 10, height: 64,
  },
  tomato: {
    name: 'Tomato', zh: '番茄', color: '#d64541', fruit: '#e85d4a',
    days: 4, season: 'summer', seedPrice: 4, sellPrice: 14, height: 46,
  },
  strawberry: {
    name: 'Strawberry', zh: '草莓', color: '#e94f6b', fruit: '#f26d85',
    days: 5, season: 'summer', seedPrice: 6, sellPrice: 18, height: 32,
  },
  pumpkin: {
    name: 'Pumpkin', zh: '南瓜', color: '#e8833a', fruit: '#f39c4d',
    days: 6, season: 'autumn', seedPrice: 5, sellPrice: 20, height: 40,
  },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];

// A season lasts 10 days; the year turns and the garden keeps going.
export const SEASONS = [
  { id: 'spring', name: 'Spring', zh: '春', sky: ['#bfe3f0', '#e8f6ec'], hill: '#a8d5a2', ground: '#8fce7e', leaf: '#7fb069' },
  { id: 'summer', name: 'Summer', zh: '夏', sky: ['#9fd8f2', '#fff3c4'], hill: '#7cc47a', ground: '#79c267', leaf: '#4e9a51' },
  { id: 'autumn', name: 'Autumn', zh: '秋', sky: ['#f7d9a8', '#fbeed3'], hill: '#d9a05b', ground: '#c98f4e', leaf: '#d9822b' },
  { id: 'winter', name: 'Winter', zh: '冬', sky: ['#c9d8e8', '#eef3f8'], hill: '#aebfd0', ground: '#dfe9f2', leaf: '#8fa8bf' },
];
export const SEASON_DAYS = 10;

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀', waters: false },
  cloudy: { name: 'Cloudy', icon: '☁', waters: false },
  rainy: { name: 'Rainy', icon: '☂', waters: true },
  snowy: { name: 'Snowy', icon: '❄', waters: false },
};

// Tools, in belt order. Keys 1-4 select them.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', zh: '锄头', key: '1', hint: 'Till a patch of grass into soft soil' },
  { id: 'seeds', name: 'Seeds', zh: '种子', key: '2', hint: 'Sow seeds in tilled soil' },
  { id: 'water', name: 'Watering can', zh: '水壶', key: '3', hint: 'Water a plant so it grows overnight' },
  { id: 'harvest', name: 'Harvest basket', zh: '收获篮', key: '4', hint: 'Pick ripe crops and sell them at the market' },
];

export const START_COINS = 30;
export const START_SEEDS = { lettuce: 3, carrot: 2, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 };

// How many days a watered plant advances each night (winter is sleepy, in-season is eager).
export function growthPerNight(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (seasonId === 'winter') return 0.5;
  if (crop.season === seasonId) return 1.25;
  return 1;
}
