// What a player's eyes and hands would do in the real page: runs in the page, in manual frames.
// job-live.mjs plays jobs with it, map-live.mjs follows a route from the map (`window.goal`).
export const player=()=>{
    document.getElementById('loading')?.remove();__probe.manualFrames(true)
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),g=__probe,$=id=>document.getElementById(id)
    const heard=[];let clock=0
    for(const id of ['speech','toast'])new MutationObserver(()=>{const e=$(id);if(!e.hidden&&e.innerText.trim())heard.push(id+': '+e.innerText.replace(/\s+/g,' ').trim())}).observe($(id),{childList:true,subtree:true,characterData:true,attributes:true})
    let back=0,still=0,bumps=0,side=1,passing=0
    window.player={
      // What stands round a player who does not get on.
      report(){
        const s=g.pose(),h=s.ride?s.heading:s.yaw,u=Math.sin(h),w=-Math.cos(h),rel=(x,z)=>[((x-s.pos[0])*u+(z-s.pos[1])*w).toFixed(1),(-(x-s.pos[0])*w+(z-s.pos[1])*u).toFixed(1)].join('/')
        const near=(x,z,r)=>Math.hypot(x-s.pos[0],z-s.pos[1])<r
        return 'at '+s.pos.map(Math.round)+' heading '+h.toFixed(2)+' · ahead/right: '+[...g.traffic().filter(c=>near(c.x,c.z,60)).map(c=>c.kind+(c.parked?' parked':'')+' '+rel(c.x,c.z)+' v'+(c.speed??0).toFixed(1)+(c.fx*u+c.fz*w<0?' oncoming':'')+(c.speed<.3&&!c.parked?' waits '+(c.wait??0).toFixed(0)+' route '+Math.round(c.i)+'/'+c.path?.length+(c.asks!=null?' asked '+c.asks:'')+(c.retreat!=null?' backing':'')+(c.held?' held':'')+' ['+g.around(c.x+c.fx*(c.l+1.5),c.z+c.fz*(c.l+1.5)).filter(o=>Math.hypot(o[0]-c.x-c.fx*(c.l+1.5),o[1]-c.z-c.fz*(c.l+1.5))<2.2).map(o=>(o.person?'person ':'thing ')+(o.kind??'')+rel(o[0],o[1])).join(', ')+']'+(c.behind?' behind you':'')+' for '+(c.touch?.kind??(c.touch?.parked?'thing '+rel(c.touch.x,c.touch.z):c.touch)):'')),...g.people().filter(p=>near(...p.at,9)).map(p=>'person '+p.kind+' '+rel(...p.at)+(p.still?' still':'')+(p.job?' '+p.job:'')+' v'+(p.speed??0).toFixed(1)+' held'+p.held+(p.shove?' shove'+p.shove:''))].join(' · ')
      },reset(){back=still=bumps=passing=0;clock=0;heard.length=0},get stalls(){return bumps},
      // What a player's eyes and thumbs would do.
      look(){
        const s=g.pose(),j=g.jobs.state()??(window.goal&&{target:window.goal,radius:8,step:1,stepCount:1,instruction:'Follow the arrows'}),trip=g.trip();if(!j)return {keys:[]}
        const dx=j.target[0]-s.pos[0],dz=j.target[1]-s.pos[1],d=Math.hypot(dx,dz)
        if(trip){
          if(trip.kind!=='doonga')return {keys:[],d}
          // Ends on land: that jetty's water. Otherwise the mark.
          const docks=[[[-1308.7,184.9],[-1301,184]],[[-1426,235],[-1432,235]]],dock=j.gate?null:docks.find(k=>Math.hypot(k[1][0]-j.target[0],k[1][1]-j.target[1])<16)
          const north=[[-1308.7,184.9],[-1342,185.3]],out=-1308.7-s.pos[0],to=dock?(dock===docks[0]&&out>7&&Math.abs(s.pos[1]-184.9)>2+out*.2?north[1]:dock[0]):j.target,e=Math.hypot(to[0]-s.pos[0],to[1]-s.pos[1]),off=wrap(Math.atan2(to[0]-s.pos[0],s.pos[1]-to[1])-trip.heading),v=trip.v
          if(dock&&e<5.2)return {keys:v>.6?[' ']:[],tap:v<.6?'e':null,steer:0,push:v>.6?-1:0,d:e}
          return {keys:[Math.abs(off)<1?'w':'',off<-.09?'a':off>.09?'d':''],steer:off*2,push:Math.abs(off)<1?1:0,d:e}
        }
        // The button at the jetty or the launch.
        const board=!$('excursions')?.hidden&&/Row|Tandem|zip/.test($('excursions').innerText)
        if(j.board&&board&&d<34&&!s.ride)return {keys:[],tap:'e',d}
        if(s.ride&&/Get off|Leave the/.test(j.instruction)&&d<40||s.ride&&j.afoot&&d<45)return s.ride.v>.5?{keys:['s'],push:-1,d}:{keys:[],tap:'e',d}
        if(!s.ride&&j.vehicle&&/Get back/.test(j.instruction))return {keys:[],tap:'e',d}
        if(j.photo&&d<j.radius*.8){
          const a=wrap(j.heading-s.heading)
          if(Math.abs(a)<.33)return {keys:[],d}
          const k=Math.round(wrap(j.heading-s.yaw)/(Math.PI/4))
          return {keys:({0:['w'],1:['w','d'],2:['d'],3:['s','d'],4:['s'],'-4':['s'],'-3':['s','a'],'-2':['a'],'-1':['w','a']})[k],steer:Math.sin(k*Math.PI/4),push:Math.cos(k*Math.PI/4),brief:true,d}
        }
        // Too far to walk, and something to ride at hand.
        if(!s.ride&&j.any&&!j.afoot&&d>350&&!s.look&&!$('ride')?.hidden&&/Ride|Take/.test($('ride').innerText))return {keys:[],tap:'e',d}
        if(s.ride&&(j.photo||/Walk|temple/.test(j.instruction))&&d<14)return s.ride.v>.5?{keys:['s'],push:-1,d}:{keys:[],tap:'e',d}
        const v=s.ride?.v??s.speed
        let aim=g.ahead(s.ride?4+Math.abs(v)*.6:3)?.at??j.target
        // On foot, after bumping into something: by eye for a while.
        if(d<(s.ride?12:7)||!s.ride&&(d<30||bumps%2)&&clock<passing)aim=j.target
        else if(s.ride){
          // Everybody keeps left.
          const l=g.lane(aim),on=g.ahead(8+Math.abs(v)*.6)?.at,n=on&&Math.hypot(on[0]-aim[0],on[1]-aim[1]),side=clock<passing?-(l?.w??5)*.24:l&&!l.way&&l.w>=5?l.w*.23:0
          if(n>1.5&&side)aim=[aim[0]+(on[1]-aim[1])/n*side,aim[1]-(on[0]-aim[0])/n*side]
        }
        window.aimed=aim.map(Math.round).join()+' off '+wrap(Math.atan2(aim[0]-s.pos[0],s.pos[1]-aim[1])-(s.ride?s.heading:s.yaw??s.heading)).toFixed(1)+' yaw '+(s.yaw??0).toFixed(1)+' head '+s.heading.toFixed(1)
        const off=wrap(Math.atan2(aim[0]-s.pos[0],s.pos[1]-aim[1])-(s.ride?s.heading:s.yaw??s.heading)),far=g.ahead(8+Math.abs(v)*1.6)?.at??j.target
        const bend=Math.abs(wrap(Math.atan2(far[0]-s.pos[0],s.pos[1]-far[1])-s.heading))
        const wide=s.ride&&bend<.12
        let want=!s.ride?(d>22?7:d<Math.max(1.2,j.radius*.45)?0:4):Math.max(3,Math.min(wide?15:11.5,12.5-9*bend+(wide?4:0)))
        const slow=j.slow!=null||/Brake|slow|Stop|Pull|Load|Drop|Collect|Fetch|Carry|door|café|Bus Park/i.test(j.instruction)||j.step===j.stepCount
        if(slow)want=Math.min(want,d<j.radius*.75?0:1.2+Math.sqrt(4*Math.max(0,d-j.radius*.6)))
        if(s.ride){
          const h=s.heading,u=Math.sin(h),w=-Math.cos(h),near=(x,z,r,least=0)=>{const f=(x-s.pos[0])*u+(z-s.pos[1])*w,o=Math.abs((x-s.pos[0])*w-(z-s.pos[1])*u);if(f>0&&f<4+v*1.1&&o<r)want=Math.min(want,Math.max(least,(f-3.2)*.9))}
          for(const p of g.people())near(...p.at,.6,2.2)
          for(const c of g.cars())near(c.x,c.z,c.w/2+.55)
        }
        if(back>0){back--;return {keys:s.ride?['s',clock<passing?'a':off>0?'a':'d']:[side>0?'d':'a','w'],steer:s.ride?-off:side,push:s.ride?-1:.5,d}}
        still=v<.4&&want>1?still+1:0
        if(still>1.6*60/window.TICKS){bumps++;still=0;side=-side;if(bumps%3||!s.ride)passing=clock+7;back=Math.round((.9+bumps%3*.5)*60/window.TICKS);(this.stops??=[]).push(s.pos.map(Math.round).join(','))}
        if(want>=.6&&v>1)window.held=0
        if(want<.6&&!(slow&&d<j.radius*1.3+4)){window.held=(window.held??0)+1;if(held>3*60/window.TICKS){want=2.5;passing=clock+6;if(held===Math.ceil(3*60/window.TICKS))back=Math.round(1.1*60/window.TICKS)}if(held>8*60/window.TICKS)window.held=0}
        // On foot one looks round first: the eight ways the keys know.
        if(!s.ride&&want>0&&Math.abs(off)>1.2){const k=Math.round(off/(Math.PI/4));return {keys:({1:['w','d'],2:['d'],3:['s','d'],4:['s'],'-4':['s'],'-3':['s','a'],'-2':['a'],'-1':['w','a']})[k],steer:Math.sin(k*Math.PI/4),push:Math.cos(k*Math.PI/4),d}}
        return {keys:[s.ride?(v<want-.2?'w':''):want>0?'w':'',s.ride&&(v>want+1.2||want<=0&&v>.2)?'s':'',off<-.07?'a':off>.07?'d':'',!s.ride&&want>5?'Shift':''],
          steer:off*2.2,push:v<want-.3||!s.ride&&want>0?(want>5&&!s.ride?1.6:1):s.ride&&v>want+.8?-1:0,d}
      },
      go(n){
        if(n){__probe.combatStep(n);clock+=n/60}
        const at=g.pose().pos;if(!this.spot||Math.hypot(at[0]-this.spot[0],at[1]-this.spot[1])>2.5){this.spot=[...at];this.since=clock}
        const j=g.jobs.state(),t=id=>{const e=$(id);return e&&!e.hidden&&e.offsetParent!==null?e.innerText.replace(/\s+/g,' ').trim():''}
        return {t:clock,look:this.look(),news:heard.splice(0),step:j?.step,of:j?.stepCount,on:!!j,task:t('taskHUD'),text:j?.instruction,trip:t('excursions'),offer:t('jobOffer'),finish:t('jobFinish'),dist:j&&Math.round(Math.hypot(j.target[0]-g.pose().pos[0],j.target[1]-g.pose().pos[1])),down:!!g.combat()?.down,ride:g.pose().ride?.kind??g.trip()?.kind??'',jams:bumps,stood:clock-this.since}
      }}
}
