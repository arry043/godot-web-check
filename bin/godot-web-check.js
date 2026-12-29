#!/usr/bin/env node
import { parseArgs } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { toJunitXml } from '../lib/junit.js';

const HELP = `godot-web-check <export folder> [options]

Opens a Godot web export in headless Chrome and checks that it starts, that every file it asks for is
there, and that nothing goes wrong on the console. With --cases it plays the game and checks that too.

  --cases FILE      what to do and what to expect, as .json, or .mjs with a default export
  --out DIR         save screenshots, console logs and the last status of each case
  --page FILE       the game's page, when it is not index.html
  --boot-only       leave the cases out
  --browser FILE    the Chrome, Chromium or Edge to use (or set CHROME)
  --gpu, --no-gpu   real graphics, or software (default: the GPU on Windows, software elsewhere)
  --no-isolation    leave out the two headers that an export with threads needs
  --allow-skips     exit 0 when the machine was too busy to judge something
  --json            print the results as JSON
  --junit FILE      write the results as JUnit XML
  --serve [PORT]    only serve the folder, to look at it yourself (default port 8060)
  --help            this text

Exit code: 0 passed, 1 the game failed, 2 the check could not run, 3 nothing failed but the machine
was too busy to judge everything.
`;

async function main() {
  // --serve takes an optional value, which parseArgs has no way to say.
  const argv = process.argv.slice(2);
  const s = argv.indexOf('--serve');
  let port = 8060;
  if (s >= 0 && /^\d+$/.test(argv[s + 1] || '')) [port] = argv.splice(s + 1, 1).map(Number);
  const { values: v, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      cases: { type: 'string' }, out: { type: 'string' }, page: { type: 'string', default: 'index.html' },
      browser: { type: 'string' }, 'boot-only': { type: 'boolean' }, gpu: { type: 'boolean' }, 'no-gpu': { type: 'boolean' },
      'no-isolation': { type: 'boolean' }, 'allow-skips': { type: 'boolean' }, json: { type: 'boolean' }, junit: { type: 'string' },
      serve: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (v.help) { process.stdout.write(HELP); return 0; }
  if (positionals.length !== 1) { process.stderr.write(HELP); return 2; }
  const [dir] = positionals;
  const { check, serve } = await import('../index.js');

  if (v.serve) {
    const { url } = await serve(dir, { port, page: v.page, isolate: !v['no-isolation'] });
    console.log(`${path.resolve(dir)} is at ${url} (ctrl-c to stop)`);
    return new Promise(() => {});
  }
  let config = {};
  if (v.cases) {
    const file = path.resolve(v.cases);
    config = /\.m?js$/.test(file) ? (await import(pathToFileURL(file).href)).default : JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  const options = {
    config, page: v.page, out: v.out, browser: v.browser, bootOnly: !!v['boot-only'], isolate: !v['no-isolation'],
    log: v.json ? () => {} : console.log,
  };
  if (v.gpu || v['no-gpu']) options.gpu = !!v.gpu;
  const r = await check(dir, options);
  if (v.junit) {
    const outFile = path.resolve(v.junit);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, toJunitXml(r), 'utf8');
  }
  if (v.json) console.log(JSON.stringify(r, null, 1));
  else console.log(`\n${r.status.toUpperCase()}: ${r.results.length} checks, ${r.failed} failed, ${r.skipped} skipped`);
  return r.status === 'failed' ? 1 : r.status === 'skipped' && !v['allow-skips'] ? 3 : 0;
}

main().then((code) => { process.exitCode = code; }, (e) => {
  console.error(`godot-web-check: ${e.message}`);
  process.exitCode = 2;
});
