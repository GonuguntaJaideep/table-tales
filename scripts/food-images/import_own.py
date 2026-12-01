"""Turn the photos in scripts/food-images/my-photos/ into app images.

For each file listed in MAP: remove the background (rembg, local), trim, fit to a 512px
transparent WebP in src/features/library/images/<food-id>.webp, and note it in credits.json.
Run with the same venv as fetch.py:   python scripts/food-images/import_own.py [food-id ...]
"""
import json, sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

sys.path.insert(0, str(Path(__file__).parent))
from fetch import trim_and_fit, cutout_quality, OUT, CREDITS  # noqa: E402

SRC = Path(__file__).parent / 'my-photos'

# food id -> file in my-photos
MAP = {
    'burger': "'Best' Veggie Burger.jpg",
    'nuggets': 'Air Fried Chicken Nuggets.jpg',
    'salad': 'Avocado Salad.jpg',
    'burrito': 'Burrito.jpg',
    'fries': 'Cajun fries.jpg',
    'popcorn': 'Cinema Popcorn.jpg',
    'ice-cream': 'Espresso Ice Cream.jpg',
    'stew': 'Garlic Mushroom stew.webp',
    'hot-dog': 'Hot Dog.jpg',
    'sandwich': 'Italian Tofu Sandwich.jpg',
    'spaghetti': 'Lean Beef Spaghetti Bolognese with Red Lentils.jpg',
    'paella': 'Seafood Paella.jpg',
    'cake': 'Simple Chocolate Cake.jpg',
    'fish': 'Soy Salmon Steak.jpg',
    'dumplings': 'Street Style Momos (instead of dumplings).webp',
    'curry': 'Thai Panang Curry.jpg',
    'ramen': 'Tonkotsu Ramen.jpg',
    'sushi': 'Tuna Sushi.jpg',
}


def main():
    only = set(sys.argv[1:])
    session = new_session('isnet-general-use')
    credits = json.loads(CREDITS.read_text(encoding='utf-8')) if CREDITS.exists() else {}
    for fid, fname in MAP.items():
        if only and fid not in only:
            continue
        cut = remove(Image.open(SRC / fname).convert('RGB'), session=session)
        trim_and_fit(cut).save(OUT / f'{fid}.webp', 'WEBP', quality=84, method=6)
        credits[fid] = {'user': 'own photo', 'page': None, 'file': fname, 'quality': round(cutout_quality(cut), 1)}
        print(f'  ok {fid}  <- {fname}  (cut-out score {credits[fid]["quality"]})')
    CREDITS.write_text(json.dumps(credits, indent=2, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main()
