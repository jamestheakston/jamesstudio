// James Studio maintenance page for Cloudflare Pages.
// Place at functions/_middleware.js. To bring the site back, set MAINTENANCE_ON to false and redeploy.

const MAINTENANCE_ON = true; // true shows this page, false shows your site
const BACK_BY = "We expect to be back on Friday 1 January 2027 at 10:35am GMT.";
const RETRY_AFTER_SECONDS = 3600;

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Security maintenance | James Studio</title>
<link rel="icon" href="/assets/favicon.ico">
<style>
  :root { color-scheme: light; }
  body { background: #fff; color: #111; font-family: system-ui, sans-serif; text-align: center; max-width: 32rem; margin: 20vh auto; padding: 0 1.5rem; line-height: 1.5; }
</style>
</head>
<body>
  <p><strong>James Studio</strong></p>
  <main>
    <h1>Down for security maintenance</h1>
    <p>We detected a security issue and have taken the website offline as a precaution while we investigate and fix it.</p>
    <p>Pages and online features are unavailable during this time. Please don’t submit any information until the site is back.</p>
    ${BACK_BY ? `<p>${BACK_BY}</p>` : ""}
  </main>
  <footer>Thank you for your patience.</footer>
</body>
</html>`;

const FAVICON = /^\/assets\/favicon\.[^/]+$/i; // any /assets/favicon.*

export function onRequest(context) {
  if (!MAINTENANCE_ON) return context.next();

  // Let icon files through so the browser tab still shows the logo.
  if (FAVICON.test(new URL(context.request.url).pathname)) return context.next();

  return new Response(page, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(RETRY_AFTER_SECONDS),
    },
  });
}
