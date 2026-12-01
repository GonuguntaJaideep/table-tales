"""Source one cut-out photo per food from Pixabay.

Dev-time tool, not part of the app. For every food in src/features/library/foods.ts it:
  1. searches Pixabay for a clean photo of the food,
  2. downloads the best match,
  3. removes the background (rembg, runs locally),
  4. trims and resizes it to a transparent 512px WebP in src/features/library/images/,
  5. records the photographer in credits.json and builds a contact sheet to review.

Usage (key lives in .env.local, which git ignores):
    PIXABAY_API_KEY=xxxx python scripts/food-images/fetch.py [--only spaghetti,pizza] [--redo]
"""
import argparse, io, json, os, re, sys, time
from pathlib import Path

import requests
import numpy as np
from PIL import Image
from scipy import ndimage
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[2]
FOODS_TS = ROOT / 'src/features/library/foods.ts'
OUT = ROOT / 'src/features/library/images'
CREDITS = ROOT / 'scripts/food-images/credits.json'
SHEET = ROOT / 'scripts/food-images/contact-sheet.html'
SIZE = 512
TRIES = 7  # candidates tried per food; the best cut-out wins

# Better search words than the display name for foods Pixabay names differently.
QUERY = {
    'hot-dog': 'hot dog', 'fish': 'grilled fish', 'fries': 'french fries', 'pizza': 'pizza',
    'coffee': 'cup of coffee latte', 'cheese': 'cheese', 'chips': 'potato chips', 'chocolate': 'chocolate bar',
    'cocktail': 'cocktail glass', 'cola': 'cola glass', 'corn': 'corn cob', 'curry': 'curry bowl',
    'milk': 'glass of milk', 'peanuts': 'peanuts', 'rice-bowl': 'bowl of rice',
    'soft-serve': 'soft serve ice cream cone', 'tea': 'cup of tea', 'dumplings': 'dumplings',
    'burrito': 'burrito', 'sushi': 'sushi', 'skewers': 'meat skewers kebab', 'sandwich': 'club sandwich', 'salad': 'mixed salad',
}
# Extra words that mean "wrong photo" for a specific food (matched against Pixabay's tags).
AVOID = {
    'cheese': 'sandwich|croissant|burger|toast|bread|pizza|egg|bacon', 'chocolate': 'cookie|cake|ice|cream|chip',
    'cola': 'crush|rust|can\b|dent|metal', 'milk': 'strawberr|splash|fruit|cereal', 'curry': 'sausage|plate|hot dog',
    'corn': 'popcorn|candy|colorful|colourful|sweet', 'salad': 'cabbage|cucumber|lettuce|leaf|vegetable\b', 'tea': 'cups|set|collection',
    'coffee': 'bean|empty|saucer', 'cocktail': 'basket|fruit', 'soft-serve': 'cup|chunk', 'peanuts': 'shell|opened|sweet potato',
    'chips': 'yellow|petal|flower', 'rice-bowl': 'chopstick|grey|empty', 'dumplings': 'dough|ball|bread', 'sandwich': r'croissant|bun|burger', 'skewers': 'tomato|cherry|vegetable',
}


def load_key():
    """Key from PIXABAY_KEY / PIXABAY_API_KEY, then .env.local, then the Windows user environment."""
    key = os.environ.get('PIXABAY_KEY') or os.environ.get('PIXABAY_API_KEY')
    env = ROOT / '.env.local'
    if not key and env.exists():
        m = re.search(r'^PIXABAY_(?:API_)?KEY=(.+)$', env.read_text(), re.M)
        key = m.group(1).strip() if m else None
    if not key and sys.platform == 'win32':
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
                for name in ('PIXABAY_API_KEY', 'PIXABAY_KEY'):
                    try:
                        key = winreg.QueryValueEx(k, name)[0]
                        break
                    except FileNotFoundError:
                        pass
        except OSError:
            pass
    if not key:
        sys.exit('No Pixabay key found (PIXABAY_API_KEY env var, or PIXABAY_KEY in .env.local)')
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


BAD_WORDS = re.compile(
    r'figure|figurine|toy|chef|cartoon|illustration|drawing|painting|art|pattern|logo|icon|doll|sculpture|'
    r'statue|model|vector|render|3d|sign|menu|poster|collage|ingredients|spices|beans|grains|seeds|plant|tree|animal|cow|person|people|woman|man|child|hand|'
    r'restaurant|market|shop|kitchen|cooking|chopping|knife'
)


def score(hit, words, fid=''):
    tags = hit.get('tags', '').lower()
    avoid = AVOID.get(fid)
    extra = 8 * len(re.findall(avoid, tags)) if avoid else 0
    s = sum(6 for w in words if w in tags)
    s -= 10 * sum(1 for w in words if w not in tags)  # the food itself must be in the tags
    s += 4 if re.search(r'isolated|white background|cutout|transparent', tags) else 0
    s -= 5 * len(BAD_WORDS.findall(tags.replace(' '.join(words), '')))
    s += min(hit.get('imageWidth', 0), 2000) / 1000
    return s - extra


