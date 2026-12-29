// raw wiki dump -> data/characters.json. Everything reflects the end of chapter 699. Run: node tools/characters.mjs
import fs from 'fs'
const at = f => new URL(f, import.meta.url), read = f => JSON.parse(fs.readFileSync(at(f)))
const raw = read('raw-chars.json'), jutsu = read('raw-jutsu.json'), sizes = read('pool.json'), fix = read('fixes.json')
export const ARCS = [[1, 'Land of Waves'], [34, 'Chūnin Exams'], [116, 'Konoha Crush'], [139, 'Search for Tsunade'], [172, 'Sasuke Recovery'], [239, 'Kakashi Gaiden'], [245, 'Kazekage Rescue'], [281, 'Tenchi Bridge'], [311, 'Akatsuki Suppression'], [343, 'Itachi Pursuit'], [368, 'Tale of Jiraiya'], [384, 'Battle of Brothers'], [413, 'Pain’s Assault'], [454, 'Five Kage Summit'], [484, 'War Countdown'], [516, 'Fourth War']]
const VILLAGE = { Konohagakure: 'Konoha', Sunagakure: 'Suna', Kirigakure: 'Kiri', Kumogakure: 'Kumo', Iwagakure: 'Iwa', Otogakure: 'Oto', Amegakure: 'Ame', Takigakure: 'Taki', Kusagakure: 'Kusa', Yugakure: 'Yugakure', Uzushiogakure: 'Uzushio', 'Mount Myōboku': 'Mt. Myōboku', 'Ryūchi Cave': 'Ryūchi Cave', 'Shikkotsu Forest': 'Shikkotsu', 'Land of Iron': 'Iron', 'Land of Waves': 'Waves', 'Fire Temple': 'Fire Temple' }
const NATURES = ['Fire', 'Wind', 'Lightning', 'Earth', 'Water', 'Yin', 'Yang']
const TYPES = [['Ninjutsu', /^Ninjutsu|Barrier|Shape/], ['Taijutsu', /Taijutsu|Nintaijutsu/], ['Genjutsu', /Genjutsu/], ['Weapons', /Kenjutsu|Bukijutsu|Shurikenjutsu|Kayakujutsu/], ['Sealing', /Fūinjutsu|Juinjutsu/], ['Senjutsu', /Senjutsu/], ['Medical', /Medical/], ['Forbidden', /Kinjutsu/], ['Puppetry', /Kugutsu|Puppet/]]
const list = v => v == null ? [] : [].concat(v)
const canon = v => list(v).filter(s => !/\((?:[^)]*\b)?(anime|novel|movie|game)\b[^)]*only/i.test(s)).map(s => s.replace(/\s*\(.*?\)/g, '').trim())
const some = (a, none = 'None') => a.length ? [...new Set(a)] : [none]
export const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

if (process.argv[1]?.endsWith('characters.mjs')) {
const out = sizes.filter(n => !fix.drop.includes(n)).map(name => {
  const c = raw.find(x => x.name === name), p = c.personal || {}, ch = +c.debut.manga.match(/#(\d+)/)[1]
  const natures = canon(c.natureType).flatMap(s => s.startsWith('Yin–Yang') ? ['Yin', 'Yang'] : s.replace(' Release', ''))
  const kekkei = [...canon(p.kekkeiGenkai), ...natures.filter(x => x === 'Dust')].map(s => /Sharingan/.test(s) ? 'Sharingan' : /Jūgo/.test(s) ? 'Jūgo’s clan' : /Sakon/.test(s) ? 'Body merging' : s.replace(' Release', ''))
  const r = c.rank?.ninjaRank || {}, kage = canon(p.occupation).some(o => /^(\w+ )?(Hokage|Kazekage|Mizukage|Raikage|Tsuchikage)$/.test(o))
  const rank = kage ? 'Kage' : (r['Part II'] || r['Part I'] || 'None').replace('Tokubetsu', 'Special').replace('Academy Student', 'Student').replace('Anbu', 'ANBU')
  const cls = canon(p.classification), team = canon(p.team), aff = canon(p.affiliation), used = jutsu.filter(j => j.users.includes(name)).flatMap(j => j.cls)
  const tags = [['Akatsuki', aff.includes('Akatsuki')], ['Jinchūriki', cls.some(x => /Jinchūriki/.test(x))], ['Tailed Beast', cls.includes('Tailed Beast')], ['Sannin', cls.includes('Sannin')], ['Sage', cls.includes('Sage')], ['Rogue', cls.includes('Missing-nin')], ['Medic', cls.includes('Medical-nin')], ['Sensor', cls.includes('Sensor Type')], ['Swordsman', team.some(t => /Seven Ninja Swordsmen/.test(t))], ['ANBU', Object.values(r).includes('Anbu') || canon(p.occupation).some(o => /^Anbu/.test(o))], ['Root', aff.includes('Root')], ['Sound Four', team.some(t => /Sound (Four|Five)/.test(t))], ['Samurai', cls.includes('Samurai')], ['Summon', cls.includes('Summon')]].filter(t => t[1]).map(t => t[0])
  return { id: slug(name), name, gender: [/^(Male|Female)$/.test(p.sex) ? p.sex : 'Other'], village: some(aff.map(a => VILLAGE[a]).filter(Boolean)), clan: some(canon(p.clan).map(s => s.replace(/('s)?( Clan| Family)?$/, '')).slice(0, 1)), rank: [rank], nature: some(NATURES.filter(n => natures.includes(n))), kekkei: some(kekkei), jutsu: some(TYPES.filter(([t, re]) => used.some(u => re.test(u)) || (t === 'Weapons' && tags.includes('Swordsman'))).map(t => t[0])), tags: some(tags), status: [/Deceased/.test(p.status || '') ? 'Deceased' : 'Alive'], arc: [ARCS.findLast(a => a[0] <= ch)[1]], ...fix.set[name] }
})
fs.writeFileSync(at('../data/characters.json'), '[\n' + out.map(c => JSON.stringify(c)).join(',\n') + '\n]\n')
console.log(out.length, 'characters')
}
