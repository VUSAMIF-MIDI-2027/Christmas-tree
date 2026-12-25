"""Christmas 2026 | VU SA MIF | Vertical ASCII animation.

Run with Python 3.9+ and Tkinter. Space pauses, R restarts, Right skips
to the finished greeting and cat scene, S saves a text frame, Esc quits.

To render a new vertical video with FFmpeg:
    py christmas_reel_en.py --export my_reel.mp4
"""

import math
import random
import time
from functools import lru_cache
from math import cos, sin, sqrt, tau
from pathlib import Path


# ---------- Edit these settings first ----------
GREETING = ("VU SA MIF WISHES YOU", "MERRY CHRISTMAS!", "2026")
TEXT_SCALE = 0.85        # 1.0 restores the original letter size
DEGREES_PER_SECOND = 17.2
SNOWFLAKES = 890
SEED = 7
FPS = 30
VIDEO_SECONDS = 24
SPEED = 1.0             # 2.0 plays the whole scene twice as fast
START_FINISHED = False

# Times in seconds. The finished tree keeps spinning until you press R.
GROW_FROM, GROW_TO = 1.1, 6.1
GARLAND_AT = 6.25
ORNAMENTS_AT = 7.6
LIGHTS_AT = 8.6
GIFTS_AT = 9.55
STAR_AT = 11.8
MESSAGE_AT = 13.0
FINISHED = MESSAGE_AT + 4.5

# RGB colors
NIGHT = (5, 6, 15)
SNOW = (216, 228, 255)
ICE = (126, 149, 207)
PINE = (22, 185, 97)
MINT = (69, 216, 145)
HOLLY = (12, 157, 69)
RUBY = (255, 43, 62)
GOLD = (255, 187, 56)
AMBER = (250, 140, 27)
LEMON = (255, 222, 87)
WARM = (255, 235, 181)
BLUE = (61, 110, 255)
VIOLET = (168, 95, 250)
BARK = (150, 79, 45)

# The video uses 12 x 20 px per character: 1080 x 1920 overall.
COLS, ROWS = 90, 96
CENTER = (COLS - 1) / 2
TIP, BASE, FLOOR = 14, 54, 59
TILT = .12
CAT_X, CAT_BOTTOM = 16, 66
CAPTION_Y = (69, 74, 79)


def ease(t, a, b):
    u = min(1., max(0., (t-a)/(b-a)))
    return u*u*(3 - 2*u)


def radius(y):
    """Radius in character columns, measured from the top of the tree."""
    return 3.5 + 23.5 * max(0, (y - TIP) / (BASE - TIP)) ** 1.06


class Frame:
    """A grid of ASCII cells. The nearest character wins at each position."""

    def __init__(self):
        self.cells = [(" ", NIGHT, 0)] * (COLS * ROWS)
        self.depth = [-100.0] * len(self.cells)
        self.shift = 0
        self.cat = []
        self.drop = 0
        self.caption = []

    def put(self, x, y, z, char, color, brightness=1.0):
        col, row = round(CENTER + x + self.shift), round(y + self.drop)
        if 0 <= col < COLS and 0 <= row < ROWS:
            i = row * COLS + col
            if z >= self.depth[i]:
                self.depth[i] = z
                self.cells[i] = char, color, round(16 * brightness)

    def text(self):
        chars = "".join(char if level > 0 else " " for char, _, level in self.cells)
        lines = [chars[i:i + COLS] for i in range(0, len(chars), COLS)]
        # Two character grids: sample the cat and gift at half resolution.
        for i in range(0, len(self.cat), 2):
            y = CAT_BOTTOM - len(self.cat)//2 + i//2
            row = list(lines[y])
            for x in range(0, len(self.cat[i]), 2):
                col = CAT_X + (x-CAT_ORIGIN)//2
                pair = [p for r in self.cat[i:i+2] for p in r[x:x+2] if p]
                if pair and 0 <= col < COLS:
                    row[col] = pair[0][0]
            lines[y] = "".join(row)
        for i, text, count, _, _ in self.caption:
            y = CAPTION_Y[i]
            start = (COLS - len(text)) // 2
            lines[y] = lines[y][:start] + text[:count] + lines[y][start+count:]
        return "\n".join(lines)


