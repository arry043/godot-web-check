// The report as JUnit XML, for GitLab, Jenkins and the like. One testcase per check,
// grouped by case in the classname, so a failure names the case it came from.

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export function toJUnit(report) {
  const results = report.results || [];
  const failed = results.filter((r) => r.verdict === 'fail').length;
  const skipped = results.filter((r) => r.verdict === 'skip').length;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites tests="${results.length}" failures="${failed}" skipped="${skipped}">`,
    `  <testsuite name="godot-web-check" tests="${results.length}" failures="${failed}" skipped="${skipped}">`,
  ];
  for (const r of results) {
    const name = esc(r.what);
    const classname = esc(r.case);
    if (r.verdict === 'fail') {
      lines.push(`    <testcase classname="${classname}" name="${name}">`,
        `      <failure message="${esc(r.detail || r.what)}">${esc(r.detail || '')}</failure>`,
        '    </testcase>');
    } else if (r.verdict === 'skip') {
      lines.push(`    <testcase classname="${classname}" name="${name}">`,
        `      <skipped message="${esc(r.detail || '')}"/>`,
        '    </testcase>');
    } else {
      lines.push(`    <testcase classname="${classname}" name="${name}"/>`);
    }
  }
  lines.push('  </testsuite>', '</testsuites>', '');
  return lines.join('\n');
}
