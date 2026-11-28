// The collection. Photographs by ArtsIMade; originals are bundled in assets/originals.
export const PHOTOGRAPHER = 'ArtsIMade';

export const WORKS = [
  {
    id: 'photo-01',
    title: 'Spring crossing',
    category: 'Street',
    place: 'Dalat',
    caption: 'Dalat, 2026. From the 2026 Collection.',
    w: 736, h: 1308,
  },
  {
    id: 'photo-02',
    title: 'Between buildings',
    category: 'Architecture',
    place: 'Dalat',
    caption: 'Dalat, 2026. From the 2026 Collection.',
    w: 857, h: 857,
  },
  {
    id: 'photo-04',
    title: 'Afternoon shadows',
    category: 'Street',
    place: 'Dalat',
    caption: 'Dalat, 2026. From the 2026 Collection.',
    w: 1200, h: 986,
  },
  {
    id: 'photo-05',
    title: 'Into the mountains',
    category: 'Travel',
    place: 'Dalat',
    caption: 'Dalat, 2026. From the 2026 Collection.',
    w: 1190, h: 1200,
  },
].map((w) => ({
  ...w,
  src: `assets/photos/${w.id}.jpg`,
  tex: `assets/photos/${w.id}-tex.jpg`,
  original: `assets/originals/${w.id}.jpg`,
}));
