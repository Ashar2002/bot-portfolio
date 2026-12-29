import {readdirSync} from 'node:fs'

export function routes(): string[] {
  return readdirSync('snapshot', {recursive:true, encoding:'utf8'})
    .filter(file => /(^|[\\/])index\.html$/.test(file))
    .map(file => file.replaceAll('\\','/').replace(/\/?index\.html$/,''))
}

const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: data:",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "frame-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const head = '<meta http-equiv="Content-Security-Policy" content="'+policy+'">'+
  '<meta name="robots" content="noindex,nofollow,noarchive">'+
  '<meta name="referrer" content="no-referrer"><script src="/local.js"></script>'

// Keep source files untouched. Only the generated local pages are adapted.
export function localize(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, tag =>
      /var analyticsOff|cloudflareinsights\.com|document\.modelContext|platform\.twitter\.com|platform\.x\.com/.test(tag) ? '' : tag)
    .replace(/<meta charset="utf-8"\s*\/?>/i,'<meta charset="utf-8">'+head)
    .replaceAll('https://cdn.jsdelivr.net/', '/vendor/cdn.jsdelivr.net/')
    .replace(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/g,'/vendor/typography.css')
    .replaceAll('href="https://adamperlis.com/', 'href="/')
    .replace(/ data-music(?:-bpm|-lead)?="[^"]*"/g,'')
    .replace(/<video [^>]*src="\/videos\/google-store-film\.mp4"[^>]*><\/video><button [^>]*data-film-play[\s\S]*?<\/button>/g,
      '<img class="aspect-video w-full" src="/videos/google-store-film.jpg" alt="Google Store film poster">')
    .replace(/<link [^>]*rel="(?:preconnect|dns-prefetch)"[^>]*>/g,'')
}
