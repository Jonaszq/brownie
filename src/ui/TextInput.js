// Pole tekstowe HTML nałożone na canvas — jedyny sposób, żeby na iPhonie
// wyskoczyła normalna klawiatura (hasło, imię jamnika).
// Pozycję podajemy we współrzędnych gry (384×216), a my przeliczamy na ekran.

export default class TextInput {
  constructor(scene, { x, y, w, placeholder = '', maxLength = 20, inputmode = 'text' }) {
    this.scene = scene;
    this.rect = { x, y, w };
    const el = document.createElement('input');
    el.className = 'pixel-input';
    el.type = 'text';
    el.placeholder = placeholder;
    el.maxLength = maxLength;
    el.autocomplete = 'off';
    el.autocapitalize = 'off';
    el.spellcheck = false;
    el.setAttribute('inputmode', inputmode);
    el.style.position = 'fixed';
    el.style.zIndex = 5;
    document.body.appendChild(el);
    this.el = el;

    this.place = this.place.bind(this);
    // kamera ustawia się w create(), więc pozycjonujemy też klatkę później
    this.place();
    scene.time.delayedCall(0, this.place);
    window.addEventListener('resize', this.place);
    scene.scale.on('resize', this.place);
    scene.events.once('shutdown', () => this.destroy());
  }

  place() {
    // świat → piksele canvasa (kamera) → piksele ekranu (CSS)
    const canvas = this.scene.game.canvas;
    const r = canvas.getBoundingClientRect();
    const cam = this.scene.cameras.main;
    const v = cam.worldView;
    const css = r.width / this.scene.scale.width;
    const k = cam.zoom * css;
    Object.assign(this.el.style, {
      left: `${r.left + (this.rect.x - v.x) * k}px`,
      top: `${r.top + (this.rect.y - v.y) * k}px`,
      width: `${this.rect.w * k}px`,
    });
  }

  onSubmit(fn) {
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        fn(this.value);
      }
    });
  }

  get value() {
    return this.el.value.trim();
  }

  clear() {
    this.el.value = '';
  }

  focus() {
    this.el.focus({ preventScroll: true });
  }

  blur() {
    this.el.blur();
  }

  shake() {
    this.el.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(6px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 280 },
    );
  }

  destroy() {
    window.removeEventListener('resize', this.place);
    this.el.remove();
  }
}