class Scene:
    def __init__(self):
        # Keep the weather separate so changing the snowfall preserves the tree.
        rng = random.Random(SEED)
        self.snow = [(rng.uniform(-CENTER-2, CENTER+2), rng.uniform(0, ROWS + 2),
                      rng.random(), rng.uniform(0, tau))
                     for _ in range(SNOWFLAKES)]
        self.ground = [(x - CENTER, y, rng.uniform(.14, .51), rng.uniform(0, tau))
                       for y in range(43, ROWS) for x in range(COLS)
                       if rng.random() < .83]
        rng = random.Random(SEED)
        self.needles = []
        self.lights = []
        # Each level has a ring of branches with slightly drooping tips.
        for level in range(24):
            y = TIP + (BASE - TIP) * level / 23
            branches = 6 + level // 2
            for b in range(branches):
                angle = (b + rng.uniform(-.12, .12)) * tau / branches + level * 2.4
                length = radius(y) * rng.uniform(.91, 1.07)
                droop = rng.uniform(.4, 1.7)
                shade = rng.uniform(.67, 1.03)
                for _ in range(int(13 + 1.75 * length)):
                    f = rng.random()
                    side = rng.uniform(-1, 1)
                    a = angle + side * (.85 - .44 * f) * tau / branches
                    r = length * (.64 + .36 * f - .06 * side * side)
                    height = max(TIP - 1, y - 2.35 + (2.35 + droop) * f + rng.uniform(-.56, .56))
                    born = GROW_FROM + (GROW_TO - GROW_FROM) * (BASE - height) / (BASE - TIP)
                    char = rng.choice("xv+*o%#@&^/\\=<>o%x&@#")
                    green = rng.choice((PINE, PINE, MINT, HOLLY))
                    power = shade * rng.uniform(.62, 1.1) * (.75 + .35 * f)
                    if rng.random() < .012:
                        green, char = SNOW, "*"
                    self.needles.append((r * sin(a), r * cos(a), height, char,
                                         green, power, born))
                if rng.random() < .67:
                    self.lights.append((length * sin(angle), length * cos(angle),
                                        y + droop, rng.random(), rng.uniform(0, tau)))

        # A continuous gold spiral with little swags between the branches.
        self.garland = []
        for i in range(1100):
            u = i / 1099
            a = 3.75 * tau * u + .4
            y = BASE - 1.6 - 35.8 * u + .62 * cos(5 * a)
            r = radius(y) + .85
            self.garland.append((r * sin(a), r * cos(a), y, u,
                                 rng.choice("o@*+%#"), rng.uniform(.79, 1.23)))

        self.balls = []
        for i in range(32):
            u = (i / 32) ** .68
            y = TIP + 4.1 + 35.5 * u
            a = i * 2.4 + .8
            r = radius(y) - .5
            color = (RUBY, AMBER, RUBY, SNOW, RUBY, AMBER, RUBY)[i % 7]
            self.balls.append((r * sin(a), r * cos(a), y, rng.uniform(1.7, 2.6),
                               color, rng.random()))

    def background(self, frame, t):
        floor_fade = max(0, min(1, (t - .25) * 2))
        for x, y, value, phase in self.ground:
            fade = floor_fade * max(.18, 1 - abs(y - 59) / 36)
            glint = (.5 + .5 * sin(1.7 * t + phase)) ** 8
            char = "-" if glint > .82 else "."
            frame.put(x, y, -80, char, ICE, (value + .27 * glint) * fade)
        for x, y, size, phase in self.snow:
            y = (y + (2.8 + 4.6 * size) * t) % (ROWS + 2)
            x += 1.45 * sin(.78 * t + phase) + .75 * sin(.13 * y)
            glow = .66 + .32 * sin((1.8 + size) * t + phase)
            char = "." if size < .26 else ("+" if size < .89 else "*")
            front = size > .96
            if not front and y > 45:
                glow *= max(.1, (61 - y) / 16)
            frame.put(x, y, 48 if front else -60, char, SNOW, glow * (.6 + .5 * size))
        # Pool of moonlight under the cat and its present.
        for x in range(3, 43):
            for y in range(63, 68):
                d = ((x-21)/21)**2 + ((y-65)/2.5)**2
                if d < 1:
                    ch = "_.-...  ."[(3*x + 7*y + x*x) % 9]
                    frame.put(x-CENTER, y, 46, ch, ICE, .19 + .2*(1-d))

    def tree(self, frame, t, c, s):
        if t < GROW_FROM - .3:
            return
        for y in range(BASE - 1, FLOOR + 1):
            for x in range(-2, 3):
                frame.put(x - .5, y, 0, "|", BARK, .8 - .1 * x)

        # Rotate the model around its vertical axis, then project onto the grid.
        for x0, z0, y, ch, green, value, born in self.needles:
            age = t - born
            if age < 0:
                continue
            x, z = c * x0 + s * z0, c * z0 - s * x0
            power = value * (.82 + (.35 * z - .33 * x) / (3.4 + .6 * (y - TIP)))
            if age < .19:
                green, ch, power = SNOW, "#", 1.25 - age * 3.5
            frame.put(x, y + z * TILT, z, ch, green, power)

        for x0, z0, y, u, ch, value in self.garland:
            age = t - GARLAND_AT - u * 2.23
            if age >= 0:
                x, z = c * x0 + s * z0, c * z0 - s * x0
                color = SNOW if age < .25 else GOLD
                frame.put(x, y + z * TILT, z, ch, color, value + .14 * sin(4*t + u*98))

        for x0, z0, y, r, color, delay in self.balls:
            age = t - ORNAMENTS_AT - delay * 1.9
            if age > 0:
                x, z = c * x0 + s * z0, c * z0 - s * x0
                self.bauble(frame, x, y + z * TILT, z, r * min(1, age * 4), color)

        for x0, z0, y, delay, phase in self.lights:
            if t > LIGHTS_AT + delay * 1.8:
                x, z = c * x0 + s * z0, c * z0 - s * x0
                blink = (.5 + .5 * sin(3.2 * t + phase)) ** 3
                frame.put(x, y + z * TILT, z + .6, "*" if blink > .5 else "+",
                          WARM, .65 + .9 * blink)

    @staticmethod
    def bauble(frame, x, y, z, r, color):
        frame.put(x, y - .68 * r - .3, z, "o", GOLD, .9)
        for row in range(round(y) - 2, round(y) + 3):
            for col in range(round(x + CENTER) - 3, round(x + CENTER) + 4):
                dx, dy = (col - CENTER - x) / r, (row - y) / (.68 * r)
                d = 1 - dx * dx - dy * dy
                if d > 0:
                    light = .51 + .49 * sqrt(d) - .32 * dx - .31 * dy
                    ch = "oO#@"[min(3, max(0, int(light * 3)))]
                    if (dx + .37) ** 2 + (dy + .43) ** 2 < .085:
                        frame.put(col - CENTER, row, z + r, "*", WARM, 1.3)
                    else:
                        frame.put(col - CENTER, row, z + r * sqrt(d), ch, color, light)

    @staticmethod
    def star(frame, t):
        age = t - STAR_AT
        if age < 0:
            return
        flash = max(0., 1 - age / .9)
        for k in range(8):
            a = k * tau / 8
            reach = 6.5 + 13 * flash + sin(3 * age + k)
            for j in range(3, round(reach)):
                frame.put(-.5 + j*cos(a), 10 + j*sin(a)*.67, 51, "+" if j == 4 else ".",
                          WARM, (.5 + flash) * (1 - j/reach))
        star = ["    *    ", "   +@+   ", "*##@@@##*", " +#@@@#+ ",
                "  #@@@#  ", "  @* *@  ", " +     + "]
        for j, line in enumerate(star):
            for i, ch in enumerate(line):
                if ch != " ":
                    glow = 1.18 + .16 * sin(4 * age + i - j) + .5 * flash
                    frame.put(i - 4.5, 7 + j, 52, ch, LEMON, glow)

    @staticmethod
    def greeting(frame, t):
        """Type the greeting one line at a time, keeping it clear of snow."""
        for i, (message, y) in enumerate(zip(GREETING, CAPTION_Y)):
            duration = FINISHED - MESSAGE_AT
            start = MESSAGE_AT + (0., .34, .78)[i] * duration
            finish = MESSAGE_AT + (.30, .74, .96)[i] * duration
            if t < start:
                continue
            text = message.upper()
            count = min(len(text), 1 + int((t-start)*len(text)/(finish-start)))
            palette = (RUBY, LEMON, MINT)
            margin = (12, 7, 23)[i]
            for row in range(y-2, y+3):
                for col in range(margin, COLS - margin):
                    frame.put(col-CENTER, row, 53, " ", NIGHT)
            frame.caption.append((i, text, count, palette, t-start))
            if i == 2:
                for side in (-1, 1):
                    for j in range(10, 10 + 2*count):
                        frame.put(side*j-.5, y, 55, "-", GOLD, .72-.036*(j-10))
                    frame.put(side*8-.5, y, 55, "*", LEMON, 1.15+.22*sin(t*4))

    def render(self, t):
        frame = Frame()
        self.background(frame, t)
        angle = math.radians(DEGREES_PER_SECOND)*t
        frame.shift, frame.drop = 2, 2
        self.tree(frame, t, cos(angle), sin(angle))
        self.star(frame, t)
        frame.shift = frame.drop = 0
        frame.cat = cat_sprite(t, frame)
        if t >= MESSAGE_AT:
            self.greeting(frame, t)
        return frame


