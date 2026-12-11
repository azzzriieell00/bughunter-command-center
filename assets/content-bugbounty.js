/* ============================================================================
   content-bugbounty.js — Bug Bounty / VDP tooling + chained pipelines
   -----------------------------------------------------------------------------
   Adds ~31 commands to the Kali Command Library and a "Bug Bounty Pipelines"
   module. MOST OF THESE TOOLS ARE NOT PRE-INSTALLED ON KALI — install lines are
   given, but always verify first (`tool -h` / `tool -version`). Example outputs
   are illustrative. These are ACTIVE tools: run them only on in-scope,
   authorized assets, throttle them, and never exfiltrate real data.
   ========================================================================== */
window.BHCC = window.BHCC || { content: {} };

BHCC.content.commands = (BHCC.content.commands || []).concat([

  /* ---------------- Scope & ASN ---------------- */
  { id:"bb-asnmap", name:"asnmap", cat:"Scope & ASN", command:"asnmap -d example.com -silent",
    purpose:"Resolve an organization/domain to its ASN and announced CIDR ranges — expand scope to owned IP space.", syntax:"asnmap (-d <domain> | -a <ASN> | -org <name> | -i <ip>) [-silent]",
    flags:[{f:"-d", m:"Domain", p:"Find the ASN/ranges behind a domain."},{f:"-a", m:"ASN", p:"Look up ranges for an ASN (e.g. AS13335)."},{f:"-org", m:"Org name", p:"Search by organization name."},{f:"-silent", m:"Clean output", p:"CIDRs only."}],
    example:"asnmap -d example.com -silent | tee cidrs.txt", output:"203.0.113.0/24\n198.51.100.0/22",
    interpret:"These CIDRs may be owned by the org — but IP ranges are frequently OUT of scope in bug bounty. Verify against the brief before touching any IP.", next:["Expand with mapcidr","Confirm each range is in scope","Port-scan only authorized IPs"], safety:"Passive lookup, but the RESULTS often tempt out-of-scope testing. Most programs scope by domain, not IP — do not scan ranges unless explicitly allowed." },
  { id:"bb-mapcidr", name:"mapcidr", cat:"Scope & ASN", command:"echo 203.0.113.0/24 | mapcidr -silent",
    purpose:"Expand, aggregate, and slice CIDR ranges into IP lists.", syntax:"(echo <cidr> | mapcidr) | mapcidr -cidr <c> [opts]",
    flags:[{f:"-silent", m:"Clean output", p:"IPs/CIDRs only."},{f:"-aggregate", m:"Aggregate", p:"Merge many CIDRs into the smallest set."},{f:"-count", m:"Count", p:"How many IPs a range holds."}],
    example:"asnmap -d example.com -silent | mapcidr -silent | head", output:"203.0.113.1\n203.0.113.2\n...",
    interpret:"Turns ranges into scannable host lists. Again — only for IPs you're authorized to test.", next:["Feed to naabu/nmap (if in scope)","Probe web ports with httpx"], safety:"A /16 expands to 65k hosts — scanning that is noisy and usually a scope/DoS violation. Stay inside the brief." },

  /* ---------------- Subdomain takeover ---------------- */
  { id:"bb-subzy", name:"subzy", cat:"Subdomain takeover", command:"subzy run --targets subs.txt --concurrency 20 --hide_fails",
    purpose:"Check a list of subdomains against known takeover fingerprints.", syntax:"subzy run --targets <file> [opts]",
    flags:[{f:"--targets", m:"Target file", p:"Subdomains to check."},{f:"--concurrency", m:"Threads", p:"Parallelism."},{f:"--hide_fails", m:"Hide non-vuln", p:"Only show likely-vulnerable results."},{f:"--vuln", m:"Only vulnerable", p:"Print only VULNERABLE verdicts."}],
    example:"subzy run --targets subs.txt --vuln", output:"[ VULNERABLE ] shop.example.com -> Shopify (fingerprint matched)",
    interpret:"A 'VULNERABLE' match means a dangling record pointing at an unclaimed service. It is a LEAD — manually confirm per the takeover methodology before claiming.", next:["Manually verify the fingerprint","Prove only per program rules (benign marker)","See the Subdomain Takeover vuln module"], safety:"Do not actually hijack production subdomains. Confirm claimability with a harmless marker on a resource you create, or just report the dangling record if the program prefers." },

  /* ---------------- JavaScript analysis ---------------- */
  { id:"bb-subjs", name:"subjs", cat:"JavaScript analysis", command:"cat live.txt | subjs | sort -u > jsfiles.txt",
    purpose:"Extract JavaScript file URLs referenced by a set of pages.", syntax:"(cat urls | subjs) | subjs -i <file>",
    flags:[{f:"-i", m:"Input file", p:"Read URLs from a file."},{f:"-c", m:"Concurrency", p:"Parallel fetches."}],
    example:"cat live.txt | subjs | sort -u", output:"https://example.com/static/app.4f21.js\nhttps://example.com/vendor.js",
    interpret:"JS files hold endpoints, parameters, and sometimes secrets/keys. Collect them, then mine with LinkFinder/SecretFinder.", next:["Endpoint extraction (LinkFinder)","Secret hunting (SecretFinder/trufflehog)","grep for /api/ routes"], safety:"Fetching JS is light and active. Analyze client-side code lawfully; report any leaked secret, never use it." },
  { id:"bb-linkfinder", name:"LinkFinder", cat:"JavaScript analysis", command:"python3 linkfinder.py -i https://example.com/static/app.js -o cli",
    purpose:"Discover endpoints/paths embedded in JavaScript files.", syntax:"linkfinder -i <url|file|'*.js'> -o <cli|html>",
    flags:[{f:"-i", m:"Input", p:"A JS URL, local file, or glob."},{f:"-o", m:"Output", p:"cli (stdout) or an HTML report."},{f:"-d", m:"Domain", p:"Crawl a domain's JS and extract."}],
    example:"python3 linkfinder.py -i jsfiles.txt -o cli | sort -u", output:"/api/v1/users\n/internal/admin/export\n/graphql",
    interpret:"Endpoints in JS often lack UI and are under-tested — prime bug-bounty targets. Many will 404; the live ones are the finds.", next:["Probe endpoints (httpx)","Test for IDOR/authz","Feed into param discovery"], safety:"Install: git clone github.com/GerbenJavado/LinkFinder. Only analyze JS from in-scope assets." },
  { id:"bb-secretfinder", name:"SecretFinder", cat:"JavaScript analysis", command:"python3 SecretFinder.py -i https://example.com/static/app.js -o cli",
    purpose:"Scan JavaScript for API keys, tokens, and other secrets via regex.", syntax:"SecretFinder -i <url|file> -o <cli|html>",
    flags:[{f:"-i", m:"Input", p:"JS URL or file."},{f:"-o", m:"Output", p:"cli or HTML report."},{f:"-e", m:"Extract", p:"Also extract links."}],
    example:"python3 SecretFinder.py -i jsfiles.txt -o cli", output:"[ + ] google_api : AIza...[redacted]\n[ + ] aws_key : AKIA...[redacted]",
    interpret:"Regex matches are LEADS and often false positives (public keys, truncated strings). Verify a key is real and sensitive before reporting.", next:["Confirm the secret is live & sensitive","Report responsibly (minimal proof)","Never authenticate with it"], safety:"Install: git clone github.com/m4ll0k/SecretFinder. If a real secret is found, report it with minimal evidence and recommend rotation — using it exceeds authorization and may be illegal." },

  /* ---------------- Secret scanning ---------------- */
  { id:"bb-trufflehog", name:"trufflehog", cat:"Secret scanning", command:"trufflehog github --org=example-org --only-verified",
    purpose:"Find and VERIFY leaked secrets across git repos, filesystems, and more.", syntax:"trufflehog <git|github|filesystem|s3|…> [source] [--only-verified]",
    flags:[{f:"git <url>", m:"Scan a repo", p:"Clone+scan a git repository's history."},{f:"github --org", m:"Scan an org", p:"All public repos of an org."},{f:"filesystem <path>", m:"Local path", p:"Scan files on disk."},{f:"--only-verified", m:"Verified only", p:"Only secrets confirmed live (kills false positives)."}],
    example:"trufflehog git https://github.com/example-org/webapp --only-verified", output:"Found verified result 🐷🔑\nDetector Type: AWS\nRepository: webapp  Commit: a1b2c3",
    interpret:"--only-verified means trufflehog actively confirmed the secret works — treat as high-priority, report immediately, do not use it.", next:["Report the leak responsibly","Recommend rotation","Check what the secret can access (conceptually, don't exploit)"], safety:"Scan only public repos of the in-scope org. Verified secrets are live — report, never access resources with them." },
  { id:"bb-gitleaks", name:"gitleaks", cat:"Secret scanning", command:"gitleaks detect --source . -v",
    purpose:"Detect hardcoded secrets in a git repo or directory.", syntax:"gitleaks (detect|dir) --source <path> [opts]",
    flags:[{f:"detect", m:"Scan git history", p:"Scan commits for secrets."},{f:"--source", m:"Path", p:"Repo/dir to scan."},{f:"-v", m:"Verbose", p:"Show each finding."},{f:"--report-path", m:"Report", p:"Write JSON/SARIF report."}],
    example:"gitleaks detect --source ./cloned-repo -v", output:"Finding: AWS_SECRET...\nFile: config/prod.yml  Commit: 9f8e7d",
    interpret:"Flags secret-like strings in history. Validate — config samples and rotated keys produce noise.", next:["Validate the secret is live","Report with minimal proof","Suggest history rewrite + rotation"], safety:"Kali: apt install gitleaks. Only scan repos tied to the authorized target." },
  { id:"bb-gitdumper", name:"git-dumper", cat:"Git exposure", command:"git-dumper https://example.com/.git/ ./dump",
    purpose:"Reconstruct source from an exposed .git/ directory on a web server.", syntax:"git-dumper <url/.git/> <output-dir>",
    flags:[{f:"<url>", m:".git URL", p:"The exposed .git/ path."},{f:"<dir>", m:"Output", p:"Where to rebuild the repo."}],
    example:"git-dumper https://example.com/.git/ ./dump && cd dump && git log --oneline", output:"[+] Fetching .git/HEAD ...\n[+] Running git checkout .",
    interpret:"If .git/ is exposed, this rebuilds the repository — source, configs, sometimes secrets. Exposed VCS is a reportable info-disclosure/secret risk.", next:["Review for secrets/logic (minimal)","Report the .git exposure","Don't redistribute proprietary source"], safety:"Install: pipx install git-dumper. Confirm .git/ is actually exposed first (curl /.git/HEAD). Handle any real secrets/PII minimally; report, don't hoard." },

  /* ---------------- Parameter discovery ---------------- */
  { id:"bb-arjun", name:"arjun", cat:"Parameter discovery", command:"arjun -u https://example.com/api/item -m GET -oT params.txt",
    purpose:"Discover hidden HTTP parameters an endpoint accepts.", syntax:"arjun -u <url> [-m GET|POST|JSON] [opts]",
    flags:[{f:"-u", m:"URL", p:"Target endpoint."},{f:"-m", m:"Method", p:"GET, POST, JSON, XML."},{f:"-oT", m:"Output text", p:"Save found params."},{f:"-w", m:"Wordlist", p:"Custom param wordlist."},{f:"--stable", m:"Stable mode", p:"Slower, fewer false positives."}],
    example:"arjun -u https://example.com/api/item -m JSON --stable", output:"[+] Parameters found: id, debug, admin, callback",
    interpret:"Hidden params (debug, admin, callback) can unlock IDOR, SSRF, mass assignment, or logic bugs not reachable via the UI.", next:["Test found params for injection/IDOR/SSRF","Combine with gf patterns","Fuzz values with ffuf"], safety:"Install: pipx install arjun. Sends many requests — throttle and keep in scope. --stable reduces false positives on noisy apps." },
  { id:"bb-paramspider", name:"paramspider", cat:"Parameter discovery", command:"paramspider -d example.com",
    purpose:"Mine parameter names/URLs from web archives (passive).", syntax:"paramspider -d <domain> [--subs] [-o out.txt]",
    flags:[{f:"-d", m:"Domain", p:"Target domain."},{f:"-s", m:"Subdomains", p:"Include subdomains."},{f:"-o", m:"Output", p:"Save results."}],
    example:"paramspider -d example.com | tee params.txt", output:"https://example.com/view?id=FUZZ&ref=FUZZ\nhttps://example.com/p?file=FUZZ",
    interpret:"Passively collects historically-seen parameterized URLs (FUZZ-ready). Great seed list for injection/IDOR testing.", next:["qsreplace values and test","gf patterns to bucket by bug class","Confirm which URLs are still live (httpx)"], safety:"Install: pipx install paramspider (or git). Passive source; verify endpoints are live and in scope before testing." },

  /* ---------------- URL processing ---------------- */
  { id:"bb-anew", name:"anew", cat:"URL processing", command:"cat new.txt | anew all-subs.txt",
    purpose:"Append only NEW (unique) lines to a file — perfect for incremental recon.", syntax:"... | anew <file>",
    flags:[{f:"<file>", m:"Target file", p:"Lines not already present are appended and printed."},{f:"-q", m:"Quiet", p:"Append without printing."}],
    example:"subfinder -d example.com -silent | anew all-subs.txt", output:"(prints only subdomains not seen before, and appends them)",
    interpret:"Lets you re-run recon over time and only act on what's new — the backbone of continuous monitoring.", next:["Pipe new items into httpx/notify","Schedule recon and diff over time"], safety:"Install: go install github.com/tomnomnom/anew@latest. Local processing." },
  { id:"bb-qsreplace", name:"qsreplace", cat:"URL processing", command:"cat urls.txt | qsreplace FUZZ | sort -u",
    purpose:"Replace every query-string value with a chosen payload/marker.", syntax:"... | qsreplace <value>",
    flags:[{f:"<value>", m:"Replacement", p:"Value put into every parameter (e.g. FUZZ, a payload)."},{f:"-a", m:"Append", p:"Append instead of replace."}],
    example:"cat urls.txt | qsreplace '\"><svg onload=alert(1)>'", output:"https://example.com/p?q=\"><svg onload=alert(1)>",
    interpret:"Normalizes parameterized URLs for fuzzing, or injects a test payload across all params at once (for lab/authorized reflection testing).", next:["Pipe to Gxss/dalfox (reflection)","Feed FUZZ URLs to ffuf","Dedupe with uro"], safety:"Install: go install github.com/tomnomnom/qsreplace@latest. Injecting payloads is active testing — scope + benign payloads only; full exploitation in labs." },
  { id:"bb-unfurl", name:"unfurl", cat:"URL processing", command:"cat urls.txt | unfurl keys | sort -u",
    purpose:"Extract parts of URLs (domains, paths, params, keys) for analysis.", syntax:"... | unfurl <keys|domains|paths|values|format>",
    flags:[{f:"keys", m:"Param names", p:"List all parameter names seen."},{f:"domains", m:"Hosts", p:"Extract hostnames."},{f:"paths", m:"Paths", p:"Extract URL paths."},{f:"format", m:"Custom", p:"e.g. -u format %s://%d%p"}],
    example:"cat urls.txt | unfurl keys | sort | uniq -c | sort -rn", output:"  42 id\n  18 redirect\n  11 file",
    interpret:"Quickly see which parameter names are most common — prioritize id (IDOR), redirect (open-redirect/SSRF), file (LFI/traversal).", next:["Target high-value param names","gf patterns per class"], safety:"Install: go install github.com/tomnomnom/unfurl@latest. Local processing." },
  { id:"bb-uro", name:"uro", cat:"URL processing", command:"cat urls.txt | uro > clean.txt",
    purpose:"Declutter a URL list — remove duplicates and near-identical/boring URLs.", syntax:"(cat urls | uro) | uro -i <file>",
    flags:[{f:"-i", m:"Input", p:"Read from a file."},{f:"-w", m:"Whitelist ext", p:"Keep only certain extensions."},{f:"-b", m:"Blacklist ext", p:"Drop extensions (css, png…)."}],
    example:"cat gau.txt | uro | wc -l", output:"(e.g. 48000 URLs collapsed to ~1200 meaningful ones)",
    interpret:"Archives return huge, repetitive lists. uro keeps one representative per pattern so you test signal, not noise.", next:["Feed clean list to httpx","Bucket with gf"], safety:"Install: pipx install uro. Local processing." },
  { id:"bb-gf", name:"gf", cat:"URL processing", command:"cat urls.txt | gf ssrf",
    purpose:"Apply curated grep patterns to bucket URLs by likely bug class.", syntax:"... | gf <pattern>   (xss, ssrf, sqli, lfi, redirect, idor, …)",
    flags:[{f:"xss", m:"XSS-prone", p:"Params commonly reflected."},{f:"ssrf", m:"SSRF-prone", p:"url/callback/dest params."},{f:"lfi", m:"LFI/traversal", p:"file/path/page params."},{f:"redirect", m:"Open redirect", p:"redirect/next/return params."},{f:"sqli", m:"SQLi-prone", p:"id/select/query params."}],
    example:"cat urls.txt | gf redirect | qsreplace 'https://evil.example'", output:"https://example.com/login?next=https://evil.example",
    interpret:"Instantly separates a messy URL list into testable candidates per vulnerability class — a core bug-bounty triage step.", next:["Pipe each bucket to the right tool (dalfox, etc.)","Manually verify candidates"], safety:"Install: go install github.com/tomnomnom/gf@latest, then add the gf-patterns pack to ~/.gf. Patterns are heuristics — confirm manually and stay in scope." },

  /* ---------------- XSS testing ---------------- */
  { id:"bb-gxss", name:"Gxss", cat:"XSS testing", command:"cat urls.txt | Gxss -c 20 | sort -u",
    purpose:"Find parameters whose values are REFLECTED in the response (XSS candidates).", syntax:"(cat urls | Gxss) [-c concurrency] [-p param]",
    flags:[{f:"-c", m:"Concurrency", p:"Parallel checks."},{f:"-p", m:"Payload marker", p:"Custom reflection marker."}],
    example:"cat urls.txt | qsreplace bhccXSS | Gxss", output:"https://example.com/search?q=bhccXSS  (reflected)",
    interpret:"Reflection is step 1 of reflected XSS. Reflected ≠ exploitable (context/encoding matter) — confirm with dalfox or manually.", next:["Feed reflected URLs to dalfox","Check reflection context manually","Prove with alert(document.domain)"], safety:"Install: go install github.com/KathanP19/Gxss@latest. Active requests; benign markers, in scope only." },
  { id:"bb-dalfox", name:"dalfox", cat:"XSS testing", command:"cat reflected.txt | dalfox pipe --skip-bav",
    purpose:"Automated XSS scanning and verification with context analysis.", syntax:"dalfox (url <u> | file <f> | pipe) [opts]",
    flags:[{f:"url/file/pipe", m:"Input mode", p:"Single URL, file, or stdin."},{f:"--skip-bav", m:"Skip BAV", p:"Skip basic-other-vuln checks (faster)."},{f:"-b", m:"Blind XSS", p:"Add a blind-XSS callback URL you control."},{f:"--custom-payload", m:"Payload file", p:"Use your own payloads."}],
    example:"dalfox url 'https://lab.local/search?q=1' --skip-bav", output:"[POC][V] https://lab.local/search?q=<svg/onload=alert(1)>  (verified reflected XSS)",
    interpret:"[V] = dalfox verified execution context. Still reproduce manually and prove with alert(document.domain) for the report.", next:["Reproduce in a browser","Capture minimal PoC","Assess impact (stored vs reflected, auth context)"], safety:"Install: go install github.com/hahwul/dalfox/v2@latest. Sends real payloads — authorized, in-scope targets only; throttle; prefer labs for heavy testing. For blind XSS, only use a callback you control." },

  /* ---------------- Injection / misconfig ---------------- */
  { id:"bb-commix", name:"commix", cat:"Injection testing", command:"commix -u 'https://lab.local/ping?host=127.0.0.1' --batch --level 1",
    purpose:"Automated command-injection detection and exploitation (use carefully).", syntax:"commix (-u <url> | -r <req>) [opts]",
    flags:[{f:"-u", m:"URL", p:"Target URL/param."},{f:"-r", m:"Request file", p:"Saved HTTP request."},{f:"--batch", m:"Non-interactive", p:"Use defaults."},{f:"--level", m:"Test depth", p:"1–3; higher tests more vectors."}],
    example:"commix -u 'https://lab.local/ping?host=127.0.0.1' --batch", output:"(?) Parameter 'host' is injectable (results-based command injection).",
    interpret:"Confirms command injection. Prove with a harmless command (id); do NOT run destructive commands or pop shells on live targets.", next:["Capture minimal PoC (id/whoami)","Assess impact conservatively","See the Command Injection vuln module"], safety:"Kali: apt install commix. RCE tooling — keep --level low on live targets, never destructive, prefer labs (DVWA) for full exploitation. Authorized params only." },
  { id:"bb-crlfuzz", name:"crlfuzz", cat:"Injection testing", command:"crlfuzz -l live.txt -o crlf.txt",
    purpose:"Scan for CRLF injection (response-splitting / header injection).", syntax:"crlfuzz (-u <url> | -l <list>) [opts]",
    flags:[{f:"-l", m:"List", p:"Targets file."},{f:"-u", m:"URL", p:"Single target."},{f:"-o", m:"Output", p:"Save hits."},{f:"-c", m:"Concurrency", p:"Threads."}],
    example:"crlfuzz -u 'https://example.com/redirect?url=%0d%0aSet-Cookie:bhcc=1'", output:"[VLN] https://example.com/... (CRLF injected: Set-Cookie reflected)",
    interpret:"CRLF can enable header injection, cache poisoning, or XSS. Verify the injected header actually appears in the response.", next:["Confirm the injected header manually","Assess escalation (cache/XSS)","Report with the raw response"], safety:"Install: go install github.com/dwisiswant0/crlfuzz/cmd/crlfuzz@latest. Active; in scope only; benign injected values." },
  { id:"bb-corsy", name:"Corsy", cat:"Injection testing", command:"python3 corsy.py -i live.txt -t 20",
    purpose:"Scan for CORS misconfigurations across many hosts.", syntax:"corsy -i <file|url> [-t threads]",
    flags:[{f:"-i", m:"Input", p:"URL or list."},{f:"-t", m:"Threads", p:"Concurrency."},{f:"-o", m:"Output", p:"JSON report."}],
    example:"python3 corsy.py -u https://api.example.com/me", output:"Origin Reflection: https://api.example.com/me  (ACAO reflects arbitrary origin, ACAC: true)",
    interpret:"Reflected origin + credentials = exploitable only if the endpoint returns sensitive data. Confirm with your own account.", next:["Confirm credentialed sensitive data","PoC a cross-origin read (own account)","See the CORS vuln module"], safety:"Install: git clone github.com/s0md3v/Corsy. Active; authorized only. Prove with your own data, not a real user's." },
  { id:"bb-openredirex", name:"OpenRedireX", cat:"Injection testing", command:"cat redirect-urls.txt | openredirex -p payloads.txt",
    purpose:"Fuzz redirect parameters for open-redirect bypasses.", syntax:"(cat urls | openredirex) [-p payloads]",
    flags:[{f:"-p", m:"Payloads", p:"Custom open-redirect payloads/bypasses."},{f:"-k", m:"Keyword", p:"Placeholder keyword in URLs."}],
    example:"cat urls.txt | gf redirect | openredirex", output:"https://example.com/go?url=//evil.example  -> 302 Location: //evil.example",
    interpret:"A 302 to your external domain confirms open redirect. Standalone it's often low — emphasize chains (OAuth code theft, SSRF).", next:["Confirm the external redirect","Look for chain impact (OAuth/SSRF)","See the Open Redirect vuln module"], safety:"Install: git clone github.com/devanshbatham/OpenRedireX. Active; in scope; redirect only to a benign domain you control." },
  { id:"bb-smuggler", name:"smuggler", cat:"Injection testing", command:"python3 smuggler.py -u https://example.com",
    purpose:"Detect HTTP request-smuggling (CL.TE / TE.CL) desync issues.", syntax:"smuggler -u <url> [-m method] [opts]",
    flags:[{f:"-u", m:"URL", p:"Target."},{f:"-m", m:"Method", p:"HTTP method to test."},{f:"-q", m:"Quiet", p:"Less output."}],
    example:"python3 smuggler.py -u https://example.com/", output:"[ CRITICAL ] CL.TE desync detected on https://example.com/",
    interpret:"Request smuggling is high-impact but RISKY to test — it can affect OTHER users' requests. Be extremely cautious; many programs restrict it.", next:["Re-test carefully to confirm","Read the program's smuggling rules","Report with precise, minimal evidence"], safety:"Install: git clone github.com/defparam/smuggler. HIGH RISK: smuggling can impact real traffic/other users. Only with explicit authorization, minimal probes, and never on fragile production without permission." },

  /* ---------------- Content discovery (adds to existing category) ---------------- */
  { id:"bb-dirsearch", name:"dirsearch", cat:"Content discovery", command:"dirsearch -u https://example.com -e php,bak,json,zip -x 404,403 -t 30",
    purpose:"Mature content/endpoint brute-forcer with smart extension handling.", syntax:"dirsearch -u <url> [-e exts] [opts]",
    flags:[{f:"-u", m:"URL", p:"Target."},{f:"-e", m:"Extensions", p:"Append extensions to each word."},{f:"-x", m:"Exclude codes", p:"Hide these statuses."},{f:"-t", m:"Threads", p:"Concurrency."},{f:"-w", m:"Wordlist", p:"Custom list."}],
    example:"dirsearch -u https://example.com -e php,bak -x 404", output:"[200] /backup.zip (5.2MB)\n[401] /admin/",
    interpret:"Similar to ffuf/feroxbuster with good defaults. Backups/large 200s and gated 401/403 paths are the leads.", next:["Review interesting hits","Recurse promising dirs","Pivot params/endpoints to testing"], safety:"Kali: apt install dirsearch (or git/pipx). High request volume — throttle -t, respect DoS/rate rules." },

  /* ---------------- Visual recon ---------------- */
  { id:"bb-gowitness", name:"gowitness", cat:"Visual recon", command:"gowitness scan file -f live.txt --screenshot-path ./shots",
    purpose:"Screenshot many web hosts to triage attack surface visually.", syntax:"gowitness scan file -f <list> [opts]   (v3 syntax)",
    flags:[{f:"scan file -f", m:"From file", p:"Screenshot every URL in a list (v3)."},{f:"--screenshot-path", m:"Output dir", p:"Where images are saved."},{f:"scan single -u", m:"Single URL", p:"One target."},{f:"report server", m:"View report", p:"Browse results in a local UI."}],
    example:"gowitness scan file -f live.txt && gowitness report server", output:"(saves screenshots + a browsable gallery of every host)",
    interpret:"Eyeballing hundreds of hosts fast surfaces login panels, default/error pages, dev apps, and takeover candidates you'd miss in text.", next:["Prioritize interesting panels/apps","Deep-dive high-value hosts","Note default/legacy apps"], safety:"Install: go install github.com/sensepost/gowitness@latest. NOTE: v2 used `gowitness file -f ...`; v3 uses `gowitness scan file -f ...` — check your version. Active fetches; in scope only." },

  /* ---------------- CMS scanning ---------------- */
  { id:"bb-wpscan", name:"wpscan", cat:"CMS scanning", command:"wpscan --url https://example.com --enumerate vp,u --random-user-agent",
    purpose:"Enumerate WordPress core/plugins/themes/users and known issues.", syntax:"wpscan --url <site> [--enumerate <opts>] [--api-token <t>]",
    flags:[{f:"--url", m:"Target", p:"WordPress site."},{f:"--enumerate vp", m:"Vuln plugins", p:"Enumerate vulnerable plugins."},{f:"--enumerate u", m:"Users", p:"Enumerate usernames."},{f:"--api-token", m:"WPVulnDB token", p:"Adds known-CVE data (free token)."},{f:"--random-user-agent", m:"Rotate UA", p:"Evade naive blocking."}],
    example:"wpscan --url https://example.com --enumerate vp", output:"[+] WordPress 6.4\n[+] Plugin: contact-form-7 5.1 (outdated)\n[!] Known issue: ...",
    interpret:"Outdated plugins/themes map to known CVEs. Validate that a flagged issue is actually present/exploitable before reporting.", next:["Research flagged plugin CVEs","Validate manually","Check users for auth attacks (in scope)"], safety:"Kali: apt install wpscan (needs Ruby). Active and noisy — respect rate limits. User enumeration + login testing may be restricted; read the brief." },

  /* ---------------- Cloud recon ---------------- */
  { id:"bb-s3scanner", name:"S3Scanner", cat:"Cloud recon", command:"s3scanner scan -f buckets.txt",
    purpose:"Find and check permissions of S3 (and compatible) buckets.", syntax:"s3scanner scan (-f <file> | -bucket <name>) [opts]",
    flags:[{f:"scan -f", m:"From file", p:"Check a list of candidate bucket names."},{f:"-bucket", m:"Single", p:"Check one bucket."},{f:"--enumerate", m:"List objects", p:"List objects if readable (careful)."}],
    example:"s3scanner scan -bucket example-backups", output:"example-backups | bucket_exists | AuthUsers: [READ] | AllUsers: [READ]",
    interpret:"A publicly readable bucket may be intended or a leak. Confirm existence + permissions; do NOT download/exfiltrate contents.", next:["Report misconfigured permissions","Note sensitivity without exfiltrating","Check the program scopes cloud assets"], safety:"Install: pipx install s3scanner. Public ≠ authorized — don't list/download data beyond proving the misconfig. Cloud assets are often out of scope; verify." },
  { id:"bb-cloudenum", name:"cloud_enum", cat:"Cloud recon", command:"cloud_enum -k example -k example-corp",
    purpose:"Enumerate public cloud assets (AWS/Azure/GCP) for keyword(s).", syntax:"cloud_enum -k <keyword> [-k <keyword> …] [opts]",
    flags:[{f:"-k", m:"Keyword", p:"Org/brand keyword (repeatable)."},{f:"-l", m:"Log file", p:"Write results."},{f:"--disable-aws", m:"Skip AWS", p:"Limit providers."}],
    example:"cloud_enum -k example", output:"[+] OPEN GCP bucket: example-dev.storage.googleapis.com\n[+] Azure blob: exampleassets",
    interpret:"Surfaces storage/app assets across providers. Open buckets/blobs may be leaks — confirm permissions, don't exfiltrate.", next:["Check permissions (S3Scanner etc.)","Report open/misconfigured assets","Confirm scope"], safety:"Install: git clone github.com/initstring/cloud_enum. Don't download data; many cloud assets are out of scope — verify before acting." },

  /* ---------------- OSINT pivoting ---------------- */
  { id:"bb-favicon", name:"favicon hash (Shodan pivot)", cat:"Reconnaissance", command:"curl -s https://example.com/favicon.ico | python3 -c 'import mmh3,sys,codecs,base64; print(mmh3.hash(codecs.encode(base64.encodebytes(sys.stdin.buffer.read()))))'",
    purpose:"Compute a favicon's mmh3 hash to find all hosts sharing it via Shodan.", syntax:"curl <favicon> | (mmh3 one-liner)  ->  shodan http.favicon.hash:<hash>",
    flags:[{f:"curl -s", m:"Fetch favicon", p:"Download favicon.ico bytes."},{f:"mmh3.hash", m:"Hash", p:"Compute the MurmurHash3 Shodan uses."}],
    example:"# hash -> then in Shodan:\nhttp.favicon.hash:-1234567890", output:"-1234567890   (search this in Shodan to find all hosts with the same favicon)",
    interpret:"Shared favicons reveal related infrastructure, hidden/origin servers, and other assets of the same org — strong attack-surface expansion.", next:["Search the hash in Shodan","Confirm which hosts are in scope","Probe in-scope hits with httpx"], safety:"Needs python mmh3 (pip install mmh3). Passive (Shodan is pre-collected). Verify any host is in scope before actively touching it." },

  /* ---------------- Authentication testing ---------------- */
  { id:"bb-jwttool", name:"jwt_tool", cat:"HTTP analysis", command:"python3 jwt_tool.py <JWT> -M at -t https://api.example.com/me -rh 'Authorization: Bearer <JWT>'",
    purpose:"Test JWT implementations for common flaws (alg:none, confusion, weak key).", syntax:"jwt_tool <token> [-M <mode>] [-C -d <wordlist>] [-X <attack>]",
    flags:[{f:"-M at", m:"All tests", p:"Run all known JWT attacks against a target."},{f:"-X a", m:"alg:none", p:"Forge an alg:none token."},{f:"-C -d", m:"Crack HMAC", p:"Dictionary-crack a weak HMAC secret (offline)."},{f:"-T", m:"Tamper", p:"Interactively edit claims."}],
    example:"python3 jwt_tool.py <JWT> -C -d rockyou.txt", output:"[+] secret key found: s3cr3t   (weak HMAC secret cracked)",
    interpret:"Confirms forgeable tokens (none/confusion/weak secret). Crack only your OWN captured token offline; then prove impersonation in scope.", next:["Forge a token and test acceptance","Prove impersonation (own accounts)","See the JWT vuln module"], safety:"Install: git clone github.com/ticarpi/jwt_tool. Active modes (-M at) send requests — authorized only. Crack secrets only on tokens you legitimately hold, offline." },

  /* ---------------- Automation ---------------- */
  { id:"bb-notify", name:"notify", cat:"Automation", command:"subfinder -d example.com -silent | anew subs.txt | notify -silent",
    purpose:"Pipe recon results to Slack/Discord/Telegram/email in real time.", syntax:"... | notify [-silent] [-id <profile>]",
    flags:[{f:"-silent", m:"Clean", p:"Suppress banners."},{f:"-id", m:"Provider profile", p:"Which configured channel to send to."},{f:"-bulk", m:"Bulk", p:"Batch messages."}],
    example:"nuclei -l live.txt -severity high,critical -silent | notify -id bugbounty", output:"(findings pushed to your configured Discord/Telegram channel)",
    interpret:"Turns recon into continuous monitoring — new subdomains or findings reach your phone without you watching a terminal.", next:["Combine with anew for new-only alerts","Schedule via cron for continuous recon"], safety:"Install: go install github.com/projectdiscovery/notify/cmd/notify@latest; configure provider-config.yaml. Keep your webhook tokens private; don't send a program's sensitive data to third-party chat." },
  { id:"bb-interlace", name:"interlace", cat:"Automation", command:"interlace -tL live.txt -threads 10 -c 'nuclei -u _target_ -silent'",
    purpose:"Parallelize any command across a list of targets (threading for non-threaded tools).", syntax:"interlace -tL <targets> -c '<command with _target_>' [-threads N]",
    flags:[{f:"-tL", m:"Target list", p:"File of targets."},{f:"-c", m:"Command", p:"Command template; _target_ is substituted."},{f:"-threads", m:"Threads", p:"Parallelism."},{f:"-o", m:"Output dir", p:"Per-target output via _output_."}],
    example:"interlace -tL hosts.txt -threads 5 -c 'whatweb _target_ > _output_/_cleantarget_.txt' -o ./ww", output:"(runs whatweb against every host in parallel)",
    interpret:"Wraps single-target tools with concurrency and output templating — glue for custom recon pipelines.", next:["Parallelize any per-host tool","Combine with notify for alerts"], safety:"Install: git clone github.com/codingo/Interlace. Parallelism multiplies request volume — cap -threads and respect rate/DoS rules." },

]);

