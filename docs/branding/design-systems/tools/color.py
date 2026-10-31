import math
def _lin(c): return c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
def _gam(c): return 12.92*c if c <= 0.0031308 else 1.055*c**(1/2.4)-0.055
def hex2rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def rgb2hex(rgb): return '#'+''.join(f'{round(max(0,min(1,c))*255):02X}' for c in rgb)
def lin2oklab(r,g,b):
    l=0.4122214708*r+0.5363325363*g+0.0514459929*b; m=0.2119034982*r+0.6806995451*g+0.1073969566*b; s=0.0883024619*r+0.2817188376*g+0.6299787005*b
    l,m,s=[math.copysign(abs(x)**(1/3),x) for x in (l,m,s)]
    return (0.2104542553*l+0.7936177850*m-0.0040720468*s, 1.9779984951*l-2.4285922050*m+0.4505937099*s, 0.0259040371*l+0.7827717662*m-0.8086757660*s)
def oklab2lin(L,a,b):
    l=(L+0.3963377774*a+0.2158037573*b)**3; m=(L-0.1055613458*a-0.0638541728*b)**3; s=(L-0.0894841775*a-1.2914855480*b)**3
    return (4.0767416621*l-3.3077115913*m+0.2309699292*s, -1.2684380046*l+2.6097574011*m-0.3413193965*s, -0.0041960863*l-0.7034186147*m+1.7076147010*s)
def hex2oklch(h):
    L,a,b=lin2oklab(*[_lin(c) for c in hex2rgb(h)]); return L, math.hypot(a,b), math.degrees(math.atan2(b,a))%360
def oklch(L,C,H):
    # reduce chroma until inside sRGB
    for _ in range(40):
        a,b=C*math.cos(math.radians(H)),C*math.sin(math.radians(H))
        r=oklab2lin(L,a,b)
        if all(-1e-4<=x<=1+1e-4 for x in r): return rgb2hex([_gam(max(0,min(1,x))) for x in r])
        C*=0.92
    return rgb2hex([_gam(max(0,min(1,x))) for x in oklab2lin(L,0,0)])
def lum(h): r,g,b=[_lin(c) for c in hex2rgb(h)]; return 0.2126*r+0.7152*g+0.0722*b
def contrast(a,b):
    la,lb=sorted((lum(a),lum(b)),reverse=True); return (la+0.05)/(lb+0.05)
def fit(H,C,against,target,mode,prefer=None):
    """mode 'dark': darkest needed -> returns the lightest colour that still meets target on a light bg.
       mode 'light': returns the darkest colour that meets target on a dark bg."""
    lo,hi=0.0,1.0
    for _ in range(40):
        mid=(lo+hi)/2; ok=contrast(oklch(mid,C,H),against)>=target
        if mode=='dark': lo,hi=(mid,hi) if ok else (lo,mid)
        else: lo,hi=(lo,mid) if ok else (mid,hi)
    L=lo if mode=='dark' else hi
    if prefer is not None: L=min(L,prefer) if mode=='dark' else max(L,prefer)
    return oklch(L,C,H)
M={'protan':[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]],
   'deutan':[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.011820,0.042940,0.968881]],
   'tritan':[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.303900]]}
def sim(h,kind):
    if kind=='normal': return h
    r=[_lin(c) for c in hex2rgb(h)]; m=M[kind]
    return rgb2hex([_gam(max(0,min(1,sum(m[i][j]*r[j] for j in range(3))))) for i in range(3)])
def dE(a,b):
    A=lin2oklab(*[_lin(c) for c in hex2rgb(a)]); B=lin2oklab(*[_lin(c) for c in hex2rgb(b)])
    return math.dist(A,B)
