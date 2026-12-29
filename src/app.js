const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const byId = id => CHARS.find(c => c.id === id)
const pic = (c, cls = 'face') => FACES.includes(c.id) ? `<img class="${cls}" src="faces/${c.id}.jpg" alt="">` : `<span class="${cls} noface" aria-hidden="true">${c.name.replace(/\(.*/, '').trim().split(' ').map(w => w[0]).join('').slice(0, 2)}</span>`
const count = (k, w) => `${k} ${w}${k === 1 ? '' : w === 'guess' ? 'es' : 's'}`
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const svg = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const ICON = {
  classic: '<path d="M4 5h16M4 12h16M4 19h16M9.500 5v14"/>',
  jutsu: '<path d="M12 12c0-1.400 2.200-1.300 2.400.4.3 2.300-3.400 3.300-5 1.400-2.100-2.600.3-6.500 3.800-6.300 4.400.3 6.100 5.300 3.700 8.600-3.100 4.100-10 3.400-12.200-1.100"/>',
  quote: '<path d="M5 17c3-1 4-3 4-6H5V6h5v5c0 4-2 7-5 8M14 17c3-1 4-3 4-6h-4V6h5v5c0 4-2 7-5 8"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3"/>',
  fanfic: '<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2Zm0 0v14"/>',
  flame: '<path fill="currentColor" d="M12 2c1 3-1 5-2.500 7C8.500 8.500 8 7.500 8 6c-2 2-3.500 5-3.500 8a7.500 7.500 0 0 0 15 0c0-3-1.500-5-3-6.500 0 1.500-.5 2.500-1.500 3C15 7 14.500 4 12 2Z"/>',
}
const NATURE = {
  Fire: '<path fill="currentColor" d="M12 2c1 3-1 5-2.500 7C8.500 8.500 8 7.500 8 6c-2 2-3.500 5-3.500 8a7.500 7.500 0 0 0 15 0c0-3-1.500-5-3-6.500 0 1.500-.5 2.500-1.500 3C15 7 14.500 4 12 2Z"/>',
  Wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13.500h15a3 3 0 1 1-3 3M3 18h7"/>',
  Lightning: '<path fill="currentColor" d="M13.500 2.500 5.500 13.500H11l-1.500 8L18.500 10H13z"/>',
  Earth: '<path fill="currentColor" d="M2 19.500 9 6l4.500 8L16 10.500l6 9z"/>',
  Water: '<path fill="currentColor" d="M12 3c3.200 4.200 6 7.300 6 11a6 6 0 0 1-12 0c0-3.700 2.800-6.800 6-11Z"/>',
  Yin: '<path fill="currentColor" d="M20 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10.500Z"/>',
  Yang: '<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.300 1.300M17.700 17.700 19 19M5 19l1.300-1.300M17.700 6.300 19 5"/>',
}
const natures = v => v[0] === 'None' ? 'None' : `<span class="nat" role="img" aria-label="${v.join(', ')}">${v.map(x => `<span title="${x}">${svg(NATURE[x])}</span>`).join('')}</span>`
const show = (key, v) => key === 'nature' ? natures(v) : v.join(', ')

// Days change at 00:00 Moscow time, no daylight saving.
const DAY = Math.floor((Date.now() + 108e5) / 864e5)
const today = m => { const l = SCHEDULE.days[m]; return l?.length ? CONTENT[m].find(x => x.id === l[Math.max(0, DAY - SCHEDULE.start) % l.length]) : null }
const MODES = [['classic', 'Classic', 'Who is today’s character?'], ['jutsu', 'Jutsu', 'Who is using this jutsu?'], ['quote', 'Quote', 'Who said this?'], ['eye', 'Eye', 'Whose eye is this?'], ['fanfic', 'Fanfic', 'Who says this in the fic?']].filter(([k]) => today(k))

