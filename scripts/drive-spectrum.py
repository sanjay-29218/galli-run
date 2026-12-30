"""Drive check companion. Requires numpy and ffmpeg, as for field-sounds.py."""
from pathlib import Path
import sys, wave, subprocess, struct, json
import numpy as np

rate=24000
def read(file):
    with wave.open(str(file),'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768
def reference(key):
    raw=Path('assets/runtime/field',key).read_bytes()
    track=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','-','-f','f32le','-'],input=raw[4:]),np.float32)
    start=np.argmax(abs(track[:3300]))+2400
    return track[start:start+struct.unpack('<i',raw[:4])[0]]
def db(p):return 10*np.log10(np.maximum(1e-12,p))
def spectrum(x):
    n=6000
    frames=np.lib.stride_tricks.sliding_window_view(x,n)[::n//2]
    power=abs(np.fft.rfft(frames*np.hanning(n)))**2
    hz=np.fft.rfftfreq(n,1/rate)
    total=power.sum(1)
    bands=[power[:,(hz>=lo)&(hz<hi)].sum()/total.sum() for lo,hi in [(25,150),(150,500),(500,2000),(2000,5000)]]
    return np.array(bands),hz[power.argmax(1)],power.max(1)/np.maximum(total,1e-12)
def rough(x):
    # Modulation index of the 20-150 Hz part of the 2 ms RMS envelope, a proxy for roughness.
    env=np.sqrt((x.reshape(-1,500,48)**2).mean(2))
    return (np.linalg.norm(np.fft.rfft(env)[:,20:151],axis=1)*2**.5/np.maximum(env.sum(1),1e-8))
def pct(v):return '/'.join(str(round(100*p,1)) for p in v)
refs={'taxi':'petrolRev','sedan':'petrolRev','bus':'busRev','tipper':'busRev','jeep':'diesel','micro':'diesel','scooter':'vespaRev','moto':'bikeRev','gorkha':'classicRev','electric':'tempo','tempo':'tempo','cycle':'chain'}
def region(y,a,b):return y[round(rate*a):round(rate*b)]
def level(y,a,b):return db(np.mean(region(y,a,b)**2))
def changes(y):
    # These are times on the prescribed ramp, quantized to the game tick.
    out=[]
    for u in [.23,.414,.64,.863]:
        t=(int((2+6*u)*30)+1)/30
        out.append(level(y,t-.14,t-.01)-level(y,t+.026,t+.115))
    return out
def longest_tone(y):
    # 250 ms windows every 125 ms. Count a persistent near-sine only
    # when one narrow peak retains >35% of power and stays within 8 Hz.
    _,freq,power=spectrum(y)
    run=longest=0
    last=0
    for f,p in zip(freq,power):
        if abs(f-last)>8:run=0
        run=run+1 if p>.35 else 0
        longest=max(longest,run)
        last=f
    return (longest+1)*.125 if longest else 0
def contacts(folder):
    y=read(folder/'fight.wav').mean(1)
    ref={'step':level(y,16.4,16.65),'voice':level(y,17.7,19.2)}
    hits={}
    for t,k in json.loads((folder/'fight.json').read_text()):
        hits.setdefault(k,[]).append(level(y,t,t+.09))
    ref.update({k:np.mean(v) for k,v in hits.items()})
    print('Contact dBFS', {k:round(float(v),1) for k,v in ref.items()})
    return ref
folder=Path(sys.argv[1])
if __name__=='__main__':
    print('Reference power % 25-150/150-500/500-2000/2000-5000 Hz, median dominant Hz, median strongest bin %')
    for k in sorted(set(refs.values())|{'motorcycle','sedan','classic','vespa','motorWhir','road'}):
        s,h,p=spectrum(reference(k))
        print(k,pct(s),np.median(h),round(np.median(p)*100,1))
    print('Drive dBFS idle/pull/cruise/lift/stop, held cruise, pull spectrum %, cruise 2-5k dBFS, max step, cruise tone %, modulation pull/cruise')
    stats={};failures=[]
    check='--check' in sys.argv
    contact=contacts(folder) if (folder/'fight.json').exists() else None
    if contact and check:
        if not contact['whoosh']<contact['block']<contact['punch']<contact['kickHit']:failures.append('strike balance')
        if contact['step']<-80 or contact['voice']<-80:failures.append('missing references')
    for f in sorted(folder.glob('*.wav')):
        if f.stem not in refs:continue
        x=read(f);y=x.mean(1)
        segment=lambda a,b:y[rate*a:rate*b]
        levels=[db(np.mean(segment(a,b)**2)) for a,b in [(1,2),(3,8),(10,13),(13,15),(19,20),(30,33)]]
        bands,h,p=spectrum(segment(3,8))
        cruise,_,tone=spectrum(segment(10,13))
        jump=abs(np.diff(x,axis=0)).max()
        mod=rough(y)
        ref=refs[f.stem];rb=spectrum(reference(ref))[0]
        dips=changes(y) if f.stem not in ['electric','tempo','cycle','scooter'] else []
        longest=longest_tone(y)
        # A sample-step bound catches discontinuities. At a quiet seam,
        # also look for outliers against the surrounding 20 ms.
        diff=abs(np.diff(x,axis=0)).max(1)[:-479].reshape(-1,480)
        spike=np.max(diff.max(1)/np.maximum(.002,np.sqrt((diff**2).mean(1))))
        if check:
            def require(ok,what):
                if not ok:failures.append(f.stem+' '+what)
            require(jump<.24 and spike<13,'possible click')
            require(abs(x).max()<.98,'clipping')
            require(longest<1,'sustained tone')
            require(levels[1]>max(levels[2],levels[5]),'cruise')
            require(levels[2]+db(cruise[3])<-42,'2-5 kHz')
            if dips:require(np.median(dips)>1 and sum(d>0 for d in dips)>=3,'shifts')
            if contact:require(contact['step']-10<levels[1]<contact['voice']+4,'mix level')
        print(f.stem,*np.round(levels,1),pct(bands),round(levels[2]+db(cruise[3]),1),round(jump,3),round(np.median(tone)*100,1),round(mod[3:8].mean(),2),round(mod[10:13].mean(),2))
        print('  vs',ref,'Δpp',np.round(100*(bands-rb),1),'shift dips',np.round(dips,1),'tone s',longest,'step/rms',round(spike,1))
        stats[f.stem]=dict(reference=ref,referenceBands=rb.tolist(),dips=dips,longest=longest,peak=abs(x).max(),jump=jump,levels=levels,bands=bands.tolist(),cruise=cruise.tolist(),mod=mod.tolist(),rms=db((y.reshape(-1,rate)**2).mean(1)).tolist(),hz=h.tolist())
    (folder/'spectrum.json').write_text(json.dumps(stats,indent=2,default=float))
    if not stats or failures:raise SystemExit('Drive failures: '+', '.join(failures))
