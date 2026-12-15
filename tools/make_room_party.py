# Składa tło sali na osiemnastkę Mateusza (scena 1) według szkicu Jonasza:
# DJ z głośnikami przy górnej ścianie, ścianka do zdjęć po prawej, długi stół po lewej,
# stół na dole, wejście w prawej ścianie, drzwi na balkon w prawym dolnym rogu.
# Dekoracje czarno-złote. Kafelki: LimeZu Modern Interiors (free).
# Uruchom: python3 tools/make_room_party.py "<folder 16x16 z Room_Builder_free_16x16.png i Interiors_free_16x16.png>"
import sys, os, json
from PIL import Image, ImageDraw
from collections import deque

D = sys.argv[1]
RB = Image.open(os.path.join(D, 'Room_Builder_free_16x16.png')).convert('RGBA')
IN = Image.open(os.path.join(D, 'Interiors_free_16x16.png')).convert('RGBA')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'rooms')
T = 16

def tile(img, c, r, w=1, h=1):
    return img.crop((c * T, r * T, (c + w) * T, (r + h) * T))

def sprite(c, r, limit=None):
    """Wycina cały obiekt (spójny obszar pikseli) zawierający kafelek (c, r)."""
    px = IN.load(); W, H = IN.size
    seed = next(((x, y) for y in range(r * T, r * T + T) for x in range(c * T, c * T + T) if px[x, y][3]), None)
    seen = {seed}; q = deque([seed])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx, ny = x + dx, y + dy
            if limit and not (limit[0] * T <= nx < limit[2] * T and limit[1] * T <= ny < limit[3] * T): continue
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and px[nx, ny][3]:
                seen.add((nx, ny)); q.append((nx, ny))
    xs = [p[0] for p in seen]; ys = [p[1] for p in seen]
    box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
    out = Image.new('RGBA', (box[2] - box[0], box[3] - box[1]))
    sp = IN.crop(box).load(); op = out.load()
    for (x, y) in seen: op[x - box[0], y - box[1]] = sp[x - box[0], y - box[1]]
    return out

ROOM_W, ROOM_H = 640, 224
OX = (ROOM_W - 384) // 2
room = Image.new('RGBA', (ROOM_W, ROOM_H), (26, 14, 18, 255))
d = ImageDraw.Draw(room)
INK, GOLD, GOLD_D, BLACK, BLACK_L = (34, 22, 24), (226, 182, 92), (168, 126, 56), (30, 26, 32), (52, 46, 56)

def R(x, y, w, h, fill, outline=None):
    """Prostokąt we współrzędnych gry (x=0 to lewa krawędź sali)."""
    d.rectangle([OX + x, y, OX + x + w - 1, y + h - 1], fill=fill, outline=outline)

WALL_TOP, FLOOR_TOP, FLOOR_BOTTOM = 8, 56, 206
# ściana górna: ciemna boazeria
wall_top, wall_mid = tile(RB, 1, 13), tile(RB, 1, 14)
for x in range(0, 384, T):
    room.alpha_composite(wall_top, (OX + x, WALL_TOP))
    room.alpha_composite(wall_mid, (OX + x, WALL_TOP + 16))
    room.alpha_composite(wall_mid, (OX + x, WALL_TOP + 32))
R(0, WALL_TOP - 3, 384, 3, (58, 34, 36))
# podłoga: deski
floor = tile(RB, 4, 11, 3, 1)
for y in range(FLOOR_TOP, FLOOR_BOTTOM, T):
    for x in range(0, 384, 48):
        room.alpha_composite(floor, (OX + x, y))
# ściany boczne i dolna
R(-4, WALL_TOP - 3, 6, FLOOR_BOTTOM - WALL_TOP + 13, (40, 26, 28), INK)
R(380, WALL_TOP - 3, 6, FLOOR_BOTTOM - WALL_TOP + 13, (40, 26, 28), INK)
R(-4, FLOOR_BOTTOM, 390, 12, (40, 26, 28), INK)
# wejście w prawej ścianie
R(378, 106, 8, 34, (120, 84, 56), INK)
R(370, 112, 10, 22, (96, 40, 36))              # wycieraczka
# drzwi balkonowe w prawym dolnym rogu (szyba — tu gra rysuje deszcz)
R(300, FLOOR_BOTTOM - 2, 52, 12, (60, 44, 46), INK)
R(303, FLOOR_BOTTOM, 21, 8, (34, 46, 68)); R(328, FLOOR_BOTTOM, 21, 8, (34, 46, 68))

objects = []
def obj(name, x, y, w, h, solid=True):
    objects.append({'name': name, 'x': x, 'y': y, 'w': w, 'h': h, 'solid': solid})

