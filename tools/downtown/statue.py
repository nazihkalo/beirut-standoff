# Sculpts the Martyrs' Monument (Marino Mazzacurati, 1960) as a signed distance field and meshes it with surface nets.
# Metres; y up; the group faces +z. Two standing figures (torch bearer and youth) and two lying martyrs.
import numpy as np,sys,struct
R=np.random.default_rng(2)
def V(*a):return np.array(a,float)
def ln(v):return np.sqrt((v*v).sum(-1))
class S:
    def __init__(s,P):s.P=P;s.d=np.full(P.shape[:-1],9.,'f4')
    def add(s,d,k=.05):
        h=np.clip(.5+.5*(s.d-d)/k,0,1);s.d=s.d*(1-h)+d*h-k*h*(1-h)
    def cap(s,a,b,ra,rb,k=.05):
        pa=s.P-a;ba=b-a;h=np.clip((pa@ba)/(ba@ba),0,1);s.add(ln(pa-h[...,None]*ba)-(ra+(rb-ra)*h),k)
    def ell(s,c,r,k=.05,M=None):
        q=s.P-c
        if M is not None:q=q@M
        r=np.array(r,float);k0=ln(q/r);k1=ln(q/(r*r))+1e-9;s.add(k0*(k0-1)/k1,k)
    def cut(s,d,k=.03):
        h=np.clip(.5-.5*(s.d+d)/k,0,1);s.d=s.d*(1-h)-d*h+k*h*(1-h)
def rot(x=0,y=0,z=0):
    c,s_=np.cos,np.sin
    return np.array([[c(z),-s_(z),0],[s_(z),c(z),0],[0,0,1]])@np.array([[c(y),0,s_(y)],[0,1,0],[-s_(y),0,c(y)]])@np.array([[1,0,0],[0,c(x),-s_(x)],[0,s_(x),c(x)]])
HEADS=[]
def head(s,c,r,look,hair=None): HEADS.append((c,r,look,hair))
def carve(s,c,r,look,hair=None):
    f=look/np.linalg.norm(look);u=V(0,1,0);u=u-f*(u@f);u=u/np.linalg.norm(u);x=np.cross(u,f);M=np.stack([x,u,f],1);L=lambda X,Y,Z:c+(x*X+u*Y+f*Z)*r
    s.ell(L(0,.12,-.06),(r*.74,r*.93,r*.90),.04,M);s.ell(L(0,-.40,.26),(r*.52,r*.58,r*.52),.05,M);s.ell(L(0,-.84,.56),(r*.19,r*.14,r*.17),.03,M) # skull, jaw, chin
    s.ell(L(0,-.46,.66),(r*.26,r*.2,r*.2),.03,M) # muzzle, carries the lips
    for e in(-1,1):
        s.cut((ln(((s.P-L(e*.32,.05,.92))@M)/np.array([1.45,.85,1.]))-r*.17)*.85,.022);s.ell(L(e*.32,.03,.70),(r*.15,r*.12,r*.13),.006,M)     # eye sockets and eyeballs
        s.cap(L(e*.16,.105,.83),L(e*.47,.09,.72),r*.032,r*.026,.006);s.cap(L(e*.18,-.045,.82),L(e*.45,-.03,.72),r*.026,r*.02,.006) # eyelids
        s.cap(L(e*.09,.24,.86),L(e*.52,.25,.66),r*.07,r*.045,.02);s.ell(L(e*.43,-.2,.58),(r*.19,r*.14,r*.16),.05,M);s.ell(L(e*.76,-.05,-.05),(r*.08,r*.23,r*.15),.012,M) # brow, cheek, ear
        s.ell(L(e*.085,-.2,.93),(r*.06,r*.05,r*.075),.012,M) # nostril wings
    s.cap(L(0,.2,.84),L(0,-.16,1.02),r*.055,r*.075,.015) # nose
    s.ell(L(0,-.40,.85),(r*.2,r*.05,r*.07),.01,M);s.ell(L(0,-.535,.84),(r*.16,r*.06,r*.07),.01,M);s.cut((ln(((s.P-L(0,-.468,.92))@M)/np.array([5.2,.7,1.6]))-r*.04)*.7,.006) # lips and the line between
    q=(s.P-c)@M;w=.045*r*np.sin(q[...,0]/r*15+q[...,1]/r*5+1.5*np.sin(q[...,2]/r*4))+.03*r*np.sin(q[...,1]/r*17+q[...,0]/r*9)
    h=ln((q-np.array([0,.22,-.2])*r)/np.array([.93,.98,.98]))-r+w;s.add(np.maximum(h,(q[...,2]*.9-q[...,1]*.75-.12*r))*.8,.03)  # hair
    if hair=='long':s.cap(L(0,.0,-.85),L(0,-1.5,-.75),r*.52,r*.36,.06);s.ell(L(0,.25,-1.0),(r*.45,r*.42,r*.4),.05,M)
