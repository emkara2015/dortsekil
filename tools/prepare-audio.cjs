const fs = require('node:fs');
const path = require('node:path');
const activities = require('../activities.js');
const lines = new Map([['yonerge', 'Bu hangi şekle benziyor? Haydi çizimi tamamla ve şeklimizi bul.']]);
for (const activity of activities) {
  for (const line of activity.feedback) lines.set(line.audio, line.text);
  lines.set(activity.factsAudio, activity.speech);
}
fs.writeFileSync(path.join(__dirname, 'narration-lines.json'), JSON.stringify([...lines].map(([audio,text]) => ({audio,text})), null, 2), 'utf8');
