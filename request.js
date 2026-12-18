'use strict';

function plan(query, limit, schema, catalogue, texts) {
  const {minimum, maximum} = schema.properties.maxResults;
  if (!Number.isInteger(limit) || limit < minimum || limit > maximum)
    throw Error(`Enter a whole number from ${minimum} to ${maximum}.`);
  if (typeof query !== 'string' || /[<>]/.test(query))
    throw Error('Use plain text without angle brackets.');
  const input = {query: query.trim().replace(/\s+/gu, ' '), maxResults: limit};
  const needle = input.query.toLowerCase();
  let count = 0;
  const trace = catalogue.map((row, i) => {
    const fields = texts[i];
    if (!Object.values(fields).join(' ').toLowerCase().includes(needle))
      return {row, reason: 'No match'};
    if (++count > limit) return {row, reason: 'Past limit'};
    const field = Object.keys(fields).find(k => fields[k].toLowerCase().includes(needle));
    return {row, included: true, reason: !needle ? 'Included' : field ? 'In ' + field : 'Across fields'};
  });
  return {input, trace, rows: trace.filter(t => t.included).map(t => t.row)};
}

function samples(input, template) {
  const body = JSON.stringify(input);
  const url = 'https://api.apify.com/v2/acts/benthepythondev~leeds-open-data-scraper/run-sync-get-dataset-items?format=json';
  return {
    JSON: JSON.stringify(input, null, 2),
    Python: template.replace('__URL__', url).replace('__INPUT__', () => JSON.stringify(body)),
    curl: [
      'curl --fail-with-body --silent --show-error --max-time 315',
      '  -H "Authorization: Bearer ${APIFY_TOKEN:?Set APIFY_TOKEN}"',
      "  -H 'Content-Type: application/json'",
      "  --data-binary '" + body.replaceAll("'", "'\\''") + "'",
      "  '" + url + "'"
    ].join(' \\\n')
  };
}

if (typeof module !== 'undefined') module.exports = {plan, samples};
