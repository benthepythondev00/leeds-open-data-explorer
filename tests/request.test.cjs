const test = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {plan, samples} = require('../request');
const catalogue = require('../examples/catalogue.json');
const fields = require('../examples/search.json');
const schema = require('../schema/input.json');
const preview = (query, limit) => plan(query, limit, schema, catalogue, fields);

test('filter on the hidden notes before applying the output cap', () => {
  const match = preview('  NORTHING  ', 1);
  assert.deepEqual(match.rows.map(row => row.id), ['2j7nj']);
  assert.equal(match.trace[2].reason, 'In notes');
  assert.equal(match.rows[0].description, null);
  assert.equal(preview('Sheffield City Council', 3).rows.length, 0);
  assert.equal(preview('local   election', 3).rows[0].id, '20jwj');
  assert.equal(preview('20jwj', 1).rows.length, 1);
  assert.equal(preview('', 1).trace[1].reason, 'Past limit');
});

test('reject invalid limits and markup without clamping', () => {
  for (const bad of [NaN, 0, 1001, -1, 1.5, '2']) assert.throws(() => preview('', bad));
  assert.throws(() => preview('<b>query</b>', 3));
  assert.equal(preview('', 1000).rows.length, 3);
});

test('Python and Bash transmit the exact query as data', () => {
  const input = preview("£250 O'Brien $(printf injected) $& \"notes\" \\ Leeds", 3).input;
  const code = samples(input, readFileSync('sample.py.in', 'utf8'));
  const py = execFileSync('python3', ['-c', code.Python], {encoding:'utf8'});
  assert.deepEqual(JSON.parse(py).input, input);
  const bash = 'curl() { while [ "$1" != "--data-binary" ]; do shift; done; printf "%s" "$2"; }\n' + code.curl;
  const sent = execFileSync('bash', ['-ec', bash], {env:{APIFY_TOKEN:'fixture'}, encoding:'utf8'});
  assert.deepEqual(JSON.parse(sent), input);
});
