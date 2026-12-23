#!/usr/bin/env python3
"""Generate the XL-01 "book" clip (reading v4) into mascot/src/clips.js.

The book is the lead: its pose is keyed in the body frame, and while a claw holds it the claw is attached to a contact
frame on one half of the book (Hinge 1: the contact turns with that half). Contact frames are built from where the
finger tips must be (on a cover, across the spine, across a sheet), using the claw's real finger geometry, so the
claw opening is set by the thickness it holds and the fingers touch without going in. Book frame: spine along y at the
origin, pages back to z = -W; R half +x, L half -x (viewer side). Run:  python3 mascot/tools/genbook.py

Story (v4, 2026-12-21): the book stands spine-out in the tilt drawer. Both claws press its two covers from the sides
inside the drawer, lift it out and tilt it back into a reading slope (no turning), then open it together. The left
claw moves under the book and pinches the spine from below; the right claw goes round to the bottom outer page corner.
Each page turn is six steps computed from the sheet (approach, pinch, lift, flip, release, reset), followed by 4 s of
reading (eyes along the lines, line breaks, blinks). Then both claws close the book, put it back and retract.
"""
import math, re, pathlib
PI = math.pi

# ---- geometry (keep in step with rig.js DIM and flexarm.js)
W, H, T, COVER = 0.2, 0.3, 0.06, 0.008
PW = T / 2 - COVER - 0.002                          # page block thickness per half
POCKET_Y, BODY_D = 0.17, 0.8
HOME_LOCAL = (0.0, 0.025 + H / 2 + 0.004, -0.032)   # tray frame: spine out, like on a shelf
OPEN = 0.6                                          # drawer angle while the book goes in or out
READ_PITCH = 0.9                                    # reading slope: the top tips away, the pages face the eyes
FINGER_R = 0.015

def add(a, b): return tuple(p + q for p, q in zip(a, b))
def sub(a, b): return tuple(p - q for p, q in zip(a, b))
def mul(a, k): return tuple(p * k for p in a)
def dot(a, b): return sum(p * q for p, q in zip(a, b))
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(v): l = math.sqrt(dot(v, v)); return mul(v, 1 / l)
def lerpv(a, b, t): return tuple(p + (q - p) * t for p, q in zip(a, b))
def rx(v, a):
    x, y, z = v; return (x, y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a))
def ry(v, a):
    x, y, z = v; return (x * math.cos(a) + z * math.sin(a), y, -x * math.sin(a) + z * math.cos(a))
def euler_yxz(X, Y):
    """three.js Euler 'YXZ' (x, y, z) of the rotation whose columns are X, Y, X x Y."""
    Z = cross(X, Y)
    m = [[X[0], Y[0], Z[0]], [X[1], Y[1], Z[1]], [X[2], Y[2], Z[2]]]
    x = math.asin(max(-1, min(1, -m[1][2])))
    if abs(m[1][2]) < 0.9999999: y, z = math.atan2(m[0][2], m[2][2]), math.atan2(m[1][0], m[1][1])
    else: y, z = math.atan2(-m[2][0], m[0][0]), 0.0
    return x, y, z

# ---- claw: finger tip (centre of the tip's round section) in the hand frame for a claw opening c (flexarm.js)
def tip(c):
    th = 0.05 + 0.45 * c
    return (-0.0023 * math.cos(th) + 0.0909 * math.sin(th), 0.06 - 0.0023 * math.sin(th) - 0.0909 * math.cos(th))
def claw_for(width, gap=0.0005):
    """claw opening whose two finger tips just touch both faces of something `width` thick"""
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if tip(mid)[0] < width / 2 + FINGER_R + gap: lo = mid
        else: hi = mid
    return round((lo + hi) / 2, 4)
PRESS = 0.85                       # open claw pressed flat on a cover (both tips on the cover)
C_SPINE = claw_for(0.014)          # across the spine (0.014 thick)
C_PAPER = claw_for(0.001)          # across one sheet
C_PEN = 0.6                        # open around a page corner while approaching

