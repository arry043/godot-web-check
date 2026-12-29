import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toJunitXml } from '../lib/junit.js';

describe('toJunitXml', () => {
  it('formats pass, fail, and skip results and escapes XML characters', () => {
    const report = {
      status: 'failed',
      failed: 1,
      skipped: 1,
      results: [
        { case: 'boot', verdict: 'pass', what: 'canvas & audio', detail: '' },
        { case: 'play', verdict: 'fail', what: 'hp < 0', detail: 'got "bad" & <err>' },
        { case: 'play', verdict: 'skip', what: "it's busy", detail: 'cpu > 85%' },
      ],
    };

    const xml = toJunitXml(report);

    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(xml, /<testsuites tests="3" failures="1" skipped="1">/);
    assert.match(xml, /<testsuite name="boot" tests="1" failures="0" skipped="0">/);
    assert.match(xml, /<testsuite name="play" tests="2" failures="1" skipped="1">/);
    assert.ok(xml.includes('name="canvas &amp; audio"'));
    assert.ok(xml.includes('name="hp &lt; 0"'));
    assert.ok(xml.includes('<failure message="got &quot;bad&quot; &amp; &lt;err&gt;">got &quot;bad&quot; &amp; &lt;err&gt;</failure>'));
    assert.ok(xml.includes('name="it&apos;s busy"'));
    assert.ok(xml.includes('<skipped message="cpu &gt; 85%" />'));
    assert.ok(xml.endsWith('</testsuites>\n'));
  });

  it('leaves out the characters XML cannot hold, such as the start of a colour code', () => {
    const xml = toJunitXml({ results: [{ case: 'boot', verdict: 'fail', what: 'console', detail: '\u001b[31mred' }] });
    assert.ok(xml.includes('<failure message="[31mred">'));
  });
});
