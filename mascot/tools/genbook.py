#!/usr/bin/env python3
"""Generate the XL-01 "book" clip (two-handed reading) into mascot/src/clips.js.

The book is the lead: its pose is keyed in the body frame, and while a claw holds it the claw is attached to a
contact frame on the book (top pinch, fore-edge pinch, spine support, page corner). Contact frames are given in the
book frame (spine along y at the origin, pages back to z = -W; R half +x, L half -x). Regrips always leave one claw
closed on the book. Run:  python3 mascot/tools/genbook.py
"""
import math, re, pathlib
PI = math.pi

# ---- geometry (keep in step with rig.js DIM)
W, H, T = 0.25, 0.3, 0.06
POCKET_Y, BODY_D = 0.17, 0.8
HOME_LOCAL = (W / 2, 0.025 + H / 2 + 0.004, -0.085 - T / 2)   # spine of the book standing in the drawer (tray frame), front cover out
HOME_YAW = PI / 2                                    # spine at the right, fore-edge at the left, R half toward the robot
OPEN = 0.6                                           # drawer angle while the book goes in or out
PI = math.pi

PI = math.pi
def rx(v, a):
    x, y, z = v; return (x, y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a))
def add(a, b): return tuple(p + q for p, q in zip(a, b))
def scale(a, k): return tuple(p * k for p in a)

def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def euler_yxz(X, Y):
    """three.js Euler 'YXZ' (x, y, z) of the rotation whose columns are X, Y, X x Y."""
    Z = cross(X, Y)
    m = [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]
    x = math.asin(max(-1, min(1, -m[1][2])))
    if abs(m[1][2]) < 0.9999999: y, z = math.atan2(m[0][2], m[2][2]), math.atan2(m[1][0], m[1][1])
    else: y, z = math.atan2(-m[2][0], m[0][0]), 0.0
    return x, y, z
def ry(v, a):
    x, y, z = v; return (x * math.cos(a) + z * math.sin(a), y, -x * math.sin(a) + z * math.cos(a))
hx, hy, hz = rx(HOME_LOCAL, OPEN)
hp, hyw, hr = euler_yxz(rx(ry((1, 0, 0), HOME_YAW), OPEN), rx(ry((0, 1, 0), HOME_YAW), OPEN))
HOME = dict(bookX=hx, bookY=POCKET_Y + hy, bookZ=BODY_D / 2 + hz, bookPitch=hp, bookYaw=hyw, bookRoll=hr)
UPDIR = rx((0, 1, 0), OPEN)
LIFTED = dict(HOME, **dict(zip(("bookX", "bookY", "bookZ"), add((HOME["bookX"], HOME["bookY"], HOME["bookZ"]), scale(UPDIR, 0.44)))))
READ = dict(bookX=0.0, bookY=0.74, bookZ=0.86, bookPitch=0.32, bookYaw=0.0, bookRoll=0.0)

def contact(pos, X, Y, hinge=0.0):
    p, yw, r = euler_yxz(X, Y)
    return dict(Cx=pos[0], Cy=pos[1], Cz=pos[2], Cpitch=p, Cyaw=yw, Croll=r, Hinge=hinge)

TOPY = H / 2 - 0.02
def norm(v): l = math.sqrt(sum(c * c for c in v)); return tuple(c / l for c in v)
def top(z, lx, lz=0.0, x=0.0, hinge=0.0):
    """pinch the top edge at depth z (jaws across the book's thickness); the cuff leans by lx toward +x and lz toward +z"""
    Y = norm((math.tan(lx), 1.0, math.tan(lz))); d = Y[0]
    X = norm((1 - d * Y[0], -d * Y[1], -d * Y[2]))
    return contact((x, TOPY, z), X, Y, hinge)
