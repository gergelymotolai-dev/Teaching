/* strips.js: the band under the picture (the chapter on the left, the caption in the middle), one picture for each caption,
 * and the small labels that can lie on the picture (NOTES), with a clear background */
const fs = require('fs'), path = require('path'), V = path.join(__dirname, 'work/'), R = path.join(__dirname, '../');
const F = (f) => 'data:font/woff2;base64,' + fs.readFileSync(R + 'src/vendor/' + f).toString('base64');
const FONTS = `@font-face{font-family:Oswald;src:url(${F('oswald-latin-wght-normal.woff2')}) format('woff2');font-weight:200 700}@font-face{font-family:"Source Sans 3";src:url(${F('source-sans-3-latin-wght-normal.woff2')}) format('woff2');font-weight:200 900}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* two labels name a time in the finished film: where chapter 5 starts and where a tree is added. comp.py times writes them down */
const AT = fs.existsSync(V + 'times.json') ? JSON.parse(fs.readFileSync(V + 'times.json', 'utf8')) : { change: '2:10', tree: '2:40' };
const NOTES = {
  lab: `<b>Here for the Scott Residence lab?</b><br>Choose it here, then skip to chapter 5, at ${AT.change}.`,
  file: '<b>verdant-studio.html</b><br>Save it on your computer, then double-click it.<br>It works without the internet.',
  small: '<b>Small screen?</b><br>Scroll down in this window.',
  fit: 'The gardens are fitted again for each choice.',
  back: '<b>Back</b> lets you correct any step.',
  touch: '<b>On a laptop:</b> slide two fingers on the touchpad.',
  esc: '<kbd>Esc</kbd>',
  del: '<kbd>Delete</kbd>',
  labempty: `<b>Scott Residence lab:</b><br>your plan starts empty.<br>Add a tree first,<br>as shown at ${AT.tree}.`,
  nostart: '<b>Starter layouts</b><br>aren’t in the Scott Residence lab.',
  noba: '<b>Before and after</b><br>isn’t in the Scott Residence lab.',
  pair: '<b>Side by side</b> shows both plans.<br>Click <b>Save picture</b> or <b>Save PDF</b>.',
  labexp: '<b>Scott Residence lab:</b> click <b>Export to turn in</b>.<br>Type your name and lab section, then click <b>PDF</b>.',
  pdf: '<b>garcia-residence.pdf</b><br>It’s in your Downloads folder.',
  json: '<b>garcia-residence.json</b><br>Keep this file to continue your work later.',
};
/* names of buttons, tabs and menus stand out in the captions, line by line */
const BOLD = { '03': ['Skip tutorial', 'New'], '04': ['Professional project'], '05': ['Client', 'Designer'], '06': ['Next', 'Rectangle'], '12': ['Front yard'], '13': ['Patio garden'], '14': ['Kitchen garden'], '15': ['Pollinator garden'], '16': ['Privacy planting'], '17': ['Native plants', 'Easy care', 'Classic'], '18': ['Create project'], '19': ['Fit'], '21': ['Plant'], '24': ['Escape', 'Delete', 'Undo'], '25': ['Build', 'Outdoor', 'Garden'],
  '26': ['Arrange', 'Starter layout', 'Add to plan', 'Escape'], '27': ['Check my design', 'Check'], '29': ['Show'], '30': ['Check'], '31': ['Schedule', 'Cost'], '32': ['View', 'Before and after'], '33': ['Close', 'View', 'Plant tags'], '34': ['Export plan', 'PDF'], '36': ['Escape', 'Save'], '37': ['New', 'Professional project'], '46': ['Help', 'Tutorial'] };
const bold = (t, id) => (BOLD[id] || []).reduce((s, w) => s.replace(new RegExp('\\b' + w + '\\b(?![^<]*</b>)'), '<b>$&</b>'), esc(t));
async function strips() {
  const { chromium } = require(R + 'scripts/launch.js');
  const VO = JSON.parse(fs.readFileSync(V + 'vo/index.json')), BOOK = JSON.parse(fs.readFileSync(V + 'book.json')), out = {}, rows = [];
  for (const b of BOOK) { rows.push([b, `${b.ch}|`, '']); for (const [id, v] of Object.entries(VO)) if (v.ch === b.ch) v.caps.forEach((c, i) => rows.push([b, `${b.ch}|${id}_${i}`, c.text, id])); }
  const leaf = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M12 21v-8M12 13c0-4 2.6-7 7.4-7.4C19.3 10.4 16.4 13 12 13ZM12 15.5c0-3.2-2-5.5-6.4-6C5.7 13.6 8 15.5 12 15.5Z" fill="none" stroke="#9FB3A5" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const html = `<style>${FONTS}*{box-sizing:border-box;margin:0}body{background:#0B1A11}.s{position:relative;width:1920px;height:108px;background:#10241A;border-top:2px solid #2C4A37;overflow:hidden}
    .c{position:absolute;left:0;top:0;bottom:0;width:372px;padding:0 18px 0 32px;display:flex;align-items:center;gap:16px;border-right:2px solid #2C4A37;font-family:Oswald;color:#fff;text-transform:uppercase;letter-spacing:.05em;font-weight:500;font-size:25px;line-height:1.2}.c b{font-size:42px;font-weight:600;color:#FFCE00;letter-spacing:0}
    .t{position:absolute;left:452px;width:1016px;top:0;bottom:0;display:flex;align-items:center;justify-content:center;text-align:center;font-family:"Source Sans 3";font-size:40px;line-height:46px;font-weight:500;color:#fff;text-wrap:balance}.t b{font-weight:700}
    .w{position:absolute;right:32px;top:0;bottom:0;display:flex;align-items:center;gap:10px;font-family:Oswald;font-weight:500;font-size:22px;letter-spacing:.08em;color:#9FB3A5;text-transform:uppercase}</style>` +
    rows.map(([b, , t, id]) => `<div class="s"><div class="c">${b.no ? `<b>${b.no}</b>` : ''}<span>${esc(b.title)}</span></div><div class="t"><span>${bold(t, id)}</span></div><div class="w">${leaf}Verdant Studio</div></div>`).join('');
  fs.mkdirSync(V + 'strips', { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  for (const [n, t] of await p.$$eval('.t', (l) => l.map((e) => [Math.round(e.firstChild.getBoundingClientRect().height / 46), e.textContent]))) if (n > 2) console.log('three lines:', t);
  console.log((await p.$$eval('.t b', (l) => l.map((e) => e.textContent))).join(' | '));
  const el = await p.$$('.s');
  for (let i = 0; i < el.length; i++) { const f = String(i).padStart(3, '0') + '.png'; await el[i].screenshot({ path: V + 'strips/' + f }); out[rows[i][1]] = f; }
  fs.writeFileSync(V + 'strips/index.json', JSON.stringify(out)); console.log(el.length, 'strips');
  await p.setContent(`<style>${FONTS}*{box-sizing:border-box;margin:0}html,body{background:transparent}.n{display:inline-block;padding:16px 16px 26px;}.n div{background:#F6F5EF;color:#23251F;border-radius:4px;padding:15px 22px 16px;font:500 31px/1.32 "Source Sans 3";box-shadow:0 6px 16px rgba(0,0,0,.42);white-space:nowrap}.n b{font-weight:700}
    .n kbd{display:block;font:600 40px/1 "Source Sans 3";padding:22px 26px 24px;background:#F6F5EF;color:#23251F;border-radius:9px;border:2px solid #B9BCB2;box-shadow:0 7px 0 #A3A69C,0 12px 18px rgba(0,0,0,.45)}.n.k div{background:none;box-shadow:none;padding:0}</style>${Object.entries(NOTES).map(([k, h]) => `<span class="n${h.startsWith('<kbd') ? ' k' : ''}" id="n_${k}"><div>${h}</div></span><br>`).join('')}`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); fs.mkdirSync(V + 'notes', { recursive: true });
  for (const k of Object.keys(NOTES)) await p.locator('#n_' + k).screenshot({ path: V + `notes/${k}.png`, omitBackground: true });
  await b.close();
}
module.exports = { FONTS, NOTES };
if (require.main === module) strips().catch((e) => { console.error(e); process.exit(1); });
