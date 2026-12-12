var e=[{subtitle:``,blocks:[{kind:`para`,text:`Why I stopped booting a browser to verify things that are already sitting in a folder.`},{kind:`para`,text:'I renamed a heading last week. `id="architecture-review"` became `id="architecture"`. The build passed, the type checker was happy, and every link pointing at `#architecture-review` quietly started dropping readers at the top of the page. Nothing errored. I only found out because I clicked one of my own links (which, honestly, is how most of my QA works).'},{kind:`para`,text:`The thing that bothered me is that nothing was wrong in any way a tool would notice. The HTML was valid. TypeScript compiled. Vite built. The page just no longer had the element the link was asking for.`},{kind:`heading`,level:3,text:`Static sites fail quietly`},{kind:`para`,text:"My site builds into a `dist/` folder of plain files, and I've now hit three kinds of silent breakage in it:"},{kind:`list`,ordered:!0,items:[{text:"**Dead anchors**: A `#fragment` stops matching any element on the destination page. The browser shrugs and scrolls to the top.",blocks:[]},{text:"**Stale feeds**: A route gets deleted or renamed in a refactor, but `sitemap.xml` and `llms.txt` keep advertising the old URL. Crawlers and AI agents get a 404 from a file whose whole job is to be accurate.",blocks:[]},{text:"**CSP drift**: To avoid a flash of the wrong theme, I run a tiny blocking script inline in `<head>`. With a strict Content Security Policy and no `'unsafe-inline'`, that script's SHA-256 hash has to be whitelisted in my headers. Change one whitespace character and the build still passes, but the browser refuses to run the script in production.",blocks:[]}]},{kind:`para`,text:`The standard answer is Playwright or Cypress in CI: start Node, start Chromium, load the site, run its JavaScript, query the DOM. That costs 30 to 60 seconds and a few hundred MB of RAM, plus the occasional flaky timeout. And the question I was asking was never about browser behavior. It was “does this id exist in that file?” Checking that by launching Chromium is a bit like testing a recipe's ingredient list by cooking the dish.`},{kind:`para`,text:"So I wrote [Parapet](https://github.com/nirjxr26/parapet), a small Rust binary. It never touches a live server. It reads `dist/` right after the build and fails the pipeline if anything is off."},{kind:`para`,text:"It has three dependencies (`sha2`, `base64`, `regex`) and does three jobs."}]},{subtitle:`1. Anchors, in two passes`,blocks:[{kind:`para`,text:"I assumed this one would need a real browser. It doesn't. A file is just a string, so pass one walks `dist/`, pulls every id and name out of every HTML file with a regex, and stores them in a map:"},{kind:`code`,lang:`rust`,code:`let mut ids: HashMap<PathBuf, HashSet<String>> = HashMap::new();
for file in &html_files {
    ids.insert(
        file.clone(),
        extract_ids(&fs::read_to_string(file)?),
    );
}`,tokens:[{k:`keyword`,t:`let`},{k:`plain`,t:` `},{k:`keyword`,t:`mut`},{k:`plain`,t:` `},{k:`ident`,t:`ids`},{k:`plain`,t:`: `},{k:`type`,t:`HashMap`},{k:`plain`,t:`<`},{k:`type`,t:`PathBuf`},{k:`plain`,t:`, `},{k:`type`,t:`HashSet`},{k:`plain`,t:`<`},{k:`type`,t:`String`},{k:`plain`,t:`>> = `},{k:`type`,t:`HashMap`},{k:`plain`,t:`::`},{k:`keyword`,t:`new`},{k:`plain`,t:`();
`},{k:`control`,t:`for`},{k:`plain`,t:` `},{k:`ident`,t:`file`},{k:`plain`,t:` `},{k:`control`,t:`in`},{k:`plain`,t:` &`},{k:`ident`,t:`html_files`},{k:`plain`,t:` {
    `},{k:`ident`,t:`ids`},{k:`plain`,t:`.`},{k:`function`,t:`insert`},{k:`plain`,t:`(
        `},{k:`ident`,t:`file`},{k:`plain`,t:`.`},{k:`function`,t:`clone`},{k:`plain`,t:`(),
        `},{k:`function`,t:`extract_ids`},{k:`plain`,t:`(&`},{k:`type`,t:`fs`},{k:`plain`,t:`::`},{k:`function`,t:`read_to_string`},{k:`plain`,t:`(`},{k:`ident`,t:`file`},{k:`plain`,t:`)?),
    );
}`}]},{kind:`para`,text:"Pass two scans every `<a href>`, `<link href>` and `<script src>`. Each reference gets its domain stripped, rewrites from `vercel.json` applied, and the path resolved to a file, a directory index, or an edge function. If there's a `#fragment`, it's looked up in the map:"},{kind:`code`,lang:`rust`,code:`if !ids[&target_file].contains(anchor) {
    report.error(format!(
        "Broken anchor in '{}': {}#{}",
        file.display(), target, anchor
    ));
}`,tokens:[{k:`control`,t:`if`},{k:`plain`,t:` !`},{k:`ident`,t:`ids`},{k:`plain`,t:`[&`},{k:`ident`,t:`target_file`},{k:`plain`,t:`].`},{k:`function`,t:`contains`},{k:`plain`,t:`(`},{k:`ident`,t:`anchor`},{k:`plain`,t:`) {
    `},{k:`ident`,t:`report`},{k:`plain`,t:`.`},{k:`function`,t:`error`},{k:`plain`,t:`(`},{k:`macro`,t:`format`},{k:`plain`,t:`!(
        `},{k:`string`,t:`"Broken anchor in '{}': {}#{}"`},{k:`plain`,t:`,
        `},{k:`ident`,t:`file`},{k:`plain`,t:`.`},{k:`function`,t:`display`},{k:`plain`,t:`(), `},{k:`ident`,t:`target`},{k:`plain`,t:`, `},{k:`ident`,t:`anchor`},{k:`plain`,t:`
    ));
}`}]},{kind:`para`,text:`The error names the exact page and the exact missing id, so a failure is a one-line fix instead of an investigation.`}]},{subtitle:`2. Sitemap and llms.txt`,blocks:[{kind:`para`,text:"These get the same treatment as any other page. Every `<loc>` and every listed URL has to resolve to something that exists in the build:"},{kind:`code`,lang:`text`,code:`sitemap.xml
    /about          ok
    /projects       ok
    /old-project    MISSING  →  build fails`,tokens:[{k:`plain`,t:`sitemap.xml
    /about          ok
    /projects       ok
    /old-project    MISSING  →  build fails`}]},{kind:`para`,text:"A dead URL in a sitemap wastes crawl budget. A dead URL in `llms.txt` is worse, because an AI agent trusts it and either fails the retrieval or makes something up to fill the gap. (I suspect the second case is more common than anyone is measuring.)"}]},{subtitle:`3. CSP hashes`,blocks:[{kind:`para`,text:`This is the check I care about most, because the failure is invisible until production. A strict policy looks like this:`},{kind:`code`,lang:`http`,code:`Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-PN9A…';`,tokens:[{k:`type`,t:`Content-Security-Policy`},{k:`plain`,t:`: `},{k:`type`,t:`default-src`},{k:`plain`,t:` `},{k:`string`,t:`'none'`},{k:`plain`,t:`; `},{k:`type`,t:`script-src`},{k:`plain`,t:` `},{k:`string`,t:`'self'`},{k:`plain`,t:` `},{k:`string`,t:`'sha256-PN9A…'`},{k:`plain`,t:`;`}]},{kind:`para`,text:"The browser hashes each inline script and runs it only if the hash is on that list. So Parapet does what the browser will do. It finds every executable inline script in `index.html` (skipping data blocks like `application/ld+json`), hashes it, and confirms the hash appears in both `public/_headers` and `vercel.json`:"},{kind:`code`,lang:`rust`,code:`let hash = format!(
    "sha256-{}",
    BASE64_STANDARD.encode(Sha256::digest(script))
);
if !manifest.contains(&format!("'{}'", hash)) {
    report.error(format!(
        "{} is missing inline script hash '{}'",
        name, hash
    ));
}`,tokens:[{k:`keyword`,t:`let`},{k:`plain`,t:` `},{k:`ident`,t:`hash`},{k:`plain`,t:` = `},{k:`macro`,t:`format`},{k:`plain`,t:`!(
    `},{k:`string`,t:`"sha256-{}"`},{k:`plain`,t:`,
    `},{k:`ident`,t:`BASE64_STANDARD`},{k:`plain`,t:`.`},{k:`function`,t:`encode`},{k:`plain`,t:`(`},{k:`type`,t:`Sha256`},{k:`plain`,t:`::`},{k:`function`,t:`digest`},{k:`plain`,t:`(`},{k:`ident`,t:`script`},{k:`plain`,t:`))
);
`},{k:`control`,t:`if`},{k:`plain`,t:` !`},{k:`ident`,t:`manifest`},{k:`plain`,t:`.`},{k:`function`,t:`contains`},{k:`plain`,t:`(&`},{k:`macro`,t:`format`},{k:`plain`,t:`!(`},{k:`string`,t:`"'{}'"`},{k:`plain`,t:`, `},{k:`ident`,t:`hash`},{k:`plain`,t:`)) {
    `},{k:`ident`,t:`report`},{k:`plain`,t:`.`},{k:`function`,t:`error`},{k:`plain`,t:`(`},{k:`macro`,t:`format`},{k:`plain`,t:`!(
        `},{k:`string`,t:`"{} is missing inline script hash '{}'"`},{k:`plain`,t:`,
        `},{k:`ident`,t:`name`},{k:`plain`,t:`, `},{k:`ident`,t:`hash`},{k:`plain`,t:`
    ));
}`}]},{kind:`para`,text:`Edit the theme script, forget to regenerate the headers, and the build dies with Security Manifest Drift. I don't trust myself to copy a hash into two files by hand, so I stopped asking myself to.`}]},{subtitle:`How much faster is it?`,blocks:[{kind:`para`,text:`A real run against my site, right after a build:`},{kind:`code`,lang:`text`,code:`🔍 Checking build integrity with Parapet...

══════════════════════════════════════════
  PARAPET INTEGRITY REPORT
══════════════════════════════════════════
  HTML Pages Scanned:      17
  Links & Assets Checked:  272
  Sitemap URLs Verified:   18
  LLMs.txt URLs Verified:  20
  Inline Scripts Audited:  1
  Elapsed Time:            110.82ms

  Status: [ PASSED ] All links, assets, sitemap URLs, and CSP hashes verified.`,tokens:[{k:`plain`,t:`🔍 Checking build integrity with Parapet...

`},{k:`rule`,t:`══════════════════════════════════════════`},{k:`plain`,t:`
`},{k:`title`,t:`  PARAPET INTEGRITY REPORT`},{k:`plain`,t:`
`},{k:`rule`,t:`══════════════════════════════════════════`},{k:`plain`,t:`
  HTML Pages Scanned:      17
  Links & Assets Checked:  272
  Sitemap URLs Verified:   18
  LLMs.txt URLs Verified:  20
  Inline Scripts Audited:  1
  Elapsed Time:            110.82ms

  Status: `},{k:`pass`,t:`[ PASSED ] All links, assets, sitemap URLs, and CSP hashes verified.`}]},{kind:`table`,head:[`Metric`,`Parapet`,`Playwright`,`Node regex script`],rows:[[`**Time**`,`**0.11 s**`,`~42 s (380x slower)`,`~1.8 s (16x slower)`],[`**Memory**`,`**< 12 MB**`,`~650 MB (54x more)`,`~110 MB (9x more)`],[`**Anchor checks**`,`**Yes**`,`Yes (slow)`,`Partial`],[`**CSP hash checks**`,`**Yes**`,`No`,`No`],[`**CI needs**`,`**One binary**`,`Node, Chromium`,`Node`]]},{kind:`para`,text:`That's roughly 380x faster than the browser at about 55x less memory. Most of Playwright's time is Chromium starting up, so this isn't really a fair fight. That's sort of the point: the browser is doing work this problem never needed.`}]},{subtitle:`What it doesn't do`,blocks:[{kind:`list`,ordered:!1,items:[{text:`**It isn't a replacement for Playwright.** It only replaces the checks that never needed a browser. It can't tell whether a button works, a modal opens, JavaScript crashes, or the layout breaks on a small screen.`,blocks:[]},{text:`**It only sees the built files.** Ids or links created by JavaScript at runtime are invisible to it.`,blocks:[]},{text:`**It reads HTML with regexes, not a full parser.** Unusual markup could slip past it.`,blocks:[]}]}]},{subtitle:`What's next`,blocks:[{kind:`para`,text:`Once a check takes a tenth of a second and needs no network, it stops being a CI chore and just becomes something that runs on every build. The next step is moving it into a pre-push hook, so I find the broken anchor before I push instead of after. After that, the same approach should work for other things that live in the build output: canonical tags, missing image alt text, duplicate ids. Probably.`},{kind:`para`,text:`The name comes from the low wall at the edge of a roof, the thing between you and the drop. Parapet is MIT-licensed and small enough to read in one sitting: [github.com/nirjxr26/parapet](https://github.com/nirjxr26/parapet).`},{kind:`para`,text:`*Parapet was built for my own workflow and tailored to verify this website. It targets the specific silent breakages I kept running into, and it has passed on every build of this site since I added it. The project is actively accepting contributions — if you adapt it for your own site's setup and think it could be useful to others, feel free to open a PR on [GitHub](https://github.com/nirjxr26/parapet).*`}]}],t={sections:e};export{t as default,e as sections};