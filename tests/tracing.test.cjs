const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PerimeterTrace}=require('../tracing.js');
const {CircleTrace}=require('../tracing.js');
const {homography}=require('../perspective.js');
const c=[{x:0,y:0},{x:200,y:0},{x:200,y:100},{x:0,y:100}];
function travel(t,a,b){for(let i=1;i<=50;i++)t.move({x:a.x+(b.x-a.x)*i/50,y:a.y+(b.y-a.y)*i/50},8);}
test('can start at the midpoint of any edge and draw in either direction',()=>{
  for(let edge=0;edge<4;edge++)for(const direction of [-1,1]){
    const t=new PerimeterTrace(c),a=c[edge],b=c[(edge+1)%4],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    assert.ok(t.begin(mid,8));let last=mid,index=direction===1?(edge+1)%4:edge;
    for(let i=0;i<4;i++){travel(t,last,c[index]);last=c[index];index=(index+direction+4)%4;}
    travel(t,last,mid);assert.ok(t.complete,`edge=${edge},direction=${direction}`);
  }
});
test('lift preserves partial and full edges; resume anywhere on perimeter',()=>{
  const t=new PerimeterTrace(c);t.begin(c[0],8);travel(t,c[0],c[1]);travel(t,c[1],{x:200,y:50});
  const before=t.fraction;t.lift();assert.equal(t.edge,1);assert.equal(t.fraction,before);
  assert.ok(t.begin(c[3],8));travel(t,c[3],c[2]);travel(t,c[2],{x:200,y:50});t.lift();
  t.begin(c[0],8);travel(t,c[0],c[3]);assert.ok(t.complete);
});
test('edges can be drawn in arbitrary order with independent strokes',()=>{
  const t=new PerimeterTrace(c);for(const i of [2,0,3,1]){t.begin(c[(i+1)%4],8);travel(t,c[(i+1)%4],c[i]);t.lift();}assert.ok(t.complete);
});
test('diagonal shortcuts and interior scribbles do not complete an edge',()=>{
  const t=new PerimeterTrace(c);assert.equal(t.begin({x:100,y:50},8),false);t.begin(c[0],8);t.move(c[2],8);assert.equal(t.fraction,0);assert.equal(t.edge,0);
});
test('reversing direction adds ink without counting the same edge twice',()=>{
  const t=new PerimeterTrace(c);t.begin(c[0],8);travel(t,c[0],c[1]);const before=t.fraction;travel(t,c[1],c[0]);assert.equal(t.edge,1);assert.equal(t.fraction,before);
});
test('fast legitimate straight strokes are accepted without freezing',()=>{
  const t=new PerimeterTrace(c);t.begin(c[0],8);for(let i=1;i<=4;i++)t.move(c[i%4],8);assert.ok(t.complete);
});
test('perspective maps all real book corners onto a true rectangle',()=>{
  const source=[{x:377,y:153},{x:1595,y:187},{x:1561,y:970},{x:358,y:932}];
  const target=[{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}];
  const h=homography(source,target);
  source.forEach((p,i)=>{const divisor=h[6]*p.x+h[7]*p.y+1;const x=(h[0]*p.x+h[1]*p.y+h[2])/divisor,y=(h[3]*p.x+h[4]*p.y+h[5])/divisor;assert.ok(Math.abs(x-target[i].x)<1e-6);assert.ok(Math.abs(y-target[i].y)<1e-6);});
});
test('triangle completes in both directions with exactly three sides',()=>{
  const vertices=[{x:100,y:0},{x:200,y:150},{x:0,y:150}];
  for(const dir of [-1,1]){const t=new PerimeterTrace(vertices);t.begin(vertices[0],8);for(let i=0;i<3;i++)travel(t,vertices[(i*dir+6)%3],vertices[((i+1)*dir+6)%3]);assert.ok(t.complete);assert.equal(t.edge,3);}
});
test('circle starts anywhere, completes clockwise or counterclockwise, and has no corner requirement',()=>{
  for(const start of [0,.7,4.2])for(const direction of [-1,1]){
    const t=new CircleTrace({x:500,y:500},200),point=a=>({x:500+200*Math.cos(a),y:500+200*Math.sin(a)});
    t.begin(point(start),15);for(let i=1;i<=300;i++)t.move(point(start+direction*i/300*Math.PI*2),15);
    assert.ok(t.complete);assert.equal(t.fraction,1);
  }
});
test('circle keeps drawn arcs after lifting and rejects shortcuts through the center',()=>{
  const t=new CircleTrace({x:500,y:500},200),point=a=>({x:500+200*Math.cos(a),y:500+200*Math.sin(a)});
  t.begin(point(0),15);for(let i=1;i<=80;i++)t.move(point(i/320*Math.PI*2),15);
  const before=t.fraction;t.lift();assert.equal(t.fraction,before);
  t.begin(point(Math.PI/2),15);t.move(point(Math.PI*1.5),15);assert.equal(t.fraction,before);t.lift();
  t.begin(point(Math.PI/2),15);for(let i=1;i<=240;i++)t.move(point(Math.PI/2+i/320*Math.PI*2),15);assert.ok(t.complete);
});
test('every shape has valid ordered checkpoint times and existing audio recordings',()=>{
  const fs=require('node:fs'),path=require('node:path'),activities=require('../activities.js');
  let previous=0;
  for(const a of activities){assert.ok(a.stop>previous&&a.resume>a.stop);previous=a.stop;assert.equal(a.source.length,4);assert.equal(a.target.length,4);for(const audio of [a.instructionAudio,a.factsAudio,...a.feedback.map(f=>f.audio)].filter(Boolean))assert.ok(fs.statSync(path.join(__dirname,'../assets/audio',audio+'.mp3')).size>1000);}
});