def limb(s,a,b,c,r0,r1,r2,k=.05):
    s.cap(a,b,r0,r1,k);s.cap(b,c,r1*1.04,r2,k);m=b+(c-b)*.3;s.ell(m,(r1*1.12,)*3,.08)
def hand(s,c,d,r):
    d=d/np.linalg.norm(d);s.cap(c,c+d*r*1.6,r,r*.75,.03);p=np.cross(d,V(.3,.2,1));p/=np.linalg.norm(p)
    for i in range(4):s.cap(c+d*r*1.4+p*(i-1.5)*r*.5,c+d*r*3.1+p*(i-1.5)*r*.62,r*.27,r*.2,.015)
def foot(s,a,d,r):d=d/np.linalg.norm(d);s.cap(a,a+d*r*3.2-V(0,r*.35,0),r,r*.62,.04)
def standing(P):
    s=S(P)
    # Liberty: long robe, right arm (viewer's left) raised with a torch, left arm round the youth
    hip=V(-.42,2.0,0);ch=V(-.45,2.95,.02)
    ang=np.arctan2(P[...,2]-0,P[...,0]+.42);y=P[...,1]
    t=np.clip(y/2.1,0,1);rad=.58-.24*t**.8;swing=.10*(1-t);cx=-.42+.05*np.sin(y*1.5);cz=.02-.16*(1-t)
    q=np.stack([(P[...,0]-cx)/1.08,(P[...,2]-cz)/.88],-1);fold=.052*(1.15-t)*np.sin(ang*13+y*1.2+1.1*np.sin(y*2+ang*2))+.03*(1.1-t)*np.sin(ang*23-y*2)
    s.add(np.maximum((ln(q)-rad-fold)*.7,np.maximum(y-2.15,-y)),.12)
    s.ell(hip,(.37,.34,.29),.12);s.cap(V(-.43,2.2,0),V(-.45,2.65,.02),.26,.28,.12);s.ell(ch,(.36,.38,.23),.12)
    for e in(-1,1):s.ell(V(-.45+e*.145,2.93,.16),(.14,.14,.12),.09)
    ty=P[...,1];tq=np.sqrt(((P[...,0]+.45)/1.42)**2+(P[...,2]-.03)**2);s.add(np.maximum(tq-(.262+.035*np.sin((ty-2.5)*4))-.017*np.sin((P[...,0]+ty*.55)*26+np.sin(ty*5))-.007*np.sin((P[...,0]+ty*.4)*47),np.maximum(ty-3.13,2.0-ty))*.75,.07)
    s.add(np.maximum(np.abs(ty-2.3+.03*np.sin(P[...,0]*9))-.045,tq-.31)*.8,.03)
    s.cap(V(-.78,3.2,0),V(-.12,3.18,0),.13,.13,.1);s.cap(V(-.45,3.2,0),V(-.45,3.5,.03),.115,.1,.06)
    head(s,V(-.46,3.75,.07),.245,V(-.25,.22,1),'long')
    s.cap(V(-.8,3.2,0),V(-1.12,3.72,.12),.125,.095,.06);s.cap(V(-1.12,3.72,.12),V(-1.02,4.38,.22),.095,.06,.04);s.ell(V(-1.02,4.44,.22),(.085,.1,.085),.03)
    s.cap(V(-1.0,4.2,.24),V(-1.06,4.78,.2),.04,.075,.02);s.ell(V(-1.06,4.8,.2),(.14,.05,.14),.02)
    fl=P-V(-1.06,5.02,.2);s.add((ln(fl/np.array([.12,.27,.12]))-1+.18*np.sin(fl[...,1]*22+3*np.arctan2(fl[...,2],fl[...,0])))*.09,.04)
    s.cap(V(-.12,3.18,-.02),V(.34,2.95,-.2),.125,.1,.06);s.cap(V(.34,2.95,-.2),V(.72,3.0,.08),.095,.065,.04);hand(s,V(.74,3.0,.1),V(.1,-.5,.6),.06)
    # cloak falling from the shoulder behind
    f2=.05*np.sin(P[...,0]*17+y*1.3)+.03*np.sin(P[...,0]*31);s.add(np.maximum(np.maximum(np.abs(P[...,2]+.36+.12*(3.1-y)*.4+f2)-.05,np.abs(P[...,0]+.45)-(.42+.12*(3.1-y))),np.maximum(y-3.2,.12-y))*.8,.09)
    # youth, bare-chested, looking up, right arm forward
    x=.52;s.ell(V(x,1.86,.05),(.27,.23,.2),.08);s.cap(V(x,1.9,.05),V(x+.02,2.4,.08),.21,.22,.1);s.ell(V(x+.02,2.62,.08),(.33,.3,.21),.09)
    for e in(-1,1):s.ell(V(x+.02+e*.13,2.7,.23),(.14,.1,.07),.04)
    for i in range(3):
        for e in(-1,1):s.ell(V(x+.01+e*.065,2.36-i*.13,.265),(.055,.05,.03),.03)
    s.cap(V(x-.27,2.84,.05),V(x+.33,2.86,.05),.115,.115,.08);s.cap(V(x+.02,2.85,.06),V(x+.03,3.1,.1),.1,.09,.05)
    head(s,V(x+.03,3.33,.14),.225,V(-.35,.6,1))
    limb(s,V(x-.13,1.8,.06),V(x-.17,1.0,.24),V(x-.18,.14,.12),.175,.115,.07);foot(s,V(x-.18,.09,.12),V(-.1,0,1),.08)
    limb(s,V(x+.14,1.8,.03),V(x+.24,1.0,-.0),V(x+.32,.14,-.25),.175,.115,.07);foot(s,V(x+.32,.09,-.25),V(.35,0,1),.08)
    limb(s,V(x+.36,2.84,.05),V(x+.66,2.45,.14),V(x+.78,2.1,.52),.1,.075,.05,.04);hand(s,V(x+.79,2.08,.56),V(.2,-.1,1),.055)
    q=P-V(x,1.72,.05);a=np.arctan2(q[...,2],q[...,0]);s.add(np.maximum(ln(q[...,[0,2]]/np.array([1.12,1]))-(.27+.04*np.sin(a*15)+.05*(-q[...,1])),np.abs(q[...,1])-.3)*.8,.05)
    s.add(np.maximum(np.abs(y-.02)-.06,ln(P[...,[0,2]]/np.array([1.35,1.]))-.95),.05)
    return s.d