TOP_SPINE = top(-0.05, -0.2, 0.35)    # R claw: top edge by the spine (in the drawer the cuffs lean to the front and apart)
TOP_FORE = top(-0.2, -0.2, -0.35)     # L claw: top edge by the fore-edge
TOP_SPINE_LEAN, TOP_FORE_LEAN = top(-0.05, 0.9), top(-0.2, -0.9)
R_HALF_TOP = top(-0.12, 0.9, 0, 0.016, 1.0)     # R claw on the top edge of the R half
L_HALF_TOP = top(-0.2, -0.9, 0, -0.016, 1.0)    # L claw on the top edge of the L half
R_HOME, L_HOME = top(-0.12, -0.2, 0.35), top(-0.2, -0.2, -0.35)
def above(c, d=0.16): return dict(c, Cy=c["Cy"] + d)
SL = 0.75   # L claw holds the spine from below, cuff leaning out to the left
SPINE_LOW = contact((0, -H / 2 - 0.004, -0.012), (0, 0, 1), (-math.sin(SL), -math.cos(SL), 0))
SPINE_LOW_OFF = dict(SPINE_LOW, Cx=-0.09 * math.sin(SL), Cy=SPINE_LOW["Cy"] - 0.09 * math.cos(SL))

REST = dict(Hx=0.14, Hy=-0.4, Hz=0.2, Hpitch=-0.45, Hyaw=-0.25, Hroll=0, Hspin=0, Claw=0.55, ExitYaw=0.35, ExitPitch=0.55, Bend=1,
            Attach=0, Cx=0, Cy=0, Cz=0, Cpitch=0, Cyaw=0, Croll=0, Hinge=0)
FRONT = dict(Hx=-0.3, Hy=-0.12, Hz=0.64, Hpitch=0.35, Hyaw=0.0)            # free hand in front of the drawer, before attaching
DRAWER_TUBE = dict(ExitYaw=1.15, ExitPitch=0.25, Bend=1.6)
CARRY_TUBE = dict(ExitYaw=0.95, ExitPitch=0.0, Bend=1.3)

DUR = 21.0
keys, cur = {}, {}
def setv(ch, v):
    cur[ch] = v; keys[ch] = [[0.0, v]]
def seg(ch, t0, t1, v):
    """move channel ch from its current value (held until t0) to v at t1"""
    k = keys[ch]
    if k[-1][0] < t0: k.append([t0, cur[ch]])
    k.append([t1, v]); cur[ch] = v
def move(prefix, t0, t1, d):
    for n, v in d.items(): seg(prefix + n, t0, t1, v)

for s in "lr":
    for n, v in REST.items(): setv(s + n, v)
for n, v in HOME.items(): setv(n, v)
for n, v in dict(bookHeld=0, bookOpen=0, pageTurn=0, rPage=0, rPageIdx=0, pocket=0, headPitch=0, headYaw=0, headRoll=0).items(): setv(n, v)

# 1. look for the book: head searches, the drawer tilts out
seg("headPitch", 0.0, 0.5, 0.22); seg("headYaw", 0.0, 0.45, 0.2); seg("headYaw", 0.5, 1.0, -0.18); seg("headYaw", 1.05, 1.4, 0.0)
seg("pocket", 0.25, 0.95, OPEN)
# 2. both claws come to the front, attach above the book, open, go down onto the top edge, close
for s, c in (("l", TOP_FORE), ("r", TOP_SPINE)):
    move(s, 0.6, 1.0, dict(Hz=0.6, Hy=-0.3, Hpitch=0.0, **DRAWER_TUBE, Claw=1.0))
    move(s, 1.0, 1.5, FRONT)
    move(s, 1.45, 1.5, above(c))
    move(s, 1.5, 2.1, dict(Attach=1.0))
    move(s, 2.15, 2.6, dict(Cy=c["Cy"]))
    move(s, 2.6, 2.85, dict(Claw=0.36))
