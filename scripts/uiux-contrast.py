import re, sys, pathlib

FILES = ["app/design.css", "app/app.css", "app/responsive.css"]

# text colours only: a `color:` declaration, never background/border/box-shadow
COLOR_RE = re.compile(r"(?<![-\w])color:\s*(rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\))")

# floor alpha per ink family, chosen so the composited colour clears 4.5:1
# against the app's brightest text surface (the gold-glow hero, ~L 0.06)
FLOORS = {
    (244, 241, 232): 0.68,   # the light ink
    (246, 240, 228): 0.68,   # the warm light ink
    (255, 255, 255): 0.68,
    (232, 201, 140): 0.85,   # gold ink
    (216, 178, 106): 0.9,
    (240, 220, 180): 0.85,
    (20, 23, 14): 0.85,      # dark ink on gold fills
    (27, 22, 8): 0.85,
}

changed = 0
for f in FILES:
    p = pathlib.Path(f)
    src = p.read_text()
    out = []
    last = 0
    for m in COLOR_RE.finditer(src):
        r, g, b, a = int(m.group(2)), int(m.group(3)), int(m.group(4)), float(m.group(5))
        floor = FLOORS.get((r, g, b))
        if floor is None or a >= floor:
            continue
        new = f"color: rgba({r}, {g}, {b}, {floor:g})"
        out.append(src[last:m.start()])
        out.append(new)
        last = m.end()
        changed += 1
    if out:
        out.append(src[last:])
        p.write_text("".join(out))

print("colour declarations raised:", changed)
