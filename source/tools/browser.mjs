/* Управление скрытым Edge или Chrome без сторонних пакетов */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function browser(flags = []) {
  const exe = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p));
  if (!exe) throw new Error('Не найден Edge или Chrome. Укажите путь в переменной BROWSER.');
  const prof = mkdtempSync(join(tmpdir(), 'fort-'));
  const br = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--allow-file-access-from-files', '--hide-scrollbars', ...flags, 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 100 && !port; i++) { await sleep(150); try { port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  const pg = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const wait = new Map();
  ws.onclose = () => { for (const [, no] of wait.values()) no(new Error('Браузер закрыл соединение')); wait.clear(); };
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else if (m.method === 'Runtime.exceptionThrown') console.error('JS:', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const cdp = (method, params = {}) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
  const js = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  return { cdp, js, open: async f => { await cdp('Page.navigate', { url: pathToFileURL(f).href }); await sleep(900); },
    close: async () => { ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' })); await sleep(700); br.kill(); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch {} } };
}
