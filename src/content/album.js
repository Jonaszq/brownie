// Zdjęcia do pokazu w finale. Gra sama bierze WSZYSTKIE zdjęcia z folderu src/assets/album/
// (jpg, png, webp) w kolejności nazw plików: 01.jpg, 02.jpg, … 10.jpg (liczby sortują się dobrze).
// Plik, którego nazwa zaczyna się od „okladka”, to okładka albumu — nie leci w pokazie.
const files = import.meta.glob('../assets/album/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const all = Object.entries(files)
  .map(([path, url]) => ({ name: path.split('/').pop(), url }))
  .sort((a, b) => a.name.localeCompare(b.name, 'pl', { numeric: true }));

export const OKLADKA = all.find((f) => /^okladka/i.test(f.name)) || null;
export const ZDJECIA = all.filter((f) => f !== OKLADKA);