seg("bookHeld", 2.9, 2.92, 1.0)
# 3. lift straight out along the book's own up, then carry it up in front of the chest; the drawer closes
for n, v in LIFTED.items(): seg(n, 2.95, 3.7, v)
for n, v in READ.items(): seg(n, 3.75, 4.8, v)
seg("pocket", 4.4, 5.1, 0.0)
seg("headPitch", 2.9, 3.9, 0.1); seg("headPitch", 3.9, 4.8, 0.2)
for s in "lr": move(s, 3.75, 4.8, CARRY_TUBE)
move("r", 3.0, 4.6, {n: TOP_SPINE_LEAN[n] for n in ("Cpitch", "Cyaw", "Croll")}); move("l", 3.0, 4.6, {n: TOP_FORE_LEAN[n] for n in ("Cpitch", "Cyaw", "Croll")})
# 4. open with both hands: the L claw takes the L half's top edge and swings it open, the R claw holds the spine
move("l", 4.85, 5.0, L_HALF_TOP)
seg("bookOpen", 5.0, 5.9, 1.0)
# R claw regrips from the spine to the R half's top edge (the L claw holds the book meanwhile)
seg("rClaw", 5.9, 6.05, 0.9)
move("r", 6.05, 6.4, dict(above(TOP_SPINE_LEAN, 0.1), Cx=0.1))
move("r", 6.4, 6.8, above(R_HALF_TOP, 0.08))
move("r", 6.8, 7.0, dict(Cy=R_HALF_TOP["Cy"]))
seg("rClaw", 7.0, 7.2, 0.36)
# 5. the L claw moves under the spine and holds it from below (the R claw holds the book meanwhile)
seg("lClaw", 7.3, 7.45, 0.9)
move("l", 7.45, 7.85, above(L_HALF_TOP, 0.1))
move("l", 7.85, 8.15, dict(SPINE_LOW_OFF, Cx=-0.34, Cy=-0.02, Cz=-0.06))
move("l", 8.15, 8.4, dict(SPINE_LOW_OFF, Claw=0.9))
move("l", 8.4, 8.65, dict(Cx=SPINE_LOW["Cx"], Cy=SPINE_LOW["Cy"]))
seg("lClaw", 8.65, 8.85, 0.35)
# 6. read; the R claw lets go and turns single pages by the top corner, twice
def turn_page(i, t):
    seg("rPageIdx", t - 0.02, t, i)
    seg("rClaw", t, t + 0.15, 0.85)
    seg("rPage", t + 0.15, t + 0.65, 1.0)
    seg("rClaw", t + 0.65, t + 0.8, 0.12)
    seg("pageTurn", t + 0.85, t + 2.15, i + 1.0)
    seg("rClaw", t + 2.15, t + 2.3, 0.85)
    seg("rPage", t + 2.3, t + 2.8, 0.0)
seg("rClaw", 9.0, 9.15, 0.85)
move("r", 9.15, 9.5, above(R_HALF_TOP, 0.07))
turn_page(0, 9.8)
turn_page(1, 12.9)
# 7. close: R claw back on its top edge, L claw from the spine to its top edge, both close the book
move("r", 15.8, 16.0, dict(Cy=R_HALF_TOP["Cy"]))
seg("rClaw", 16.0, 16.2, 0.36)
seg("lClaw", 16.3, 16.45, 0.9)
move("l", 16.45, 16.7, SPINE_LOW_OFF)
move("l", 16.7, 16.95, dict(SPINE_LOW_OFF, Cx=-0.34, Cy=-0.02, Cz=-0.06))
move("l", 16.95, 17.2, above(L_HALF_TOP, 0.1))
move("l", 17.2, 17.4, dict(Cy=L_HALF_TOP["Cy"]))
seg("lClaw", 17.4, 17.6, 0.36)
seg("bookOpen", 17.7, 18.5, 0.0)
seg("pageTurn", 18.55, 18.6, 0.0)       # inside the closed book: nothing to see
seg("rPageIdx", 18.55, 18.6, 0)
# 8. both claws keep the top edge; the drawer opens, the book goes back in, claws let go and leave
P = 18.7
seg("pocket", P - 0.8, P - 0.1, OPEN)
for n, v in LIFTED.items(): seg(n, P, P + 1.0, v)
for n, v in HOME.items(): seg(n, P + 1.05, P + 1.8, v)
seg("headPitch", P - 0.5, P + 0.6, 0.24)
for s in "lr": move(s, P, P + 1.0, DRAWER_TUBE)
move("r", P, P + 1.0, R_HOME); move("l", P, P + 1.0, L_HOME)
seg("bookHeld", P + 1.85, P + 1.87, 0.0)
for n in HOME: seg(n, P + 1.9, P + 1.92, 0.0)       # unused once the book is back in the drawer: back to rest
for s, c in (("l", L_HOME), ("r", R_HOME)):
    move(s, P + 1.9, P + 2.1, dict(Claw=1.0))
    move(s, P + 2.1, P + 2.5, dict(Cy=c["Cy"] + 0.16))
    move(s, P + 2.5, P + 3.1, dict(Attach=0.0))
    move(s, P + 3.12, P + 3.14, {n: 0.0 for n in ("Cx", "Cy", "Cz", "Cpitch", "Cyaw", "Croll", "Hinge")})   # unused once detached
    move(s, P + 3.1, P + 3.45, dict(Hx=0.14, Hz=0.6, Hy=-0.3, Hpitch=0.0))
    move(s, P + 3.45, P + 3.9, {n: REST[n] for n in ("Hx", "Hy", "Hz", "Hpitch", "Hyaw", "Claw", "ExitYaw", "ExitPitch", "Bend")})
