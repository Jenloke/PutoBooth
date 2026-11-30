import { describe, expect, it } from "vitest"

import { INDEXNOW_KEY, INDEXNOW_KEY_FILE, indexNowRequest, sitemapUrls } from "../site/indexnow.ts"
import { sitemapXml } from "../site/plugin.ts"
import { SITE_PAGES } from "../src/lib/site.ts"

const SITE = "https://booth.example"

describe("IndexNow", () => {
  it("has a key in the protocol's format: 8 to 128 letters, digits or dashes", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-zA-Z0-9-]{8,128}$/)
    expect(INDEXNOW_KEY_FILE).toBe(`${INDEXNOW_KEY}.txt`)
  })

  it("submits every page in the sitemap the build writes", () => {
    const urls = sitemapUrls(sitemapXml(SITE))
    expect(urls).toEqual(SITE_PAGES.flatMap((p) => (p.path === null ? [] : [SITE + p.path])))
  })

  it("reads escaped and padded sitemap entries", () => {
    const xml = `<urlset><url><loc>\n  https://booth.example/a?x=1&amp;y=2\n</loc></url></urlset>`
    expect(sitemapUrls(xml)).toEqual(["https://booth.example/a?x=1&y=2"])
  })

  it("names the host and points at the key file at its root", () => {
    expect(indexNowRequest([`${SITE}/`, `${SITE}/privacy`])).toEqual({
      host: "booth.example",
      key: INDEXNOW_KEY,
      keyLocation: `${SITE}/${INDEXNOW_KEY_FILE}`,
      urlList: [`${SITE}/`, `${SITE}/privacy`],
    })
  })

  it("refuses an empty list, or URLs from more than one site", () => {
    expect(() => indexNowRequest([])).toThrow()
    expect(() => indexNowRequest([`${SITE}/`, "https://other.example/"])).toThrow()
  })
})