def contact(origin, X, Y):
    p, yw, r = euler_yxz(X, Y)
    return dict(Cx=origin[0], Cy=origin[1], Cz=origin[2], Cpitch=p, Cyaw=yw, Croll=r)
def press(side, pc, lean, gap=0.002):
    """open claw pressed on the outer face of one cover; pc on the face (half frame), lean = cuff direction wanted"""
    n = (1.0, 0, 0) if side == "r" else (-1.0, 0, 0)
    Y = norm(lean); X = norm(cross(n, Y)); Y = norm(cross(X, n)) if abs(dot(Y, n)) < 1e-9 else Y
    ty = tip(PRESS)[1]
    return contact(add(sub(pc, mul(Y, ty)), mul(n, FINGER_R + gap)), X, Y)
def pinch(pm, X, lean, c):
    """claw closed on something: pm = middle between the finger tips, X = across the thickness"""
    X = norm(X); Y = norm(sub(lean, mul(X, dot(lean, X))))
    return contact(sub(pm, mul(Y, tip(c)[1])), X, Y)
def free_frame(origin, X, Y):
    X = norm(X); Y = norm(sub(Y, mul(X, dot(Y, X)))); return contact(origin, X, Y)
def to_half(side, c, a=1.2):
    """a contact given in the book frame, re-expressed in one half's frame (Hinge 1) at opening angle a"""
    phi = (-1 if side == "r" else 1) * a
    h = (T / 2 if side == "r" else -T / 2, 0, 0)
    # rebuild the hand axes from the Euler angles, rotate them by -phi about the hinge
    cp, sp, cy, sy, cr, sr = math.cos(c["Cpitch"]), math.sin(c["Cpitch"]), math.cos(c["Cyaw"]), math.sin(c["Cyaw"]), math.cos(c["Croll"]), math.sin(c["Croll"])
    # three.js YXZ: R = Ry(yaw) Rx(pitch) Rz(roll)
    def Rv(v):
        x, y, z = v
        x, y = x * cr - y * sr, x * sr + y * cr          # Rz
        y, z = y * cp - z * sp, y * sp + z * cp          # Rx
        x, z = x * cy + z * sy, -x * sy + z * cy         # Ry
        return (x, y, z)
    X, Y = Rv((1, 0, 0)), Rv((0, 1, 0))
    o = add(ry(sub((c["Cx"], c["Cy"], c["Cz"]), h), -phi), h)
    return contact(o, ry(X, -phi), ry(Y, -phi))

def axes(c):
    """origin, X, Y of a contact"""
    cp, sp, cy, sy, cr, sr = math.cos(c["Cpitch"]), math.sin(c["Cpitch"]), math.cos(c["Cyaw"]), math.sin(c["Cyaw"]), math.cos(c["Croll"]), math.sin(c["Croll"])
    def Rv(v):
        x, y, z = v
        x, y = x * cr - y * sr, x * sr + y * cr
        y, z = y * cp - z * sp, y * sp + z * cp
        x, z = x * cy + z * sy, -x * sy + z * cy
        return (x, y, z)
    return (c["Cx"], c["Cy"], c["Cz"]), Rv((1, 0, 0)), Rv((0, 1, 0))
def blend(c1, c2, f):
    """contact between two others: origin straight, axes turned the short way (normalised lerp)"""
    o1, X1, Y1 = axes(c1); o2, X2, Y2 = axes(c2)
    if dot(X1, X2) < 0: X2 = mul(X2, -1)          # the two-finger claw looks the same turned half a turn about its axis
    if dot(Y1, Y2) < -0.3: raise ValueError("turn too large for one blend: %.2f" % dot(Y1, Y2))
    return free_frame(lerpv(o1, o2, f), lerpv(X1, X2, f), lerpv(Y1, Y2, f))

