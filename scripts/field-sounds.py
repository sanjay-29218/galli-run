"""Re-cut the field library with Python, numpy and ffmpeg. Run from repo root."""
from pathlib import Path
import numpy as np, re, subprocess as sp, struct
source=Path('assets/source/field')
out=Path('assets/runtime/field')
source.mkdir(parents=True,exist_ok=True)
out.mkdir(parents=True,exist_ok=True)
# id, source offset, seconds (positive loops, negative one-shots), highpass.
# A few strongly pitched loops are short by design to avoid baking gear
# changes into the sounds whose playback rate follows vehicle speed.
cuts={
 'square':(325899,3,18,100),'market':(176025,21,20,110),'lane':(385127,24,19,100),
 'junction':(501820,19,20,65),'court':(468223,5,17,200),
 'chant':(440239,1,15,90),'puja':(468040,1,14,105),'garden':(325831,.2,13,390),
 'night':(731210,51.5,17,420),'river':(482049,1,16,85),'airport':(644516,1,13,110),
 'wind':(244942,2,12,65),'roof':(843432,1,13,140),
 'streetRain':(521243,.5,12,110),'drip':(129320,1,7,130),'cabin':(556692,6,9,44),
 'motorcycle':(510230,1,3.6,40),'bikeRev':(574322,18.6,2.2,60),'vespa':(140384,4,3.3,55),
 'vespaRev':(140384,15,3.8,65),'sedan':(369053,1,5,36),'petrolRev':(141240,5,3,47),
 'diesel':(637516,2,5,37),'busRev':(330391,1,4,45),'tempo':(587511,3,4,110),
 'rotor':(854493,.05,2.3,44),'fly':(403316,5,4,75),'airliner':(829643,5,6,48),
 'chain':(490878,2,4,210),'rough':(251662,1,5,110),'pave':(591078,4,6,88),'road':(591079,4,6,98),
 'wheel':(418796,4.34,-3.0,150),'temple':(668647,0,-5.5,75),'chime':(131348,0,-3.4,115),
 'ghanta':(547703,0,-2.3,160),'conch':(746592,1.14,-3.3,130),'coo':(325901,4,-2.7,225),
 'flutter':(701283,2.5,-1.19,150),'myna':(823128,1.25,-2.6,620),'crow':(813115,0,-.6,235),
 'rooster':(435508,.15,-1.93,250),'screech':(187587,2.36,-.7,450),'moo':(513565,3.53,-2.2,78),
 'bark0':(277058,0,-.38,105),'bark1':(418108,0,-1.7,105),'bark2':(160093,0,-.29,105),
 'shutter':(350641,0,-2.5,98),'tea':(467044,.97,-.54,280),'hammer':(853866,0,-.64,145),
 'fry':(428863,2,-3,195),'cooker':(383368,2.42,-2.8,228),'sweep':(588634,2,-3,215),
 'school':(538159,2,-4,220),'flag':(612838,3,-2.2,145),'static':(767828,.35,-.32,260),
 'thunder':(194364,13.48,-6,35),'distant':(476738,.44,-6.5,34),
 'shift':(629324,.24,-.58,75),'startCar':(401558,.18,-2,48),'startTruck':(195451,.06,-2.3,46),
 'bell':(124501,0,-1.9,500),'skid':(71738,6,-1.26,345),'brakes':(769568,3.7,-1.55,207),
 'horn':(571348,0,-.87,170),'scoot':(174841,.96,-.7,170),'tune':(504565,.38,-2.44,122),
 'traffic':(198837,0,-.78,125),'toot':(828939,.71,-.89,155),'motorWhir':(174858,5.6,3.3,105),
 'workshop':(731244,22,16,90),'fields':(690626,16,18,300),'bhajan':(731243,40,17,110),
 'classic':(195655,3,3.4,34),'classicRev':(195655,21.4,2.6,40),'startBike':(574322,10.9,-2.2,50),
 'doorOpen':(260078,.05,-.8,90),'doorClose':(774185,0,-1.1,55),'gravel':(637161,0,-1.1,150),
 'airBrake':(361546,.05,-1.25,150),'goat':(266616,.05,-1.3,200),'sewing':(699199,0,-2.6,150),
 'bowl':(271370,0,-4,90),'crackers':(121557,.2,-3.8,55),'cheer':(397434,0,-5,120),
 'peep0':(501820,47.33,-.62,900),'peep1':(501820,48.74,-1.15,900),'peep2':(501820,15.38,-1.2,900),
 'slap':(643122,4.89,-.45,110),'heliDoor':(643122,6.09,-.75,50),'passengerIn':(643122,1.87,-.7,60),'passengerOut':(643122,3,-.6,60),
 'mount':(574322,8.5,-.6,90),'dismount':(574322,4.1,-.6,90),'weld':(396511,1,-2.4,400),
 'dogs':(731210,46.2,-4.6,260),'hillbird':(818473,16,-.75,1500),'hillbird2':(818473,24.1,-1.05,1500),
 'longHorn':(192680,58.9,-3.8,55),'camera':(270435,0,-.16,200),
 'spout':(863058,20,9,200),
 'stopWhistle':(846254,2.78,-1.3,1200),'goWhistle':(846254,.42,-.4,1200)
}
# Beds are one continuous take, with slow swings of level evened out (0 none, 1 all) so that no
# passing motorcycle gives the loop away. Engines are cut to a whole number of strokes.
level={k:.55 for k in 'square market lane workshop voices junction court airport garden fields night frogs river chant puja bhajan wind streetRain roof'.split()}
calmed='square market lane workshop voices junction court airport garden fields night frogs streetRain roof river wind'.split()
engines='motorcycle bikeRev classic classicRev vespa vespaRev sedan petrolRev diesel busRev rotor fly'.split()
soft='drip fry canopy chain wind square market lane workshop voices junction court airport bhajan fields night frogs'.split()
# Bed bit rates; everything else 48 kbit/s.
rates={k:40 for k in level}
rates.update({k:32 for k in 'spout wind river streetRain roof canopy drip night frogs airport garden fields court workshop bhajan cabin distant thunder cheer crackers airliner fry cooker sweep'.split()})
rates.update(fry=48,drip=40)
rates.update({k:40 for k in 'temple school bowl conch flag'.split()})
# Small tunes for the interface, played on recorded drums and bells: [(source, start, seconds, at, speed, gain)].
low=(536872,0,1.2);tak=(23340,0,.37);ring=(547703,0,2.2);bowl=(271370,0,3.2)
kits={
 'missionStart':[(*low,0,1,1),(*tak,.19,1.1,.45),(*tak,.31,1.25,.5),(*low,.45,1.12,1),(*bowl,.46,1.2,.32)],
 'done':[(*low,0,1,.9),(*tak,.15,1.1,.45),(*low,.3,1.25,.9),(*ring,.46,1,.3),(*bowl,.46,1.5,.4)],
 'pickup':[(*tak,0,1.1,.6),(*ring,.07,1.35,.3)],
 'missionFail':[(*low,0,.85,1),(*low,.34,.7,.9),(*bowl,.36,.6,.35)],
 'stamp':[(*bowl,0,1,.6),(*ring,.13,1.12,.28),(*low,0,1,.35)],
 'cash':[(581844,.1,.95,0,1,1)],
 'tap':[(*tak,0,1.9,.6)],
 'mapOpen':[(447931,0,1.4,0,1,1)],'mapClose':[(447931,0,1.4,0,1.45,1)]
}
rate=24000
credits=Path('assets/CREDITS.md').read_text()
def curl(*args):
    return sp.check_output(['curl','-fsSL','-A','Mozilla/5.0','--retry','3',*args])
