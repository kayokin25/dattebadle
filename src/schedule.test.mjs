import assert from 'assert'
import { plan } from './schedule.mjs'
const items = (n, p) => Array.from({ length: n }, (_, i) => ({ id: p + i, char: 'c' + i })), c = { classic: items(185, 'a'), jutsu: items(3, 'j'), fanfic: [] }
const one = plan(null, c, 100)
assert.equal(one.days.classic.length, 400); assert.equal(new Set(one.days.classic.slice(0, 185)).size, 185, 'no repeats until everyone has played')
one.days.jutsu.forEach((x, i, l) => i && assert.notEqual(x, l[i - 1])); assert.deepEqual(one.days.fanfic, [])
const two = plan(one, { ...c, jutsu: items(9, 'j'), fanfic: items(4, 'f') }, 110)
for (const m of ['classic', 'jutsu']) assert.deepEqual(two.days[m].slice(0, 11), one.days[m].slice(0, 11), 'days up to today stay')
assert.ok(new Set(two.days.jutsu.slice(11, 20)).size > 6, 'new clips come in soon'); assert.equal(two.days.fanfic.length, 410); assert.ok(two.days.fanfic.every(Boolean))
assert.equal(two.start, 100)
const eyes = Array.from({ length: 90 }, (_, i) => ({ id: 'e' + i, char: 'c' + i % 30 })), e = plan(null, { eye: eyes }, 100).days.eye.map(id => 'c' + id.slice(1) % 30)
e.forEach((c, i) => assert.ok(!e.slice(Math.max(0, i - 14), i).includes(c), 'the same person does not come back within two weeks'))
console.log('schedule ok')
