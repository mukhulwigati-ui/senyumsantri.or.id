// Canonical public brand verified on the production host.
export const SITE_URL = 'https://www.senyumsantri.or.id';
export const SITE_NAME = 'Pondok Matan Darussalam';
export const SITE_DOMAIN = 'senyumsantri.or.id';
export const SITE_IMAGE = SITE_URL + '/images/og-banner.jpg';

export function siteUrl(path = '/') {
  return new URL(path, SITE_URL).href;
}

export function safeDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

export function publicSlug(value: unknown): string | undefined {
  if (typeof value !== 'string' || value !== value.trim() || !value || value === '.' || value === '..' || /[\/?#%\\]/.test(value)) return undefined;
  return value;
}

export function textExcerpt(content: unknown, limit = 160): string {
  const text = typeof content === 'string' ? content : Array.isArray(content)
    ? content.flatMap(block => block?._type === 'block' && Array.isArray(block.children)
        ? [block.children.map((child: {text?: unknown}) => typeof child?.text === 'string' ? child.text : '').join('')]
        : []).join(' ')
    : '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const sliced = clean.slice(0, limit - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > limit / 2 ? sliced.slice(0, lastSpace) : sliced).trim() + '…';
}

export function publicImage(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return SITE_IMAGE;
  try {
    const url = new URL(value, SITE_URL);
    if (url.protocol !== 'https:' || url.username || url.password) return SITE_IMAGE;
    if (url.hostname === 'cdn.sanity.io' && url.pathname.startsWith('/images/')) {
      url.searchParams.delete('auto');
      url.searchParams.set('fm', 'jpg');
      url.searchParams.set('w', '1200'); url.searchParams.set('h', '630');
      url.searchParams.set('fit', 'crop');
    }
    return url.href;
  } catch { return SITE_IMAGE; }
}

export function jsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
