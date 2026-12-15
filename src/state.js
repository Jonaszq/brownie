// Zapis postępu w localStorage. Safari w trybie prywatnym potrafi rzucić wyjątkiem,
// więc wszystko w try/catch — w najgorszym razie gra po prostu nie zapamięta postępu.
const KEY = 'zawsze-kiedy-pada:v1';

const defaults = () => ({
  unlocked: false, // czy hasło zostało wpisane
  dogName: null, // imię nadane przez Tosię
  scene: null, // ostatnia scena fabularna
});

let state = defaults();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...defaults(), ...JSON.parse(raw) };
  } catch (e) {
    /* brak dostępu do storage */
  }
  return state;
}

export function save(patch = {}) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    /* ignorujemy */
  }
  return state;
}

export function get() {
  return state;
}

export function reset() {
  state = defaults();
  try {
    localStorage.removeItem(KEY);
  } catch (e) {
    /* ignorujemy */
  }
}