# ---------- The white ASCII cat ----------
CAT_ORIGIN = 32
FUR = (239, 246, 255)
SHADE = (173, 194, 231)
EYES = (255, 202, 45)
INK = (14, 17, 33)


def gaze(t):
    """Time, head turn (-1 left, +1 right), upward gaze and head tilt."""
    poses = [(0, 0, 0, 0), (.7, 0, 0, 0),
             (1.45, -1, .6, -.09), (2.65, -1, .8, -.12),
             (3.55, .92, .35, .08), (4.8, 1, .45, .05),
             (5.45, .06, 0, 0), (6.25, .06, 0, 0),
             (6.92, -.76, .35, -.07), (7.77, -.76, .35, -.07),
             (8.75, 1, 1, .13), (10.4, .94, .9, .06),
             (11.15, 0, 0, 0), (11.7, 0, 0, 0)]
    t %= poses[-1][0]
    for a, b in zip(poses, poses[1:]):
        if t <= b[0]:
            u = (t - a[0]) / (b[0] - a[0])
            u = u * u * (3 - 2 * u)
            return tuple(v + (w - v) * u for v, w in zip(a[1:], b[1:]))


def tween(t, keys):
    """Interpolate timed poses smoothly. Each key is (time, value, ...)."""
    for a, b in zip(keys, keys[1:]):
        if t <= b[0]:
            u = ease(t, a[0], b[0])
            return tuple(v + (w - v)*u for v, w in zip(a[1:], b[1:]))
    return keys[-1][1:]