def fetch(i):
    f=source/f'{i}.mp3'
    if f.exists():return
    page=re.search(r'https://freesound.org/people/[^/]+/sounds/'+str(i)+'/',credits)[0]
    html=curl(page).decode()
    assert re.search(r'href="https?://creativecommons.org/(licenses/by|publicdomain/zero)/[.0-9]+/"',html)
    preview=re.search('data-static-file-url="([^"]+hq.mp3)',html)[1]
    f.write_bytes(curl('--range','0-1900000',preview))
def take(i,start,seconds,hp):
    raw=sp.check_output(['ffmpeg','-v','error','-i',str(source/f'{i}.mp3'),'-ss',str(start),'-t',str(seconds),
        '-af',f'highpass=f={hp},highpass=f={hp}','-ac','1','-ar',str(rate),'-f','f32le','-'],stderr=sp.DEVNULL)
    return np.frombuffer(raw,np.float32).copy()
def calm(x,over):
    # Takes standing-out horns, whistles and calls down to a little above the usual level of
    # their pitch, so that a loop has nothing one recognises when it comes round again.
    n=1024;h=256;w=np.hanning(n);y=np.pad(x,n);k=(len(y)-n)//h
    f=np.fft.rfft(np.stack([y[i*h:i*h+n]*w for i in range(k)]))
    a=np.abs(f);mid=np.median(a,0);mid=np.maximum(mid,.25*np.convolve(mid,np.ones(15)/15,'same'))
    top=over*mid;f*=np.where(a>top,(top/np.maximum(a,1e-9))**.85,1)
    out=np.zeros_like(y)
    for i,g in enumerate(np.fft.irfft(f)):out[i*h:i*h+n]+=g*w
    return out[n:n+len(x)]/1.5
def smooth(x,seconds):
    n=round(rate*seconds);c=np.concatenate([[0],np.cumsum(np.concatenate([x[-n:],x,x[:n]]))])
    return (c[2*n:]-c[:-2*n])[:len(x)]/(2*n)
