// Runs before Netlify's redirects and static files.
//   1. Returns the 404 page for internal files that live in the repository.
//   2. Sends old .html addresses to their clean address with a 301.
//
// The redirects are a fixed list of literal addresses. No destination ends in
// .html, so a redirect can never trigger another one. Admin pages, 404.html
// and /components/*.html are left out on purpose.

const BLOCKED_FOLDERS = ['/docs', '/claude outputs', '/_to_delete', '/netlify'];

const BLOCKED_FILES = new Set([
  '/claude.md',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/netlify.toml',
  '/accessibility toolbar code',
]);

const CLEAN_PAGES = [
  '/sherry-barrels',
  '/sherry-barrels-faq',
  '/whisky-sherry-barrels',
  '/rum-sherry-barrels',
  '/tequila-sherry-barrels',
  '/vodka-sherry-barrels',
  '/beer-sherry-barrels',
  '/blog',
  '/cookie-policy',
  '/legal-notice',
  '/privacy-policy',
  '/terms-of-use',
  '/terms-of-sale',
  '/es/barricas-jerez-sherry',
  '/es/faq-barricas-jerez',
  '/es/barricas-jerez-whisky',
  '/es/barricas-jerez-ron',
  '/es/barricas-jerez-tequila',
  '/es/barricas-jerez-vodka',
  '/es/barricas-jerez-cerveza',
  '/es/politica-de-cookies',
  '/es/aviso-legal',
  '/es/politica-de-privacidad',
  '/es/condiciones-de-uso',
  '/es/condiciones-de-venta',
];

const REDIRECTS = new Map([
  ...CLEAN_PAGES.map((page) => [`${page}.html`, page]),
  ['/index.html', '/'],
  ['/es/index.html', '/es/'],
  ['/post.html', '/blog'],
]);

// Netlify ignores letter case when it looks up files, so compare in lower case.
function normalise(pathname) {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // Malformed encoding: compare the address as it was sent.
  }
  path = path.toLowerCase().replace(/\/{2,}/g, '/');
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

export function isBlocked(path) {
  return (
    BLOCKED_FILES.has(path) ||
    BLOCKED_FOLDERS.some((folder) => path === folder || path.startsWith(`${folder}/`))
  );
}

export default async function siteGuard(request) {
  const url = new URL(request.url);
  const path = normalise(url.pathname);

  if (isBlocked(path)) {
    const page = await fetch(new URL('/404.html', url));
    return new Response(page.body, {
      status: 404,
      headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' },
    });
  }

  const target = REDIRECTS.get(path);
  if (target && (request.method === 'GET' || request.method === 'HEAD')) {
    return new Response(null, { status: 301, headers: { location: target + url.search } });
  }

  // Returning nothing lets Netlify carry on as normal.
}

export const config = {
  path: '/*',
  excludedPath: [
    '/images/*',
    '/public/*',
    '/css/*',
    '/js/*',
    '/videos/*',
    '/api/*',
    '/.netlify/*',
  ],
  onError: 'bypass',
};