// Progress lives in this browser: {day, play: {mode: {id, g: [guesses], tech, said, open: [opened hints]}}, streak: {mode: [length, last day]}}
let saved = {}
try { saved = JSON.parse(localStorage.dattebadle) || {} } catch {}
const S = { mode: MODES[0][0], busy: null }
for (const [m] of MODES) {
  const item = today(m), p = saved.day === DAY && saved.play?.[m]?.id === item.id ? saved.play[m] : {}, [n, last] = saved.streak?.[m] || [0, 0]
  S[m] = { ...item, answer: byId(item.char), guesses: (p.g || []).map(byId).filter(Boolean), tech: p.tech || null, said: p.said || '', open: p.open || [], colour: false, streak: last >= DAY - 1 ? n : 0, last }
}
const hintsOf = m => [[5, 'Said to', S[m].to], m === 'fanfic' ? [10, 'Place', S[m].place] : [10, 'Arc', S[m].arc]]
const save = () => { try { localStorage.dattebadle = JSON.stringify({ day: DAY, play: Object.fromEntries(MODES.map(([m]) => [m, { id: S[m].id, g: S[m].guesses.map(c => c.id), tech: S[m].tech, said: S[m].said, open: S[m].open }])), streak: { ...saved.streak, ...Object.fromEntries(MODES.map(([m]) => [m, [S[m].streak, S[m].last]])) } }) } catch {} }
const JUTSU = S.jutsu && NAMES.find(n => n[0] === S.jutsu.title)
const solved = m => S[m].guesses.includes(S[m].answer)
const doneModes = () => MODES.filter(([k]) => solved(k)).length
const misses = m => S[m].guesses.filter(c => c !== S[m].answer)

const left = () => { const s = Math.floor((864e5 - (Date.now() + 108e5) % 864e5) / 1000); return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':') }

const check = (guess, answer, [key, , order]) => {
  const g = guess[key], a = answer[key], shared = g.filter(x => a.includes(x)).length
  if (shared === g.length && shared === a.length) return { s: 'hit', mark: '✓', say: 'match' }
  if (order && order.includes(a[0]) && order.includes(g[0])) { const up = order.indexOf(a[0]) > order.indexOf(g[0]); return { s: 'miss', dir: up ? 1 : -1, mark: up ? '↑' : '↓', say: key === 'arc' ? (up ? 'later' : 'earlier') : (up ? 'higher' : 'lower') } }
  return shared ? { s: 'near', mark: '≈', say: 'partial match' } : { s: 'miss', mark: '✕', say: 'no match' }
}
// Everything the guesses have proved about one attribute: [state, html] or the ruled-out values.
const deduce = (gs, ans, col) => {
  const [k, , order] = col, rs = gs.map(g => [g, check(g, ans, col)])
  if (rs.some(r => r[1].s === 'hit')) return { s: 'hit', html: show(k, ans[k]) }
  const out = [...new Set(rs.filter(r => r[1].s === 'miss').flatMap(r => r[0][k]))]
  if (order) {
    const at = d => rs.filter(r => r[1].dir === d).map(r => order.indexOf(r[0][k][0])), lo = Math.max(-1, ...at(1)), hi = Math.min(order.length, ...at(-1))
    const words = [lo >= 0 && `${k === 'arc' ? 'after' : 'above'} ${order[lo]}`, hi < order.length && `${k === 'arc' ? 'before' : 'below'} ${order[hi]}`].filter(Boolean)
    return words.length ? { s: 'near', html: words.join(', ') } : { out }
  }
  const near = rs.filter(r => r[1].s === 'near').map(r => r[0][k].filter(x => !out.includes(x))).sort((a, b) => a.length - b.length)[0]
  return near ? { s: 'near', html: (near.length > 1 ? 'some of ' : 'has ') + show(k, near), out } : { out }
}

const summary = (gs, ans) => {
  const ds = COLS.map(c => [c, deduce(gs, ans, c)]), known = ds.filter(d => d[1].html), out = ds.filter(d => !d[1].html).flatMap(([c, d]) => (d.out || []).map(x => x === 'None' ? `no ${c[1].toLowerCase()}` : x))
  if (!gs.length) return ''
  return `<details class="sum" ${innerWidth > 760 || S.sumOpen ? 'open' : ''}><summary>What you know <span>${known.filter(d => d[1].s === 'hit').length} of 10</span></summary><ul>${known.map(([c, d]) => `<li class="${d.s}"><small>${c[1]}</small>${d.html}</li>`).join('')}</ul>${out.length ? `<p>Ruled out: ${out.join(', ')}</p>` : ''}</details>`
}
const card = (g, ans, fresh) => `<article class="card ${fresh ? 'fresh' : ''}"><div class="who">${pic(g)}<h3>${g.name}</h3></div><ul class="cells" tabindex="0" aria-label="${g.name}, attributes">${COLS.map((c, i) => { const r = check(g, ans, c); return `<li style="--i:${i}"><div class="chip ${r.s}"><small>${c[1]}</small><b>${show(c[0], g[c[0]])}</b><i role="img" aria-label="${r.say}">${r.mark}</i></div></li>` }).join('')}</ul></article>`

