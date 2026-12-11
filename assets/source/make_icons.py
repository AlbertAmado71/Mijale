# Simple flat hammer icon. Run: python3 make_icons.py  (writes SVGs; render them to PNG at the sizes in ../)
def hammer(color='#FFF7ED'):
    # Drawn upright around the canvas center, then tilted.
    return f'''
  <g transform="translate(74 30) rotate(-35 512 512)" fill="{color}">
    <rect x="452" y="380" width="120" height="470" rx="60"/>
    <path d="M 300 230 H 700 a 40 40 0 0 1 40 40 V 370 a 40 40 0 0 1 -40 40 H 300
             L 230 360 V 280 Z"/>
  </g>'''

def svg(body, bg=None, scale=1.0, radius=0):
    bgel = f'<rect width="1024" height="1024" rx="{radius}" fill="{bg}"/>' if bg else ''
    off = 512 * (1 - scale)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'{bgel}<g transform="translate({off} {off}) scale({scale})">{body}</g></svg>')

BG = '#C2410C'
FILES = {
    'icon': svg(hammer(), bg=BG, scale=1.0),
    'android-icon-foreground': svg(hammer(), scale=0.72),
    'android-icon-background': svg('', bg=BG),
    'android-icon-monochrome': svg(hammer('#FFFFFF'), scale=0.72),
    'splash-icon': svg(hammer(BG), scale=0.9),
    'favicon': svg(hammer(), bg=BG, scale=1.1, radius=180),
}
if __name__ == '__main__':
    for name, content in FILES.items():
        open(f'{name}.svg', 'w').write(content)
    open('hammer-icon.svg', 'w').write(FILES['icon'])
