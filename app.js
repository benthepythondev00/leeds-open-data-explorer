const el = id => document.getElementById(id);
const query = el('query'), limit = el('limit');
const props = data.input.properties;
limit.min = props.maxResults.minimum;
limit.max = props.maxResults.maximum;
let selected = 0, language = 'JSON', snippets;

function group(id, change) {
  const buttons = [...el(id).querySelectorAll('button')];
  buttons.forEach((button, index) => button.onclick = () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    change(index, button.textContent);
  });
}

function node(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}

function inspect(index) {
  selected = index;
  const row = data.catalogue[index];
  [...el('list').children].forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  el('selected').textContent = row.title;
  el('publisher').textContent = row.organization_title + ' / ' + row.id;
  el('raw').textContent = JSON.stringify(row, null, 2);
  el('fields').replaceChildren();
  const priority = ['title', 'organization_title', 'resources_name', 'url', 'description'];
  const keys = [...new Set([...priority, ...data.row.required])];
  for (const key of keys) {
    const field = data.row.properties[key];
    const line = document.createElement('details');
    const heading = document.createElement('summary');
    heading.append(node('code', key), node('span', row[key] ?? 'null'));
    const path = field.description?.replace('.0.', '[0].') ?? 'Added by the Actor';
    const type = Array.isArray(field.type) ? field.type.join(' or ') : field.format ?? field.type;
    const help = {
      url: 'Only the first resource is linked. Its contents are separate from this row.',
      description: 'This comes from the first group. The query also searches dataset notes, which are absent from this row.',
      organization_title: 'Use this publisher field to separate Leeds from other councils after export.',
      scraped_at: 'Time of collection in UTC. The source file may be older.'
    };
    line.append(heading, node('p', path + ' / ' + type + '. ' + (help[key] || '')));
    line.open = key === 'resources_name';
    el('fields').append(line);
  }
}

function showCode() {
  el('snippet').textContent = snippets?.[language] ?? 'Correct the input to generate code.';
  el('copy').disabled = !snippets;
  el('copy').textContent = 'Copy ' + language;
  el('feedback').textContent = '';
  el('setup').textContent = {
    JSON: 'Paste into the Actor’s JSON input on Apify. Live runs use platform credits.',
    Python: 'Save as leeds.py. Python 3 previews the request. Set APIFY_TOKEN locally and add --live to run on Apify. Platform usage applies.',
    curl: 'Set APIFY_TOKEN in your shell. This Bash command starts a live Apify run and uses platform credits.'
  }[language];
}

function update() {
  const status = el('status');
  status.className = '';
  el('list').replaceChildren();
  let result;
  try {
    result = plan(query.value, limit.valueAsNumber, data.input, data.catalogue, data.search);
  } catch (error) {
    status.className = 'error';
    status.textContent = error.message;
    el('why').textContent = 'The inspector still shows the last selected sample.';
    snippets = null;
    showCode();
    return;
  }
  snippets = samples(result.input, data.template);
  showCode();
  status.textContent = `${result.rows.length} of ${result.trace.length} sample rows included`;
  result.trace.forEach(({row, reason}, i) => {
    const button = document.createElement('button');
    const title = node('span', row.title);
    title.append(node('small', row.organization_title));
    button.append(title, node('em', reason));
    button.onclick = () => {
      inspect(i);
      if (window.matchMedia('(max-width:760px)').matches) {
        el('inspector').focus();
        el('inspector').scrollIntoView({block: 'start'});
      }
    };
    el('list').append(button);
  });
  const first = result.trace.findIndex(t => t.included);
  inspect(first < 0 ? 0 : first);
  el('why').textContent = first < 0
    ? 'No sample match. Try “Northing” to match the notes. Live runs fail if the full response has no matches.'
    : 'Select a dataset to inspect it. Live results can differ. The query also searches notes, but skips publisher names.';
}

function reset() {
  query.value = props.query.default;
  limit.value = props.maxResults.default;
  update();
}
el('reset').onclick = reset;
query.oninput = limit.oninput = update;
group('languages', (_, name) => {language = name; showCode();});
group('views', i => ['map', 'raw', 'schemas'].forEach((id, j) => {el(id).hidden = i !== j;}));
el('schema').onchange = () => {el('definition').textContent = JSON.stringify(data[el('schema').value], null, 2);};
el('schema').onchange();
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('snippet').textContent);
    el('feedback').textContent = 'Copied to clipboard.';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(el('snippet'));
    el('feedback').textContent = 'Code selected. Use your device’s Copy command.';
  }
};
el('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([el('raw').textContent], {type:'application/json'}));
  link.download = data.catalogue[selected].id + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
reset();
