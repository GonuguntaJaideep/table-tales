"""Source one cut-out photo per food from Pixabay.

Dev-time tool, not part of the app. For every food in src/features/library/foods.ts it:
  1. searches Pixabay for a clean photo of the food,
  2. downloads the best match,
  3. removes the background (rembg, runs locally),
  4. trims and resizes it to a transparent 512px PNG in src/features/library/images/,
  5. records the photographer in credits.json and builds a contact sheet to review.

Usage (key lives in .env.local, which git ignores):
    PIXABAY_KEY=xxxx python scripts/food-images/fetch.py [--only spaghetti,pizza] [--redo]
"""
import argparse, io, json, os, re, sys, time
from pathlib import Path

import requests
from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[2]
FOODS_TS = ROOT / 'src/features/library/foods.ts'
OUT = ROOT / 'src/features/library/images'
CREDITS = ROOT / 'scripts/food-images/credits.json'
SHEET = ROOT / 'scripts/food-images/contact-sheet.html'
SIZE = 512

# Better search words than the display name for foods Pixabay names differently.
QUERY = {'hot-dog': 'hot dog', 'fish': 'grilled fish', 'fries': 'french fries'}


def load_key():
    key = os.environ.get('PIXABAY_KEY')
    env = ROOT / '.env.local'
    if not key and env.exists():
        m = re.search(r'^PIXABAY_KEY=(.+)$', env.read_text(), re.M)
        key = m.group(1).strip() if m else None
    if not key:
        sys.exit('No key. Put PIXABAY_KEY=... in .env.local')
    return key


def read_foods():
    src = FOODS_TS.read_text(encoding='utf-8')
    # plate('id', 'Name', ...) / bowl(...) / drink(...)
    return re.findall(r"\b(?:plate|bowl|drink)\('([a-z0-9-]+)',\s*'([^']+)'", src)


def search(key, term):
    r = requests.get('https://pixabay.com/api/', params={
        'key': key, 'q': term, 'image_type': 'photo', 'category': 'food',
        'safesearch': 'true', 'per_page': 30, 'order': 'popular',
    }, timeout=30)
    r.raise_for_status()
    return r.json().get('hits', [])


def score(hit, words):
    tags = hit.get('tags', '').lower()
    s = sum(3 for w in words if w in tags)
    # Prefer clean subjects: isolated / white background / single dish, and wide-enough images.
    s += 4 if re.search(r'isolated|white background|cutout|transparent', tags) else 0
    s -= 2 * len(re.findall(r'people|woman|man|restaurant|market|table|background', tags))
    s += min(hit.get('imageWidth', 0), 2000) / 1000
    return s


def trim_and_fit(img):
    img = img.convert('RGBA')
    bbox = img.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    scale = (SIZE * 0.92) / max(img.size)
    img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(img, ((SIZE - img.width) // 2, (SIZE - img.height) // 2), img)
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', help='comma-separated food ids')
    ap.add_argument('--redo', action='store_true', help='replace images that already exist')
    ap.add_argument('--pick', type=int, default=0, help='use the Nth best candidate (to retry a bad cut-out)')
    args = ap.parse_args()

    key = load_key()
    foods = read_foods()
    if args.only:
        wanted = set(args.only.split(','))
        foods = [f for f in foods if f[0] in wanted]
    OUT.mkdir(parents=True, exist_ok=True)
    credits = json.loads(CREDITS.read_text()) if CREDITS.exists() else {}
    session = new_session('isnet-general-use')
    missing = []

    for fid, name in foods:
        target = OUT / f'{fid}.png'
        if target.exists() and not args.redo:
            continue
        term = QUERY.get(fid, name.lower())
        words = [w for w in re.split(r'\W+', term) if w]
        try:
            hits = search(key, term + ' isolated') or search(key, term)
        except Exception as e:  # network / rate limit
            print(f'  ! {fid}: search failed ({e})'); missing.append(fid); time.sleep(5); continue
        hits = sorted(hits, key=lambda h: score(h, words), reverse=True)
        if not hits:
            print(f'  ! {fid}: no results'); missing.append(fid); continue
        hit = hits[min(args.pick, len(hits) - 1)]
        data = requests.get(hit.get('largeImageURL') or hit['webformatURL'], timeout=60).content
        cut = remove(Image.open(io.BytesIO(data)), session=session)
        trim_and_fit(cut).save(target, optimize=True)
        credits[fid] = {'user': hit.get('user'), 'page': hit.get('pageURL'), 'pixabayId': hit.get('id'), 'tags': hit.get('tags')}
        print(f'  ok {fid}  <- {hit.get("user")} ({hit.get("id")})')
        time.sleep(0.7)  # stay well inside the rate limit

    CREDITS.write_text(json.dumps(credits, indent=2, ensure_ascii=False), encoding='utf-8')
    cells = ''.join(
        f'<figure><img src="../../src/features/library/images/{fid}.png"><figcaption>{fid}</figcaption></figure>'
        for fid, _ in read_foods() if (OUT / f'{fid}.png').exists()
    )
    SHEET.write_text(
        '<meta charset=utf-8><title>Food cut-outs</title><style>body{background:#1a1816;color:#ddd;font:13px sans-serif;'
        'display:grid;grid-template-columns:repeat(auto-fill,150px);gap:14px;padding:20px}figure{margin:0;text-align:center}'
        'img{width:150px;height:150px;object-fit:contain;background:repeating-conic-gradient(#2a2724 0 25%,#221f1d 0 50%) 0 0/16px 16px}</style>' + cells,
        encoding='utf-8')
    print(f'\nDone. {len(list(OUT.glob("*.png")))} images. Missing: {missing or "none"}\nContact sheet: {SHEET}')


if __name__ == '__main__':
    main()
