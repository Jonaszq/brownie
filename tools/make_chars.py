# Składa Tosię i Jonasza z warstw Cozy People (shubibubi, wersja darmowa).
# Uruchom: python3 tools/make_chars.py "<ścieżka do global.png>"
# Wynik: public/assets/chars/<postać>.png — 8 klatek × 2 rzędy (32×32): rząd 0 = chód w lewo, rząd 1 = w prawo.
import sys, os
from PIL import Image

SRC = Image.open(sys.argv[1]).convert('RGBA')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'chars')
os.makedirs(OUT, exist_ok=True)
LAYERS = ['body', 'hair', 'shirt', 'pants', 'shoes']

def layer(name):
    i = LAYERS.index(name)
    return SRC.crop((0, i * 64, 256, i * 64 + 64))

def recolor(img, mapping, stripes=None):
    img = img.copy(); px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            p = px[x, y]
            if not p[3]: continue
            c = mapping.get(p[:3])
            if c:
                if stripes and p[:3] in stripes[0] and x % 3 == 0: c = stripes[1]
                px[x, y] = c + (255,)
    return img

def frames(img):
    return [(c * 32, r * 32) for r in range(2) for c in range(8)]

def lengthen_hair(img, extra=3):
    # włosy do łopatek: pasma po bokach twarzy wydłużamy w dół
    img = img.copy(); px = img.load()
    for fx, fy in frames(img):
        cols = {}
        for x in range(fx, fx + 32):
            ys = [y for y in range(fy, fy + 32) if px[x, y][3]]
            if ys: cols[x] = max(ys)
        if not cols: continue
        low = max(cols.values())
        for x, b in cols.items():
            if b >= low - 1:  # tylko najniższe pasma (boki)
                for k in range(1, extra + 1):
                    src = px[x, b - 1] if k < extra else px[x, b]
                    px[x, b + k] = src
    return img

def blond_streaks(img, color=(186,146,100), every=6):
    # pasemka: pionowe jaśniejsze linie we wnętrzu włosów (nie na konturze)
    img = img.copy(); px = img.load()
    outline = (64, 46, 48)
    for fx, fy in frames(img):
        for x in range(fx + 1, fx + 31):
            if (x - fx) % every: continue
            for y in range(fy + 1, fy + 31):
                p = px[x, y]
                if p[3] and p[:3] != outline and px[x, y - 1][3] and px[x, y + 1][3] and px[x - 1, y][3] and px[x + 1, y][3]:
                    px[x, y] = color + (255,)
    return img

def cut_hair(img, keep_rows=6, tips=None):
    # krótka fryzura: zostawiamy tylko górę włosów, końcówki na czubku rozjaśniamy
    img = img.copy(); px = img.load()
    for fx, fy in frames(img):
        ys = [y for y in range(fy, fy + 32) for x in range(fx, fx + 32) if px[x, y][3]]
        if not ys: continue
        top = min(ys)
        for y in range(top + keep_rows, fy + 32):
            for x in range(fx, fx + 32):
                px[x, y] = (0, 0, 0, 0)
        if tips:
            xs = [x for x in range(fx, fx + 32) if any(px[x, y][3] for y in range(top, top + keep_rows))]
            for x in xs[2:-2:2]:  # co drugi kosmyk, bez krawędzi — nastroszone końcówki
                col = [y for y in range(top, top + keep_rows) if px[x, y][3]]
                if len(col) > 2: px[x, col[1]] = tips + (255,)
    return img

def build(name, hair, shirt, pants, shoes):
    sheet = Image.new('RGBA', (256, 64))
    for part in (layer('body'), shoes, pants, shirt, hair):
        sheet.alpha_composite(part)
    sheet.save(f'{OUT}/{name}.png')

HAIR = [(64,46,48),(85,58,58),(99,68,64),(113,81,72),(130,96,79),(117,48,48),(140,52,48)]
SHIRT = [(179,82,73),(161,67,67),(138,62,62),(120,58,61)]
PANTS = [(75,98,117),(67,83,97),(50,57,66)]
SHOES = [(28,28,31),(40,40,43),(44,44,48),(57,57,64)]
m = lambda src, dst: dict(zip(src, dst))