seg("pocket", P + 2.6, P + 3.3, 0.0)
seg("headPitch", P + 3.0, P + 3.7, 0.0)
DUR = P + 4.0
EVENTS = [[0.05, "face", "thinking"], [0.95, "face", "curious"], [0.95, "gaze", [0.0, 0.5]], [2.9, "face", "happy"], [4.8, "face", "curious"],
          [5.0, "gaze", [0.0, 0.0]], [9.0, "face", "neutral"], [9.0, "gaze", [0.35, 0.6]], [11.0, "gaze", [-0.35, 0.45]], [12.4, "gaze", [0.3, 0.5]],
          [12.2, "face", "happy"], [12.9, "face", "curious"], [13.6, "face", "neutral"], [14.0, "gaze", [-0.3, 0.45]], [15.2, "face", "happy"], [16.2, "face", "neutral"], [15.6, "gaze", [0.2, 0.5]], [16.4, "gaze", [0.0, 0.2]],
          [P - 0.6, "gaze", [0.0, 0.5]], [P + 3.4, "gaze", [0.0, 0.0]], [P + 3.4, "face", "neutral"]]
EVENTS.sort(key=lambda e: e[0])
# reading head motion: follows the turning page a little
seg("headYaw", 10.9, 11.8, -0.1); seg("headYaw", 12.2, 12.8, 0.06); seg("headYaw", 14.0, 14.9, -0.1); seg("headYaw", 15.4, 16.0, 0.0)
seg("headRoll", 9.5, 10.3, 0.05); seg("headRoll", 12.0, 12.8, -0.04); seg("headRoll", 15.0, 15.8, 0.0)

for ch, k in keys.items():
    if k[-1][0] < DUR: k.append([DUR, cur[ch]])
# tube routes planned by tools/route-book.mjs (exit yaw, exit pitch, bend every 0.25 s); rest values at both ends
SPLINE = []
route = pathlib.Path(__file__).resolve().parent / "book-tube.json"
if route.exists():
    import json
    plan = json.loads(route.read_text())
    for side, rows in plan.items():
        for j, n in enumerate(("ExitYaw", "ExitPitch", "Bend")):
            ch = side.lower() + n
            ks = [[0.0, REST[n]]] + [[r[0], r[1 + j]] for r in rows if 0.6 <= r[0] <= DUR - 0.6] + [[DUR, REST[n]]]
            keys[ch] = ks; SPLINE.append(ch)
fmt = lambda v: ("%.4f" % v).rstrip("0").rstrip(".") if isinstance(v, float) else str(v)
lines = []
for ch, k in keys.items():
    if len(set(round(v, 6) for _, v in k)) == 1 and ch not in ("pocket", "bookHeld"): continue  # never moves: leave it to the base pose
    lines.append(f"      {ch}: k({', '.join(fmt(float(t)) + ', ' + fmt(float(v)) for t, v in k)}),")
mask = sorted(keys)
ev = ", ".join(f"[{fmt(float(t))}, \"{a}\", {('[' + ', '.join(fmt(float(x)) for x in d) + ']') if isinstance(d, list) else chr(34) + d + chr(34)}]" for t, a, d in EVENTS)
body = (f'  book: {{ label: ["Read a book", "取书·双手阅读·翻页·还书"], dur: {fmt(float(DUR))}, priority: 5, cooldown: 1,\n'
        f'    mask: {mask!r},\n    spline: {SPLINE!r},\n    keys: {{\n' + "\n".join(lines) + f'\n    }},\n    events: [{ev}] }},\n')
body = body.replace("'", '"')
p = pathlib.Path(__file__).resolve().parent.parent / "src" / "clips.js"
s = p.read_text()
s = re.sub(r"(  // BOOK_CLIP_START[^\n]*\n).*?(  // BOOK_CLIP_END)", lambda m: m.group(1) + body + m.group(2), s, flags=re.S)
p.write_text(s)
print("book clip:", round(DUR, 2), "s,", len(lines), "channels")