function classicBoard(fresh) {
  const { guesses: gs, answer } = S.classic, known = fresh ? gs.slice(0, -1) : gs
  return summary(known, answer) + `<div class="cards">${[...gs].reverse().map((g, i) => card(g, answer, fresh && !i)).join('')}</div>` +
    (gs.length ? `<ul class="legend" aria-label="Nature icons">${Object.keys(NATURE).map(n => `<li>${svg(NATURE[n])}${n}</li>`).join('')}</ul>` : '')
}
function jutsuBoard() {
  const j = S.jutsu, won = solved('jutsu'), blur = won ? 0 : Math.max(.3, 2.600 - misses('jutsu').length * .28)
  return `<figure class="stage"><div class="screen clip ${won ? 'clear' : ''} ${j.wide ? '' : 'old'}" style="--blur:${blur};--grey:${won || j.colour ? 0 : 1}"><video src="jutsu/${j.id}.mp4" muted loop autoplay playsinline aria-label="Clip of a jutsu"></video></div>
    <figcaption>${won ? '' : `<label class="switch"><input type="checkbox" data-colour ${j.colour ? 'checked' : ''}><span></span>Colour</label>`}<button class="quiet" data-pause>Pause</button><p>${won ? '' : 'Each miss makes the clip clearer'}</p></figcaption></figure>`
}
function bonus() {
  const j = S.jutsu
  return `<section class="panel"><h2>Bonus: name the jutsu</h2>${j.tech
    ? `<p class="tech" role="status"><strong>${JUTSU[0]}</strong><span lang="ja">${JUTSU[1]}</span> ${JUTSU[2]}</p><p>${j.tech === 'ok' ? `“${esc(j.said)}” counts.` : 'No bonus today.'}</p>`
    : `<form data-tech><label for="tech">English, romaji, kanji or kana. Close spellings count.</label><div class="row"><input id="tech" autocomplete="off" placeholder="Jutsu name"><button class="btn">Check</button></div><p role="status">${j.said ? `“${esc(j.said)}” is not it. Try again.` : ''}</p><button type="button" class="quiet" data-reveal>Show the answer</button></form>`}</section>`
}
function quoteBoard(m) {
  const q = S[m], k = misses(m).length, won = solved(m)
  return `<figure class="panel saying"><blockquote>${esc(q.text)}</blockquote><ul class="hints">${hintsOf(m).map(([at, t, v], i) => `<li>${won || q.open.includes(i) ? `<b>${t}:</b> ${esc(v)}` : k >= at ? `<button class="btn small" data-hint="${i}">Show hint: ${t.toLowerCase()}</button>` : `<b>${t}:</b> hint after ${at} misses`}</li>`).join('')}</ul>${won && q.fic ? `<p>From <cite>${esc(q.fic)}</cite></p>` : ''}${won && q.link ? `<p><a href="${esc(q.link)}" target="_blank" rel="noopener noreferrer">Read the fic</a></p>` : ''}</figure>`
}
function eyeBoard() {
  const won = solved('eye'), e = S.eye, zoom = won ? 1 : Math.max(e.min, e.zoom - misses('eye').length * (e.zoom - e.min) / 7) // at e.min the second eye is still outside the frame
  return `<figure class="stage"><div class="screen" style="aspect-ratio:${e.ar};width:min(100%,${Math.round(450 * e.ar)}px);margin:auto"><img src="eyes/${e.file}" alt="Close-up of an eye" style="transform-origin:${e.x}% ${e.y}%;transform:scale(${zoom})"></div><figcaption><p>${won ? '' : 'Each miss zooms out'}</p></figcaption></figure>`
}
const missList = m => `<ul class="misses" aria-label="Wrong guesses">${misses(m).reverse().map(c => `<li>${pic(c)}<span>${c.name}</span><b role="img" aria-label="wrong">✕</b></li>`).join('')}</ul>`
function won(m) {
  const c = S[m].answer, next = MODES.find(([k]) => !solved(k))
  return `<section class="panel win" tabindex="-1" aria-label="Solved">${pic(c, 'winface')}<div><h2>${c.name}</h2><p>Solved in ${count(S[m].guesses.length, 'guess')}. ${count(S[m].streak, 'day')} in a row.</p>${next ? `<button class="btn" data-go="${next[0]}">Play ${next[1]}</button>` : '<button class="btn" data-results>See today’s results</button>'}</div></section>`
}

