// Submits every page in the live sitemap to IndexNow (see site/indexnow.ts). GitHub Actions runs
// it after each production deploy (.github/workflows/indexnow.yml). By hand: npm run indexnow,
// or npm run indexnow -- --dry-run to see the request without sending it.
//
// The site's address comes from SITE_URL, else package.json's "homepage".
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  INDEXNOW_RESPONSES,
  indexNowRequest,
  sitemapUrls,
} from "../site/indexnow.ts"

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered HTTP ${response.status}`)
  return response.text()
}

async function main(dryRun: boolean): Promise<void> {
  const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, "../package.json"), "utf8")) as {
    homepage?: string
  }
  const base = (process.env.SITE_URL?.trim() || pkg.homepage || "").replace(/\/+$/, "")
  if (!base) throw new Error(`set SITE_URL, or "homepage" in package.json, to the production address`)

  // The sitemap holds the canonical URLs, which are on the production domain even if `base` isn't.
  const body = indexNowRequest(sitemapUrls(await fetchText(`${base}/sitemap.xml`)))

  // Search engines fetch the key file to check the request. Right after a deploy, the production
  // address can serve the previous deployment for a few seconds, so wait for the file.
  for (let attempt = 1; ; attempt++) {
    const served = await fetchText(body.keyLocation).catch(() => "")
    if (served.trim() === INDEXNOW_KEY) break
    if (attempt === 6) throw new Error(`${body.keyLocation} doesn't serve the key. Is a deploy with it live?`)
    await new Promise((done) => setTimeout(done, 10_000))
  }

  console.log(`${body.urlList.length} pages on ${body.host}:\n  ${body.urlList.join("\n  ")}`)
  if (dryRun) {
    console.log(`Dry run: not sent to ${INDEXNOW_ENDPOINT}.`)
    return
  }

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
  })
  const meaning = INDEXNOW_RESPONSES[response.status] ?? (await response.text())
  if (!response.ok) throw new Error(`HTTP ${response.status}. ${meaning}`)
  console.log(`HTTP ${response.status}. ${meaning}`)
}

// No process.exit(): on Windows it can crash Node while fetch's connections are still closing.
try {
  await main(process.argv.includes("--dry-run"))
} catch (error) {
  console.error(`IndexNow: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