# ---- book poses (body frame)
def book_pose(pos, pitch): return dict(bookX=pos[0], bookY=pos[1], bookZ=pos[2], bookPitch=pitch, bookYaw=0.0, bookRoll=0.0)
HOME = book_pose(add((0, POCKET_Y, BODY_D / 2), rx(HOME_LOCAL, OPEN)), OPEN)
UPDIR = rx((0, 1, 0), OPEN)
LIFTED = book_pose(add((HOME["bookX"], HOME["bookY"], HOME["bookZ"]), mul(UPDIR, 0.44)), OPEN)
READ = book_pose((0.0, 0.74, 0.97), READ_PITCH)

# ---- contacts (half frames: n = outward cover normal, -z = toward the fore-edge, +y = top)
SQ = {s: press(s, (sx * T / 2, 0.04, -0.09), (sx, 0.6, 0.0)) for s, sx in (("r", 1), ("l", -1))}         # in the drawer
SQ_READ = {s: press(s, (sx * T / 2, 0.04, -0.09), (sx, 0.15, -0.6)) for s, sx in (("r", 1), ("l", -1))}  # rolled toward the sockets
def edge(s, f):
    """press on the back of a half, f = 0 (cover middle) .. 1 (by the bottom outer corner), cuff turning out past the edge"""
    sx = 1 if s == "r" else -1
    pc = lerpv((sx * T / 2, 0.04, -0.09), (sx * T / 2, -0.05, -W + 0.035), f)
    lean = lerpv(norm((sx, 0.15, -0.6)), norm((sx * 0.45, -0.15, -1.0)), f)
    return press(s, pc, lean)
OPEN_EDGE = {s: edge(s, 1.0) for s in "rl"}
def off(c, s, d):
    """move a contact straight off its cover by d (along the cover normal)"""
    sx = 1 if s == "r" else -1
    return dict(c, Cx=c["Cx"] + sx * d)
def along_cuff(c, d):
    """move a contact out along its own cuff axis by d"""
    cp, sp, cy, sy, cr, sr = math.cos(c["Cpitch"]), math.sin(c["Cpitch"]), math.cos(c["Cyaw"]), math.sin(c["Cyaw"]), math.cos(c["Croll"]), math.sin(c["Croll"])
    x, y, z = -sr, cr, 0.0                      # Rz (0,1,0)
    y, z = y * cp - z * sp, y * sp + z * cp
    x, z = x * cy + z * sy, -x * sy + z * cy
    return dict(c, Cx=c["Cx"] + x * d, Cy=c["Cy"] + y * d, Cz=c["Cz"] + z * d)
# left claw across the spine, from below (book frame), then in the L half's frame at full opening
SPINE_B = pinch((0.0, -H / 2 - 0.004 + 0.016, 0.003), (0, 0, 1), (-0.55, -0.8, 0.25), C_SPINE)
SPINE = to_half("l", SPINE_B)
SPINE_PREP = to_half("l", along_cuff(SPINE_B, 0.07))
UNDER_L = to_half("l", free_frame((-0.08, -H / 2 - 0.06, -0.06), (0, 0, 1), (-1.0, -0.3, -0.2)))   # under the bottom edge, on the way
BEHIND_L = free_frame((-T / 2 - 0.05, -H / 2 - 0.03, -W * 0.6), (0, 1, 0), (-0.3, -0.15, -1.0))   # L half frame: behind and below its bottom edge
BELOW_R = free_frame((T / 2 + 0.05, -H / 2 - 0.04, -W + 0.02), (0, 0, 1), (0.5, -0.2, -0.8))     # R half frame: behind and below its outer corner
OUT_R = free_frame((T / 2 + 0.04, -H / 2 + 0.01, -W - 0.07), (1, 0, 0), (0.3, -0.05, -1.0))   # R half frame: out past the fore-edge, behind it
# right claw: past the bottom outer corner of the R half, in its plane (between the cover press and the page corner)
PAST_R = free_frame((T / 2 - 0.015, -H / 2 - 0.035, -W - 0.035), (1, 0, 0), (0.15, -0.05, -1.0))

REST = dict(Hx=0.14, Hy=-0.4, Hz=0.2, Hpitch=-0.45, Hyaw=-0.25, Hroll=0, Hspin=0, Claw=0.55, ExitYaw=0.35, ExitPitch=0.55, Bend=1,
            Attach=0, Cx=0, Cy=0, Cz=0, Cpitch=0, Cyaw=0, Croll=0, Hinge=0)
