// The page side of the long story (src/pokhara/saga/book.js, scene.js, props.js) on a stand-in page: it
// installs, lists every chapter, plays a scene, loads the planks, asks, gives everything back. No browser.
//   sh scripts/pokhara/run scripts/pokhara/saga-book-check.mjs
import assert from 'node:assert/strict'
import * as T from 'three'
import {data,index,places} from './real.mjs'
import {openingJobs} from '../../src/missions.js'
import {neighbourhood} from '../../src/jobs-story.js'
import {saga,sagaBook,current} from '../../src/pokhara/saga/index.js'
const byId={},heard={}
class Node{
  constructor(tag=''){this.tagName=tag;this.children=[];this.parent=null;this.words='';this.attributes={};this.hidden=false
    this.style={setProperty(k,v){this[k]=v}};const on=new Set();this.classList={add:c=>on.add(c),remove:c=>on.delete(c),contains:c=>on.has(c)}}
  set id(v){this.name=v;byId[v]=this}get id(){return this.name}
  set textContent(v){this.children=[];this.words=String(v)}get textContent(){return this.words+this.children.map(c=>c.textContent).join('')}
  set innerHTML(v){this.children=[...v.matchAll(/<(b|p|nav)[ >]/g)].map(m=>new Node(m[1]))}
  append(...list){for(const c of list){const n=c instanceof Node?c:Object.assign(new Node('#text'),{words:String(c)});n.parent=this;this.children.push(n)}}
  replaceChildren(...list){this.words='';this.children=[];this.append(...list)}
  before(n){n.parent=this.parent}after(n){n.parent=this.parent}
  setAttribute(k,v){this.attributes[k]=v}focus(){}contains(n){return n===this||this.children.some(c=>c.contains(n))}
  showModal(){this.open=true}close(){this.open=false}click(){this.onclick?.({stopPropagation(){}})}
  all(tag){return this.children.flatMap(c=>[...(c.tagName===tag?[c]:[]),...c.all(tag)])}
  querySelector(q){return q==='.now'?this.all('button').find(b=>b.className==='now'):this.all(q)[0]}
}
const stage=new Node('div');stage.id='stage'
for(const id of ['guide','jobsOpen','taskInstruction']){const n=new Node('div');n.id=id;n.parent=stage}
globalThis.document={head:new Node('head'),body:new Node('body'),createElement:t=>new Node(t),getElementById:id=>byId[id]??null,querySelector:()=>null}
globalThis.addEventListener=(type,f)=>(heard[type]??=[]).push(f)
let now=0;performance.now=()=>now
const press=code=>{now+=400;for(const f of heard.keydown)f({code,target:stage,preventDefault(){},stopImmediatePropagation(){}})}
const kit={rack:new T.Group()},me={pos:[0,0],heading:0,y:0,speed:0,ride:null},walked=[]
const world={courier:kit,scene:new T.Scene(),sky:{hour:9,mode:'cycle',cloud:.2,rain:0,fog:0,mist:0},fly(){},recenter(){},
  gear:{Mesh:T.Mesh,Sphere:T.SphereGeometry,Plane:T.PlaneGeometry,material:o=>new T.MeshStandardMaterial(o),Vector:T.Vector3},
  clock(){return {...this.sky}},setTime(hour,mode){Object.assign(this.sky,{hour,mode})},setWeather(w){Object.assign(this.sky,w)}}
const session={state:()=>me,leavable:()=>true,stop(){},dismount:()=>null,visit(p,h){me.pos=p.slice(0,2);me.heading=h},step(dt,dir,input){walked.push(dir);return 'stepped'}}
const kept={},missions=openingJobs({data,index,places,save:{get:()=>kept,set(){}}})
missions.extend(saga(neighbourhood))
let restored=0,told=0
const plain=()=>({update(){},restore(){restored++},receipt(){told++},show(){}})
const book=sagaBook(plain)({missions,session,index,world,notify(){},begin:id=>missions.start(id),way:{mark(){}},park(){},release(){}})
const player=()=>({pos:me.pos,y:0,speed:0,heading:me.heading,vehicle:null,airborne:false,crash:0})
const run=n=>{for(let i=0;i<n;i++){now+=50;missions.update(.05,player());book.update(.05,{...me,moving:false,travel:0,auto:false})}}
assert.ok(byId.sagaOpen,'the button is in the menu')
byId.sagaOpen.click()
assert.ok(byId.sagaBook.open);assert.equal(byId.sagaBook.all('li').length,13,'ten chapters and three days')
byId.sagaBook.querySelector('.now').click()
assert.equal(missions.state()?.id,'saga-boat');assert.equal(byId.sagaBook.open,false)
run(6);const s=missions.state()
assert.ok(!byId.sagaScene.hidden&&s.time<.01,'the scene holds the clock')
session.step(.05,[1,0,4],{});assert.equal(walked.at(-1),null,'nobody walks off during a scene')
press('Space');assert.ok(!byId.sagaScene.hidden,'one key, one page');press('KeyX');assert.ok(byId.sagaScene.hidden,'X leaves it')
session.step(.05,[1,0,4],{});assert.deepEqual(walked.at(-1),[1,0,4])
const until=(done,why)=>{for(let i=0;i<9&&!done();i++){me.pos=s.target.slice(0,2);if(s.heading!=null)me.heading=s.heading;run(30)}assert.ok(done(),why)}
until(()=>s.load==='planks'&&kit.rack.children.length===1,'the planks are on the back')
until(()=>!byId.sagaScene.hidden,'the name is asked')
const time=s.time;run(20);assert.ok(Math.abs(s.time-time)<.01,'a question holds the clock')
press('Digit2');assert.equal(kept.saga?.answers.name??current().story.answers.name,'machhi');assert.ok(byId.sagaScene.hidden)
missions.quit();run(3)
assert.equal(kit.rack.children.length,0,'nothing stays on the back');assert.ok(restored>0&&!current().state)
// Every chapter and every day starts, runs and ends with the sky it found.
for(const m of missions.list().filter(m=>m.saga)){
  Object.assign(world.sky,{hour:13,mode:'paused',cloud:.2,rain:0});m.unlocked=true;me.pos=m.at.slice(0,2)
  assert.ok(missions.start(m.id),m.id);run(6);if(!byId.sagaScene.hidden)press('KeyX');run(12)
  missions.quit();run(3)
  assert.equal(world.sky.cloud,.2,m.id+' gives the sky back');assert.ok(byId.sagaScene.hidden&&!current().state,m.id)
}
console.log('Long story, page side: button, 13 rows, scene, planks, question and '+missions.list().filter(m=>m.saga).length+' starts passed')
