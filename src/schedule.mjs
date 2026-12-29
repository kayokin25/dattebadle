// Which item plays on which day. Days up to today are never changed, so adding content cannot swap a running puzzle.
export const DAY = () => Math.floor((Date.now() + 108e5) / 864e5) // Moscow days
export function plan(old, content, day, ahead = 400, rnd = Math.random) {
  const start = old?.start ?? day, days = {}, taken = {}
  for (const [mode, items] of Object.entries(content)) {
    const past = (old?.days[mode] || []).slice(0, day - start + 1), list = past.length === day - start + 1 ? [...past] : Array(day - start + 1).fill(null).map((_, i) => past[i] ?? null)
    if (!items.length) { days[mode] = []; continue }
    const last = new Map(list.map((id, i) => [id, i])), idx = list.flatMap((id, i) => id === null ? [i] : []); while (list.length < day - start + ahead) { idx.push(list.length); list.push(null) }
    for (const i of idx) {
      // Longest unused first; on a tie prefer someone who is not today's answer in another mode, then chance.
      const age = x => Math.max(0, i - (last.get(x.id) ?? -Infinity)), pool = items.map(x => [Math.min(age(x), 1e6), !taken[i]?.has(x.char), rnd(), x]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]), x = pool[0][3]
      list[i] = x.id; last.set(x.id, i)
    }
    list.forEach((id, i) => (taken[i] ||= new Set()).add(items.find(x => x.id === id)?.char))
    days[mode] = list
  }
  return { start, days }
}
