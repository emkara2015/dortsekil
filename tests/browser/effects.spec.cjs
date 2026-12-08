const {test, expect} = require('@playwright/test');
const activities = require('../../activities.js');

test('drawing effects follow movement, corners and completion for all four shapes', async ({page}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    window.effectEvents = []; window.effectAudio = [];
    const NativeAudio = window.Audio;
    window.Audio = class extends NativeAudio { constructor(...args) { super(...args); window.effectAudio.push(this); } };
    document.addEventListener('drawing-effect', e => window.effectEvents.push(e.detail));
  });
  await page.goto('/');
  await page.locator('#narrator').evaluate(a => { a.playbackRate = 16; });
  await page.locator('#start').click();
  await expect.poll(() => page.locator('#video').evaluate(v => v.readyState)).toBeGreaterThanOrEqual(2);
  for (const activity of activities) {
    await page.locator('#video').evaluate((v, time) => { v.currentTime = time; }, activity.stop - .15);
    await expect(page.locator('#stage')).toHaveAttribute('data-mode', 'tracing');
    await expect(page.locator('#scene-layer')).toHaveCSS('transform', 'none');
    const r = await page.locator('#drawing').boundingBox();
    const xy = p => ({x: r.x + p.x * r.width / 1920, y: r.y + p.y * r.height / 1080});
    const points = activity.type === 'circle' ? Array.from({length: 121}, (_, i) => ({x: activity.center.x + activity.radius * Math.cos(i / 120 * Math.PI * 2), y: activity.center.y + activity.radius * Math.sin(i / 120 * Math.PI * 2)})) : [...activity.points, activity.points[0]];
    const start = xy(points[0]);
    await page.mouse.move(start.x, start.y); await page.mouse.down();
    for (const point of points.slice(1)) { const q = xy(point); await page.mouse.move(q.x, q.y, {steps: activity.type === 'circle' ? 1 : 40}); }
    await page.mouse.up();
    await expect(page.locator('#drawing')).toHaveAttribute('data-complete', 'true');
    await expect(page.locator('#discovery')).toBeVisible();
    const events = await page.evaluate(shape => window.effectEvents.filter(e => e.shape === shape), activity.id);
    expect(events.some(e => e.kind === 'draw')).toBe(true);
    expect(events.filter(e => e.kind === 'success')).toHaveLength(1);
    expect(events.filter(e => e.kind === 'corner')).toHaveLength(activity.type === 'circle' ? 0 : activity.points.length);
    expect(await page.evaluate(() => window.effectAudio.every(a => !a.loop))).toBe(true);
    await page.mouse.move(20, 100); await page.locator('#sound').click();
    expect(await page.evaluate(() => window.effectAudio.every(a => a.paused))).toBe(true);
    await page.locator('#continue').click();
    await page.mouse.move(20, 100); await page.locator('#sound').click();
  }
});

test('drawing loop stops on idle, lift and mute, and invalid drawing stays silent', async ({page}) => {
  await page.addInitScript(() => {
    window.effectAudio = []; window.effectEvents = [];
    const NativeAudio = window.Audio;
    window.Audio = class extends NativeAudio { constructor(...args) { super(...args); window.effectAudio.push(this); } };
    document.addEventListener('drawing-effect', e => window.effectEvents.push(e.detail));
  });
  await page.goto('/'); await page.locator('#jump').evaluate(e => e.click());
  const r = await page.locator('#drawing').boundingBox();
  const move = (x,y) => page.mouse.move(r.x+x*r.width/1920, r.y+y*r.height/1080);
  await move(960,540); await page.mouse.down(); await move(1100,540); await page.mouse.up();
  expect(await page.evaluate(() => window.effectEvents.length)).toBe(0);
  await move(360,180); await page.mouse.down(); await move(750,180);
  await expect.poll(() => page.evaluate(() => window.effectEvents.some(e=>e.kind==='draw'))).toBe(true);
  await expect.poll(() => page.evaluate(() => window.effectAudio.every(a=>a.paused))).toBe(true);
  await move(900,180); await page.mouse.up();
  expect(await page.evaluate(() => window.effectAudio.every(a=>a.paused))).toBe(true);
  await page.mouse.move(20,100); await page.locator('#sound').click();
  const count=await page.evaluate(() => window.effectEvents.length);
  await move(900,180); await page.mouse.down(); await move(1200,180); await page.mouse.up();
  expect(await page.evaluate(() => window.effectEvents.length)).toBe(count);
});