PACKAGES = (
    # half-width, height, paper, ribbon
    (9, 13, RUBY, GOLD), (9, 13, BLUE, LEMON), (8, 11, MINT, RUBY),
    (8, 10, GOLD, RUBY), (9, 12, BLUE, SNOW), (8, 10, VIOLET, SNOW),
)
TAKE = FINISHED + 1.0
TAKE_ANGLE = -.33
ORBIT_RADIUS = 30.5


def orbit(t, slot):
    """Keep the original six slots forever, even when slot zero is empty."""
    angle = (TAKE_ANGLE + math.radians(DEGREES_PER_SECOND)*(t-TAKE)
             + tau * slot/len(PACKAGES))
    x = 2*(COLS/2 + 2 - CAT_X + ORBIT_RADIUS*sin(angle))
    z = ORBIT_RADIUS*cos(angle)
    return x, 26.4 + .30*z, z, angle


def choreography(t):
    """Paw and stolen present in the same coordinate system as the orbit."""
    since = t-TAKE
    catch_x, catch_y, _, angle = orbit(TAKE, 0)
    reach = catch_x - 17
    if since < 0:
        paw = tween(since, [(-1,5,37,0), (-.64,6,36,.12),
                            (-.28,15,17,.64), (0,reach,catch_y-14,1.22)])
        return paw, None, -1.
    if since < .78:
        # The cat hooks the loose ribbon and hauls the moving box left.
        pull = ease(since, .045, .78)
        x = catch_x + (25-catch_x)*pull + .55*sin(2*math.pi*since/.78)
        y = catch_y + (38-catch_y)*pull - 2*sin(math.pi*pull)
        paw = (x - 17 + 6*pull, y - 14 - 3*pull,
               1.22 - .75*pull)
        box = (x, y, angle + (.12-angle)*pull, -2.35*sin(math.pi*pull))
        return paw, box, -1.
    # Only the play sequence repeats. The gift never rejoins the carousel.
    q = (since-.78) % 3.18
    paw = tween(q, [
        (0,14,21,.47), (.35,11,17,.2), (.67,18,24,1.),
        (.97,23,26,1.05), (1.24,14,21,.47), (1.54,16,17,.57),
        (1.82,23,24,1.06), (2.12,18,19,.57), (2.38,15,20,.36),
        (2.63,20,24,.88), (3.18,14,21,.47)])
    box = tween(q, [
        (0,25,38,.12,0), (.17,25,38,.12,.8), (.36,25,38,.12,0),
        (.67,25,38,.12,0), (1.,32,38,.42,2.4), (1.23,32,38,.42,-.8),
        (1.53,32,38,.42,0), (1.82,32,38,.42,0), (1.97,31,36,.3,-1.7),
        (2.19,31,38,.31,.9), (2.39,31,38,.31,0), (2.63,31,38,.31,0),
        (2.88,28,37,.22,-1.6), (3.18,25,38,.12,0)])
    return paw, box, q


