"""Optimize the original generated photographs for the storefront."""
import argparse
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source_directory', type=Path, help='Directory containing the original generated PNG images')
source = parser.parse_args().source_directory
destination = Path(__file__).resolve().parent.parent / 'public' / 'images'
destination.mkdir(parents=True, exist_ok=True)
files = {
    'hero': 'exec-7a9ec1bf-bd3c-449a-842f-f84da9217ad0.png',
    'farmhouse': 'exec-28a1c4d1-68a5-4e44-a8cb-74ca54faac18.png',
    'industrial': 'exec-9abc3575-93ad-4d9a-bfd5-803b87ace6a7.png',
    'midcentury': 'exec-e315c1ca-bcd0-47c8-9731-36d4495e6156.png',
    'boho': 'exec-a4c9e3d8-f6d6-436e-aaf6-250f4a6d5cf1.png',
}
for name, filename in files.items():
    with Image.open(source / filename) as image:
        image = image.convert('RGB')
        image.thumbnail((1920, 1280) if name == 'hero' else (900, 900))
        target = destination / f'{name}.webp'
        image.save(target, 'WEBP', quality=90, method=6)
        print(f'{target.name}: {image.size}, {target.stat().st_size:,} bytes')