def lying(P,raised):
    s=S(P) # lies along x, head toward -x, chest turned to the viewer
    s.ell(V(0,.42,0),(.25,.21,.25),.12);
    if raised: ch=V(-.62,.82,.05);hd=V(-.93,1.3,.12);sh=V(-.78,.98,.06)
    else: ch=V(-.68,.45,.05);hd=V(-1.2,.42,.14);sh=V(-.9,.5,.06)
    s.cap(V(0,.42,0),ch*.85,.215,.225,.1);s.ell(ch,(.33,.23,.3),.14,rot(z=.8 if raised else 0));s.cap(sh+V(0,0,-.3),sh+V(0,.03,.3),.12,.12,.08);s.cap(sh,hd,.1,.09,.06)
    head(s,hd+(hd-sh)*.22,.225,V(-.35,.75,.7) if raised else V(-.25,.8,.6))
    limb(s,V(.1,.4,.13),V(.82,.78 if raised else .3,.26),V(1.42,.16,.34),.17,.115,.07);foot(s,V(1.44,.13,.34),V(.8,.5,.3),.075)
    limb(s,V(.1,.4,-.12),V(.9,.3,-.16),V(1.62,.13,-.1),.17,.115,.07);foot(s,V(1.64,.12,-.1),V(.7,.6,.0),.075)
    if raised:
        limb(s,sh+V(0,.02,-.34),V(-1.1,.5,-.42),V(-1.0,.1,-.3),.1,.08,.055);hand(s,V(-1.0,.09,-.28),V(-1,-.05,.2),.055)
        limb(s,sh+V(0,.04,.34),V(-.72,1.42,.62),V(-1.0,1.92,.6),.1,.075,.05);hand(s,V(-1.02,1.96,.6),V(-.3,1,0),.055)
    else:
        limb(s,sh+V(0,0,.32),V(-.62,.22,.66),V(-.25,.1,.82),.1,.075,.05);hand(s,V(-.22,.09,.84),V(1,-.05,.3),.055)
        limb(s,sh+V(0,.05,-.32),V(-1.25,.36,-.55),V(-1.62,.12,-.4),.1,.075,.05);hand(s,V(-1.65,.1,-.38),V(-1,-.05,.2),.055)
    f=.03*np.sin(P[...,0]*24+P[...,2]*9)+.02*np.sin(P[...,0]*41);q=P-V(.16,.4,0);s.add((ln(q/np.array([.36,.27,.32]))-1)*.27+f*.8,.06)
    b=.05*np.sin(P[...,0]*4)+.05*np.sin(P[...,2]*7+P[...,0]*3);s.add(np.maximum(P[...,1]-.1-b*.6,np.maximum(np.abs(P[...,0]+.05)-1.75,np.abs(P[...,2]-.1)-.7)),.08)
    return s.d