function results() {
  const n = doneModes(), total = MODES.reduce((a, [k]) => a + (solved(k) ? S[k].guesses.length : 0), 0)
  $('#results').innerHTML = `<button class="close" data-close aria-label="Close">✕</button><h2>${n === MODES.length ? 'All solved!' : `${n} of ${MODES.length} solved`}</h2>
    <ul>${MODES.map(([k, t]) => solved(k)
      ? `<li>${pic(S[k].answer)}<div><small>${t}</small><b>${S[k].answer.name}</b>${k === 'jutsu' && S.jutsu.tech === 'ok' ? '<small>and named the jutsu</small>' : ''}</div><span>${count(S[k].guesses.length, 'guess')}</span><span class="fl">${svg(ICON.flame)}<span class="sr">Streak</span>${S[k].streak}</span></li>`
      : `<li class="todo"><span class="face">${svg(ICON[k])}</span><div><small>${t}</small><b>Not solved yet</b></div><button class="btn small" data-go="${k}">Play</button></li>`).join('')}</ul>
    ${n ? `<p class="total"><b>${count(total, 'guess')}</b> in total</p><button class="btn wide" data-copy>Copy results</button>` : ''}<p class="next">New characters in <span data-count>${left()}</span></p>`
  if (!$('#results').open) $('#results').showModal()
}
const shareText = () => `Dattebadle, ${new Date(Date.now() + 108e5).toISOString().slice(0, 10)}\n` + MODES.map(([k, t]) => `${t}: ${solved(k) ? S[k].guesses.length + (k === 'jutsu' && S.jutsu.tech === 'ok' ? ' + jutsu named' : '') : 'not solved'}`).join('\n')

function render({ focus, fresh } = {}) {
  const m = S.mode, done = solved(m) && !fresh
  const at = $('.cells')?.scrollLeft || 0
  $('[data-modes]').innerHTML = MODES.map(([k, t]) => `<button data-go="${k}" ${k === m ? 'aria-current="page"' : ''}>${svg(ICON[k])}<span>${t}</span>${solved(k) && !(fresh && k === m) ? '<em role="img" aria-label="solved">✓</em>' : ''}</button>`).join('')
  $('[data-prompt]').textContent = MODES.find(x => x[0] === m)[2]
  $('[data-guess]').hidden = done
  $('[data-tries]').textContent = count(S[m].guesses.length, 'guess')
  $('[data-streak]').innerHTML = `${svg(ICON.flame)}<b>${S[m].streak}</b> day streak`
  $('[data-progress]').textContent = `Results ${doneModes() - (fresh && solved(m) ? 1 : 0)}/${MODES.length}`
  const board = m === 'classic' ? classicBoard(fresh) : m === 'jutsu' ? jutsuBoard() : m === 'eye' ? eyeBoard() : quoteBoard(m)
  $('[data-board]').innerHTML = m === 'classic' ? (done ? won(m) : '') + board : board + (done ? won(m) + (m === 'jutsu' ? bonus() : '') : '') + missList(m)
  if (!fresh) $$('.cells').forEach(x => x.scrollLeft = at)
  if (focus) $(focus)?.focus({ preventScroll: focus === '#name' })
}

// Attribute cards turn over one at a time; the summary and the win panel wait for the last one.
const STEP = 380
function settle() { if (!S.busy) return; S.busy.forEach(clearTimeout); S.busy = null; $$('.cells').forEach(x => x.scrollTo({ left: 0, behavior: 'instant' })); afterGuess() }
function afterGuess() {
  const win = solved(S.mode)
  render({ focus: win ? '.win' : '#name' })
  if (win && S.mode !== 'jutsu' && doneModes() === MODES.length) setTimeout(results, calm ? 0 : 900)
}
function guess(id) {
  settle()
  const m = S.mode, c = byId(id); if (!c || solved(m) || S[m].guesses.includes(c)) return
  S[m].guesses.push(c); if (c === S[m].answer) { S[m].streak++; S[m].last = DAY }
  save()
  if (m !== 'classic' || calm) return afterGuess()
  render({ fresh: true, focus: '#name' })
  const row = $('.fresh .cells')
  S.busy = COLS.map((_, i) => setTimeout(() => row.scrollTo({ left: Math.max(0, row.children[i].offsetLeft - row.clientWidth + row.children[i].offsetWidth), behavior: 'smooth' }), i * STEP))
  S.busy.push(setTimeout(() => row.scrollTo({ left: 0, behavior: 'smooth' }), 10 * STEP + 500), setTimeout(settle, 10 * STEP + 900))
}

