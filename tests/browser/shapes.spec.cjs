const {test,expect}=require('@playwright/test');
const activities=require('../../activities.js');
test.setTimeout(60000);
async function point(page,p){const r=await page.locator('#drawing').boundingBox();return{x:r.x+p.x*r.width/1920,y:r.y+p.y*r.height/1080};}
async function draw(page,a,direction=1){
  const points=a.type==='circle'?Array.from({length:161},(_,i)=>({x:a.center.x+a.radius*Math.cos(.6+direction*i/160*Math.PI*2),y:a.center.y+a.radius*Math.sin(.6+direction*i/160*Math.PI*2)})):[...Array.from({length:a.points.length},(_,i)=>a.points[(direction*i+a.points.length*2)%a.points.length]),a.points[0]];
  const start=await point(page,points[0]);await page.mouse.move(start.x,start.y);await page.mouse.down();
  for(const p of points.slice(1)){const q=await point(page,p);await page.mouse.move(q.x,q.y,{steps:a.type==='circle'?1:30});}
  await page.mouse.up();
}
async function ready(page){await page.goto('/');await page.mouse.move(20,100);await page.locator('#sound').click();await page.locator('#start').click();await expect.poll(()=>page.locator('#video').evaluate(v=>v.readyState)).toBeGreaterThanOrEqual(2);}
async function arrive(page,a){await page.locator('#video').evaluate((v,time)=>{v.currentTime=time;},a.stop-.15);await expect(page.locator('#stage')).toHaveAttribute('data-mode','tracing');await expect(page.locator('#stage')).toHaveAttribute('data-shape',a.id);expect(await page.locator('#video').evaluate(v=>v.paused)).toBe(true);}
test('full journey pauses at all four shapes, shows their own facts, and unlocks only visited markers',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await ready(page);
  await expect(page.locator('.activity-marker')).toHaveCount(4);
  for(let i=0;i<activities.length;i++){
    const a=activities[i];await arrive(page,a);
    for(let j=0;j<activities.length;j++)expect(await page.locator(`.activity-marker[data-activity="${j}"]`).isDisabled()).toBe(j>i);
    await page.screenshot({path:`test-results/${a.id}-tracing.png`,animations:'disabled'});
    await draw(page,a,i%2?-1:1);await expect(page.locator('#drawing')).toHaveAttribute('data-complete','true');
    await expect(page.locator('#discovery')).toBeVisible();await expect(page.locator('#discovery-title')).toHaveText(a.title);
    await expect(page.locator('.fact-list li')).toHaveCount(a.facts.length);
    await page.screenshot({path:`test-results/${a.id}-complete.png`,animations:'disabled'});
    if(i>0){
      await page.mouse.move(20,100);await page.locator('#sound').click();await page.locator('#facts-audio').click();
      await expect(page.locator('#narrator')).toHaveAttribute('src',new RegExp(a.factsAudio+'\\.mp3$'));
      await expect.poll(()=>page.locator('#narrator').evaluate(a=>!a.paused&&a.currentTime>0)).toBe(true);
      await page.mouse.move(20,100);await page.locator('#sound').click();
    }
    await page.locator('#continue').click();
    if (a.id === 'daire') {
      await expect.poll(()=>page.locator('#video').evaluate(v=>v.currentTime)).toBeGreaterThanOrEqual(55.033333);
      await expect(page.locator('.timeline-chapters span.active')).toHaveText('5 · Eve dönüş');
    }
  }
  await expect.poll(()=>page.locator('#video').evaluate(v=>v.ended),{timeout:20000}).toBe(true);expect(errors).toEqual([]);
  await expect(page.locator('#journey-complete')).toBeVisible({timeout:20000});
  await expect(page.locator('#journey-title')).toHaveText('Tebrikler! Etkinliğimizi tamamladın.');
  await page.screenshot({path:'test-results/journey-finished.png',animations:'disabled'});
  await page.locator('#watch-again').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','playing');
  await expect(page.locator('#journey-complete')).toBeHidden();
  expect(await page.locator('#video').evaluate(v=>v.currentTime)).toBeLessThan(1);
  await arrive(page,activities[0]);
  await page.mouse.move(20,100);await page.locator('#activity-marker-kare').click();
  await expect(page.locator('#stage')).toHaveAttribute('data-shape','kare');
  await expect(page.locator('#drawing')).toHaveAttribute('data-partial-progress','0');
  await expect(page.locator('#discovery')).toBeHidden();
});
test('future marker cannot bypass an unfinished earlier activity',async({page})=>{
  await ready(page);await arrive(page,activities[0]);
  await expect(page.locator('#activity-marker-daire')).toBeDisabled();
  await page.locator('#activity-marker-daire').evaluate(el=>el.click());
  await expect(page.locator('#stage')).toHaveAttribute('data-shape','dikdortgen');
  await expect(page.locator('#pause')).toBeDisabled();
});
test('mobile touch traces every shape and keeps its written facts inside the same screen',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage();await ready(page);const session=await context.newCDPSession(page);
  const send=async(type,p)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y,id:1}]:[]});
  for(const a of activities){
    await arrive(page,a);
    const points=a.type==='circle'?Array.from({length:121},(_,i)=>({x:a.center.x+a.radius*Math.cos(1.2-i/120*Math.PI*2),y:a.center.y+a.radius*Math.sin(1.2-i/120*Math.PI*2)})):a.points.flatMap((p,i)=>Array.from({length:31},(_,j)=>({x:p.x+(a.points[(i+1)%a.points.length].x-p.x)*j/30,y:p.y+(a.points[(i+1)%a.points.length].y-p.y)*j/30})));
    await send('touchStart',await point(page,points[0]));for(const p of points.slice(1))await send('touchMove',await point(page,p));await send('touchEnd');
    await expect(page.locator('#discovery')).toBeVisible();await expect(page.locator('#discovery-title')).toHaveText(a.title);
    const card=await page.locator('#discovery').boundingBox();expect(card.y).toBeGreaterThan(0);expect(card.y+card.height).toBeLessThan(760);
    await page.screenshot({path:`test-results/mobile-${a.id}.png`,animations:'disabled'});
    await page.locator('#continue').click();
  }
  await expect(page.locator('#journey-complete')).toBeVisible({timeout:20000});
  await page.screenshot({path:'test-results/mobile-finished.png',animations:'disabled'});
  await page.locator('#watch-again').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','playing');
  await expect(page.locator('#journey-complete')).toBeHidden();
  await context.close();
});
