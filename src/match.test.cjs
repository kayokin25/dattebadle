const assert = require('assert'), M = require('./match.js')
const all = require('./jutsu-names.json')
const get = n => all.find(r => r[0] === n)
const cases = {
  'Shadow Clone Technique': [['kage bunshin', 'kage bunsin no jutsu', 'shadow clone', 'shadow clones', 'shado clone jutsu', '影分身', '影分身の術', 'かげぶんしん', 'カゲブンシンのじゅつ'], ['shadow possession', 'kage mane', 'rasengan', '影真似', 'jutsu', 'summoning']],
  'Summoning Technique': [['kutchiose no dzutsu', 'kuchiyose', 'summoning', 'sumoning jutsu', '口寄せ', 'くちよせのじゅつ'], ['shadow clone', 'kage bunshin', 'no jutsu']],
  'Demonic Mirroring Ice Crystals': [['mirror images', 'ice mirrors', 'crystal ice mirrors', 'makyo hyosho', 'makyou hyoushou', '魔鏡氷晶', 'まきょうひょうしょう'], ['ice', 'chidori', 'water mirror technique']],
  'Sand Binding Coffin': [['sand coffin', 'sabaku kyu', 'sabaku kyuu', 'さばくきゅう', '砂縛柩', 'sand cofin', 'coffin'], ['sand binding prison', 'sand', 'sabaku ro', '砂縛牢', 'sand shield']],
  'Shadow Imitation Technique': [['kagemane', 'shadow posession', 'kage mane no jutsu', 'shadow possesion'], ['shadow clone', 'kage bunshin']],
}
let bad = 0
for (const [n, [yes, no]] of Object.entries(cases)) { assert(get(n), n); for (const [l, want] of [[yes, true], [no, false]]) for (const g of l) if (M.accept(g, get(n), all) !== want) { bad++; console.log('FAIL', n, '|', g, 'want', want, M.score(g, get(n))) } }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)
