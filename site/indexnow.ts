/**
 * IndexNow: one request tells Bing, Yandex, Naver, Seznam, Yep, Amazon and the Internet Archive
 * which pages changed (participants share every submission with each other), so they crawl them
 * soon instead of whenever they get to it. Google doesn't take part; it reads the sitemap.
 *
 * The key proves the site is ours: the build serves it at /<key>.txt (site/plugin.ts) and
 * scripts/indexnow.ts sends it with the URLs. It isn't a secret. Anyone can read that file, and
 * all it allows is asking search engines to recrawl this site's own pages.
 */
export const INDEXNOW_KEY = "17833b05f0b12d1a76a2c07942b6403b"
export const INDEXNOW_KEY_FILE = `${INDEXNOW_KEY}.txt`

/** Bing's endpoint; it passes each submission on to the other participants. */
export const INDEXNOW_ENDPOINT = "https://www.bing.com/indexnow"

export interface IndexNowRequest {
  host: string
  key: string
  keyLocation: string
  urlList: string[]
}

/** The page URLs listed in a sitemap.xml. */
export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((match) => match[1].replace(/&amp;/g, "&"))
}

/** The request body for a set of URLs, which must all be on one site. */
export function indexNowRequest(urls: readonly string[]): IndexNowRequest {
  if (urls.length === 0) throw new Error("No URLs to submit")
  const { origin, host } = new URL(urls[0])
  const stray = urls.find((url) => new URL(url).origin !== origin)
  if (stray) throw new Error(`${stray} isn't on ${origin}: IndexNow takes one site per request`)
  return { host, key: INDEXNOW_KEY, keyLocation: `${origin}/${INDEXNOW_KEY_FILE}`, urlList: [...urls] }
}

/** What IndexNow's response codes mean (indexnow.org/documentation). */
export const INDEXNOW_RESPONSES: Record<number, string> = {
  200: "Submitted.",
  202: "Received. The search engines are still checking the key file.",
  400: "Bad request: the request body isn't valid.",
  403: "The key isn't valid: the key file is missing or doesn't hold the key.",
  422: "The URLs aren't on the host, or the key doesn't fit the protocol's format.",
  429: "Too many requests. Try again later.",
}