FRONT = dict(Hx=-0.3, Hy=-0.12, Hz=0.64, Hpitch=0.35, Hyaw=0.0)            # free hand in front of the drawer, before attaching
DRAWER_TUBE = dict(ExitYaw=1.15, ExitPitch=0.25, Bend=1.6)
CARRY_TUBE = dict(ExitYaw=0.95, ExitPitch=0.0, Bend=1.3)
CC = ("Cx", "Cy", "Cz", "Cpitch", "Cyaw", "Croll")

keys, cur = {}, {}
def setv(ch, v):
    cur[ch] = v; keys[ch] = [[0.0, v]]
def seg(ch, t0, t1, v):
    """move channel ch from its current value (held until t0) to v at t1"""
    k = keys[ch]
    if k[-1][0] < t0 - 1e-9: k.append([t0, cur[ch]])
    k.append([t1, v]); cur[ch] = v
def move(prefix, t0, t1, d):
    for n, v in d.items(): seg(prefix + n, t0, t1, v)
LAST = {}
def cmove(s, t0, t1, c):
    """key a contact; keeps the claw's half-turn choice and the Euler angles continuous with the previous contact"""
    if s in LAST:
        o, X, Y = axes(c); _, X0, _ = axes(LAST[s])
        if dot(X, X0) < 0: c = free_frame(o, mul(X, -1), Y)
        c = dict(c)
        for n in ("Cpitch", "Cyaw", "Croll"):
            while c[n] - cur[s + n] > PI: c[n] -= 2 * PI
            while c[n] - cur[s + n] < -PI: c[n] += 2 * PI
    LAST[s] = c
    move(s, t0, t1, {n: c[n] for n in CC})
def path(s, t0, t1, f, n=4):
    """contact following a parametric path f(0..1) with n keys"""
    for j in range(1, n + 1): cmove(s, t0 + (t1 - t0) * (j - 1) / n, t0 + (t1 - t0) * j / n, f(j / n))

for s in "lr":
    for n, v in REST.items(): setv(s + n, v)
for n, v in HOME.items(): setv(n, v)
for n, v in dict(bookHeld=0, bookOpen=0, pageTurn=0, rPage=0, rPageIdx=0, rPageU=0, rPageOff=0, pagePeel=0, pocket=0, headPitch=0, headYaw=0, headRoll=0,
                 readOn=0, readPage=0.5, readLine=0.5, readX=0.5, readTurn=0).items(): setv(n, v)
EVENTS = []
def ev(t, kind, data): EVENTS.append([t, kind, data])

# 1. look for the book: the head searches, the drawer tilts out, the eyes find the book
seg("headPitch", 0.0, 0.5, 0.35); seg("headYaw", 0.0, 0.45, 0.16); seg("headYaw", 0.5, 0.95, -0.14); seg("headYaw", 1.0, 1.35, 0.0)
seg("pocket", 0.25, 0.95, OPEN)
seg("readOn", 0.7, 1.1, 1.0)
ev(0.05, "face", "thinking"); ev(0.95, "face", "curious")
# 2. both claws come down into the drawer from their own sides and press the two covers
for s in "lr":
    move(s, 0.6, 1.0, dict(Hz=0.6, Hy=-0.3, Hpitch=0.0, **DRAWER_TUBE, Claw=PRESS, Hinge=1.0))
    move(s, 1.0, 1.5, FRONT)
    sx = 1 if s == "r" else -1
    cmove(s, 1.45, 1.5, dict(SQ[s], Cx=SQ[s]["Cx"] + sx * 0.07, Cy=SQ[s]["Cy"] + 0.12))
    move(s, 1.5, 2.0, dict(Attach=1.0))
    cmove(s, 2.0, 2.3, dict(SQ[s], Cx=SQ[s]["Cx"] + sx * 0.04))
    cmove(s, 2.3, 2.6, SQ[s])
