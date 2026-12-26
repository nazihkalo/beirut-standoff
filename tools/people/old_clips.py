CL={}
for nm,src in dict(idle='Idle_Loop',walk='Walk_Loop',jog='Jog_Fwd_Loop',sprint='Sprint_Loop',sit='Driving_Loop',jump='Jump_Loop',reach='Interact',talk='Idle_Talking_Loop',bench='Sitting_Idle_Loop',benchtalk='Sitting_Talking_Loop').items():
    ch=clip(src); dur=max(v[0][-1] for v in ch.values()); n=int(round(dur*30)); q=np.zeros((n,23,4)); t=np.zeros((n,3)); pos={'l':[],'r':[]}; hd=[]; hands=[]
    for k in range(n):
        for bi,bn in enumerate(BN): q[k,bi]=samp(ch,(bn,'rotation'),k/n*dur,AR[bn][1])
        if nm in('idle','talk','reach'): # relaxed stance: feet and arms closer in
            for bn,ang in(('thigh_l',-.15),('thigh_r',.17),('foot_l',.13),('foot_r',-.15),('upperarm_l',-.20 if nm!='talk' else 0),('upperarm_r',.20 if nm!='talk' else 0)):
                par=np.eye(3); x=AR[bn][2]; ch_=[]
                while x in BI: ch_.append(x); x=AR[x][2]
                for x in ch_[::-1]: par=par@qm(q[k,BI[x]])
                ax=par.T@np.array([0,0,1.]); h=np.sin(ang/2); a=np.array([*(ax*h),np.cos(ang/2)]); b=q[k,BI[bn]]; q[k,BI[bn]]=np.array([*(a[3]*b[:3]+b[3]*a[:3]+np.cross(a[:3],b[:3])),a[3]*b[3]-a[:3]@b[:3]])
        t[k]=samp(ch,('pelvis','translation'),k/n*dur,AR['pelvis'][0])
        R={bn:(t[k] if bn=='pelvis' else AR[bn][0],q[k,bi],AR[bn][2]) for bi,bn in enumerate(BN)}; M=globals_(R); [pos[s].append(M['ball_'+s][:3,3]) for s in'lr']; hd.append(M['Head'][:3,3]); hands.append([M['hand_'+s][:3,3] for s in'lr'])
        if k==0: pv=M['pelvis'][:3,3]
    v=[]
    for s in'lr':
        z=np.array(pos[s]); dz=(np.roll(z[:,2],-1)-z[:,2])/(dur/n); v+=list(-dz[(z[:,1]<z[:,1].min()+.025)&(dz<0)])
    ph=float(np.angle(np.sum((np.array(pos['l'])[:,2]-np.array(pos['r'])[:,2])*np.exp(-2j*np.pi*np.arange(n)/n)))/(2*np.pi))
    CL[nm]=dict(n=n,dur=float(dur),v=float(np.median(v)) if v else 0,ph=ph,q=q.astype(np.float32),t=t.astype(np.float32)); print(nm,n,round(float(dur),2),'v',round(CL[nm]['v'],2),'ph',round(ph,3),'pelvis',pv.round(2),'head',hd[0].round(2),'hands',np.array(hands[0]).round(2).tolist())
