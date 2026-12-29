// Makes the ready site in docs/: node src/build.mjs
import fs from 'fs'
import { plan, DAY } from './schedule.mjs'
const at = f => new URL('../' + f, import.meta.url), text = f => fs.readFileSync(at(f), 'utf8'), json = f => JSON.parse(text(f)), code = x => JSON.stringify(x).replace(/</g, '\\u003c')
const CHARS = json('data/characters.json'), ids = new Set(CHARS.map(c => c.id))
const key = q => q.char + ':' + q.text.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 24)
const CONTENT = {
  classic: CHARS.map(c => ({ id: c.id, char: c.id })), jutsu: json('data/jutsu.json'), eye: json('data/eyes.json'),
  quote: json('data/quotes.json').map(q => ({ id: key(q), ...q })), fanfic: json('data/fanfics.json').map(q => ({ id: key(q), ...q })),
}
const NAMES = json('src/jutsu-names.json'), bad = []
for (const [m, l] of Object.entries(CONTENT)) { l.forEach(x => ids.has(x.char) || bad.push(`${m}: unknown character ${x.char}`)); if (new Set(l.map(x => x.id)).size !== l.length) bad.push(m + ': repeated id') }
CONTENT.jutsu.forEach(j => { if (!NAMES.some(n => n[0] === j.title)) bad.push('jutsu: no such name ' + j.title); if (!fs.existsSync(at(`media/jutsu/${j.id}.mp4`))) bad.push('jutsu: no clip ' + j.id) })
for (const m of ['quote', 'fanfic']) CONTENT[m].forEach(q => { if (!q.to || !(q.arc || q.place)) bad.push(m + ': no hint ' + q.id) })
CONTENT.eye.forEach(e => {
  if (!fs.existsSync(at('media/eyes/' + e.file))) bad.push('eye: no file ' + e.file)
  if (!(e.min >= 1 && e.zoom >= e.min && e.ar > 0)) bad.push('eye: bad zoom, min or ar ' + e.id)
})
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }

const old = fs.existsSync(at('data/schedule.json')) ? json('data/schedule.json') : null, SCHEDULE = plan(old, CONTENT, DAY())
fs.writeFileSync(at('data/schedule.json'), JSON.stringify(SCHEDULE))
const FACES = fs.readdirSync(at('media/faces')).map(f => f.replace('.jpg', ''))
const js = `const CHARS=${code(CHARS)},CONTENT=${code(CONTENT)},SCHEDULE=${code(SCHEDULE)},FACES=${code(FACES)},NAMES=${code(NAMES)}\n${text('src/match.js')}\n${text('src/data.js')}\n${text('src/app.js')}`
fs.rmSync(at('docs'), { recursive: true, force: true }); fs.cpSync(at('media'), at('docs'), { recursive: true })
fs.writeFileSync(at('docs/index.html'), '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + text('src/index.html').replace('/*CSS*/', () => text('src/font-orange.css') + text('src/style.css')).replace('/*JS*/', () => js) + '</html>')
fs.writeFileSync(at('docs/.nojekyll'), '')
console.log(Object.entries(CONTENT).map(([m, l]) => `${m} ${l.length}`).join(', '), '| portraits', FACES.length, 'of', CHARS.length)