seg("bookHeld", 2.68, 2.7, 1.0)
ev(2.7, "face", "happy")
# 3. lift straight out along the drawer, then up into the reading slope (pitch only: no turning); the drawer closes.
#    The claws roll on the covers toward their sockets while the book tilts.
for n, v in LIFTED.items(): seg(n, 2.75, 3.5, v)
for n, v in READ.items(): seg(n, 3.55, 4.6, v)
seg("pocket", 4.4, 5.1, 0.0)
seg("headPitch", 2.7, 3.6, 0.35)
for s in "lr":
    move(s, 3.55, 4.6, CARRY_TUBE)
    path(s, 3.55, 4.6, lambda f, s=s: press(s, (( 1 if s == "r" else -1) * T / 2, 0.04, -0.09), lerpv((1 if s == "r" else -1, 0.6, 0.0), ((1 if s == "r" else -1), 0.15, -0.6), f)), 3)
ev(4.6, "face", "curious")
# 4. open together: each claw stays on its cover and walks to the bottom outer corner of its half as the halves turn
seg("bookOpen", 4.75, 5.85, 1.0)
for s in "lr": path(s, 4.75, 5.85, lambda f, s=s: edge(s, f), 4)
# 5. the left claw leaves its cover, passes under the bottom edge and pinches the spine from below (the right claw holds)
seg("lClaw", 6.0, 6.15, 1.0); seg("lClaw", 6.85, 7.0, 0.65)   # narrower for the spine: the fingers stay in the gutter
cmove("l", 6.0, 6.25, off(OPEN_EDGE["l"], "l", 0.04))
def hop(s, t0, t1, a, b, n=4):
    a = LAST[s]; path(s, t0, t1, lambda f: blend(a, b, f), n)
hop("l", 6.25, 6.55, off(OPEN_EDGE["l"], "l", 0.04), BEHIND_L, 3)
hop("l", 6.55, 6.85, BEHIND_L, UNDER_L, 3)
hop("l", 6.85, 7.15, UNDER_L, SPINE_PREP, 3)
cmove("l", 7.15, 7.45, SPINE)
seg("lClaw", 7.45, 7.65, C_SPINE)
# 6. the right claw leaves the back of its half, goes round the bottom outer corner and waits by the page corner
seg("rClaw", 7.75, 7.9, 1.0)
cmove("r", 7.75, 8.0, off(OPEN_EDGE["r"], "r", 0.035))
hop("r", 8.0, 8.2, off(OPEN_EDGE["r"], "r", 0.035), BELOW_R, 2)
hop("r", 8.2, 8.4, BELOW_R, PAST_R, 2)
seg("rPageOff", 8.3, 8.32, 0.07); seg("rPage", 8.4, 8.9, 1.0); seg("rClaw", 8.4, 8.9, C_PEN)
ev(8.0, "face", "neutral")

def read_spread(t, lines=((0.1, 0.42, 0.74), (0.14, 0.46, 0.8)), line=0.6, ret=0.14):
    """eyes along three lines of the left page, then three of the right page; returns the end time"""
    first = True
    for pg, ls in enumerate(lines):
        seg("readPage", t, t + 0.18, float(pg)); seg("headYaw", t, t + 0.8, -0.05 if pg == 0 else 0.05)
        for j, ln in enumerate(ls):
            seg("readLine", t, t + (0.18 if first or j == 0 else ret), ln); seg("readX", t, t + (0.18 if first or j == 0 else ret), 0.0)
            t += 0.18 if first or j == 0 else ret; first = False
            seg("readX", t, t + line, 1.0); t += line
        if pg == 0: ev(t + 0.02, "blink", 1)
    return t

