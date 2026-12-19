# SEO, AEO and GEO research for marvelcollin.com (2026-12-19)

## Realistic goal

- Rank 1 for the name ("Marvel Collin", "marvelcollin") on Google and Bing.
- AI assistants (Google AI Overviews and AI Mode, ChatGPT, Perplexity, Copilot) answer "who is Marvel Collin" correctly and cite the site.
- Rank for long tail queries tied to own work: "Overleaf MCP", "Adobe Premiere MCP", "knowledge distillation quantization competitive programming", "ClaudeDeck".
- Generic queries such as "full-stack developer" are not a realistic target for a personal site.

## What the live site has today (checked 2026-12-19)

Good:
- Every page is prerendered at build (`seo/plugin.ts`): 37 work pages, 2 paper pages, real text in the HTML.
- Title, description, canonical, Open Graph image 1200x630, Twitter card.
- JSON-LD: WebSite, ProfilePage, Person with sameAs, CreativeWork and BreadcrumbList per work page.
- sitemap.xml, robots.txt allowing all bots, llms.txt and llms-full.txt.
- HTTPS, HSTS, fast cache hits on Vercel (sin1).

Problems, by impact:
1. **Hash routing hides every project page from Google.** In the rendered page every project link is `#/work/<slug>`, and `src/main.tsx` rewrites `/work/lunar` to `/#/work/lunar` with `history.replaceState`. Google does not index fragment URLs and tells sites to use the History API instead. Result: the rendered homepage has 0 internal links to the 39 prerendered pages, and each of those pages turns itself into the homepage after JavaScript runs, so Google most likely folds them into `/`.
2. **Soft 404.** The catch-all rewrite in `vercel.json` returns 200 and the homepage for any URL (`/zzzz-nope`, `/work/does-not-exist`). Google reports these as soft 404s.
3. **The site does not show up for its own name** in a web search for "Marvel Collin" or "marvelcollin.com" (results are Marvel Comics pages). Index status on Google must be checked in Search Console.
4. Sitemap has no `lastmod`, so freshness is not signalled.
5. `http://www.marvelcollin.com` takes two redirects (to `https://www`, then to the apex).
6. Fact check: the LuNAR page says PyTorch; the career profile says the forecaster uses TensorFlow/Keras. Confirm which is right.

## What the research says

Google (official guide "Optimizing your website for generative AI features on Google Search", May 2026, updated 2026-12-02):
- AI Overviews and AI Mode are built on the normal ranking systems. A page must be indexed and snippet eligible. No special AI file, AI schema or Markdown copy is needed.
- Google says it does not use llms.txt. Keep the file (it costs nothing and other tools read it) but expect nothing from Google.
- Original, non-commodity content is what gets picked.
- Search Console has a control to include or exclude the site from generative AI features; keep it on.

Other engines:
- ChatGPT search needs OAI-SearchBot allowed and uses third-party search providers; many studies tie it closely to Bing, which OpenAI does not confirm. Bing Webmaster Tools and IndexNow are confirmed for Bing and Copilot.
- Overlap between engines is low (one study: 11% of cited domains shared by ChatGPT and Perplexity), so being findable in Google and Bing both matters.
- About 92% of AI Overview citations come from pages already in the organic top 10, so classic SEO comes first.
- The GEO paper found adding statistics, quotations and cited sources raised visibility in generative answers by roughly 28 to 43% on its benchmark (smaller on live Perplexity); keyword stuffing made it worse.
- AI-cited pages are fresher than average organic results (Ahrefs: 25.7% fresher).
- Schema alone does not create a Knowledge Panel; consistent sameAs profiles help Google connect the entity.

## Plan

### Step 1, code (one commit, one deploy)
1. Replace hash routing with real paths: links become `<a href="/work/<slug>">` and `/paper/<slug>`, the router reads `location.pathname` and uses `pushState`, and `main.tsx` stops rewriting paths to hashes. Old `#/work/<slug>` links redirect to the path.
2. Return a real 404: rewrite only known routes to `index.html`, add a `404.html`.
3. Add `lastmod` to the sitemap from each work's update date.
4. Point `http://www` straight at the apex.
5. Fix the LuNAR stack if PyTorch is wrong.

### Step 2, accounts (user, about 20 minutes)
1. Google Search Console: verify the domain, submit sitemap.xml, request indexing for `/` and the top work pages, confirm the generative AI control is on.
2. Bing Webmaster Tools: import from Search Console, submit the sitemap, turn on IndexNow (Vercel can ping it on deploy).

### Step 3, entity (GEO)
1. Same name, photo, headline and a link back to marvelcollin.com on GitHub, LinkedIn, npm, Google Scholar and ORCID.
2. Add Google Scholar and ORCID to the Person `sameAs`.
3. GitHub READMEs of Overleaf MCP, Adobe Premiere MCP and ClaudeDeck link to their marvelcollin.com work page.

### Step 4, content (AEO)
1. A short "notes" section with original data: KD paper results, quantization numbers, how the MCP servers work. Answer first in the opening sentence, then the numbers and sources.
2. Post the same pieces on dev.to or Medium with a canonical link back to the site; share the MCP servers where developers look (GitHub topics, MCP directories, Hacker News Show HN).
3. Update pages when something changes so the dates stay fresh.

### Measure
- Search Console: impressions for "marvel collin", indexed pages count (target 39 of 39).
- Vercel Analytics referrers from chatgpt.com, perplexity.ai, copilot.microsoft.com, gemini.google.com.
- Monthly check: ask each assistant "who is Marvel Collin" and note whether it cites the site.

## Sources
- Google, Optimizing your website for generative AI features: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google blog, new resource for generative AI in Search (2026-05): https://developers.google.com/search/blog/2026/05/a-new-resource-for-optimizing
- Google, fragments and History API (URL best practices, reported): https://www.seroundtable.com/google-dont-use-fragments-url-content-change-37686.html
- Google, JavaScript SEO basics: https://developers.google.com/search/docs/guides/rendering
- Google, ProfilePage structured data: https://developers.google.com/search/docs/appearance/structured-data/profile-page
- GEO and AEO statistics 2026: https://eseospace.com/research/geo-statistics/
- GEO and AEO tactics that work: https://capitalandcompute.net/blog/geo-aeo-tactics-that-work-2026/
- Does ChatGPT use Bing: https://kagentx.com/guides/does-chatgpt-use-bing/
- Bing Webmaster Tools and IndexNow for AI search: https://eseospace.com/blog/bing-webmaster-tools-indexnow-ai-search/
- Google consolidates AI search docs (2026-12-02): https://blog.rudrakasturi.com/google-consolidates-ai-search-documentation/
