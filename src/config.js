// Świat gry rysujemy w małej rozdzielczości 384×216 (pixel art),
// ale canvas jest 3× większy, a kamera ma zoom 3. Dzięki temu pixele są ostre,
// a tekst renderujemy w pełnej rozdzielczości — czytelny na telefonie.
export const GAME_W = 384;
export const GAME_H = 216;
export const ZOOM = 3;

// Ciepła, przygaszona paleta gry
export const COLORS = {
  bg: '#2a1418', // głębokie, ciepłe bordo zamiast szarości
  ink: '#3a2a2a',
  paper: '#f4e9d8',
  paperDark: '#d9c6a8',
  warm: '#e8a65d',
  rain: '#c9b8c8',
  red: '#b5443a', // bluza Tosi
};

export const FONT = '"Pixelify Sans", monospace';

// Hasło: data osiemnastki Mateusza (28.08.2026). Akceptujemy różne zapisy.
export const PASSWORD_ACCEPT = (raw) => {
  const digits = String(raw).replace(/\D/g, '');
  return ['28082026', '2808', '280826'].includes(digits);
};

// Imię, na które Brownie reaguje specjalnie
export const BROWNIE_NAMES = ['brownie', 'brałnie', 'braunie', 'brauni', 'browni', 'brałni'];