const input = $('#name'), list = $('#names'); let hits = [], at = 0
const close = () => { list.hidden = true; hits = []; at = 0; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant') }
const paint = () => {
  const q = plain(input.value.trim()); if (!q) return close()
  hits = CHARS.filter(c => !S[S.mode].guesses.includes(c) && [c.name, ALIAS[c.id] || ''].some(n => (' ' + plain(n).replace('(', '')).includes(' ' + q)))
  at = Math.max(0, Math.min(at, hits.length - 1))
  list.innerHTML = hits.map((c, i) => `<li role="option" id="o${i}" data-pick="${c.id}" aria-selected="${i === at}">${pic(c)}${c.name}</li>`).join('') || '<li class="none">No such character here</li>'
  list.hidden = false; input.setAttribute('aria-expanded', 'true')
  if (hits.length) { input.setAttribute('aria-activedescendant', 'o' + at); $('#o' + at).scrollIntoView({ block: 'nearest' }) }
}
const pick = id => { input.value = ''; close(); guess(id) }
input.oninput = () => { at = 0; paint() }
input.onkeydown = e => {
  if (/^Arrow(Up|Down)$/.test(e.key) && hits.length) { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; paint() }
  if (e.key === 'Escape') close()
}
$('[data-guess]').onsubmit = e => { e.preventDefault(); if (hits[at]) pick(hits[at].id) }

let userPaused = false
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-pick],[data-pause],[data-reveal],[data-results],[data-close],[data-copy],[data-hint]')
  if (e.target.id === 'results') return e.target.close()
  if (!t) { if (!e.target.closest('[data-guess]')) close(); return }
  const d = t.dataset
  if (d.go) { if (S.busy) { S.busy.forEach(clearTimeout); S.busy = null } $('#results').close(); S.mode = d.go; userPaused = false; input.value = ''; close(); render({ focus: `[data-modes] [data-go="${d.go}"]` }); scrollTo(0, 0) }
  if (d.pick) pick(d.pick)
  if ('pause' in d) { const v = $('video'); userPaused = !v.paused; userPaused ? v.pause() : v.play(); t.textContent = userPaused ? 'Play' : 'Pause' }
  if ('reveal' in d) { S.jutsu.tech = 'gave'; bonusDone() }
  if (d.hint) { S[S.mode].open.push(+d.hint); save(); render({ focus: '#name' }) }
  if ('results' in d) results()
  if ('close' in d) $('#results').close()
  if ('copy' in d) navigator.clipboard.writeText(shareText()).then(() => t.textContent = 'Copied', () => t.textContent = 'The browser blocked copying')
})
const bonusDone = () => { save(); render(); if (doneModes() === MODES.length) setTimeout(results, calm ? 0 : 900) }
document.addEventListener('change', e => { if ('colour' in e.target.dataset) { S.jutsu.colour = e.target.checked; $('.screen').style.setProperty('--grey', e.target.checked ? 0 : 1) } })
document.addEventListener('submit', e => {
  if (!('tech' in e.target.dataset)) return
  e.preventDefault(); const v = $('#tech').value.trim(); if (!v) return
  S.jutsu.said = v
  if (JutsuMatch.accept(v, JUTSU, NAMES)) { S.jutsu.tech = 'ok'; bonusDone() } else render({ focus: '#tech' })
})
document.addEventListener('toggle', e => { if (e.target.matches('.sum')) S.sumOpen = e.target.open }, true)
// All rows scroll together, so a column lines up across guesses on a phone.
document.addEventListener('scroll', e => { if (e.target.matches?.('.cells')) $$('.cells').forEach(x => { if (x !== e.target && Math.abs(x.scrollLeft - e.target.scrollLeft) > 1) x.scrollLeft = e.target.scrollLeft }) }, true)
// The clip must never stop by itself: some players ignore `loop` or pause a muted video.
const replay = v => { if (v.isConnected && !userPaused && !document.hidden) v.play().catch(() => {}) }
document.addEventListener('ended', e => { e.target.currentTime = 0; replay(e.target) }, true)
document.addEventListener('pause', e => setTimeout(replay, 200, e.target), true)
document.addEventListener('visibilitychange', () => $$('video').forEach(replay))

const tick = () => { if (Math.floor((Date.now() + 108e5) / 864e5) !== DAY) return location.reload(); $$('[data-count]').forEach(x => x.textContent = left()) }
tick(); setInterval(tick, 1000); render()
