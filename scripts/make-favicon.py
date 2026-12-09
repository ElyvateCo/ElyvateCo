"""Turn the mascot artwork into the platform favicon and Apple touch icon.

Run: /tmp/imgvenv/bin/python scripts/make-favicon.py <source.jpg>
Writes app/icon.png (512), app/apple-icon.png (180) and app/favicon.ico.
"""
import sys
from collections import deque

from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "artifacts/mascot-waving.jpg"
WHITE_CUT = 238  # a pixel counts as background when every channel is above this


def remove_white(img):
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    seen = bytearray(w * h)
    queue = deque()

    def is_white(x, y):
        r, g, b, a = px[x, y]
        return r >= WHITE_CUT and g >= WHITE_CUT and b >= WHITE_CUT

    for x in range(w):
        for y in (0, h - 1):
            if not seen[y * w + x] and is_white(x, y):
                seen[y * w + x] = 1
                queue.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not seen[y * w + x] and is_white(x, y):
                seen[y * w + x] = 1
                queue.append((x, y))

    while queue:
        x, y = queue.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and is_white(nx, ny):
                seen[ny * w + nx] = 1
                queue.append((nx, ny))
    return img


def square(img, pad_ratio=0.06):
    box = img.getbbox()
    img = img.crop(box)
    side = int(max(img.size) * (1 + pad_ratio * 2))
    canvas = Image.new("RGBA", (side, side), (255, 255, 255, 0))
    canvas.paste(img, ((side - img.width) // 2, (side - img.height) // 2), img)
    return canvas


def main():
    art = square(remove_white(Image.open(SRC)))
    art.resize((512, 512), Image.LANCZOS).save("app/icon.png")
    art.resize((180, 180), Image.LANCZOS).save("app/apple-icon.png")
    art.resize((64, 64), Image.LANCZOS).save("app/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    art.resize((512, 512), Image.LANCZOS).save("public/mascot/mascot-icon.png")
    print("wrote app/icon.png, app/apple-icon.png, app/favicon.ico, public/mascot/mascot-icon.png")


main()
