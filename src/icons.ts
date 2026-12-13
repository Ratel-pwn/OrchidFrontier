const glyphs: Record<string, string> = {
  settings:
    'M12 2l2 2.5 3.3-.5 1.1 3.1 3.1 1.2-.7 3.7.7 3.7-3.1 1.2-1.1 3.1-3.3-.5L12 22l-2-2.5-3.3.5-1.1-3.1-3.1-1.2.7-3.7-.7-3.7 3.1-1.2L6.7 4l3.3.5z M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  guide: 'M5 3h14v18H5c-3 0-3-4 0-4h14 M3 19V5a2 2 0 0 1 2-2m7 3 3 4-3 4-3-4z',
  close: 'M5 5l14 14M19 5L5 19',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-12q8 8 0 16',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6M16 15l6-6',
  map: 'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15',
  archive: 'M4 4h16v16H4z M8 4v16m3-11h6m-6 4h4',
  squad: 'M12 2l4 6-4 6-4-6z M3 14l3-5 2 4-2 4zM21 14l-3-5-2 4 2 4zM6 20q6-9 12 0z',
  gear: 'M12 2l8 4v11l-8 5-8-5V6z M4 6l8 5 8-5m-8 5v11M8 4l8 5v4',
  orders: 'M4 22V3l9 2 8-1-3 5 3 5-8 1-9-2M2 3h4',
  roam: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 7l-2 7-6 3 2-7zM12 3V1m0 22v-2M1 12h2m18 0h2',
  gallery: 'M2 17q6 2 10-5c0-5 5-9 10-10l-2 7-3 1 2 1-6 5-6 1-5 5M6 18L17 7',
  home: 'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
  aim: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
  play: 'M6 4l13 8-13 8z',
  pause: 'M8 4v16m8-16v16',
  dash: 'M3 6h7l6 6-6 6H3l6-6zM14 6l6 6-6 6',
  flash: 'M13 1L5 14h6l-1 9 9-13h-7z',
  orchid: 'M12 18Q0 17 2 6q8 2 10 12Q14 8 22 6q2 11-10 12zm0 0q-8-9 0-17 8 8 0 17zM4 21q2-9 8-3 6-6 8 3l-8-3z',
  ward: 'M12 2l9 4q1 10-9 16Q2 16 3 6zM12 6l3 5-3 5-3-5z',
  star: 'M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1ZM5 5l3 3m11-3-3 3m3 11-3-3M5 19l3-3',
  heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  back: 'M12 4l-8 8 8 8m-8-8h17',
  pin: 'M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13Zm3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
}
export function icon(id: string, size = 24) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke-width="1.55" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[id] ?? glyphs.star}"/></svg>`
}
export const el = (id: string) => document.getElementById(id)!
export const key = (k: string) => `<kbd>${k}</kbd>`
export const tool = (id: string, label: string, action = id) =>
  `<button class="tool" aria-label="${label}" title="${label}" data-action="${action}">${icon(id, 22)}</button>`
export const primary = (label: string, action: string) =>
  `<button class="primary" data-action="${action}"><i></i>${label}<i></i></button>`
export const tabs = (labels: string[], action: string, which: number) =>
  `<div class="tabs">${labels.map((s, i) => `<button data-action="${action}:${i}" class="${i === which ? 'on' : ''}">${s}</button>`).join('')}</div>`
export const portrait = (id: number) => `<div class="portrait p${id}"></div>`
