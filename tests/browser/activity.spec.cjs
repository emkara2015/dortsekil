const {test,expect}=require('@playwright/test');
const c=[{x:360,y:180},{x:1560,y:180},{x:1560,y:900},{x:360,y:900}];
async function showBar(page){await page.mouse.move(30,110);await expect(page.locator('#stage')).toHaveClass(/controls-visible/);}
async function xy(page,p){const b=await page.locator('#drawing').boundingBox();return{x:b.x+p.x*b.width/1920,y:b.y+p.y*b.height/1080};}
async function line(page,a,b,steps=35){const s=await xy(page,a),e=await xy(page,b);for(let i=1;i<=steps;i++)await page.mouse.move(s.x+(e.x-s.x)*i/steps,s.y+(e.y-s.y)*i/steps);}
async function begin(page,p){const a=await xy(page,p);await page.mouse.move(a.x,a.y);await page.mouse.down();}
async function drawAll(page,start=0,direction=1){await begin(page,c[start]);for(let i=0;i<4;i++){const a=(start+direction*i+8)%4,b=(a+direction+4)%4;await line(page,c[a],c[b]);}await page.mouse.up();}
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{window.spoken=[];document.addEventListener('narration',e=>window.spoken.push(e.detail));});
  await page.goto('/');
});
test('real video stops and recorded Turkish instruction plays',async({page})=>{
  await page.locator('#start').click();await expect.poll(()=>page.locator('#video').evaluate(v=>v.readyState)).toBeGreaterThanOrEqual(2);
  await page.locator('#video').evaluate(v=>{v.currentTime=14.1;});
  await expect(page.locator('#stage')).toHaveAttribute('data-mode','tracing');
  expect(await page.locator('#video').evaluate(v=>v.paused)).toBe(true);
  await expect.poll(()=>page.locator('#narrator').evaluate(a=>!a.paused&&a.currentTime>0)).toBe(true);
});
test('player fills the viewport and timeline cannot seek by click, drag or arrow keys',async({page})=>{
  const bounds=await page.locator('#stage').boundingBox();expect(bounds).toEqual({x:0,y:0,width:1280,height:950});
  await expect(page.locator('#jump')).toBeHidden();
  expect(await page.locator('#video').evaluate(v=>v.controls)).toBe(false);
  expect(await page.locator('input[type=range],[role=slider]').count()).toBe(0);
  await page.locator('#start').click();await expect.poll(()=>page.locator('#video').evaluate(v=>v.readyState)).toBeGreaterThanOrEqual(2);
  await page.locator('#pause').click();
  await page.locator('#video').evaluate(v=>{v.currentTime=3.2;});
  await expect(page.locator('#video-time')).toHaveText('00:03 / 00:54');
  const bar=await page.locator('#timeline-progress').boundingBox();
  await page.mouse.click(bar.x+bar.width*.85,bar.y+bar.height/2);
  await page.mouse.move(bar.x+bar.width*.1,bar.y+bar.height/2);await page.mouse.down();
  await page.mouse.move(bar.x+bar.width*.95,bar.y+bar.height/2,{steps:12});await page.mouse.up();
  await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowLeft');
  expect(await page.locator('#video').evaluate(v=>v.currentTime)).toBeCloseTo(3.2,1);
  await page.screenshot({path:'test-results/full-window-player.png',animations:'disabled'});
});
test('status bar appears with mouse movement, then hides with no focusable controls',async({page})=>{
  await expect(page.locator('.activity-bottom,.player-tools,#reset,#repeat')).toHaveCount(0);
  await expect(page.locator('#timeline')).toHaveCSS('opacity','0');
  expect(await page.locator('#timeline').evaluate(el=>el.inert)).toBe(true);
  await showBar(page);await expect(page.locator('#timeline')).toHaveCSS('opacity','1');
  expect(await page.locator('#timeline').evaluate(el=>el.inert)).toBe(false);
  await expect(page.locator('#timeline')).toHaveCSS('opacity','0');
  expect(await page.locator('#timeline').evaluate(el=>el.inert)).toBe(true);
  await page.keyboard.press('Tab');await expect(page.locator('#timeline')).toHaveCSS('opacity','1');
});
test('retry marker unlocks only after reaching the activity and remains available after replay',async({page})=>{
  await showBar(page);await expect(page.locator('#activity-marker')).toBeDisabled();
  await expect(page.locator('#marker-label')).toHaveText('Çizim');
  await page.locator('#start').click();await expect.poll(()=>page.locator('#video').evaluate(v=>v.readyState)).toBeGreaterThanOrEqual(2);
  await page.locator('#video').evaluate(v=>{v.currentTime=14.2;});
  await expect(page.locator('#stage')).toHaveAttribute('data-mode','tracing');
  await showBar(page);await expect(page.locator('#activity-marker')).toBeEnabled();
  await expect(page.locator('#marker-label')).toHaveText('Tekrar çiz');await expect(page.locator('#pause')).toBeDisabled();
  await begin(page,c[0]);await line(page,c[0],c[1]);await page.mouse.up();
  await showBar(page);await page.locator('#activity-marker').click();
  await expect(page.locator('#drawing')).toHaveAttribute('data-completed-edges','0');
  await page.locator('#replay').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','playing');
  await expect(page.locator('#activity-marker')).toBeEnabled();
  await page.locator('#activity-marker').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','tracing');
  expect(await page.locator('#video').evaluate(v=>v.paused)).toBe(true);
});
test('timeline controls play, pause and replay without skipping the checkpoint',async({page})=>{
  await showBar(page);await page.locator('#pause').click();
  await expect.poll(()=>page.locator('#video').evaluate(v=>!v.paused)).toBe(true);
  await page.locator('#pause').click();expect(await page.locator('#video').evaluate(v=>v.paused)).toBe(true);
  await page.locator('#replay').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','playing');
  await expect(page.locator('#activity-marker')).toBeDisabled();
});
test('slim bar contains sound and fullscreen; branding, badges and stop are removed',async({page})=>{
  await expect(page.locator('.topbar,.brand,.stage-badge,#stop')).toHaveCount(0);
  await showBar(page);
  const bounds=await page.locator('#timeline').boundingBox();expect(bounds.height).toBeLessThanOrEqual(55);
  await expect(page.locator('#timeline #sound')).toBeVisible();await expect(page.locator('#timeline #fullscreen')).toBeVisible();
  await page.locator('#sound').click();expect(await page.locator('#video').evaluate(v=>v.muted)).toBe(true);
  await expect(page.locator('#sound')).toHaveAttribute('aria-label','Sesi aç');
  await page.locator('#sound').click();expect(await page.locator('#video').evaluate(v=>v.muted)).toBe(false);
  await page.screenshot({path:'test-results/slim-player.png',animations:'disabled'});
});
test('timeline shows the activity marker and stays frozen during drawing',async({page})=>{
  await page.locator('#jump').evaluate(el=>el.click());
  await expect(page.locator('#video-time')).toHaveText('00:14 / 00:54');
  await expect(page.locator('#timeline-note')).toContainText('Çizim zamanı');
  const track=await page.locator('#timeline-progress').boundingBox(),marker=await page.locator('#activity-marker').boundingBox();
  expect((marker.x+marker.width/2-track.x)/track.width).toBeCloseTo(14.5/54.938,2);
  const before=await page.locator('#timeline-progress').getAttribute('aria-valuenow');await page.waitForTimeout(350);
  expect(await page.locator('#timeline-progress').getAttribute('aria-valuenow')).toBe(before);
});
test('straightened frame has horizontal and vertical edges aligned with drawing',async({page})=>{
  await page.locator('#jump').evaluate(el => el.click());
  const projected=await page.locator('#freeze').evaluate(img=>{
    const m=new DOMMatrix(getComputedStyle(img).transform),s=img.clientWidth/1920;
    return[{x:377,y:153},{x:1595,y:187},{x:1561,y:970},{x:358,y:932}].map(p=>{const q=new DOMPoint(p.x*s,p.y*s).matrixTransform(m);return{x:q.x/q.w/s,y:q.y/q.w/s};});
  });
  // Browsers round serialized CSS matrix coefficients; allow < 1/4 source pixel.
  projected.forEach((p,i)=>{expect(Math.abs(p.x-c[i].x)).toBeLessThan(.25);expect(Math.abs(p.y-c[i].y)).toBeLessThan(.25);});
  await page.screenshot({path:'test-results/straight-tracing.png',fullPage:true,animations:'disabled'});
});
test('completed rectangle stays full size until instruction AND completion audio end',async({page})=>{
  await page.locator('#jump').evaluate(el => el.click());
  await expect.poll(()=>page.locator('#narrator').evaluate(a=>a.currentTime)).toBeGreaterThan(0);
  await begin(page,c[0]);
  for(let i=0;i<4;i++)await line(page,c[i],c[(i+1)%4],1);
  await page.mouse.up();
  await expect(page.locator('#stage')).toHaveAttribute('data-mode','celebrating');
  await expect(page.locator('#discovery')).toBeHidden();
  expect(await page.locator('#scene-layer').evaluate(e=>getComputedStyle(e).transform)).toBe('none');
  expect(await page.locator('#narrator').getAttribute('src')).toContain('yonerge.mp3');
  await page.locator('#narrator').evaluate(a=>{a.currentTime=a.duration-.08;});
  await expect(page.locator('#narrator')).toHaveAttribute('src',/tamamlandi.mp3/);
  await expect.poll(()=>page.locator('#narrator').evaluate(a=>a.currentTime)).toBeGreaterThan(0);
  await expect(page.locator('#discovery')).toBeHidden();
  await expect(page.locator('#discovery')).toBeVisible();
  expect(await page.locator('#narrator').evaluate(a=>a.ended)).toBe(true);
});
test('muted completion holds briefly, and restarting cancels its pending reveal',async({page})=>{
  await showBar(page);await page.locator('#sound').click();await page.locator('#jump').evaluate(el => el.click());await drawAll(page);
  await expect(page.locator('#stage')).toHaveAttribute('data-mode','celebrating');
  await expect(page.locator('#discovery')).toBeHidden();
  await showBar(page);await page.locator('#activity-marker').click();
  await page.waitForTimeout(2000);
  await expect(page.locator('#stage')).toHaveAttribute('data-mode','tracing');
  await expect(page.locator('#discovery')).toBeHidden();
});
test('drawing keeps moving across spoken corner feedback without lifting',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.locator('#jump').evaluate(el => el.click());await begin(page,c[0]);
  for(let i=0;i<3;i++){
    await line(page,c[i],c[i+1]);
    await expect(page.locator('#drawing')).toHaveAttribute('data-completed-edges',String(i+1));
    expect(await page.locator('#drawing').evaluate(el=>el.dataset.pointerActive)).toBe('true');
    await page.waitForTimeout(150);
  }
  await line(page,c[3],c[0]);await page.mouse.up();
  await expect(page.locator('#discovery')).toBeVisible();await expect(page.locator('.fact-list li')).toHaveCount(4);
  expect(errors).toEqual([]);
  await page.screenshot({path:'test-results/desktop-complete.png',fullPage:true,animations:'disabled'});
  const bounds=await page.locator('#discovery').boundingBox(),stage=await page.locator('#stage').boundingBox();
  expect(bounds.x).toBeGreaterThan(stage.x+stage.width*.45);expect(bounds.y+bounds.height).toBeLessThan(stage.y+stage.height);
  await page.locator('#continue').click();await expect(page.locator('#stage')).toHaveAttribute('data-mode','continuing');
});
for(const direction of [-1,1])test(`start mid-edge and draw direction ${direction}`,async({page})=>{
  await page.locator('#jump').evaluate(el => el.click());const mid={x:960,y:900};await begin(page,mid);
  const sequence=direction===1?[c[3],c[0],c[1],c[2],mid]:[c[2],c[1],c[0],c[3],mid];let last=mid;
  for(const p of sequence){await line(page,last,p);last=p;}await page.mouse.up();
  await expect(page.locator('#drawing')).toHaveAttribute('data-completed-edges','4');
});
test('partial ink survives lift and the next stroke may start on another edge',async({page})=>{
  await page.locator('#jump').evaluate(el => el.click());await begin(page,c[0]);await line(page,c[0],{x:960,y:180});await page.mouse.up();
  const before=Number(await page.locator('#drawing').getAttribute('data-partial-progress'));expect(before).toBeGreaterThan(.1);
  await begin(page,c[2]);await line(page,c[2],c[3]);await page.mouse.up();
  expect(Number(await page.locator('#drawing').getAttribute('data-partial-progress'))).toBeGreaterThan(before);
  await begin(page,{x:960,y:180});await line(page,{x:960,y:180},c[1]);await line(page,c[1],c[2]);await page.mouse.up();
  await begin(page,c[3]);await line(page,c[3],c[0]);await page.mouse.up();await expect(page.locator('#discovery')).toBeVisible();
});
test('a diagonal shortcut does not finish; reset clears all coverage',async({page})=>{
  await page.locator('#jump').evaluate(el => el.click());await begin(page,c[0]);const p=await xy(page,c[2]);await page.mouse.move(p.x,p.y);await page.mouse.up();
  await expect(page.locator('#drawing')).toHaveAttribute('data-completed-edges','0');
  await drawAll(page,2,-1);await showBar(page);await page.locator('#activity-marker').click();await expect(page.locator('#discovery')).toBeHidden();
  await expect(page.locator('#drawing')).toHaveAttribute('data-partial-progress','0');
});
test('mobile touch from bottom-right counterclockwise; written facts fit same stage',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage();await page.goto('http://127.0.0.1:4173');await showBar(page);await page.locator('#sound').click();await page.locator('#jump').evaluate(el => el.click());
  const session=await context.newCDPSession(page),send=async(type,p)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:p.y,id:1}]:[]});
  await send('touchStart',await xy(page,c[2]));
  for(let i=0;i<4;i++){const a=c[(2-i+8)%4],b=c[(1-i+8)%4];for(let j=1;j<=30;j++)await send('touchMove',await xy(page,{x:a.x+(b.x-a.x)*j/30,y:a.y+(b.y-a.y)*j/30}));}
  await send('touchEnd');await expect(page.locator('#drawing')).toHaveAttribute('data-completed-edges','4');
  await expect(page.locator('#discovery')).toBeVisible();for(const li of await page.locator('.fact-list li').all())await expect(li).toBeVisible();
  await page.locator('#stage').tap({position:{x:8,y:250}});await expect(page.locator('#timeline')).toHaveCSS('opacity','1');
  const bounds=await page.locator('#discovery').boundingBox(),stage=await page.locator('#stage').boundingBox();expect(bounds.y+bounds.height).toBeLessThan(stage.y+stage.height);
  const timeline=await page.locator('#timeline').boundingBox();expect(bounds.y+bounds.height).toBeLessThan(timeline.y);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/mobile-complete.png',fullPage:true,animations:'disabled'});await context.close();
});
test('landscape phone keeps facts and timeline inside the full-window player',async({browser})=>{
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const page=await context.newPage();await page.goto('http://127.0.0.1:4173');await showBar(page);await page.locator('#sound').click();await page.locator('#jump').evaluate(el=>el.click());
  await drawAll(page);await expect(page.locator('#discovery')).toBeVisible();
  const bounds=await page.locator('#discovery').boundingBox(),timeline=await page.locator('#timeline').boundingBox();
  expect(bounds.y).toBeGreaterThan(45);expect(bounds.y+bounds.height).toBeLessThan(timeline.y);
  await page.screenshot({path:'test-results/landscape-complete.png',animations:'disabled'});await context.close();
});



