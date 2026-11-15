import sys; sys.path.insert(0,'/tmp/gen')
from color import *
from systems import SYS, DEF_STATUS
base = SYS[1]  # Nitrile
T = 5.5  # secondary text target: above AA's 4.5 for long reading
LT = {'warning': 3.1, 'success': 4.6, 'danger': 6.2, 'info': 5.0}
DT = {'danger': 4.2, 'success': 6.5, 'warning': 9.0, 'info': 6.0}
def make():
    out = {}
    L = {}
    L['bg'] = oklch(.955, .012, 85); L['surface'] = oklch(.978, .010, 85)
    L['text'] = oklch(.30, .015, 285)
    L['muted'] = fit(285, .012, L['surface'], T, 'dark')
    L['divider'] = oklch(.895, .012, 85); L['outline'] = fit(85, .01, L['surface'], 3.05, 'dark')
    L['primary'] = fit(290, .13, '#FFFFFF', 5.0, 'dark'); L['on_primary'] = '#FFFFFF'
    for k, (h, c) in DEF_STATUS.items():
        L[k] = fit(h, c, L['surface'], LT[k], 'dark'); L[k+'_bg'] = oklch(.935, c*.25, h)
        L[k+'_text'] = fit(h, c*.8, L[k+'_bg'], T, 'dark')
    D = {}
    D['bg'] = oklch(.205, .010, 285); D['surface'] = oklch(.245, .011, 285)
    D['text'] = oklch(.89, .010, 85)
    D['muted'] = fit(85, .008, D['surface'], T, 'light')
    D['divider'] = oklch(.33, .011, 285); D['outline'] = fit(285, .01, D['surface'], 3.05, 'light')
    D['primary'] = fit(290, .10, D['surface'], 6.0, 'light'); D['on_primary'] = D['bg']
    for k, (h, c) in DEF_STATUS.items():
        D[k] = fit(h, c*.7, D['surface'], DT[k], 'light'); D[k+'_bg'] = oklch(.31, c*.3, h)
        D[k+'_text'] = fit(h, c*.55, D[k+'_bg'], T, 'light')
    return {'light': L, 'dark': D, 'mark': base['tokens']['mark']}
TOK = make()
if __name__ == '__main__':
    for m in ('light', 'dark'):
        t = TOK[m]; n = base['tokens'][m]
        print(m, {k: t[k] for k in ('bg','surface','text','muted','primary')})
        print("  surface lum", round(lum(t['surface']),3), "vs Nitrile", round(lum(n['surface']),3))
        print("  text", round(contrast(t['text'], t['surface']),1), "vs", round(contrast(n['text'], n['surface']),1),
              "| muted", round(contrast(t['muted'], t['surface']),1), "| button", round(contrast(t['on_primary'], t['primary']),1),
              "| border", round(contrast(t['outline'], t['surface']),2),
              "| chip min", round(min(contrast(t[k+'_text'], t[k+'_bg']) for k in DEF_STATUS),1),
              "| icon min", round(min(contrast(t[k], t['surface']) for k in DEF_STATUS),2),
              "| primary chroma", round(hex2oklch(t['primary'])[1],3), "vs", round(hex2oklch(n['primary'])[1],3))
    worst = 9
    for kind in ('normal','protan','deutan','tritan'):
        c = {k: sim(TOK['light'][k], kind) for k in ('success','warning','danger')}
        for a,b in (('success','danger'),('success','warning'),('warning','danger')):
            worst = min(worst, dE(c[a], c[b]))
    print("cvd worst dE", round(worst,3))