def turn_page(i, t):
    """the six steps of one page turn, all computed from the sheet by pet.js; returns the end time"""
    seg("rPageIdx", t - 0.02, t, i)
    # approach: from 7 cm off the corner straight in along the cuff; the lower finger slides under and lifts the corner
    seg("pagePeel", t, t + 0.3, 1.0); seg("rPageOff", t + 0.05, t + 0.5, 0.0)
    # pinch: close on the sheet (opening set for one sheet)
    seg("rClaw", t + 0.5, t + 0.7, C_PAPER)
    # lift and flip: the claw is carried by the sheet's corner (same keys for the sheet and the claw)
    for ch in ("pageTurn", "rPageU"):
        seg(ch, t + 0.72, t + 1.1, (i + 0.12) if ch == "pageTurn" else 0.12)
        seg(ch, t + 1.1, t + 2.0, (i + 0.5) if ch == "pageTurn" else 0.5)
    # release: open; the sheet (past upright) falls the rest of the way by itself and lies flat (the peel relaxes)
    seg("rClaw", t + 2.0, t + 2.2, C_PEN)
    seg("pageTurn", t + 2.2, t + 2.8, i + 1.0); seg("pagePeel", t + 2.2, t + 2.8, 0.0)
    seg("rPageOff", t + 2.15, t + 2.45, 0.07)
    # reset: back along the same arc to stand off the next sheet's corner
    seg("rPageU", t + 2.45, t + 3.2, 0.0)
    if i + 1 < 2: seg("rPageIdx", t + 2.8, t + 2.82, i + 1)
    # the eyes follow the turning sheet, then go back to the top of the left page
    seg("readTurn", t + 0.6, t + 0.95, 1.0); seg("readTurn", t + 2.6, t + 3.0, 0.0)
    ev(t + 0.45, "face", "curious"); ev(t + 2.9, "face", "neutral"); ev(t + 2.95, "blink", 1)
    return t + 3.2

t = read_spread(8.9)
for i in range(2):
    t = turn_page(i, t + 0.1)
    t = read_spread(t + 0.1)
ev(t - 1.2, "face", "happy")
# 7. close: the right claw goes back round the corner onto the back of its half, the left claw leaves the spine the same
#    way it came, both press their covers and close the book together, walking back to the cover middles
C = t + 0.3
seg("rPage", C, C + 0.5, 0.0); seg("rClaw", C, C + 0.5, 1.0)
hop("r", C + 0.55, C + 0.75, PAST_R, OUT_R, 2)
hop("r", C + 0.75, C + 0.95, OUT_R, off(OPEN_EDGE["r"], "r", 0.035), 2)
cmove("r", C + 0.95, C + 1.2, OPEN_EDGE["r"]); seg("rClaw", C + 0.95, C + 1.2, PRESS)
L0 = C + 1.0                                   # the right claw is back on its cover: now the left claw lets go of the spine
seg("lClaw", L0 + 0.2, L0 + 0.35, 0.65); seg("lClaw", L0 + 0.6, L0 + 0.8, 1.0)
cmove("l", L0 + 0.35, L0 + 0.6, SPINE_PREP)
hop("l", L0 + 0.6, L0 + 0.9, SPINE_PREP, UNDER_L, 3)
hop("l", L0 + 0.9, L0 + 1.2, UNDER_L, BEHIND_L, 3)
hop("l", L0 + 1.2, L0 + 1.5, BEHIND_L, off(OPEN_EDGE["l"], "l", 0.04), 3)
cmove("l", L0 + 1.5, L0 + 1.75, OPEN_EDGE["l"]); seg("lClaw", L0 + 1.5, L0 + 1.75, PRESS)
C = L0
seg("readTurn", C, C + 0.01, 0.0); seg("readPage", C, C + 0.4, 0.5); seg("readLine", C, C + 0.4, 0.5); seg("readX", C, C + 0.4, 0.5); seg("headYaw", C, C + 0.6, 0.0)
seg("bookOpen", C + 1.9, C + 3.0, 0.0)
for s in "lr": path(s, C + 1.9, C + 3.0, lambda f, s=s: edge(s, 1 - f), 4)
seg("pageTurn", C + 3.05, C + 3.1, 0.0); seg("rPageIdx", C + 3.05, C + 3.1, 0); seg("rPageOff", C + 3.05, C + 3.1, 0.0)   # inside the closed book: nothing to see
# 8. back into the drawer (the reverse of taking it out), let go, retract
P = C + 3.2
seg("pocket", P - 0.7, P, OPEN)
for n, v in LIFTED.items(): seg(n, P, P + 1.0, v)
for n, v in HOME.items(): seg(n, P + 1.05, P + 1.8, v)
seg("headPitch", P - 0.4, P + 0.6, 0.33)
for s in "lr":
    move(s, P, P + 1.0, DRAWER_TUBE)
    path(s, P, P + 1.0, lambda f, s=s: press(s, ((1 if s == "r" else -1) * T / 2, 0.04, -0.09), lerpv(((1 if s == "r" else -1), 0.15, -0.6), (1 if s == "r" else -1, 0.6, 0.0), f)), 3)
