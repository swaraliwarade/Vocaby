#!/usr/bin/env python3
"""Generate public/favicon.svg and public/favicon.ico (purple rounded square, white V).
Pure stdlib — renders a 32x32 RGBA raster, PNG-encodes it, wraps it in an ICO."""
import struct
import zlib

SIZE = 32
RADIUS = 7  # corner radius
PURPLE = (124, 108, 240, 255)
WHITE = (255, 255, 255, 255)


def in_rounded(x, y, r=RADIUS):
    # inside the rounded square? (pixel-center coordinates)
    cx = x + 0.5
    cy = y + 0.5
    if cx < 0 or cy < 0 or cx >= SIZE or cy >= SIZE:
        return False
    # corners: treat as circles centered r px inside each corner
    corners = []
    for (ccx, ccy) in ((r, r), (SIZE - r, r), (r, SIZE - r), (SIZE - r, SIZE - r)):
        corners.append((ccx, ccy))
    for (ccx, ccy) in corners:
        if (cx < ccx or cx > SIZE - ccx) and (cy < ccy or cy > SIZE - ccy):
            # in a corner region
            if (cx - ccx) ** 2 + (cy - ccy) ** 2 > (r - 0.5) ** 2:
                return False
    return True


def dist_to_segment(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    seg_len2 = vx * vx + vy * vy
    if seg_len2 == 0:
        return (wx * wx + wy * wy) ** 0.5
    t = max(0.0, min(1.0, (wx * vx + wy * vy) / seg_len2))
    dx, dy = px - (ax + t * vx), py - (ay + t * vy)
    return (dx * dx + dy * dy) ** 0.5


def render_rgba():
    # the "V": two segments meeting at the bottom center
    segs = [((10, 9), (16, 22)), ((22, 9), (16, 22))]
    stroke = 3.4
    rows = bytearray()
    for y in range(SIZE):
        rows.append(0)  # PNG filter: None
        for x in range(SIZE):
            if not in_rounded(x, y):
                rows += bytes((0, 0, 0, 0))
                continue
            d = min(dist_to_segment(x + 0.5, y + 0.5, *a, *b) for a, b in segs)
            if d <= stroke:
                rows += bytes(WHITE)
            else:
                rows += bytes(PURPLE)
    return bytes(rows)


def png_chunk(tag, data):
    return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)


def make_png(raw):
    ihdr = struct.pack('>IIBBBBB', SIZE, SIZE, 8, 6, 0, 0, 0)  # 8-bit RGBA
    return (
        b'\x89PNG\r\n\x1a\n'
        + png_chunk(b'IHDR', ihdr)
        + png_chunk(b'IDAT', zlib.compress(raw))
        + png_chunk(b'IEND', b'')
    )


def make_ico(png):
    header = struct.pack('<HHH', 0, 1, 1)  # reserved, type=icon, count=1
    entry = struct.pack('<BBBBHHII', SIZE, SIZE, 0, 0, 1, 32, len(png), 22)
    return header + entry + png


def make_svg():
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
        '<rect width="100" height="100" rx="24" fill="#7C6CF0"/>'
        '<text x="50" y="72" font-size="62" font-family="Arial, Helvetica, sans-serif" '
        'font-weight="bold" text-anchor="middle" fill="#ffffff">V</text></svg>'
    )


if __name__ == '__main__':
    import os
    os.makedirs('public', exist_ok=True)
    png = make_png(render_rgba())
    with open('public/favicon.ico', 'wb') as f:
        f.write(make_ico(png))
    with open('public/favicon.svg', 'w') as f:
        f.write(make_svg())
    print('wrote public/favicon.ico (%d bytes) and public/favicon.svg' % len(make_ico(png)))
