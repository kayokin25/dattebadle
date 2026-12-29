// Cuts 240x240 portraits: node tools/crop.mjs id:frame.jpg:centreX,centreY,side ...   (percent of width, height, width)
import { spawn, execSync } from 'child_process'
import fs from 'fs'
import os from 'os'
const sl = ms => new Promise(r => setTimeout(r, ms)), prof = fs.mkdtempSync(os.tmpdir() + '/crop-'), port = 9379
const e = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
try {
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); break } catch { await sl(250) } }
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  for (const [n, a] of process.argv.slice(2).entries()) {
    const [id, file, box] = a.split(':'), [cx, cy, side] = box.split(',').map(x => x / 100), src = fs.readFileSync(new URL('inbox/' + file, import.meta.url)).toString('base64')
    const v = await new Promise(r => { ws.onmessage = m => r(JSON.parse(m.data).result.result.value); ws.send(JSON.stringify({ id: n + 1, method: 'Runtime.evaluate', params: { awaitPromise: true, returnByValue: true, expression: `(async()=>{const i=new Image();i.src='data:image/jpeg;base64,${src}';await i.decode();const s=Math.min(i.width*${side},i.height),x=Math.max(0,Math.min(i.width-s,i.width*${cx}-s/2)),y=Math.max(0,Math.min(i.height-s,i.height*${cy}-s/2)),c=document.createElement('canvas');c.width=c.height=240;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,x,y,s,s,0,0,240,240);return c.toDataURL('image/jpeg',.86).split(',')[1]})()` } })) })
    fs.writeFileSync(new URL(`../media/faces/${id}.jpg`, import.meta.url), Buffer.from(v, 'base64'))
  }
  ws.close()
} finally { try { execSync(`taskkill /PID ${e.pid} /T /F`, { stdio: 'ignore' }) } catch {} await sl(500); try { fs.rmSync(prof, { recursive: true, force: true }) } catch {} }