def cutout_quality(cut):
    """0..10 score from the shape of the cut-out alone: whole, solid, one piece, sensibly sized."""
    alpha = np.asarray(cut.getchannel('A')) > 128
    if alpha.sum() == 0:
        return -99
    h, w = alpha.shape
    border = np.concatenate([alpha[0], alpha[-1], alpha[:, 0], alpha[:, -1]]).mean()
    ys, xs = np.where(alpha)
    bbox_area = (ys.max() - ys.min() + 1) * (xs.max() - xs.min() + 1)
    fill = alpha.sum() / bbox_area
    labels, n = ndimage.label(alpha)
    sizes = ndimage.sum(alpha, labels, range(1, n + 1)) if n else [0]
    main_share = max(sizes) / alpha.sum()
    coverage = alpha.sum() / (h * w)
    score = 5.0
    score -= 12 * border                       # cut off by the photo edge
    score -= 6 * (1 - main_share)              # scattered pieces (beans, crumbs)
    score -= 3 if fill < 0.35 else 0           # spindly shape
    score -= 4 if coverage < 0.06 else 0       # tiny subject
    score -= 2 if coverage > 0.92 else 0       # nothing was removed
    return score


def clean_cutout(img):
    """Remove leftovers the background remover leaves behind: faint shadows and small floating wisps.

    Keeps every solid piece that is at least 5% the size of the biggest one (a plate rim, chopsticks),
    and clears everything that is not close to those pieces."""
    img = img.convert('RGBA')
    alpha = np.asarray(img.getchannel('A')).copy()
    labels, n = ndimage.label(alpha > 110)
    if n == 0:
        return img
    sizes = ndimage.sum(alpha > 110, labels, range(1, n + 1))
    keep_ids = [i + 1 for i, s in enumerate(sizes) if s >= 0.05 * sizes.max()]
    keep = ndimage.binary_dilation(np.isin(labels, keep_ids), iterations=6)
    alpha[~keep] = 0
    img.putalpha(Image.fromarray(alpha))
    return img


def trim_and_fit(img):
    img = clean_cutout(img)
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
        target = OUT / f'{fid}.webp'
        if target.exists() and not args.redo:
            continue
        term = QUERY.get(fid, name.lower())
        words = [w for w in re.split(r'\W+', term) if w]
        try:
            hits = search(key, term + ' isolated') or search(key, term)
        except Exception as e:  # network / rate limit
            print(f'  ! {fid}: search failed ({e})'); missing.append(fid); time.sleep(5); continue
        hits = sorted(hits, key=lambda h: score(h, words, fid), reverse=True)
        if not hits:
            print(f'  ! {fid}: no results'); missing.append(fid); continue
        best = None
        for hit in hits[args.pick: args.pick + TRIES]:
            try:
                data = requests.get(hit.get('largeImageURL') or hit['webformatURL'], timeout=60).content
                cut = remove(Image.open(io.BytesIO(data)), session=session)
            except Exception as e:
                print(f'    skip {hit.get("id")}: {e}'); continue
            q = cutout_quality(cut) + 0.15 * score(hit, words, fid)
            if best is None or q > best[0]:
                best = (q, hit, cut)
        if best is None:
            print(f'  ! {fid}: no usable candidate'); missing.append(fid); continue
        _, hit, cut = best
        trim_and_fit(cut).save(target, 'WEBP', quality=84, method=6)
        credits[fid] = {'user': hit.get('user'), 'page': hit.get('pageURL'), 'pixabayId': hit.get('id'), 'tags': hit.get('tags')}
        print(f'  ok {fid}  <- {hit.get("user")} ({hit.get("id")})')
        time.sleep(0.7)  # stay well inside the rate limit

    CREDITS.write_text(json.dumps(credits, indent=2, ensure_ascii=False), encoding='utf-8')
    cells = ''.join(
        f'<figure><img src="../../src/features/library/images/{fid}.webp"><figcaption>{fid}</figcaption></figure>'
        for fid, _ in read_foods() if (OUT / f'{fid}.webp').exists()
    )
    SHEET.write_text(
        '<meta charset=utf-8><title>Food cut-outs</title><style>body{background:#1a1816;color:#ddd;font:13px sans-serif;'
        'display:grid;grid-template-columns:repeat(auto-fill,150px);gap:14px;padding:20px}figure{margin:0;text-align:center}'
        'img{width:150px;height:150px;object-fit:contain;background:repeating-conic-gradient(#2a2724 0 25%,#221f1d 0 50%) 0 0/16px 16px}</style>' + cells,
        encoding='utf-8')
    print(f'\nDone. {len(list(OUT.glob("*.webp")))} images. Missing: {missing or "none"}\nContact sheet: {SHEET}')


if __name__ == '__main__':
    main()
