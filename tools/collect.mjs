// Finds anime frames and clips through trace.moe (100 free searches a day). Resumable: run once a day until it says "nothing left".
// node tools/collect.mjs [searches]   Second eyes come from eyes-wanted.json: the wiki portrait from another period that is not the one in media/faces. Everything lands in tools/inbox/ for a look by eye before it goes to media/.
import fs from 'fs'
import { slug } from './characters.mjs'
const at = f => new URL(f, import.meta.url), json = (f, d) => fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f))) : d
const cs = json('../data/characters.json'), raw = json('raw-chars.json'), jutsu = json('raw-jutsu.json'), log = json('collected.json', {})
fs.mkdirSync(at('inbox'), { recursive: true })
const wiki = async p => (await fetch('https://naruto.fandom.com/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', ...p }))).json()
const originals = async titles => ((await wiki({ prop: 'pageimages', piprop: 'original', titles })).query?.pages || [])[0]?.original?.source

const left = await (await fetch('https://api.trace.moe/me')).json()
let budget = Math.min(+process.argv[2] || 100, left.quota - left.quotaUsed)
const eyes = json('../data/eyes.json')
const jobs = [
  ...json('jutsu-wanted.json', []).map(t => ({ key: 'jutsu-' + slug(t), url: () => originals(t), clip: true, note: { title: t, char: slug(jutsu.find(j => j.title === t)?.users.find(u => cs.some(c => c.name === u)) || '') } })),
  ...Object.entries(json('eyes-wanted.json', {})).filter(([id]) => !eyes.some(e => e.id === id + '-2')).map(([id, url]) => ({ key: 'eye-' + id, url: () => url, note: { char: id } })),
].filter(j => !log[j.key])
// Take turns, so every run brings some of each kind
const kinds = ['jutsu', 'eye'].map(k => jobs.filter(j => j.key.startsWith(k + '-'))), order = jobs.map((_, i) => kinds.map(k => k[i])).flat().filter(Boolean)
const until = Date.now() + 9 * 6e4
for (const j of order) {
  if (budget <= 0 || Date.now() > until) break
  const url = await j.url(); if (!url) { log[j.key] = { fail: 'no image' }; continue }
  const r = await (await fetch('https://api.trace.moe/search?url=' + encodeURIComponent(url))).json(); budget--
  if (/quota|limit/i.test(r.error || '')) break
  const hit = r.result?.find(x => [20, 1735].includes(x.anilist))
  if (!hit || hit.similarity < (j.clip ? .87 : .65)) log[j.key] = { fail: r.error || 'no sure match', ...j.note }
  else {
    fs.writeFileSync(at(`inbox/${j.key}.${j.clip ? 'mp4' : 'jpg'}`), Buffer.from(await (await fetch((j.clip ? hit.video : hit.image) + '?size=l')).arrayBuffer()))
    log[j.key] = { ...j.note, show: hit.anilist, ep: hit.episode, from: hit.from, to: hit.to, sim: +hit.similarity.toFixed(3) }
  }
  console.log(j.key, JSON.stringify(log[j.key])); fs.writeFileSync(at('collected.json'), JSON.stringify(log, null, 1))
}
fs.writeFileSync(at('collected.json'), JSON.stringify(log, null, 1))
console.log(order.filter(j => !log[j.key]).length || 'nothing', 'left')
