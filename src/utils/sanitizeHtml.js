const FORBIDDEN_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'style',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
]);

function isUnsafeUri(value) {
  if (!value) return false;
  const normalized = value.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  return normalized.startsWith('javascript:') || normalized.startsWith('data:text/html') || normalized.startsWith('vbscript:');
}

export function sanitizeHtml(dirtyHtml) {
  if (!dirtyHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return String(dirtyHtml);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(String(dirtyHtml), 'text/html');

  const elements = Array.from(doc.body.querySelectorAll('*'));
  for (const el of elements) {
    const tag = el.tagName.toLowerCase();
    if (FORBIDDEN_TAGS.has(tag)) {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === 'href' || name === 'src' || name === 'xlink:href') && isUnsafeUri(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return doc.body.innerHTML;
}
