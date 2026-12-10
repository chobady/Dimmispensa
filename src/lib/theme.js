// Temi: cambiano solo i colori dell'app (icone pixel, frigo e font restano gli stessi)
export const THEMES = [
  { id: 'moderno', name: 'Moderno', desc: 'Pulito e minimale, angoli morbidi. Restano icone pixel e frigo', sw: ['#ffffff', '#f4f5f7', '#17191e', '#e5483d'], style: 'modern' },
  { id: 'moderno-scuro', name: 'Moderno scuro', desc: 'Lo stesso, su fondo scuro per la sera', sw: ['#14161b', '#0f1115', '#eceef2', '#e5483d'], style: 'modern', mode: 'dark' },
  { id: 'pokedex', name: 'Pokédex', desc: 'Lo stile pixel originale: scocca rossa e schermo chiaro', sw: ['#c8352d', '#eff2e1', '#26213a', '#f5c63e'] },
  { id: 'gameboy', name: 'Game Boy', desc: 'Scocca grigio-lilla e schermo verde', sw: ['#8c89a8', '#c7d4a0', '#22351c', '#e4c64a'] },
  { id: 'menta', name: "Frigo anni '50", desc: 'Verde menta e smalto bianco', sw: ['#3c9c94', '#f1f6f2', '#1e3236', '#f6d460'] },
  { id: 'indaco', name: 'Cartuccia', desc: 'Indaco con accento arancio', sw: ['#4a3f9f', '#ecebf7', '#211c3b', '#f4b23a'] },
  { id: 'notte', name: 'Notte', desc: 'Scuro, per la sera', sw: ['#2a2440', '#1d1a2a', '#ece8ff', '#9a7314'] },
];
const KEY = 'dm_theme';

export function getTheme() {
  try {
    const t = localStorage.getItem(KEY);
    return THEMES.some((x) => x.id === t) ? t : 'moderno';
  } catch {
    return 'moderno';
  }
}

export function applyTheme(id = getTheme()) {
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  const root = document.documentElement;
  if (t.id === 'pokedex' || t.style) delete root.dataset.theme;
  else root.dataset.theme = t.id;
  if (t.style) root.dataset.style = t.style;
  else delete root.dataset.style;
  if (t.mode) root.dataset.mode = t.mode;
  else delete root.dataset.mode;
  root.style.colorScheme = t.id === 'notte' || t.mode === 'dark' ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.sw[0]);
}

export function setTheme(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // niente: vale fino alla chiusura
  }
  applyTheme(id);
}
