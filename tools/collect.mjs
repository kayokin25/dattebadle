// Finds anime frames and clips through trace.moe (100 free searches a day). Resumable: run once a day until it says "nothing left".
// node tools/collect.mjs [searches]   Everything lands in tools/inbox/ for a look by eye before it goes to media/.
import fs from 'fs'
import { slug } from './characters.mjs'
const at = f => new URL(f, import.meta.url), json = (f, d) => fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f))) : d
const cs = json('../data/characters.json'), raw = json('raw-chars.json'), jutsu = json('raw-jutsu.json'), log = json('inbox/log.json', {})
fs.mkdirSync(at('inbox'), { recursive: true })
const wiki = async p => (await fetch('https://naruto.fandom.com/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', ...p }))).json()
const originals = async titles => ((await wiki({ prop: 'pageimages', piprop: 'original', titles })).query?.pages || [])[0]?.original?.source
// Large wiki screenshots of one character that are not the infobox portrait
const screenshots = async name => ((await wiki({ titles: name, generator: 'images', gimlimit: '100', prop: 'imageinfo', iiprop: 'size|url' })).query?.pages || []).filter(p => { const i = p.imageinfo?.[0]; return i?.width >= 900 && i.width / i.height > 1.2 && /\.(png|jpe?g)$/i.test(p.title) && slug(p.title).includes(slug(name.split(' ')[0])) }).map(p => p.imageinfo[0].url)

const left = await (await fetch('https://api.trace.moe/me')).json()
let budget = Math.min(+process.argv[2] || 100, left.quota - left.quotaUsed)
const have = (dir, id) => fs.existsSync(at(`../media/${dir}/${id}`))
const jobs = [
  ...json('jutsu-wanted.json', []).map(t => ({ key: 'jutsu-' + slug(t), url: () => originals(t), clip: true, note: { title: t, char: slug(jutsu.find(j => j.title === t)?.users.find(u => cs.some(c => c.name === u)) || '') } })),
  ...cs.filter(c => !have('faces', c.id + '.jpg')).map(c => ({ key: 'face-' + c.id, tries: raw.find(r => r.name === c.name).images?.length, url: () => raw.find(r => r.name === c.name).images?.at(-1 - (log['face-' + c.id]?.tries || 0)), note: { char: c.id } })),
  ...cs.map(c => ({ key: 'eye-' + c.id, tries: 3, url: async () => { const l = await screenshots(c.name); return l[Math.floor(Math.random() * l.length)] }, note: { char: c.id } })),
].filter(j => !log[j.key] || (log[j.key].tries || 9) < (j.tries || 1))
// Take turns, so every run brings some of each kind
const kinds = ['jutsu', 'face', 'eye'].map(k => jobs.filter(j => j.key.startsWith(k + '-'))), order = jobs.map((_, i) => kinds.map(k => k[i])).flat().filter(Boolean)
const until = Date.now() + 9 * 6e4
for (const j of order) {
  if (budget <= 0 || Date.now() > until) break
  const url = await j.url(); if (!url) { log[j.key] = { fail: 'no image' }; continue }
  const r = await (await fetch('https://api.trace.moe/search?url=' + encodeURIComponent(url))).json(); budget--
  if (/quota|limit/i.test(r.error || '')) break
  const hit = r.result?.find(x => [20, 1735].includes(x.anilist))
  if (!hit || hit.similarity < .87) log[j.key] = { fail: r.error || 'no sure match', tries: (log[j.key]?.tries || 0) + 1, ...j.note }
  else {
    fs.writeFileSync(at(`inbox/${j.key}.${j.clip ? 'mp4' : 'jpg'}`), Buffer.from(await (await fetch((j.clip ? hit.video : hit.image) + '?size=l')).arrayBuffer()))
    log[j.key] = { ...j.note, show: hit.anilist, ep: hit.episode, sim: +hit.similarity.toFixed(3) }
  }
  console.log(j.key, JSON.stringify(log[j.key])); fs.writeFileSync(at('inbox/log.json'), JSON.stringify(log, null, 1))
}
fs.writeFileSync(at('inbox/log.json'), JSON.stringify(log, null, 1))
console.log(order.filter(j => !log[j.key]).length || 'nothing', 'left')