white_shoes = recolor(layer('shoes'), m(SHOES, [(92,86,88),(196,190,184),(226,222,216),(242,238,232)]))
tosia_hair = blond_streaks(recolor(layer('hair'), m(HAIR, [(64,46,48),(88,58,50),(104,70,56),(124,86,62),(150,110,80),(124,86,62),(124,86,62)])))

# Tosia na co dzień: czerwona bluza, jasnoniebieskie jeansy, białe buty
build('tosia', tosia_hair, layer('shirt'),
      recolor(layer('pants'), m(PANTS, [(146,180,212),(122,154,190),(92,116,150)])), white_shoes)

# Tosia na osiemnastce: czarna sukienka
black = [(58,52,62),(46,42,50),(38,34,42),(28,26,32)]
build('tosia_dress', tosia_hair, recolor(layer('shirt'), m(SHIRT, black)),
      recolor(layer('pants'), m(PANTS, [(46,42,50),(38,34,42),(28,26,32)])),
      recolor(layer('shoes'), m(SHOES, [(20,18,22),(30,28,32),(36,34,38),(44,42,48)])))

# Jonasz: krótkie ciemne włosy, niebieska koszula w paski, ciemne spodnie
j_hair = cut_hair(recolor(layer('hair'), m(HAIR, [(38,26,24),(58,40,34),(70,48,38),(82,56,42),(100,70,50),(70,48,38),(82,56,42)])),
                  keep_rows=8)  # krótkie, ciemne — blond końcówek nie da się czytelnie pokazać w 32 px
j_shirt = recolor(layer('shirt'), m(SHIRT, [(124,164,214),(104,144,198),(80,116,170),(48,70,118)]),
                  stripes=([(179,82,73),(161,67,67)], (58,90,150)))
build('jonasz', j_hair, j_shirt,
      recolor(layer('pants'), m(PANTS, [(64,72,96),(54,60,82),(38,42,58)])), white_shoes)
print('ok')

# ---- NPC na osiemnastce --------------------------------------------------
def npc(name, hair_colors, shirt_colors, pants_colors, short=True, shoes=None):
    h = recolor(layer('hair'), m(HAIR, hair_colors))
    if short: h = cut_hair(h, keep_rows=8)
    build(name, h, recolor(layer('shirt'), m(SHIRT, shirt_colors)),
          recolor(layer('pants'), m(PANTS, pants_colors)), shoes or white_shoes)

# Mateusz: tęższy, kręcone ciemne włosy trochę ponad ramiona, okulary
def widen(img, y_from=21):
    # poszerza tułów o 2 px (rozsuwa lewą i prawą połowę klatki od wiersza y_from)
    out = img.copy(); src = img.load(); px = out.load()
    for fx, fy in frames(img):
        for y in range(fy + y_from, fy + 32):
            row = [src[x, y] for x in range(fx, fx + 32)]
            new = row[1:16] + [row[15], row[16]] + row[16:31]
            for i, c in enumerate(new[:32]): px[fx + i, y] = c
    return out

