import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toJUnit } from '../lib/junit.js';

test('a pass, a fail and a skip come out as JUnit, with the text escaped', () => {
  const xml = toJUnit({
    status: 'failed', failed: 1, skipped: 1,
    results: [
      { case: 'boot', verdict: 'pass', what: 'the engine starts', detail: '' },
      { case: 'play', verdict: 'fail', what: 'hp < 5 & "alive"', detail: 'got <0> & "dead"' },
      { case: 'play', verdict: 'skip', what: 'sound reaches the speakers', detail: 'too busy' },
    ],
  });
  assert.match(xml, /<testsuites tests="3" failures="1" skipped="1">/);
  assert.match(xml, /<testcase classname="boot" name="the engine starts"\/>/);
  assert.match(xml, /name="hp &lt; 5 &amp; &quot;alive&quot;"/);
  assert.match(xml, /<failure message="got &lt;0&gt; &amp; &quot;dead&quot;">/);
  assert.match(xml, /<skipped message="too busy"\/>/);
  assert.ok(!xml.includes('hp < 5'));
});

test('no checks is still a file a reader can open', () => {
  const xml = toJUnit({ status: 'passed', failed: 0, skipped: 0, results: [] });
  assert.match(xml, /tests="0" failures="0" skipped="0"/);
});