seg("bookHeld", P + 1.85, P + 1.87, 0.0)
for n in HOME: seg(n, P + 1.9, P + 1.92, 0.0)       # unused once the book is back in the drawer: back to rest
for s in "lr":
    sx = 1 if s == "r" else -1
    cmove(s, P + 1.9, P + 2.1, dict(SQ[s], Cx=SQ[s]["Cx"] + sx * 0.04))                       # off the cover
    cmove(s, P + 2.1, P + 2.35, dict(SQ[s], Cx=SQ[s]["Cx"] + sx * 0.07, Cy=SQ[s]["Cy"] + 0.12))   # up out of the drawer
    move(s, P + 2.4, P + 3.0, dict(Attach=0.0))
    move(s, P + 3.02, P + 3.04, {n: 0.0 for n in CC + ("Hinge",)})   # unused once detached
    move(s, P + 3.0, P + 3.35, dict(Hx=0.14, Hz=0.6, Hy=-0.3, Hpitch=0.0))
    move(s, P + 3.35, P + 3.8, {n: REST[n] for n in ("Hx", "Hy", "Hz", "Hpitch", "Hyaw", "Claw", "ExitYaw", "ExitPitch", "Bend")})
seg("pocket", P + 2.5, P + 3.2, 0.0)
seg("readOn", P + 2.4, P + 2.9, 0.0)
seg("headPitch", P + 2.9, P + 3.6, 0.0)
for ch in ("readPage", "readLine", "readX"): seg(ch, P + 2.95, P + 3.0, 0.5)
ev(P + 3.3, "face", "neutral")
DUR = P + 3.9
EVENTS.sort(key=lambda e: e[0])

for ch, k in keys.items():
    if k[-1][0] < DUR: k.append([DUR, cur[ch]])
# the seedling beside the book bends aside while the right arm passes over it
keys["sprout"] = [[0.0, 0.0], [1.4, 0.0], [1.95, -4.5], [2.95, -4.5], [3.4, 0.0], [P + 0.75, 0.0], [P + 1.2, -4.5], [P + 2.3, -4.5], [P + 2.75, 0.0], [DUR, 0.0]]
# tube routes planned by tools/route-book.mjs (exit yaw, exit pitch, bend every 0.1 s); rest values at both ends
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
evs = ", ".join(f"[{fmt(float(t))}, \"{a}\", {fmt(float(d)) if isinstance(d, (int, float)) else chr(34) + d + chr(34)}]" for t, a, d in EVENTS)
body = (f'  book: {{ label: ["Read a book", "取书·双手阅读·翻页·还书"], dur: {fmt(float(DUR))}, priority: 5, cooldown: 1,\n'
        f'    mask: {mask!r},\n    spline: {SPLINE!r},\n    keys: {{\n' + "\n".join(lines) + f'\n    }},\n    events: [{evs}] }},\n')
body = body.replace("'", '"')
p = pathlib.Path(__file__).resolve().parent.parent / "src" / "clips.js"
s = p.read_text()
s = re.sub(r"(  // BOOK_CLIP_START[^\n]*\n).*?(  // BOOK_CLIP_END)", lambda m: m.group(1) + body + m.group(2), s, flags=re.S)
p.write_text(s)
print("book clip:", round(DUR, 2), "s,", len(lines), "channels; claw spine", C_SPINE, "paper", C_PAPER)
