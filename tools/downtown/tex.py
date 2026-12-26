import numpy as np,cv2,sys
O='neighborhood-game/public/assets/downtown/';N=1024;R=np.random.default_rng(4)
def noise(h,w,cells,oct=5,ax=1.0):  # tiling fractal noise 0..1
    out=np.zeros((h,w));a=1;t=0
    for o in range(oct):
        cy=max(1,int(cells*2**o*ax*h/w));cx=int(cells*2**o)
        g=R.random((cy,cx));g=np.pad(g,((2,2),(2,2)),mode='wrap')
        fy=(np.arange(h)+.5)/h*cy+1.5;fx=(np.arange(w)+.5)/w*cx+1.5
        m=cv2.remap(g.astype('f4'),np.tile(fx.astype('f4'),(h,1)),np.tile(fy.astype('f4')[:,None],(1,w)),cv2.INTER_CUBIC)
        out+=m*a;t+=a;a*=.55
    return out/t
def save(name,c,q=88): cv2.imwrite(O+name,np.clip(c[...,::-1]*255,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,q])
def normal(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    n=np.stack([-dx,dy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return n*.5+.5
# ashlar, 4 m square, courses of 0.4 m (neutral: vertex colour carries the hue)
H=np.ones((N,N));T=np.ones((N,N,3));fine=noise(N,N,24,5);big=noise(N,N,3,4)
rows=12;ys=np.round(np.linspace(0,N,rows+1)).astype(int)
for r in range(rows):
    ws=R.uniform(.7,1.35,6);ws=ws/ws.sum()*N;xs=np.cumsum(np.r_[R.uniform(0,N*.2),ws]).astype(int)
    for k in range(6):
        xx=np.arange(xs[k],xs[k+1])%N;v=1+R.normal(0,.026);hue=R.normal(0,.016)
        T[ys[r]:ys[r+1],xx]=[v*(1+hue),v,v*(1-hue*1.8)]
        H[ys[r]:ys[r+1],xx]=1+R.normal(0,.05)
        H[ys[r]:ys[r+1],[xs[k]%N,(xs[k]+1)%N]]=.35
    H[[ys[r],(ys[r]+1)%N],:]=.35
Hb=cv2.GaussianBlur(np.pad(H,8,mode='wrap'),(0,0),1.0)[8:-8,8:-8]
joint=np.clip((Hb-.5)/.45,0,1)
streak=noise(N,N,40,3,ax=.05)
c=T*(.88+.13*fine+.07*(big-.5)-.07*np.clip(streak-.55,0,1))[...,None]*(.8+.2*joint)[...,None]
save('ashlar.webp',np.clip(c,0,1)*np.array([1,.99,.965]))
save('ashlar_n.webp',normal(Hb*1.0+fine*.35,2.2),92)
# smooth worked limestone, 2 m
f=noise(512,512,16,5);b=noise(512,512,3,4)
save('smooth.webp',np.repeat((.88+.14*f+.08*(b-.5))[...,None],3,2));save('smooth_n.webp',normal(f*.5,2),92)
# egg: unwrapped shotcrete shell, 60 x 24 m. v runs over the shell so streaks run down both flanks
h,w=2048,1024;v=np.linspace(0,1,h)[:,None]
f=noise(h,w,40,5);b=noise(h,w,4,5);s=noise(h,w,110,4,ax=.006);s2=noise(h,w,34,4,ax=.012);m0=noise(h,w,9,5)
base=np.array([.575,.56,.525]);dark=np.array([.27,.262,.25]);pale=np.array([.70,.685,.65])
top=np.exp(-((v-.5)/.12)**2);low=np.clip((np.abs(v-.5)-.26)/.08,0,1)
g=np.clip(.08+.6*(m0-.45)+1.0*(s-.5)+1.15*(s2-.5)+.25*(b-.4),0,1)*(.45+.55*(1-top))
c=base*(1-g[...,None])+dark*g[...,None]
p=np.clip((noise(h,w,7,5)-.56)*7,0,1)*(.25+.75*low)*.75; c=c*(1-p[...,None])+pale*p[...,None]
c=c*(1-.4*top[...,None])+np.array([.60,.575,.52])*.4*top[...,None]
c*=(.76+.48*f)[...,None];hh=f*.6+b*.8
for _ in range(1100): # shell and bullet scars
    y=int(R.uniform(.12,.88)*h);x=int(R.random()*w);r=int(np.clip(R.exponential(2.2)+1.2,2,13))
    if .4<y/h<.6 and R.random()<.6: continue
    y0,y1,x0,x1=max(0,y-30),y+30,max(0,x-30),x+30;m=np.zeros((y1-y0,min(w,x1)-x0),'f4');cv2.ellipse(m,(x-x0,y-y0),(r,max(1,int(r*R.uniform(.6,1.2)))),R.uniform(0,180),0,360,1,-1)
    q=cv2.GaussianBlur(m,(0,0),1.2)[...,None]
    c[y0:y1,x0:x1]=c[y0:y1,x0:x1]*(1-q*.7)+(np.array([.68,.66,.62]) if R.random()<.45 else np.array([.12,.115,.11]))*q*.7;hh[y0:y1,x0:x1]-=q[...,0]*.4
save('egg.webp',c,86);save('egg_n.webp',normal(hh,3),90)
# tiled roof, 2 m : barrel tiles
y,x=np.mgrid[0:512,0:512]/512;col=np.abs(np.sin(x*np.pi*8));rw=(y*6)%1
ht=col*.7+(1-rw)*.35;tile=noise(512,512,8,4);v=.62+.3*col+.25*(tile-.5);v*=np.where(rw>.93,.55,1)
save('tiles.webp',np.clip(v,0,1)[...,None]*np.ones(3));save('tiles_n.webp',normal(ht,6),90)