def cut(key):
    if key in kits:
        parts=[(take(i,a,s,60),at,v,g) for i,a,s,at,v,g in kits[key]]
        x=np.zeros(round(rate*max(at+len(p)/rate/v for p,at,v,g in parts))+8)
        for p,at,v,g in parts:
            t=np.arange(0,len(p)-1,v);p=np.interp(t,np.arange(len(p)),p)/max(abs(p))
            m=min(len(p)//3,2400);p[-m:]*=np.linspace(1,0,m)**2;p[:24]*=np.linspace(0,1,24)
            b=round(at*rate);x[b:b+len(p)]+=g*p
        dur=-len(x)/rate
    else:
        i,start,dur,hp=cuts[key];n=round(rate*abs(dur))
        x=take(i,start,abs(dur)+(.9 if key in engines else 0),hp)
        assert len(x)>=n-4,(key,len(x),n)
    if dur>0 and key in calmed:x=calm(x,2 if key in ('fields','night','garden') else 3)
    if dur>0 and key in level:
        e=np.sqrt(smooth(x*x,.6));x=x*(np.median(e)/np.maximum(e,.02*np.median(e)))**level[key]
    if dur>0 and key in engines:
        # The end that looks most like the beginning, stroke for stroke.
        w=round(.12*rate);best=(-9,0,n)
        for s in range(0,round(.45*rate),600):
            head=x[s:s+w]-x[s:s+w].mean();size=np.linalg.norm(head)
            lo=s+n-round(.35*rate);hay=x[lo:min(len(x),s+n+round(.4*rate))]
            c=np.correlate(hay,head,'valid')/(size*np.sqrt(np.convolve(hay*hay,np.ones(w),'valid'))+1e-9)
            j=int(np.argmax(c))
            if c[j]>best[0]:best=(float(c[j]),s,lo+j)
        _,s,n=best;t=np.linspace(0,1,w);x=np.concatenate([x[n:n+w]*(1-t)+x[s:s+w]*t,x[s+w:n]])
        print(key,'strokes match',round(best[0],2))
    elif dur>0:
        x=x[:n];m=min(n//5,2*rate if n>12*rate else rate)
        t=np.linspace(0,np.pi/2,m)
        x[-m:]=x[-m:]*np.cos(t)+x[:m]*np.sin(t)
        x=x[m:]
    elif key not in kits:
        x=x[:n];m=min(n//7,3600)
        x[:72]*=np.linspace(0,1,72)
        x[-m:]*=np.linspace(1,0,m)
    if key in soft:
        x=np.tanh(x/(np.std(x)*3))
    target=.175 if dur>0 else .21
    x=x*min((.5 if key in ('drip','fry','chain') else .69)/max(abs(x)),target/np.sqrt(np.mean(x*x)))
    # Guard both sides of loops against encoder padding. Sync mark permits
    # accurate extraction even if a decoder skips the MP3 gapless metadata.
    guard=1200
    y=np.pad(x,guard,mode='wrap' if dur>0 else 'constant')
    y=np.pad(y,(2400,0));y[1200]=1
    mp3=sp.check_output(['ffmpeg','-v','error','-f','f32le','-ar',str(rate),'-ac','1','-i','-',
        '-b:a',f'{rates.get(key,48)}k','-f','mp3','-'],input=y.astype('f').tobytes())
    (out/key).write_bytes(struct.pack('<i',len(x)*(1 if dur>0 else -1))+mp3)
    return key,round(len(x)/rate,2),round(float(np.sqrt(np.mean(x*x))),3),len(mp3)
def write_credits():
    # One line for each source, from the page data kept beside the download.
    import json
    from urllib.parse import unquote
    of={}
    for k,v in cuts.items():of.setdefault(v[0],[]).append(k)
    for k,parts in kits.items():
        for q in parts:
            if k not in of.setdefault(q[0],[]):of[q[0]].append(k)
    names={'publicdomain/zero/1.0':'CC0 1.0','licenses/by/4.0':'CC BY 4.0','licenses/by/3.0':'CC BY 3.0'}
    lines=[]
    for i in sorted(of,key=str):
        title,user,url,licence=json.loads((source/f'{i}.json').read_text())[:4]
        title=title.removesuffix(' by '+unquote(user)).replace('[','(').replace(']',')')
        path=licence.split('creativecommons.org/')[1].strip('/')
        lines.append(f'- [{title}]({url}) by {unquote(user)}, [{names[path]}](https://creativecommons.org/{path}/) — {", ".join(of[i])}')
    head='## Field recordings for the city'
    whole=Path('assets/CREDITS.md').read_text();a=whole.index(head);b=whole.index('\n## ',a+5)
    text=head+'\n\nFreesound previews, excerpted, filtered, mixed and looped; short tunes are put together from single drum and bell strokes. Locations describe the sources, not necessarily the places where they play.\n\n'+'\n'.join(lines)+'\n'
    Path('assets/CREDITS.md').write_text(whole[:a]+text+whole[b:])
if __name__=='__main__':
    import sys
    from concurrent.futures import ThreadPoolExecutor
    used={v[0] for v in cuts.values()}|{p[0] for k in kits.values() for p in k}
    for i in sorted(used):fetch(i)
    wanted=sys.argv[1:] or [*cuts,*kits]
    with ThreadPoolExecutor(4) as pool:
        for r in pool.map(cut,wanted):print(*r)
    for f in out.iterdir():
        if f.name not in cuts and f.name not in kits and f.name.isalnum():f.unlink();print('no longer used',f.name)
    write_credits()
    print('Total',sum(f.stat().st_size for f in out.iterdir()))
