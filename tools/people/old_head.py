import json,struct,sys,numpy as np,os
from PIL import Image
D='BUILD/dl/itch/'
B=D+'b/Universal Base Characters[Standard]/'; OUT=sys.argv[1]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read()
        if f.endswith('.glb'):
            n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=[b[20+n+8:]]
        else:
            s.j=json.loads(b); s.b=[open(os.path.join(os.path.dirname(f),os.path.basename(x['uri'])),'rb').read() for x in s.j['buffers']]
        s.names=[n.get('name') for n in s.j['nodes']]; s.par={c:i for i,n in enumerate(s.j['nodes']) for c in n.get('children',[])}
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); sz=np.dtype(t).itemsize*c
        if st and st!=sz: r=np.stack([np.frombuffer(s.b[v['buffer']],t,c,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(s.b[v['buffer']],t,a['count']*c,o).reshape(-1,c)
        if a.get('normalized'): r=r/np.iinfo(t).max
        return r
def qm(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def loc(t,q): m=np.eye(4); m[:3,:3]=qm(q); m[:3,3]=t; return m
BN=['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']+[f'{a}_{s}' for s in 'lr' for a in('clavicle','upperarm','lowerarm','hand')]+[f'{a}_{s}' for s in 'lr' for a in('thigh','calf','foot','ball')]
BI={n:i for i,n in enumerate(BN)}
A=G(D+'a/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb')
def rest(g):
    o={}
    for i,n in enumerate(g.j['nodes']): o[n.get('name')]=(np.array(n.get('translation',[0,0,0]),float),np.array(n.get('rotation',[0,0,0,1]),float),g.names[g.par[i]] if i in g.par else None)
    return o
AR=rest(A)
def clip(name):
    a=[x for x in A.j['animations'] if x['name']==name][0]; ch={}
    for c in a['channels']: s=a['samplers'][c['sampler']]; ch[(A.names[c['target']['node']],c['target']['path'])]=(A.acc(s['input'])[:,0],A.acc(s['output']))
    return ch
def samp(ch,k,t,d):
    if k not in ch: return d
    T,V=ch[k]
    if len(T)==1: return V[0]
    i=np.clip(np.searchsorted(T,t)-1,0,len(T)-2); f=np.clip((t-T[i])/(T[i+1]-T[i]),0,1); a,b=V[i].astype(float),V[i+1].astype(float)
    if len(a)==4 and a@b<0: b=-b
    r=a+(b-a)*f; return r/np.linalg.norm(r) if len(r)==4 else r
idle=clip('Idle_Loop')
def weld(p,tol=1e-4):
    _,inv=np.unique(np.round(p/tol).astype(np.int64),axis=0,return_inverse=True); return inv.ravel()
def load(path):
    g=G(path); sk=[g.names[k] for k in g.j['skins'][0]['joints']]; out={}
    for m in g.j['meshes']:
        p=m['primitives'][0]; at=p['attributes']; J=g.acc(at['JOINTS_0']).astype(int); W=g.acc(at['WEIGHTS_0']).astype(float); W=W/W.sum(1,keepdims=True)
        out[m['name']]=dict(p=g.acc(at['POSITION']).astype(float),n=g.acc(at['NORMAL']).astype(float),uv=g.acc(at['TEXCOORD_0']).astype(float),i=g.acc(p['indices']).reshape(-1,3).astype(int),J=J,W=W)
    return g,sk,out
def globals_(R):
    M={}
    def f(n):
        if n in M: return M[n]
        t,q,p=R[n]; M[n]=(f(p) if p in R else np.eye(4))@loc(t,q); return M[n]
    for n in R: f(n)
    return M
def reduce(g,sk,ms):
    R=rest(g); M=globals_({k:v for k,v in R.items() if k in sk})
    print('rest rot diff',max(min(np.abs(R[n][1]-AR[n][1]).max(),np.abs(R[n][1]+AR[n][1]).max()) for n in BN))
    def fg(n):
        if n in BI: return M[n]
        t,q,p=R[n]; e=samp(idle,(n,'rotation'),0.5,q).astype(float); e=e if e@q>0 else -e; e=q*.55+e*.45; return fg(p)@loc(t,e/np.linalg.norm(e))
    S=np.stack([fg(n)@np.linalg.inv(M[n]) for n in sk]); mp=np.array([BI[n] if n in BI else BI[('ball_' if n.startswith('ball') else 'hand_')+n[-1]] for n in sk])
    for m in ms.values():
        T=np.einsum('vk,vkij->vij',m['W'],S[m['J']]); m['p']=np.einsum('vij,vj->vi',T[:,:3,:3],m['p'])+T[:,:3,3]; m['n']=np.einsum('vij,vj->vi',T[:,:3,:3],m['n'])
        w=np.zeros((len(m['p']),23)); np.add.at(w,(np.arange(len(w))[:,None],mp[m['J']]),m['W']); m['w']=w
    return M,R
def nrm(p,i,inv):
    f=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); N=np.zeros((inv.max()+1,3))
    for k in range(3): np.add.at(N,inv[i[:,k]],f)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; return N[inv]
def smooth(p,i,inv,it,lam=0.6):
    n=inv.max()+1; P=np.zeros((n,3)); P[inv]=p; e=np.concatenate([inv[i[:,[0,1]]],inv[i[:,[1,2]]],inv[i[:,[2,0]]]]); e=np.concatenate([e,e[:,::-1]]); e=e[e[:,0]!=e[:,1]]; d=np.bincount(e[:,0],minlength=n)[:,None]+1e-9
    for _ in range(it):
        S=np.zeros_like(P); np.add.at(S,e[:,0],P[e[:,1]]); P=P+(S/d-P)*lam
    return P[inv]
def part(p,i,w,slot,uv=None,n=None):
    used=np.unique(i); mp=np.zeros(len(p),int); mp[used]=np.arange(len(used))
    return dict(p=p[used],i=mp[i],w=w[used],s=np.full(len(used),slot,float),uv=(uv[used] if uv is not None else np.zeros((len(used),2))),n=n[used] if n is not None else None)
AT={'m':(0,0,1024),'f':(1024,0,1024),'h1':(0,1024,512),'h2':(512,1024,512),'eye':(1024,1024,512)}; AW,AH=2048,1536
def auv(uv,k): x,y,s=AT[k]; u=np.clip(np.where((uv<0)|(uv>1),uv%1,uv),.002,.998); return np.stack([(x+u[:,0]*s)/AW,(y+u[:,1]*s)/AH],1)
bodies={}
for key,f in(('m','Superhero_Male_FullBody.gltf'),('f','Superhero_Female_FullBody.gltf')):
    g,sk,ms=load(B+'Base Characters/Godot - UE/'+f); M,R=reduce(g,sk,ms); big=max(ms,key=lambda k:len(ms[k]['p'])); b=ms[big]
    eye=[ms[k] for k in ms if len(ms[k]['p'])==556][0]; brow=[ms[k] for k in ms if k!=big and len(ms[k]['p'])!=556][0]
    bodies[key]=dict(b=b,eye=eye,brow=brow,M=M,R=R,inv=weld(b['p'])); print(key,{n:np.round(M[n][:3,3],3).tolist() for n in('pelvis','spine_01','spine_03','neck_01','Head','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l')})
def ringtube(ys,rx,rz,cz,wf,slot,seg=28):
    P=[];I=[]
    for k,y in enumerate(ys):
        for a in range(seg):
            t=a/seg*2*np.pi; f=1+.05*np.sin(t*7+1)*min(1,k/len(ys)*1.6); P.append([np.sin(t)*rx[k]*f,y,cz[k]+np.cos(t)*rz[k]*f])
    for k in range(len(ys)-1):
        for a in range(seg): b=(a+1)%seg; u,v,c,d=k*seg+a,k*seg+b,(k+1)*seg+a,(k+1)*seg+b; I+=[[u,c,v],[v,c,d]]
    return dict(p=np.array(P),i=np.array(I),w=np.stack([wf(q) for q in P]),s=np.full(len(P),slot,float),uv=np.zeros((len(P),2)),n=None)
def lathe(c,pts,slot,sx=1,sz=1,seg=28,tilt=0):
    w=np.zeros(23);w[6]=1; r=ringtube([y for _,y in pts],[a for a,_ in pts],[a for a,_ in pts],[0]*len(pts),lambda q:w,slot,seg); q=r['p']; a=np.arange(seg)/seg*2*np.pi
    for k in range(len(pts)): s=slice(k*seg,(k+1)*seg); q[s,0]=np.sin(a)*pts[k][0]*sx; q[s,2]=np.cos(a)*pts[k][0]*sz
    y=q[:,1].copy(); z=q[:,2].copy(); q[:,0]+=c[0]; q[:,1]=c[1]+y*np.cos(tilt)-z*np.sin(tilt); q[:,2]=c[2]+y*np.sin(tilt)+z*np.cos(tilt); return r
