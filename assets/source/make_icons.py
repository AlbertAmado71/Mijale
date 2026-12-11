# Hammer artwork as SVG; variants for each asset.
def hammer(handle='#FFF7ED', grip='#FDBA74', head='#1C1917', shine='#57534E', mono=None):
    if mono:
        handle = grip = head = shine = mono
    return f'''
  <g transform="translate(51 85) rotate(-38 512 512) translate(38 -43)">
    <!-- handle -->
    <rect x="466" y="372" width="92" height="520" rx="40" fill="{handle}"/>
    <!-- grip wrap -->
    <rect x="458" y="660" width="108" height="236" rx="48" fill="{grip}"/>
    {'' if mono else f'<g stroke="{handle}" stroke-width="10" stroke-linecap="round" opacity=".55"><line x1="472" y1="712" x2="552" y2="696"/><line x1="472" y1="762" x2="552" y2="746"/><line x1="472" y1="812" x2="552" y2="796"/></g>'}
    <!-- head: neck + striking face -->
    <rect x="430" y="246" width="250" height="138" rx="22" fill="{head}"/>
    <rect x="640" y="214" width="112" height="202" rx="26" fill="{head}"/>
    <!-- claw -->
    <path d="M 452 246 L 452 384 C 380 384 300 400 236 456 C 220 470 196 462 200 440
             C 210 380 260 330 330 320 C 300 316 262 300 246 276 C 236 260 248 244 268 246 Z"
          fill="{head}"/>
    {'' if mono else f'<rect x="660" y="236" width="20" height="158" rx="10" fill="{shine}"/><rect x="452" y="264" width="170" height="16" rx="8" fill="{shine}"/>'}
  </g>'''

def svg(body, size=1024, bg=None, scale=1.0, radius=0):
    bgel = f'<rect width="1024" height="1024" rx="{radius}" fill="{bg}"/>' if bg else ''
    s = scale; off = 512*(1-s)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">
{bgel}<g transform="translate({off} {off}) scale({s})">{body}</g></svg>'''

BG = '#C2410C'
files = {
  'icon.svg': svg(hammer(), bg=BG, scale=1.15),
  'android-icon-foreground.svg': svg(hammer(), scale=0.7),
  'android-icon-background.svg': svg('', bg=BG),
  'android-icon-monochrome.svg': svg(hammer(mono="#FFFFFF"), scale=0.7),
  'splash-icon.svg': svg(hammer(handle='#FED7AA', grip=BG), scale=0.9),
  'favicon.svg': svg(hammer(), bg=BG, scale=1.25, radius=180),
}
for n, c in files.items(): open(n, 'w').write(c)
