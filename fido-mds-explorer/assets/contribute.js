const example = document.getElementById('mds-example-json');
const copyButton = document.getElementById('mds-example-copy');
const status = document.getElementById('mds-example-status');
async function loadExample() {
  const download = document.querySelector('.mds-example-actions a[download]');
  const response = await fetch(download.href);
  if (!response.ok) throw Error('Template unavailable');
  const json = await response.text();
  const highlighted = document.createDocumentFragment();
  const tokens = /"(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
  let offset = 0;
  for (const match of json.matchAll(tokens)) {
    highlighted.append(json.slice(offset, match.index));
    const token = document.createElement('span');
    token.className = match[1] ? 'mds-json-key' : match[0].startsWith('"') ? 'mds-json-string' : 'mds-json-literal';
    token.textContent = match[0];
    highlighted.append(token);
    offset = match.index + match[0].length;
  }
  highlighted.append(json.slice(offset));
  example.replaceChildren(highlighted);

  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(json);
      status.textContent = 'JSON copied.';
    } catch {
      status.textContent = 'Clipboard unavailable. Select the example or download the template.';
    }
  });

  document.getElementById('mds-example-preview').hidden = false;
}

loadExample().catch(() => {
  status.textContent = 'The example could not load. You can still download the template.';
});