def curly(img, light, dark):
    # loki: szachownica 2×2 jaśniejszych i ciemniejszych pikseli we wnętrzu włosów
    img = img.copy(); px = img.load()
    for fx, fy in frames(img):
        for y in range(fy + 1, fy + 31):
            for x in range(fx + 1, fx + 31):
                p = px[x, y]
                if not p[3] or p[:3] == (40, 30, 30): continue
                if all(px[x + dx, y + dy][3] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                    if (x + 2 * y) % 5 == 0: px[x, y] = light + (255,)
                    elif (x + 2 * y) % 5 == 2: px[x, y] = dark + (255,)
    return img

def glasses(img, color=(34, 30, 36), lens=(190, 206, 214)):
    # okulary: ramka wokół oczu (oczy = ciemne piksele (75,85,94) w warstwie ciała)
    img = img.copy(); px = img.load(); body = layer('body').load()
    for fx, fy in frames(img):
        eyes = [(x, y) for y in range(fy, fy + 32) for x in range(fx, fx + 32) if body[x, y][3] and body[x, y][:3] == (75, 85, 94)]
        if not eyes: continue
        ey = min(y for _, y in eyes)
        xs = sorted({x for x, y in eyes if y == ey})
        for x in xs:
            for dx in (-1, 1):
                if px[x + dx, ey][:3] != (75, 85, 94): px[x + dx, ey] = color + (255,)
            px[x, ey - 1] = color + (255,)
            px[x - 1, ey + 1] = color + (255,); px[x + 1, ey + 1] = color + (255,)
        if len(xs) > 1:
            for x in range(xs[0], xs[-1] + 1): px[x, ey - 1] = color + (255,)
    return img

m_hair = curly(recolor(layer('hair'), m(HAIR, [(40,30,30),(62,42,36),(74,50,40),(88,60,46),(104,72,54),(74,50,40),(88,60,46)])),
               (112, 80, 60), (52, 36, 30))
m_sheet = Image.new('RGBA', (256, 64))
for part in (widen(layer('body')), widen(white_shoes, 28),
             widen(recolor(layer('pants'), m(PANTS, [(52,56,70),(44,48,60),(32,34,44)]))),
             widen(recolor(layer('shirt'), m(SHIRT, [(30,30,34),(24,24,28),(18,18,22),(10,10,12)]))), m_hair):
    m_sheet.alpha_composite(part)
glasses(m_sheet).save(f'{OUT}/mateusz.png')

# typ 1: czarne włosy, szara bluza
npc('typ1', [(20,18,22),(34,30,34),(42,38,42),(52,46,50),(66,58,60),(42,38,42),(52,46,50)],
    [(150,150,156),(130,130,138),(108,108,116),(76,76,84)], [(52,60,84),(44,50,70),(32,36,50)])
# typ 2: rude włosy, żółta koszulka
npc('typ2', [(90,40,24),(156,74,40),(176,88,48),(196,104,58),(214,126,74),(176,88,48),(196,104,58)],
    [(222,184,84),(204,164,70),(176,138,58),(122,92,40)], [(96,84,70),(80,70,58),(60,52,44)])
# mama Tosi: blondynka, zielony sweter
npc('mama', [(126,100,52),(200,168,100),(216,186,116),(230,202,134),(244,222,164),(216,186,116),(230,202,134)],
    [(86,120,112),(74,104,98),(60,86,82),(40,60,58)], [(64,60,72),(54,50,62),(40,38,46)], short=False,
    shoes=recolor(layer('shoes'), m(SHOES, [(30,26,28),(46,40,42),(58,50,52),(70,62,64)])))
print('npc ok')

# ---- goście na imprezie (tło) ---------------------------------------------
GUESTS = {
  'gosc1': ([(120,96,40),(196,164,90),(214,182,104),(228,198,120),(240,216,150),(214,182,104),(228,198,120)], [(214,120,150),(196,104,134),(170,86,114),(120,56,80)], [(60,64,84),(50,54,72),(36,38,52)], False),
  'gosc2': ([(16,14,18),(30,26,30),(38,34,38),(48,42,46),(62,54,58),(38,34,38),(48,42,46)], [(126,92,170),(110,78,152),(92,64,130),(62,42,90)], [(40,40,48),(32,32,40),(24,24,30)], False),
  'gosc3': ([(120,96,40),(196,164,90),(214,182,104),(228,198,120),(240,216,150),(214,182,104),(228,198,120)], [(228,226,220),(206,204,198),(178,176,170),(120,118,114)], [(52,60,84),(44,50,70),(32,36,50)], True),
  'gosc4': ([(48,30,22),(88,56,38),(102,66,44),(118,78,52),(136,92,62),(102,66,44),(118,78,52)], [(92,136,96),(78,120,82),(62,100,66),(42,70,46)], [(70,64,58),(58,52,48),(44,40,36)], True),
  'gosc5': ([(90,30,20),(150,62,36),(170,76,44),(190,92,54),(208,112,70),(170,76,44),(190,92,54)], [(226,182,92),(204,160,76),(168,126,56),(110,80,36)], [(30,26,32),(24,22,26),(18,16,20)], False),
  'dj':    ([(16,14,18),(30,26,30),(38,34,38),(48,42,46),(62,54,58),(38,34,38),(48,42,46)], [(30,30,34),(24,24,28),(18,18,22),(10,10,12)], [(30,30,34),(24,24,28),(18,18,22)], True),
}
for k, (hc, sc, pc, short) in GUESTS.items():
    npc(k, hc, sc, pc, short=short)
print('goscie ok')