# głośniki przy ścianie
for sx in (88, 226):
    R(sx, 36, 16, 26, BLACK, INK); R(sx + 2, 38, 12, 22, BLACK_L)
    d.ellipse([OX + sx + 4, 41, OX + sx + 11, 48], fill=BLACK, outline=GOLD_D)
    d.ellipse([OX + sx + 3, 50, OX + sx + 12, 59], fill=BLACK, outline=GOLD)
    obj('glosnik', sx, 50, 16, 12)
# stanowisko DJ: czarny blat ze złotym paskiem, gramofony, laptop
R(112, 44, 100, 26, BLACK, INK)
R(112, 44, 100, 10, BLACK_L, INK)
R(112, 58, 100, 2, GOLD)
for cx in (128, 196):
    d.ellipse([OX + cx - 7, 45, OX + cx + 7, 53], fill=(22, 20, 26), outline=(90, 86, 96))
    d.point((OX + cx, 49), fill=GOLD)
R(152, 42, 20, 10, (70, 70, 80), INK); R(154, 43, 16, 7, (120, 170, 220))
for i in range(6): d.point((OX + 140 + i * 2, 51), fill=[(232, 85, 63), GOLD, (127, 194, 122)][i % 3])
d.text((OX + 147, 60), 'DJ', fill=GOLD)
obj('dj', 112, 52, 100, 18)
# ścianka do zdjęć: czarne tło ze złotymi cekinami (napis 18 i balony rysuje gra)
R(242, 52, 64, 34, BLACK, INK)
R(244, 54, 60, 30, (24, 20, 26))
for i in range(70):
    x = 246 + (i * 37) % 56; y = 56 + (i * 23) % 26
    d.point((OX + x, y), fill=GOLD if i % 3 else (255, 236, 180))
R(242, 84, 64, 3, GOLD_D)
obj('scianka', 242, 76, 64, 11)

# stoły: czarne obrusy ze złotym brzegiem
def table(x, y, w, h):
    R(x + 1, y + 2, w, h, (16, 10, 12))         # cień
    R(x, y, w, h, BLACK, INK)
    R(x + 1, y + 1, w - 2, h - 2, (40, 36, 44))
    d.rectangle([OX + x + 1, y + h - 3, OX + x + w - 2, y + h - 2], fill=GOLD_D)
    obj('stol', x, y, w, h)

table(16, 74, 24, 116)     # długi stół po lewej
table(120, 172, 104, 18)   # stół na dole
# krzesła: przy długim stole (oparcie z prawej, siedzi się twarzą do stołu)
side = sprite(10, 31, limit=(10, 31, 11, 33)).transpose(Image.FLIP_LEFT_RIGHT)
for y in (80, 102, 124, 146, 168):
    room.alpha_composite(side, (OX + 42, y)); obj('krzeslo', 42, y + 6, side.width, side.height - 6)
# przy stole na dole (krzesła nad stołem, przodem do stołu)
front = sprite(4, 32, limit=(4, 32, 5, 33))
for x in (128, 152, 176, 200):
    room.alpha_composite(front, (OX + x, 160)); obj('krzeslo', x, 162, front.width, front.height - 2)
food = {'tort': (12, 14), 'pizza': (11, 14), 'burger': (11, 12), 'ciastko': (12, 13), 'owoce': (11, 13)}
for name, (x, y) in [('tort', (20, 84)), ('pizza', (21, 106)), ('owoce', (20, 128)), ('ciastko', (21, 150)), ('pizza', (20, 170)),
                     ('burger', (130, 174)), ('tort', (160, 173)), ('owoce', (190, 174)), ('ciastko', (210, 175))]:
    s = sprite(*food[name]); room.alpha_composite(s, (OX + x, y))
# kubki
for x, y in [(30, 96), (31, 118), (30, 140), (31, 162), (146, 180), (178, 180), (202, 180)]:
    R(x, y, 3, 4, (240, 236, 228), INK); d.point((OX + x + 1, y), fill=GOLD)
# rośliny w rogach
for (x, y) in [(4, 64), (360, 102), (360, 160)]:
    s = sprite(11, 45); room.alpha_composite(s, (OX + x, y - s.height)); obj('roslina', x, y - 10, s.width, 10)

obj('okno-balkon1', 303, FLOOR_BOTTOM, 21, 8, solid=False)
obj('okno-balkon2', 328, FLOOR_BOTTOM, 21, 8, solid=False)

room.save(os.path.join(OUT, 'party.png'))
with open(os.path.join(OUT, 'party.json'), 'w') as f:
    json.dump({'offsetX': OX, 'wallTop': WALL_TOP, 'floorTop': FLOOR_TOP, 'floorBottom': FLOOR_BOTTOM, 'objects': objects}, f, indent=1)
print('ok')
