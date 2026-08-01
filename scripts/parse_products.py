import json, re
from bs4 import BeautifulSoup

SRC = 'india_insurance_reference_database.html'  # place the updated reference HTML in the repo root before re-running
OUT = 'src/data/insuranceProducts.json'

CATEGORY_LABELS = {
    'health': 'Health Insurance',
    'motor': 'Motor Insurance',
    'life': 'Life Insurance',
    'property': 'Property Insurance',
    'retire': 'Retirement / Pension',
}

def slugify(name):
    s = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    return s

def main():
    html = open(SRC, encoding='utf-8').read()
    soup = BeautifulSoup(html, 'lxml')
    cards = soup.select('div.card')

    products = []
    seen_ids = {}

    for c in cards:
        classes = [cl for cl in c.get('class', []) if cl != 'card']
        cat = classes[0] if classes else 'unknown'

        h3 = c.find('h3')
        raw_name = h3.get_text(strip=True) if h3 else 'Unknown Product'
        # strip leading "1. " numbering
        name = re.sub(r'^\d+\.\s*', '', raw_name)

        insurer_div = c.find('div', class_='insurer')
        insurer = insurer_div.get_text(strip=True) if insurer_div else ''

        fields = {}
        for li in c.select('ul > li'):
            b = li.find('b')
            if not b:
                continue
            label = b.get_text(strip=True).rstrip(':')
            # full text minus the label
            full_text = li.get_text(' ', strip=True)
            value = full_text[len(b.get_text(strip=True)):].strip()
            value = value.lstrip(':').strip()
            fields[label] = value

        link = c.find('a', class_='visit-btn')
        official_url = link.get('href', '').strip() if link else ''

        base_id = slugify(f'{cat}-{name}')
        idx = seen_ids.get(base_id, 0)
        seen_ids[base_id] = idx + 1
        product_id = base_id if idx == 0 else f'{base_id}-{idx+1}'

        # Flags for fields that explicitly need verification (don't let the LLM assert numbers)
        needs_verification = [
            label for label, value in fields.items()
            if 'verify' in value.lower()
        ]

        products.append({
            'id': product_id,
            'name': name,
            'insurer': insurer,
            'category': cat,
            'categoryLabel': CATEGORY_LABELS.get(cat, cat),
            'officialUrl': official_url,
            'fields': fields,
            'needsVerification': needs_verification,
        })

    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(products, f, ensure_ascii=False, indent=2)

    print(f'Wrote {len(products)} products to {OUT}')
    from collections import Counter
    print(Counter(p['category'] for p in products))

if __name__ == '__main__':
    main()
