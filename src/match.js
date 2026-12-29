// Lenient technique-name matching: English, romaji, kanji, kana, typos, partial names.
const JutsuMatch = (() => {
  const KANA = { きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo' }
  const rows = { '':'あいうえお',k:'かきくけこ',s:'さしすせそ',t:'たちつてと',n:'なにぬねの',h:'はひふへほ',m:'まみむめも',r:'らりるれろ',g:'がぎぐげご',z:'ざじずぜぞ',d:'だぢづでど',b:'ばびぶべぼ',p:'ぱぴぷぺぽ' }
  for (const [c, r] of Object.entries(rows)) [...r].forEach((k, i) => KANA[k] = c + 'aiueo'[i])
  Object.assign(KANA, { や:'ya',ゆ:'yu',よ:'yo',わ:'wa',を:'o',ん:'n',っ:'',ー:'' })
  const kana = s => {
    s = s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
    let o = ''
    for (let i = 0; i < s.length; i++) {
      const two = s.slice(i, i + 2)
      if (KANA[two] !== undefined && two.length === 2) { o += KANA[two]; i++ } else o += KANA[s[i]] ?? s[i]
    }
    return o
  }
  // Folds spelling variants (Hepburn, Kunrei, doubled or missing long vowels) onto one form.
  const norm = s => kana(s.normalize('NFKC')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z]+/g, ' ').replace(/ou/g, 'o').replace(/tch/g, 'ch').replace(/dz|dj|j/g, 'z').replace(/zy/g, 'z')
    .replace(/sh/g, 's').replace(/sy/g, 's').replace(/ch|ty/g, 't').replace(/ts/g, 't').replace(/f/g, 'h').replace(/(.)\1+/g, '$1').trim()
  const stop = new Set(['no', 'jutsu', 'technique', 'the', 'of', 'art', 'style', 'release', 'ninja', 'secret', 'and', 'a', 'to'].map(norm))
  const toks = s => norm(s).split(' ').filter(t => t && !stop.has(t))
  const lev = (a, b) => {
    let p = [...Array(b.length + 1).keys()]
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c }
    return p[b.length]
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length)
  const isKanji = s => /[\u4e00-\u9fff]/.test(s)
  const core = s => s.normalize('NFKC').replace(/の術|術|[\s・:：、。]/g, '')
  const weight = t => Math.min(t.length, 8)
  const cover = (from, to) => { // share of `from` found, fuzzily, in `to`
    let hit = 0, all = 0
    for (const t of from) {
      const best = Math.max(0, ...to.map(u => t === u ? 1 : t.length > 3 && (u.startsWith(t) || (u.length > 3 && t.startsWith(u))) ? .95 : sim(t, u)))
      all += weight(t); if (best >= .7) hit += weight(t) * best
    }
    return all ? hit / all : 0
  }
  const score = (guess, aliases) => { // {p: how much of the guess fits, c: how much of the name is covered}
    let best = { p: 0, c: 0 }
    const keep = (p, c) => { if (p + c / 10 > best.p + best.c / 10) best = { p, c } }
    if (isKanji(guess)) {
      const g = core(guess)
      for (const a of aliases.filter(isKanji)) { const k = core(a); if (k.includes(g) && g.length > 1) keep(1, g.length / k.length); else keep(sim(g, k), sim(g, k)) }
      return best
    }
    const g = toks(guess), gj = g.join('')
    if (gj.length < 3) return best
    for (const a of aliases.filter(a => !isKanji(a))) {
      const t = toks(a), tj = t.join(''); if (!tj) continue
      keep(cover(g, t), cover(t, g))
      keep(sim(gj, tj), sim(gj, tj))
      if (gj.length > 4 && tj.includes(gj)) keep(1, gj.length / tj.length)
    }
    return best
  }
  // A guess fails when it is really the full name of some other technique.
  const accept = (guess, answer, all) => {
    const s = score(guess, answer), g = toks(guess)
    if (g.length === 1 && g[0].length < 4 && s.c < .5) return false
    if (s.p >= .9 && s.c >= .5) return true
    if (s.p < .4) return false
    // One common word ("sand", "ice") names nothing in particular.
    if (g.length === 1 && all.filter(o => o.some(a => toks(a).includes(g[0]))).length >= 5) return false
    return !all.some(o => o[0] !== answer[0] && (x => x.p >= .85 && x.c >= .85)(score(guess, o)))
  }
  return { accept, score, norm }
})()
if (typeof module !== 'undefined') module.exports = JutsuMatch
