"""Save generated image files as optimized, project-owned WebP assets."""
import argparse
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('manifest', type=Path, help='JSON array of name/source entries')
args = parser.parse_args()
output = Path(__file__).resolve().parent.parent / 'public' / 'images'
output.mkdir(parents=True, exist_ok=True)
for entry in json.loads(args.manifest.read_text(encoding='utf-8')):
    target = output / (entry['name'] + '.webp')
    with Image.open(entry['source']) as original:
        photo = original.convert('RGB')
        photo.thumbnail((1920, 1280) if entry['name'].startswith('hero') else (1000, 1000))
        photo.save(target, 'WEBP', quality=90, method=6)
    print(f'{target.name}: {target.stat().st_size:,} bytes')
