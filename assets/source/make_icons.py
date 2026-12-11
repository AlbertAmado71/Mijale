# Illustrated framing hammer (curved hickory handle, curved claw, outlined "drawing" style).
# Run: python3 make_icons.py  -> writes one SVG per icon asset; render them to PNG at the sizes in ../
INK = '#1C1917'
STEEL = '#E7E5E4'
STEEL_SHADE = '#A8A29E'
WOOD = '#F6C88F'
WOOD_SHADE = '#D99A5B'
BG = '#C2410C'

HANDLE = ('M 486 372 C 478 470 498 560 492 650 C 488 720 470 780 462 830 '
          'C 454 880 490 912 530 906 C 572 900 586 866 578 826 '
          'C 566 770 548 714 548 650 C 548 560 552 470 548 372 Z')
CLAW = ('M 450 258 C 380 250 300 262 238 316 C 214 338 200 362 196 384 '
        'C 236 360 286 350 330 352 C 376 354 416 364 450 372 Z')
NECK = 'M 440 244 H 640 V 386 H 440 Z'
FACE = 'M 628 206 H 724 a 30 30 0 0 1 30 30 V 392 a 30 30 0 0 1 -30 30 H 628 Z'


def hammer(mono=None, stroke=22):
    if mono:
        f = lambda *_: mono
        line = f'stroke="{mono}" stroke-width="{stroke}" stroke-linejoin="round"'
        details = ''
    else:
        f = lambda c: c
        line = f'stroke="{INK}" stroke-width="{stroke}" stroke-linejoin="round" stroke-linecap="round"'
        details = f'''
    <path d="M 516 420 C 512 520 524 610 520 700" fill="none" stroke="{WOOD_SHADE}" stroke-width="12" stroke-linecap="round"/>
    <path d="M 214 360 C 270 330 330 326 380 334" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>
    <path d="M 660 236 V 392" stroke="{STEEL_SHADE}" stroke-width="16" stroke-linecap="round"/>
    <path d="M 470 274 H 610" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" opacity=".8"/>'''
    return f'''
  <g transform="translate(46 20) rotate(-35 512 512)">
    <path d="{HANDLE}" fill="{f(WOOD)}" {line}/>
    <path d="{CLAW}" fill="{f(STEEL)}" {line}/>
    <path d="{NECK}" fill="{f(STEEL)}" {line}/>
    <path d="{FACE}" fill="{f(STEEL)}" {line}/>{details}
  </g>'''


def svg(body, bg=None, scale=1.0, radius=0):
    bgel = f'<rect width="1024" height="1024" rx="{radius}" fill="{bg}"/>' if bg else ''
    off = 512 * (1 - scale)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'{bgel}<g transform="translate({off} {off}) scale({scale})">{body}</g></svg>')


FILES = {
    'icon': svg(hammer(), bg=BG, scale=1.0),
    'android-icon-foreground': svg(hammer(), scale=0.72),
    'android-icon-background': svg('', bg=BG),
    'android-icon-monochrome': svg(hammer(mono='#FFFFFF'), scale=0.72),
    'splash-icon': svg(hammer(), scale=0.9),
    'favicon': svg(hammer(stroke=30), bg=BG, scale=1.1, radius=180),
}

if __name__ == '__main__':
    for name, content in FILES.items():
        open(f'{name}.svg', 'w').write(content)
    open('hammer-icon.svg', 'w').write(FILES['icon'])