def cat_sprite(t, frame):
    """Layer the orbiting gifts behind the cat. Draw the stolen box once."""
    cat = [[None] * (2*COLS) for _ in range(40)]
    (px, py, lean), stolen, q = choreography(t)

    def dot(x, y, glyph, color, light=1., depth=None):
        x, y = round(x)+CAT_ORIGIN, round(y)
        if not (0 <= y < len(cat) and 0 <= x < len(cat[0])):
            return
        if depth is not None and depth < 0:
            row = int(CAT_BOTTOM - .45*(len(cat)-y-.5))
            if frame.depth[row*COLS + x//2] > depth:
                return
        cat[y][x] = glyph, color, round(16*light)

    def fur(x, y, light=1., color=FUR):
        glyph = "@M&8#N%BW#Q@0"[(17*x + 7*y + x*y) % 13]
        dot(x, y, glyph, color, light)

    def limb(ax, ay, bx, by, radius, color):
        steps = max(1, round(1.6*math.hypot(ax-bx, ay-by)))
        for n in range(steps+1):
            x = round(ax + (bx-ax)*n/steps)
            y = round(ay + (by-ay)*n/steps)
            for dx in range(-4, 5):
                for dy in range(-2, 3):
                    if dx*dx + 2.1*dy*dy <= radius**2:
                        fur(x+dx, y+dy, 1.08-.066*dy, color)

    def gift(slot, x, bottom, angle, rock, depth=None):
        age = t - GIFTS_AT - .29*slot
        if age <= 0:
            return
        half, height, paper, ribbon = PACKAGES[slot]
        height = round(height * ease(age, 0, .45))
        top = bottom - height
        if age < .14:
            paper = SNOW
        # Both visible faces, and the lid overhanging them by one cell.
        for face in range(4):
            a = angle + face*tau/4
            c, s = cos(a), sin(a)
            if c < .00001:
                continue
            left, right = x + (s-c)*half, x + (s+c)*half
            for col in range(math.ceil(left), math.ceil(right)):
                u = (col - left)/c - half
                z = half*c - u*s
                foot = round(bottom + .10*(z-half*.7))
                band = abs(u) < 1.95
                color = ribbon if band else paper
                light = .72 + .26*c - .19*s
                for j in range(height+1):
                    dx = rock * j/max(1, height)
                    shade = .7 if j in (0, height-3) else 1.
                    dot(col+dx, foot-j, "#" if band or j >= height-2 else "@",
                        color, light*shade, depth)
                dot(col+rock, foot-height-1, "#", color, 1.12, depth)
        if age <= .22:
            return
        knot = x + rock
        bounce = 0.
        if depth is None:
            for hit in (0., .68, 1.83):
                if q >= hit:
                    bounce += 2.5 * math.exp(-7*(q-hit)) * sin(18*(q-hit))
        # One long, loose golden ribbon belongs only to the red present.
        if slot == 0:
            if depth is not None:
                tip_x, tip_y = knot-17, top-1
            elif q < 0 or q >= 2.63:
                tip_x, tip_y = px, py
            else:
                tip_x = knot - 11
                tip_y = top-1 + bounce - 3*(1-ease(q,0,.26))
            for j in range(34):
                u = j/33
                dot(knot + (tip_x-knot)*u, top-1+(tip_y-top+1)*u-1.6*sin(math.pi*u),
                    "~" if j%2 else "*", LEMON, 1.2, depth)
        for side in (-1, 1):
            for j in range(24):
                a = j*tau/24
                dx = (3.1 if slot == 0 else 2.35) * (1+cos(a))
                dot(knot+side*dx, top-1-.45*dx + 1.25*sin(a) + bounce*dx/7,
                    "o", ribbon, 1.25, depth)
        for dx in (-1, 0, 1):
            dot(knot+dx, top-1, "@", ribbon, 1.45, depth)
        if depth is None:
            for hit in (0., .68, 1.83):
                f = (q-hit)/.52
                if 0 <= f < 1:
                    for j in range(5):
                        a = .3 + j*.6
                        dot(x-4 + 12*f*cos(a), top-4 - 10*f*sin(a) + 2*f*f,
                            "*" if j%2 else "+", WARM if j%2 else GOLD, 1.65*(1-f))

    orbiting = [(orbit(t, i), i) for i in range(len(PACKAGES))
                if i != 0 or stolen is None]
    for (x, y, z, angle), i in sorted(orbiting, key=lambda item: item[0][2]):
        gift(i, x, y, angle, 0, z)
    if stolen is not None:
        gift(0, *stolen)


    # The tail curls away from the parcel.
    for k in range(65):
        u = k/64
        x = round(-9 - 12*sin(2.27*u) - 1.6*u**3*sin(1.7*t + lean))
        y = round(34 + 1.6*sin(tau*u) - 6.7*u**3 + u**3*cos(1.7*t) - 3*lean*u*u)
        for dy in range(-2, 3):
            for dx in range(-3, 4):
                if dx*dx + 2*dy*dy <= 6.5:
                    fur(x+dx, y+dy, .9-.09*dy, SHADE if dy > 0 else FUR)

    # The shoulders move with the head, keeping the hindquarters planted.
    for y in range(12, 39):
        w = 8.15 + 5.65 * math.exp(-((y-30) / 8.2)**2)
        w += .23*sin(2.4*t) - .65*max(0, y-33)**1.6
        spine = round(6*lean*max(0, (33-y)/21))
        for x in range(-15, 16):
            d = abs(x)
            if d <= w and y < 36:
                light = .81 + .31*(1-d/w) + .08*x/w
                fur(x+spine, y, light, SHADE if y < 16 or d > .87*w else FUR)
            if y >= 25 and x < 0:
                leg = abs(d - (4.5 + .045*(y-25)))
                if leg < (3.3 if y >= 37 else 2.85):
                    fur(x, y, 1.1-.09*leg)
                elif leg < 3.65 and y < 36:
                    fur(x, y, .73, SHADE)
    elbow_x = 5 + .4*(px-5)
    elbow_y = 30 - .27*(37-py)
    limb(5+3*lean, 22+2*lean, elbow_x, elbow_y, 2.7, SHADE)
    limb(elbow_x, elbow_y, px, py, 2.55, FUR)
    limb(px, py, px+.5, py, 3.1, FUR)

    turn, up, tilt = gaze(t)
    attention = ease(t, TAKE-1.42, TAKE-.47)
    turn += attention*(.98-turn)
    up += attention*(-.94-up)
    tilt += attention*(-.14 - .1*lean - tilt)
    hx = 2.85*turn + 6.4*lean
    hy = 10.1 - .85*up + .2*sin(2.4*t) + 3.9*lean


    c, s = cos(tilt), sin(tilt)
    # A blink closes both eyelids while the ears and gaze continue moving.
    blink = min(1., abs((t + .95) % 3.85 - 1.925) * 7.5)
    for y in range(24):
        for x in range(-17, 28):
            # Local head coordinates account for the rectangular characters.
            u = (x - hx) * c - (y - hy) * 1.4 * s
            v = (y - hy) * c + (x - hx) * s / 1.4
            side = 1 if u >= 0 else -1
            near = side * turn
            d = (u / 10.5)**2 + (v / 6.45)**2
            tip = 9.1 - 1.45 * near
            h = v + 9.25 - .45 * near
            if 0 <= h < 8 and tip - 1.15*h <= abs(u) < tip + .65 + .16*h:
                inside = h > 2 and tip - .75*h < abs(u) < tip - .45
                fur(x, y, .85 if inside else 1.12, SHADE if inside else FUR)
            if d > 1:
                continue
            fur(x, y, 1.2 - .26*d + .08*u/10)
    # Keep one full character for each pupil, even halfway through a turn.
    for eye in (-1, 1):
        ex = 2.8 * turn + eye * (4.25 - .45 * turn**2)
        ey = -.14 - .6 * up
        x = CAT_ORIGIN + round(hx + c*ex + 1.4*s*ey)
        y = round(hy + c*ey - s*ex/1.4)
        if blink < .37:
            rows = ("-----",)
        elif blink < .77:
            rows = (" ----- ", "-@o|o@-", " ----- ")
        else:
            rows = (" -ooo- ", "-@*|o@-", "-@@|@@-", "-oo|oo-", " -ooo- ")
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch != " ":
                    pixel = (ch, EYES, 17 if abs(dy - 2) < 2 else 11)
                    if ch in "-|":
                        pixel = (ch, INK, 5)
                    elif ch == "*":
                        pixel = ("*", SNOW, 22)
                    cat[y+dy-len(rows)//2][x+dx-len(row)//2] = pixel
    # A tiny nose anchors the gaze, even when both eyes are closed.
    nose_x = CAT_ORIGIN + round(hx + turn * 3.85)
    nose_y = round(hy + 2.6 - .4*up)
    cat[nose_y][nose_x] = "v", INK, 12
    return cat


# ---------- Display ----------
# A tiny 5 x 7 pixel font. Each base-32 digit represents one row of 5 bits.
# Keeping the font here gives the same appearance on different computers.
FONT = {
    "A":"ehhhvhh", "B":"uhhuhhu", "C":"ehggghe", "D":"uhhhhhu",
    "E":"vgguggv", "F":"vgguggg", "G":"ehgnhhe", "H":"hhhvhhh",
    "I":"e44444e", "J":"71111he", "K":"hikokih", "L":"ggggggv",
    "M":"hrllhhh", "N":"hhpljhh", "O":"ehhhhhe", "P":"uhhuggg",
    "Q":"ehhhlid", "R":"uhhukih", "S":"fgge11u", "T":"v444444",
    "U":"hhhhhhe", "V":"hhhhha4", "W":"hhhllla", "X":"hha4ahh",
    "Y":"hha4444", "Z":"v1248gv", "0":"ehjlphe", "1":"4c4444e",
    "2":"eh1248v", "3":"u11611u", "4":"26aiv22", "5":"vggu11u",
    "6":"egguhhe", "7":"v124888", "8":"ehhehhe", "9":"ehhf11e",
    " ":"0000000", ".":"0000040", ",":"0000048", "-":"000v000",
    "+":"044v440", "*":"04lel40", "#":"aavaava", "@":"ehllngf",
    "%":"op248j3", "&":"ci8clid", "^":"4ah0000", "=":"00v0v00",
    "<":"0248420", ">":"0842480", "|":"4444444", "/":"11248gg",
    "\\":"gg84211", "o":"00ehhhe", "x":"00ha4ah", "v":"00hhha4",
    "!":"4444404", "?":"eh12404", "'":"4400000", ":":"0040040",
    "(":"2488842", ")":"8422248", "[":"e88888e", "]":"e22222e",
    "_":"000000v", "$":"4fke5u4", '"':"aa00000",
    ";":"0040048", "~":"0009m00", "{":"348g843", "}":"o42124o",
    "\x60":"8400000", "Ą":"ehhvhhi", "Č":"a4ehghe", "Ę":"vgugv48",
    "Ė":"40vgugv", "Į":"e444e48", "Š":"a4fge1u",
    "Ų":"hhhhhe2", "Ū":"v0hhhhe", "Ž":"a4v248v",
}


class Display:
    """Render a frame as RGB pixels by stitching cached character tiles together."""

    def __init__(self, width=12, height=20, layers=True, title=""):
        self.cw, self.ch = width, height
        self.width, self.height = width * COLS, height * ROWS
        self.header = f"P6\n{self.width} {self.height}\n255\n".encode("ascii")
        self.masks = {}
        alphabet = set(title + "?") if title else FONT
        for char in alphabet:
            pattern = FONT.get(char, FONT["?"])
            if title and char in "ĖŲ":
                pattern = FONT["E" if char == "Ė" else "U"]
            dots = [(x - 2, y - 3) for y, row in enumerate(pattern)
                    for x in range(5) if int(row, 32) & (16 >> x)]
            if title and char == "Ė":
                dots.append((0, -5))
            if title and char == "Ų":
                dots.extend(((1, 4), (1, 5), (2, 5)))
            mask = []
            for row in range(height):
                y = (row + .5 - height / 2) * (12 if title else 9.5) / height
                line = bytearray()
                for col in range(width):
                    x = (col + .5 - width / 2) * 6.7 / width
                    ink = halo = 0.
                    for dx, dy in dots:
                        dist = (dx - x)**2 + (dy - y)**2
                        if title:
                            edge = max(abs(dx-x), abs(dy-y))
                            ink = max(ink, min(1., (.56-edge)*width/6.7))
                            halo += math.exp(-.92 * dist)
                        else:
                            ink += max(0., 1 - abs(dx-x)) * max(0., 1 - abs(dy-y))
                            halo += math.exp(-.165 * dist)
                    if title:
                        halo *= min(1., (3.35-abs(x)) * 1.7)
                    v = round(84 * min(1., .88 * ink + .045 * halo))
                    line.extend((v * 3, v * 3 + 1, v * 3 + 2))
                mask.append(bytes(line))
            self.masks[char] = mask
        if layers:
            self.cat_font = Display(max(2, round(.5*width)), max(3, round(.45*height)), False)
            self.titles = []
            for i, label in enumerate(GREETING):
                step = min(round(width*(3.28, 4.2, 3.55)[i]),
                           int(.81*self.width / len(label)))
                gap = step - round(step * .69)
                w = round(step * .69 * TEXT_SCALE)
                h = round(step * 1.38 * TEXT_SCALE)
                self.titles.append((w + gap, Display(w, h, False, label.upper())))

    def lettering(self, lines, caption):
        for i, text, count, palette, age in caption:
            step, face = self.titles[i]
            top = round((CAPTION_Y[i]+.5) * self.ch - face.ch/2)
            left = (self.width - step*len(text))//2 + (step-face.cw)//2
            for j, ch in enumerate(text[:count]):
                if ch == " ":
                    continue
                level = 18 + round(1.5 * sin(2.4*age - j*.33))
                if i == 1:
                    level += 1
                if count < len(text) and j == count-1:
                    level = 27
                color = palette[(j//2 + (2 if i == 2 else 0)) % 3]
                ink = face.tile(ch, color, level)
                pos = (left + j*step)*3
                for y, row in enumerate(ink, start=top):
                    lines[y] = lines[y][:pos] + row + lines[y][pos+len(row):]


    @lru_cache(maxsize=1024)
    def cat_glyph(self, cell):
        ch, color, level = cell
        font = self.cat_font
        tile = font.tile(ch, color, level)
        if color == INK:
            return tile
        # Give the white silhouette and amber eyes a little extra light
        # between characters so they stay distinct at small window sizes.
        base = .55 if color == EYES else .43
        out = []
        for line in tile:
            data = bytearray(line)
            for i, v in enumerate(data):
                data[i] = min(255, round(v*.76 + color[i%3]*base*level/16))
            out.append(bytes(data))
        return out

    def place_cat(self, lines, cat):
        cw, ch = self.cat_font.cw, self.cat_font.ch
        left = CAT_X * self.cw - CAT_ORIGIN * cw
        top = CAT_BOTTOM * self.ch - len(cat) * ch
        for y, row in enumerate(cat):
            x = 0
            while x < len(row):
                if row[x] is None:
                    x += 1
                    continue
                start = x
                while x < len(row) and row[x] is not None:
                    x += 1
                tiles = [self.cat_glyph(cell) for cell in row[start:x]]
                offset = 3 * (left + start*cw)
                for j, stripe in enumerate(zip(*tiles), start=top + y*ch):
                    lines[j] = lines[j][:offset] + b"".join(stripe) + lines[j][offset+3*cw*(x-start):]

    @staticmethod
    @lru_cache(maxsize=1024)
    def palette(color, level):
        # Bright lights have a warm white core.
        power = max(0, level / 16)
        lut = bytearray(256)
        for i in range(85):
            intensity = power * i / 84
            for k, channel in enumerate(color):
                value = NIGHT[k] + intensity * channel + 225 * max(0, intensity - 1)
                lut[3*i + k] = min(255, round(value))
        return bytes(lut)

    @lru_cache(maxsize=8192)
    def tile(self, char, color, level):
        lut = self.palette(color, level)
        return tuple(line.translate(lut) for line in self.masks.get(char, self.masks["?"]))

    def pixels(self, frame):
        tiles = [self.tile(*cell) for cell in frame.cells]
        lines = []
        for i in range(0, len(tiles), COLS):
            lines.extend(b"".join(row) for row in zip(*tiles[i:i + COLS]))
        if frame.cat:
            self.place_cat(lines, frame.cat)
        self.lettering(lines, frame.caption)
        return b"".join(lines)


def export_video(filename):
    """Render a silent 9:16 MP4. Only this optional step needs FFmpeg."""
    import os
    import shutil
    import subprocess

    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg and os.name == "nt":
        bundled = (Path.home() / "AppData/Local/Programs/HyperFrames/resources"
                   / "app.asar.unpacked/vendor/ffmpeg/win32-x64/ffmpeg.exe")
        if bundled.is_file():
            ffmpeg = str(bundled)
    if not ffmpeg:
        raise SystemExit("Install FFmpeg and add it to PATH to use --export.")
    if Path(filename).exists():
        raise SystemExit("Please choose a new file name. The destination already exists.")

    display = Display(12, 20)
    scene = Scene()
    command = [ffmpeg, "-v", "error", "-n", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{display.width}x{display.height}", "-r", str(FPS), "-i", "pipe:0",
               "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-threads", "4",
               "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(Path(filename).resolve())]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for i in range(round(VIDEO_SECONDS * FPS / SPEED)):
            t = i * SPEED / FPS
            rgb = display.pixels(scene.render(t))
            encoder.stdin.write(rgb)
        encoder.stdin.close()
        if encoder.wait():
            raise SystemExit("FFmpeg could not finish the video.")


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Christmas 2026")
    parser.add_argument("--export", metavar="NAME.mp4", help="Render the Reel with FFmpeg")
    args = parser.parse_args()
    if args.export:
        export_video(args.export)
        return

    import tkinter as tk

    window = tk.Tk()
    window.title("Christmas 2026  |  Space · R · → · S · Esc")
    window.configure(bg="#%02x%02x%02x" % NIGHT)
    window.resizable(False, False)
    max_width = (window.winfo_screenwidth() - 48) // COLS
    h = max(6, min(20, (window.winfo_screenheight() - 100) // ROWS, int(max_width / .6)))
    display = Display(max(4, 2 * round(h * .3)), h)
    scene = Scene()
    image = tk.PhotoImage(width=display.width, height=display.height)
    tk.Label(window, image=image, borderwidth=0, highlightthickness=0).pack()

    elapsed = FINISHED if START_FINISHED else 0.
    paused = False
    last = time.perf_counter()
    frame = None

    def key(event):
        nonlocal paused, elapsed, last, frame
        name = event.keysym.lower()
        if name == "escape":
            window.destroy()
        elif name == "space":
            paused = not paused
        elif name in ("r", "right"):
            elapsed = FINISHED if name == "right" else 0.
            frame = None
        elif name == "s" and frame:
            stamp = time.strftime("tree_%Y%m%d_%H%M%S_") + str(time.time_ns() % 10**9)
            path = Path(__file__).with_name(stamp + ".txt")
            path.write_text(frame.text() + "\n", encoding="utf-8")
        last = time.perf_counter()

    def tick():
        nonlocal last, elapsed, frame
        now = time.perf_counter()
        if not paused:
            elapsed += SPEED * (now - last)
        last = now
        if not paused or frame is None:
            frame = scene.render(elapsed)
            image.configure(data=display.header + display.pixels(frame), format="PPM")
        spent = time.perf_counter() - now
        window.after(max(1, round(1000 * (1 / FPS - spent))), tick)

    window.bind("<KeyPress>", key)
    tick()
    window.mainloop()


if __name__ == "__main__":
    main()
