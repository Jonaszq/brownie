# Brownie

Pixelowa gra-prezent dla Tosi. Phaser 4 + Vite, ekran poziomy, iPhone/Safari.

## Uruchomienie

```bash
npm install
npm run dev
```

Otwórz adres z terminala. Na telefonie w tej samej sieci Wi-Fi użyj adresu „Network”.
Dodaj `?reset` do adresu, żeby wyczyścić zapis gry (hasło, imię jamnika).

## Struktura

- `src/scenes/` — sceny gry (tytuł, kłódka, imię jamnika, potem sceny fabularne)
- `src/ui/` — okno dialogowe, pole tekstowe, wspólne helpery
- `src/gfx/` — grafiki rysowane w kodzie (Brownie)
- `src/fx/` — efekty (deszcz)
- `public/assets/` — gotowe grafiki używane przez grę
- `assets-zrodla/` — surowe paczki z itch.io / Kenney (nie idą na GitHuba)

## Deploy

Push do `main` → GitHub Actions buduje i publikuje na GitHub Pages
(Settings → Pages → Source: GitHub Actions).

## Grafika

- Modern Interiors (wersja darmowa) — LimeZu, https://limezu.itch.io
- RPG Urban Pack — Kenney, https://kenney.nl (CC0)