def nets(f,lo,hi,h):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype('f4');d=f(P);d=d.astype('f4')
    ins=d<0;n=np.array(d.shape);c=np.zeros(n-1,int)
    cs=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)];sl=lambda o:tuple(slice(o[a],n[a]-1+o[a]) for a in range(3))
    for o in cs:c+=ins[sl(o)]
    act=(c>0)&(c<8);idx=-np.ones(n-1,int);idx[act]=np.arange(act.sum());acc=np.zeros((*act.shape,3));cnt=np.zeros(act.shape)
    for a in cs:
        for ax_ in range(3):
            if a[ax_]:continue
            b=list(a);b[ax_]=1;b=tuple(b);da=d[sl(a)];db=d[sl(b)];x=(da<0)!=(db<0);t=np.where(x,da/np.where(x,da-db,1),0)
            for q in range(3):acc[...,q]+=np.where(x,a[q]+(t if q==ax_ else 0),0)
            cnt+=x
    pos=(np.argwhere(act)+acc[act]/cnt[act][:,None])*h+np.array(lo);F=[]
    for ax_ in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax_];A=[slice(0,n[q]-1) if q==ax_ else slice(1,n[q]-1) for q in range(3)];B=list(A);B[ax_]=slice(1,n[ax_])
        x=ins[tuple(A)]!=ins[tuple(B)];e=np.argwhere(x);off=np.array([1 if q!=ax_ else 0 for q in range(3)]);e=e+off;inside=ins[tuple(A)][x]
        def g(du,dv):r=e.copy();r[:,u]-=du;r[:,v]-=dv;return idx[r[:,0],r[:,1],r[:,2]]
        a,b,c_,dd=g(1,1),g(0,1),g(0,0),g(1,0);q=np.stack([a,b,c_,dd],1);q[~inside]=q[~inside][:,::-1];F.append(q)
    F=np.concatenate(F);F=F[(F>=0).all(1)];T=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
    g=np.gradient(d,h);ijk=np.clip(np.round((pos-np.array(lo))/h).astype(int),0,n-1);w=np.clip((pos-np.array(lo))/h,0,n-1.001);i0=w.astype(int);fr=w-i0
    def tri(q):return sum(q[i0[:,0]+a,i0[:,1]+b,i0[:,2]+c_]*np.abs(1-a-fr[:,0])*np.abs(1-b-fr[:,1])*np.abs(1-c_-fr[:,2]) for a in(0,1) for b in(0,1) for c_ in(0,1))
    N=np.stack([tri(q) for q in g],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    # concavity as a crude patina/occlusion mask
    gg=sum(np.gradient(g[q],h,axis=q) for q in range(3));occ=np.clip(tri(gg),-25,25)/25
    return pos.astype('f4'),N,T,occ
out=[]
for f,lo,hi,h in[(standing,(-1.5,-.1,-1.1),(1.6,5.4,1.2),.050),(lambda P:lying(P,True),(-2,-.1,-.8),(2,2.4,1.1),.054),(lambda P:lying(P,False),(-2.2,-.1,-.9),(2,1,1.2),.056)]:
    HEADS.clear();p,N,T,o=nets(f,lo,hi,h)
    for c,r,l,hr in list(HEADS):
        def g(P):
            q=S(P);carve(q,c,r,l,hr);return q.d
        e=r*1.45;p2,N2,T2,o2=nets(g,c-np.array([e,e*(1.5 if hr else 1),e]),c+e,r*.076);T=np.concatenate([T,T2+len(p)]);p=np.concatenate([p,p2]);N=np.concatenate([N,N2]);o=np.concatenate([o,o2*.5])
    print(len(p),len(T),p.min(0),p.max(0));out.append((p,N,T,o))
with open('neighborhood-game/public/assets/downtown/statue.bin','wb') as fh: # per part: nv, nt, int16 position (0.2 mm), int8 normal+mask, uint16 index
    for p,N,T,o in out:
        assert len(p)<65536;fh.write(struct.pack('<II',len(p),len(T)));fh.write(np.round(p*5000).astype('<i2').tobytes());
        if len(p)*6%4:fh.write(b'\0\0')
        fh.write(np.round(np.c_[N,o]*127).astype('i1').tobytes());fh.write(T.astype('<u2').tobytes());
        if T.size*2%4:fh.write(b'\0\0')
