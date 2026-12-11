"""Check store-listing fields in listing.md against App Store / Google Play character limits."""
import re
import sys
from pathlib import Path

LIMITS = {
    'App name': 30,
    'Subtitle': 30,
    'Short description': 80,
    'Promotional text': 170,
    'Keywords': 100,
    'Description': 4000,
}

text = Path(__file__).with_name('listing.md').read_text()
ok = True
for section in re.split(r'^## ', text, flags=re.M)[1:3]:
    lang = section.splitlines()[0]
    for field, limit in LIMITS.items():
        m = re.search(rf'\*\*{re.escape(field)}\*\*[^\n]*\n(.*?)(?=\n\*\*|\n---|\Z)', section, re.S)
        if not m:
            print(f'{lang}: {field} missing'); ok = False; continue
        value = m.group(1).strip()
        flag = 'OK ' if len(value) <= limit else 'TOO LONG'
        ok &= len(value) <= limit
        print(f'{flag} {lang:<14} {field:<18} {len(value):>4}/{limit}')
sys.exit(0 if ok else 1)
