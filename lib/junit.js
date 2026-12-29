const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function escapeXml(value) {
  return String(value ?? '')
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function toJunitXml(report) {
  const results = Array.isArray(report?.results) ? report.results : [];
  const suites = new Map();

  for (const r of results) {
    const suiteName = r.case || 'default';
    if (!suites.has(suiteName)) suites.set(suiteName, []);
    suites.get(suiteName).push(r);
  }

  const totalTests = results.length;
  const totalFailures = results.filter((r) => r.verdict === 'fail').length;
  const totalSkipped = results.filter((r) => r.verdict === 'skip').length;

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites tests="${totalTests}" failures="${totalFailures}" skipped="${totalSkipped}">`,
  ];

  for (const [suiteName, items] of suites) {
    const tests = items.length;
    const failures = items.filter((r) => r.verdict === 'fail').length;
    const skipped = items.filter((r) => r.verdict === 'skip').length;
    const escapedSuite = escapeXml(suiteName);

    lines.push(
      `  <testsuite name="${escapedSuite}" tests="${tests}" failures="${failures}" skipped="${skipped}">`,
    );

    for (const item of items) {
      const name = escapeXml(item.what || 'check');
      const detail = escapeXml(item.detail || '');

      if (item.verdict === 'fail') {
        lines.push(`    <testcase classname="${escapedSuite}" name="${name}">`);
        lines.push(`      <failure message="${detail || name}">${detail}</failure>`);
        lines.push('    </testcase>');
      } else if (item.verdict === 'skip') {
        lines.push(`    <testcase classname="${escapedSuite}" name="${name}">`);
        lines.push(`      <skipped message="${detail || 'skipped'}" />`);
        lines.push('    </testcase>');
      } else {
        lines.push(`    <testcase classname="${escapedSuite}" name="${name}" />`);
      }
    }

    lines.push('  </testsuite>');
  }

  lines.push('</testsuites>');
  return lines.join('\n') + '\n';
}