/* ============================================================================
   BUG BOUNTY PIPELINES — chained workflows (the actual methodology)
   ========================================================================== */
BHCC.content.pipelines = {
  intro: "Individual tools are only useful when chained into a methodology. These are the end-to-end pipelines real researchers run on bug bounty and VDP targets — copy a chain, swap example.com for your AUTHORIZED target, and read the stage notes to understand WHY each step exists. Install notes live in the Kali Command Library; verify each tool before running.",
  flows: [
    {
      id:"p-recon", name:"Full recon → live hosts → nuclei", goal:"Go from a root domain to a prioritized list of live, fingerprinted hosts with known-issue flags.", difficulty:"beginner",
      chain:"subfinder -d example.com -all -silent | \\\n  anew subs.txt | \\\n  dnsx -silent | \\\n  httpx -silent -sc -title -tech-detect -o live.txt\n\nnuclei -l live.txt -severity low,medium,high,critical -rl 50 -o nuclei.txt",
      stages:[
        "subfinder — passive subdomain enumeration from many sources.",
        "anew — keep only NEW subdomains (enables re-running over time).",
        "dnsx — drop everything that doesn't resolve.",
        "httpx — probe which hosts are live web servers; capture status, title, tech.",
        "nuclei — flag known misconfigs/exposures/CVEs on the live set (every hit still needs manual validation)."
      ],
      safety:"All in-scope only. Throttle nuclei (-rl) and prefer non-intrusive templates on live programs. A nuclei hit is a lead, not a confirmed finding."
    },
    {
      id:"p-js", name:"JavaScript endpoint & secret mining", goal:"Extract hidden endpoints and leaked secrets from a target's JavaScript.", difficulty:"intermediate",
      chain:"cat live.txt | katana -jc -silent | grep -iE '\\.js$' | anew jsfiles.txt\n\n# endpoints\ncat jsfiles.txt | while read u; do python3 linkfinder.py -i \"$u\" -o cli; done | sort -u | anew js-endpoints.txt\n\n# secrets\ncat jsfiles.txt | while read u; do python3 SecretFinder.py -i \"$u\" -o cli; done",
      stages:[
        "katana -jc — crawl pages and parse JavaScript, collecting .js URLs.",
        "anew — dedupe the JS file list.",
        "LinkFinder — pull endpoints/paths referenced inside each JS file (often UI-less, under-tested).",
        "SecretFinder — regex-scan each JS file for API keys/tokens (expect false positives — verify)."
      ],
      safety:"Analyze JS from in-scope assets only. A found secret is reported with minimal proof and recommended for rotation — never used."
    },
    {
      id:"p-xss", name:"Parameter discovery → reflected XSS", goal:"Find parameters, bucket the XSS-prone ones, and verify reflected XSS.", difficulty:"intermediate",
      chain:"gau --subs example.com | uro | anew urls.txt\n\ncat urls.txt | gf xss | qsreplace bhccXSS | Gxss -c 20 | anew reflected.txt\n\ncat reflected.txt | dalfox pipe --skip-bav",
      stages:[
        "gau + uro — collect historical URLs and strip the noise/duplicates.",
        "gf xss — keep only URLs with XSS-prone parameters.",
        "qsreplace + Gxss — inject a marker and keep only params that REFLECT it.",
        "dalfox — analyze reflection context and verify actual XSS, with a context-aware PoC."
      ],
      safety:"Active payload testing — authorized scope only, benign markers/payloads, and reproduce any [V] result manually with alert(document.domain). Heavy exploitation belongs in labs."
    },
    {
      id:"p-archive", name:"Archive mining → bug-class triage", goal:"Pull every historically-known URL and sort it into testable buckets by bug class.", difficulty:"beginner",
      chain:"(gau --subs example.com; echo example.com | waybackurls) | uro | anew urls.txt\n\nfor cls in xss ssrf lfi redirect sqli idor; do\n  cat urls.txt | gf $cls | anew gf-$cls.txt\ndone\n\n# e.g. then test the SSRF bucket's live URLs:\ncat gf-ssrf.txt | httpx -silent | anew ssrf-live.txt",
      stages:[
        "gau + waybackurls — union historical URLs from multiple archives.",
        "uro — collapse the huge list to meaningful, unique URLs.",
        "gf (loop) — split into per-bug-class candidate files (xss/ssrf/lfi/redirect/sqli/idor).",
        "httpx — confirm which candidates are still live before testing."
      ],
      safety:"Archived URLs may be dead or out of scope — verify live + in-scope before any active testing."
    },
    {
      id:"p-takeover", name:"Subdomain takeover sweep", goal:"Find dangling DNS records pointing at unclaimed third-party services.", difficulty:"intermediate",
      chain:"subfinder -d example.com -all -silent | anew subs.txt\n\ncat subs.txt | dnsx -silent -cname -resp | \\\n  grep -Ei 's3|github|herokudns|azurewebsites|fastly|shopify|ghost' | anew cnames.txt\n\nsubzy run --targets subs.txt --vuln\n# cross-check:\nnuclei -l live.txt -tags takeover -rl 50",
      stages:[
        "subfinder — enumerate subdomains.",
        "dnsx -cname — reveal CNAMEs and filter for takeover-prone services.",
        "subzy — fingerprint which point at unclaimed resources.",
        "nuclei -tags takeover — second opinion via takeover templates."
      ],
      safety:"A match is a LEAD. Confirm claimability safely (benign marker on a resource you create) or just report the dangling record — never hijack a production subdomain. See the Subdomain Takeover vuln module."
    },
    {
      id:"p-visual", name:"Visual triage of the attack surface", goal:"Screenshot every live host to quickly spot interesting panels/apps.", difficulty:"beginner",
      chain:"cat live.txt | gowitness scan file -f - --screenshot-path ./shots\n\ngowitness report server   # browse the gallery locally",
      stages:[
        "gowitness scan — capture a screenshot of every live host (v3 syntax; v2 differs).",
        "report server — open a local gallery to eyeball logins, dev apps, errors, and defaults at a glance."
      ],
      safety:"Screenshotting is active fetching — in scope only. It's a triage aid, not a finding; deep-dive the interesting hosts manually."
    },
    {
      id:"p-content", name:"Content discovery deep-dive", goal:"Find hidden directories, files, backups, and params on a prioritized host.", difficulty:"intermediate",
      chain:"ffuf -u https://target.example.com/FUZZ \\\n  -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt \\\n  -mc 200,204,301,401,403 -fs 0 -rate 40 -recursion -recursion-depth 2 -o ffuf.json\n\n# then hidden params on interesting endpoints:\narjun -u https://target.example.com/api/item -m GET -oT params.txt",
      stages:[
        "ffuf — recursive directory/file discovery with soft-404 filtering and a polite rate.",
        "(review) — 401/403 and odd-sized 200s are the leads; recurse promising directories.",
        "arjun — discover hidden parameters on the interesting endpoints you found."
      ],
      safety:"High request volume — set -rate, avoid destructive wordlists, and respect the program's rate/DoS rules. One host at a time."
    },
  ]
};
