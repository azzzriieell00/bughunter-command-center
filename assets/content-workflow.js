/* ============================================================================
   content-workflow.js — Burp, API security, Bugcrowd workflow, severity/CVSS,
   LoR, evidence, labs, roadmap, checklists, security headers, report templates,
   and ethics. Policies/VRT/CVSS can change — verify against official docs.
   ========================================================================== */
window.BHCC = window.BHCC || { content: {} };

/* ---------------- Burp Suite ---------------- */
BHCC.content.burp = {
  intro:"Burp Suite is the central web-testing proxy: it sits between your browser and the target so you can see, modify, and replay every request. The Community Edition covers most manual bug-bounty work (Proxy, Repeater, Decoder, Comparer); Intruder is rate-limited in Community and the active scanner is Pro-only. Set your scope first so you never accidentally touch out-of-scope hosts.",
  components:[
    {name:"Proxy", what:"Intercepts and logs browser↔server traffic.", use:"Browse the app with intercept on/off; every request is captured for analysis. Configure the browser (or Burp's built-in browser) to use the proxy and install Burp's CA cert for HTTPS.", tip:"Work with intercept OFF and review HTTP history; turn intercept ON only when you need to edit a specific request in flight."},
    {name:"Target / Site map", what:"Tree of all discovered hosts, endpoints, and params.", use:"Build a map of the app as you browse/crawl; right-click to send items to Repeater/Intruder.", tip:"Define Target > Scope early and filter the site map to in-scope only."},
    {name:"Target scope", what:"Defines which hosts are in/out of scope for Burp.", use:"Add in-scope hosts (and exclusions) so logging, tools, and (Pro) scans stay on authorized targets.", tip:"Mirror the program brief exactly; add out-of-scope hosts to the exclude list."},
    {name:"Repeater", what:"Manually edit and resend a single request repeatedly.", use:"The core manual-testing tool: change one parameter/header at a time and compare responses to confirm a bug.", tip:"Use tabs to keep related tests; annotate with notes for your evidence."},
    {name:"Intruder", what:"Automated payload injection into request positions.", use:"Fuzz parameters, enumerate values, test lists of payloads. (Community is throttled.)", tip:"Keep payload sets small and rate-aware on live targets; respect DoS rules."},
    {name:"Decoder", what:"Encode/decode data (URL, Base64, hex, etc.).", use:"Decode tokens/params and re-encode payloads for the right context.", tip:"Great for quickly decoding JWTs and URL-encoded values."},
    {name:"Comparer", what:"Visual diff of two responses/requests.", use:"Spot subtle differences (e.g. boolean-based injection, authz differences between accounts).", tip:"Compare an authorized vs unauthorized response to confirm access-control bugs."},
    {name:"Sequencer", what:"Analyzes randomness/entropy of tokens.", use:"Assess whether session IDs / CSRF tokens are predictable.", tip:"Capture a few hundred tokens for a meaningful entropy estimate."},
    {name:"HTTP history", what:"Chronological log of all proxied requests.", use:"Review everything the app did, find hidden requests, and locate items to test.", tip:"Filter by in-scope + MIME type to cut noise."},
  ],
  workflows:[
    {title:"Access-control testing (IDOR/BOLA)", steps:["Log in as user A, capture a request referencing an object.","Send it to Repeater.","Swap A's session cookie/token for user B's.","Resend and compare (Comparer) — B seeing A's object confirms the flaw.","Use the Autorize extension to automate this across many requests."]},
    {title:"Parameter manipulation", steps:["Identify parameters in a request.","In Repeater, alter one at a time (type, value, extra params).","Observe status/size/body deltas.","Confirm and capture the request/response pair as evidence."]},
    {title:"JWT inspection", steps:["Capture the Authorization: Bearer token.","Decode header/payload (Decoder or the JWT Editor extension).","Test alg:none / claim tamper / algorithm confusion.","Resend via Repeater and confirm acceptance."]},
    {title:"Session testing", steps:["Capture the session cookie; check flags in the response.","Use Sequencer to assess token entropy.","Test logout invalidation and reuse in Repeater."]},
  ],
  extensions:["Autorize (automated authz testing)","JWT Editor (JWT attacks)","Param Miner (hidden params / cache poisoning)","Logger++ (richer logging)","Turbo Intruder (high-speed/race conditions)"]
};

/* ---------------- API security module ---------------- */
BHCC.content.apisec = {
  intro:"APIs are now the primary attack surface for most apps. Testing them well means capturing real traffic (including from mobile apps), understanding the schema, and methodically checking authorization per object and per function. The OWASP API Security Top 10 (2023) is the anchor framework.",
  owaspApiTop10:[
    {id:"API1", name:"Broken Object Level Authorization (BOLA)", note:"See the BOLA vuln module — accessing objects you don't own."},
    {id:"API2", name:"Broken Authentication", note:"Weak/missing auth, token flaws — see Improper Authentication."},
    {id:"API3", name:"Broken Object Property Level Authorization", note:"Mass assignment + excessive data exposure combined."},
    {id:"API4", name:"Unrestricted Resource Consumption", note:"No rate/resource limits — see Rate Limiting."},
    {id:"API5", name:"Broken Function Level Authorization (BFLA)", note:"Calling privileged functions — see BFLA module."},
    {id:"API6", name:"Unrestricted Access to Sensitive Business Flows", note:"Automating a business flow (e.g. buying all stock) without anti-automation."},
    {id:"API7", name:"Server Side Request Forgery", note:"User-supplied URLs fetched server-side — see SSRF."},
    {id:"API8", name:"Security Misconfiguration", note:"Misconfig across the API stack — see Security Misconfiguration."},
    {id:"API9", name:"Improper Inventory Management", note:"Old/undocumented endpoints & versions (shadow/zombie APIs)."},
    {id:"API10", name:"Unsafe Consumption of APIs", note:"Trusting third-party APIs without validation."},
  ],
  formats:[
    {name:"REST / JSON", note:"Resource+verb model; test authz per resource/verb. JSON bodies are prime for mass assignment."},
    {name:"GraphQL", note:"Single endpoint, flexible queries; test introspection, field authz, batching — see GraphQL module."},
    {name:"XML / SOAP", note:"Watch for XXE and verbose faults; strict schema validation matters."},
    {name:"JWT / OAuth", note:"Token and flow security — see JWT and OAuth modules."},
  ],
  toolchain:[
    {tool:"Burp Suite", role:"Proxy, Repeater, Autorize for authz matrices."},
    {tool:"Postman", role:"Organize endpoints, environments, and auth; replay collections."},
    {tool:"curl + jq", role:"Scriptable requests and JSON parsing/inspection."},
    {tool:"mitmproxy", role:"Capture mobile-app API traffic (install the CA on the device/emulator)."},
    {tool:"Browser DevTools", role:"Inspect XHR/fetch calls and responses for a web client."},
  ],
  sample:{
    title:"Example: spotting excessive data exposure",
    request:"GET /api/v1/users/me HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer <your-token>",
    response:"HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  \"id\": 1024,\n  \"email\": \"you@example.com\",\n  \"role\": \"user\",\n  \"password_hash\": \"$2b$12$...\",   // sensitive — UI never shows this\n  \"internal_notes\": \"VIP\",            // internal-only\n  \"isAdmin\": false\n}",
    explain:"Call the API directly (not via the UI) and inspect EVERY field. Here password_hash and internal_notes are over-exposed. Fix = server-side output schema (DTO) returning only needed fields."
  }
};

/* ---------------- Bugcrowd 27-step workflow ---------------- */
BHCC.content.bugcrowd = {
  intro:"A disciplined, repeatable workflow keeps research legal, in-scope, and report-ready. These steps describe a typical public-program flow. Bugcrowd's platform, policies, VRT, and program rules change — always read the current program brief and Bugcrowd docs before testing.",
  disclaimer:"Educational description only. Do not treat this as official Bugcrowd policy; verify current rules at the source.",
  steps:[
    {n:1, t:"Create a researcher account", d:"Register on Bugcrowd, complete your profile, and read the platform's standard disclosure terms and code of conduct."},
    {n:2, t:"Understand the platform", d:"Learn how programs, submissions, states (triaged/accepted/duplicate/etc.), rewards, and the VRT work before engaging."},
    {n:3, t:"Public programs", d:"Open to all researchers. Good for building reputation; often higher competition and more duplicates."},
    {n:4, t:"Private programs", d:"Invite-only, based on your track record/skills. Less competition — earned by consistent quality."},
    {n:5, t:"Vulnerability Disclosure Programs (VDPs)", d:"Often no monetary bounty; recognition-focused (e.g. NASA VDP). Ideal for Letters of Recognition and portfolio."},
    {n:6, t:"Read the program brief", d:"The single source of truth: scope, rewards, rules, focus areas, and restrictions. Re-read it whenever it updates."},
    {n:7, t:"Scope identification", d:"Precisely list what you may test. Ambiguity = ask or stay conservative. Never assume."},
    {n:8, t:"In-scope assets", d:"Domains, apps, APIs, or ranges explicitly allowed. Keep a checklist and verify each target against it."},
    {n:9, t:"Out-of-scope assets", d:"Explicitly forbidden targets/techniques. Touching these can mean bans or legal exposure — honor them strictly."},
    {n:10, t:"Testing restrictions", d:"Rate limits, forbidden techniques (DoS, social engineering, automated scanning), required test accounts, and allowed hours."},
    {n:11, t:"Reconnaissance", d:"Passive first, then active within scope. Build a full map of the authorized attack surface (see recon modules)."},
    {n:12, t:"Attack surface mapping", d:"Catalog hosts, endpoints, params, tech, and roles. Prioritize by likely impact and your strengths."},
    {n:13, t:"Vulnerability identification", d:"Methodically test for the vuln classes that fit the stack and surface (see the arsenal)."},
    {n:14, t:"Safe validation", d:"Confirm a bug with the MINIMUM proof needed. Use your own test accounts; never exfiltrate real data or cause damage."},
    {n:15, t:"Evidence collection", d:"Capture clean, reproducible evidence: requests/responses, screenshots, steps. Redact sensitive data (see Evidence module)."},
    {n:16, t:"Impact assessment", d:"Determine real-world impact honestly — what can an attacker actually achieve? This drives severity."},
    {n:17, t:"VRT mapping", d:"Map the finding to Bugcrowd's Vulnerability Rating Taxonomy for a baseline priority (programs can adjust)."},
    {n:18, t:"Report preparation", d:"Write a clear, self-contained report: summary, steps, PoC, impact, remediation (use the Report Generator)."},
    {n:19, t:"Submission", d:"Submit through the program with correct category/severity and complete, reproducible details."},
    {n:20, t:"Triage", d:"Analysts validate and may adjust severity. Respond promptly and professionally to questions."},
    {n:21, t:"Requests for additional information", d:"Provide exactly what's asked quickly and clearly. Good communication improves outcomes."},
    {n:22, t:"Accepted findings", d:"Valid and in-scope → reward and/or recognition per the program. Track the state."},
    {n:23, t:"Duplicate findings", d:"Already reported by someone earlier. Common and not personal — speed and clarity reduce dupes."},
    {n:24, t:"Informative findings", d:"Valid observation but low/no actionable impact. Learn where the bar is; don't over-report low-impact issues."},
    {n:25, t:"Out-of-scope findings", d:"Even a real bug on an out-of-scope asset is typically rejected. Stay inside scope to avoid wasted effort."},
    {n:26, t:"Remediation", d:"The program fixes the issue; you may be asked to retest. Verify the fix fairly."},
    {n:27, t:"Responsible disclosure", d:"Follow the program's disclosure terms (often coordinated/managed). Don't publish details without permission."},
  ]
};

/* ---------------- Severity: P1–P4 + CVSS ---------------- */
BHCC.content.severity = {
  intro:"Severity communicates real-world risk. Bugcrowd uses a P1–P4 priority scale (via its Vulnerability Rating Taxonomy); CVSS is a separate industry scoring standard. They're related but not identical, and the final priority is the program's call. Never inflate severity — accuracy builds trust and reputation.",
  priorities:[
    {p:"P1", label:"Critical", color:"p1",
      def:"Vulnerabilities that cause severe business impact — typically full compromise of systems or sensitive data.",
      impact:"Complete confidentiality/integrity loss; often organization-wide.",
      examples:["Remote Code Execution","SQL Injection exposing sensitive data","Authentication bypass to admin","SSRF reaching cloud credentials","Full account takeover at scale"],
      exploit:"Usually directly exploitable with high impact and low barriers.",
      evidence:"Clear PoC of the critical impact (minimal, non-destructive).",
      downgrade:["Requires unlikely preconditions","Impact not actually demonstrated","Out-of-scope component"]},
    {p:"P2", label:"High", color:"p2",
      def:"Vulnerabilities with significant impact but not full/critical compromise.",
      impact:"Substantial confidentiality/integrity impact, often per-user or per-tenant.",
      examples:["Stored XSS on authenticated pages","IDOR/BOLA exposing PII","Significant privilege escalation","CSRF on sensitive actions (e.g. email change → ATO chain)"],
      exploit:"Exploitable with moderate effort/conditions.",
      evidence:"PoC showing the significant impact with owned accounts.",
      downgrade:["Limited/self-only impact","Strong mitigations present","Low data sensitivity"]},
    {p:"P3", label:"Medium", color:"p3",
      def:"Vulnerabilities with moderate impact or meaningful preconditions.",
      impact:"Limited data exposure or constrained attacker benefit.",
      examples:["Reflected XSS requiring interaction","CORS leaking moderate data","Open redirect chained into something","Some information disclosure"],
      exploit:"Needs user interaction or specific conditions.",
      evidence:"PoC demonstrating the moderate impact.",
      downgrade:["Requires significant user interaction","Minimal real impact","Easily mitigated by the user"]},
    {p:"P4", label:"Low", color:"p4",
      def:"Vulnerabilities with minor impact; often best-practice/defense-in-depth issues.",
      impact:"Minimal direct risk.",
      examples:["Missing security headers (context-dependent)","Verbose version banners","Self-XSS","Low-value information disclosure"],
      exploit:"Hard to exploit or low benefit.",
      evidence:"Clear description; impact may be theoretical.",
      downgrade:["No demonstrable impact → may be Informative","By-design behavior"]},
    {p:"P5", label:"Informational", color:"p5",
      def:"Valid observations with no actionable security impact (not a paid priority).",
      impact:"None/negligible.",
      examples:["Best-practice suggestions","Non-exploitable disclosures","Accepted-risk configurations"],
      exploit:"Not exploitable for real gain.",
      evidence:"Observation only.",
      downgrade:["—"]},
  ],
  cvssNote:"The calculator below computes a CVSS v3.1 BASE score from the standard metrics, then offers an EDUCATIONAL P-estimate. It does NOT determine official Bugcrowd priority — programs map severity using their VRT and context. Use it to reason about impact, not to argue a number.",
  cvss:{
    ratings:[{min:9.0,label:"Critical",cls:"p1"},{min:7.0,label:"High",cls:"p2"},{min:4.0,label:"Medium",cls:"p3"},{min:0.1,label:"Low",cls:"p4"},{min:0.0,label:"None",cls:"p5"}],
    metrics:[
      {id:"AV", name:"Attack Vector", help:"How 'remote' the attacker can be.", options:[
        {v:"N",label:"Network",w:0.85},{v:"A",label:"Adjacent",w:0.62},{v:"L",label:"Local",w:0.55},{v:"P",label:"Physical",w:0.2}]},
      {id:"AC", name:"Attack Complexity", help:"Conditions beyond the attacker's control.", options:[
        {v:"L",label:"Low",w:0.77},{v:"H",label:"High",w:0.44}]},
      {id:"PR", name:"Privileges Required", help:"Privileges needed before attacking.", scopeDependent:true, options:[
        {v:"N",label:"None",w:{U:0.85,C:0.85}},{v:"L",label:"Low",w:{U:0.62,C:0.68}},{v:"H",label:"High",w:{U:0.27,C:0.5}}]},
      {id:"UI", name:"User Interaction", help:"Does a victim need to do something?", options:[
        {v:"N",label:"None",w:0.85},{v:"R",label:"Required",w:0.62}]},
      {id:"S", name:"Scope", help:"Can the impact cross a security boundary?", options:[
        {v:"U",label:"Unchanged"},{v:"C",label:"Changed"}]},
      {id:"C", name:"Confidentiality", help:"Impact to data confidentiality.", options:[
        {v:"H",label:"High",w:0.56},{v:"L",label:"Low",w:0.22},{v:"N",label:"None",w:0}]},
      {id:"I", name:"Integrity", help:"Impact to data integrity.", options:[
        {v:"H",label:"High",w:0.56},{v:"L",label:"Low",w:0.22},{v:"N",label:"None",w:0}]},
      {id:"A", name:"Availability", help:"Impact to availability.", options:[
        {v:"H",label:"High",w:0.56},{v:"L",label:"Low",w:0.22},{v:"N",label:"None",w:0}]},
    ]
  }
};

/* ---------------- Letter of Recognition ---------------- */
BHCC.content.lor = {
  intro:"A Letter of Recognition (LoR) is formal acknowledgement of a valid, responsibly-disclosed contribution — common on Vulnerability Disclosure Programs that don't pay bounties (e.g. NASA's VDP). It's a reputation and portfolio asset, not a guaranteed outcome.",
  sections:[
    {t:"What a LoR is", d:"Written recognition from an organization/program that you reported a valid security issue responsibly. It validates your skills and professionalism to future programs and employers."},
    {t:"How recognition typically works", d:"You submit a valid, in-scope finding; it's triaged and accepted; the program issues recognition per ITS OWN policy. Criteria vary widely by program — always read the specific program's terms."},
    {t:"Possible eligibility conditions", d:"Commonly: the report is valid, in-scope, sufficiently impactful, not a duplicate, and followed the rules. Specific thresholds are program-defined and can change — never assume."},
    {t:"LoR vs monetary bounty", d:"Bounties are cash rewards (paid programs); LoRs are recognition (often VDPs). Many researchers pursue VDP LoRs early to build a credible disclosure history."},
    {t:"LoR vs certificates", d:"Certifications (e.g. from training providers) attest to studied skills; a LoR attests to a REAL accepted finding. They complement each other."},
    {t:"Building a credible profile", d:"Consistent, high-quality, correctly-scoped reports; accurate severity; clear writing; professional conduct. Quality and reliability beat volume."},
    {t:"Maintaining a strong disclosure history", d:"Low duplicate/invalid rates, good signal, and respectful triage interactions. Programs and private invites reward reliability."},
    {t:"Professional communication with triage", d:"Be concise, factual, and patient. Answer exactly what's asked, provide clean reproductions, and never argue severity emotionally — make the impact case with evidence."},
  ],
  caution:"No LoR or recognition is guaranteed by a P1–P4 rating alone. Eligibility and issuance are entirely up to each program. Focus on valid impact and professionalism; recognition follows."
};

/* ---------------- Evidence collection ---------------- */
BHCC.content.evidence = {
  intro:"Good evidence makes a report reproducible and credible while respecting privacy and the rule of minimal impact. Collect only what's needed to demonstrate the issue — nothing more.",
  principle:"Minimal proof-of-concept: capture just enough to prove the vulnerability and its impact. Never collect or retain real customer data to 'strengthen' a report.",
  items:[
    {t:"Screenshots", d:"Clear, annotated images showing the issue and context (URL bar, response, account indicator). Redact any real PII."},
    {t:"HTTP requests", d:"The exact request(s) that trigger the issue, including method, path, key headers, and body. Prefer raw request text."},
    {t:"HTTP responses", d:"The response proving impact (status, relevant headers/body). Trim/redact sensitive content."},
    {t:"Browser recordings", d:"Short screen recordings for multi-step or timing-dependent bugs (e.g. CSRF, races). Keep them concise."},
    {t:"Sanitized logs", d:"Relevant log excerpts with secrets/PII redacted. Never paste full dumps."},
    {t:"Reproducibility", d:"Numbered, deterministic steps someone else can follow exactly. State preconditions (test accounts, roles)."},
    {t:"Timestamps", d:"When you tested (helps correlate with the program's logs and shows responsible timing)."},
    {t:"Evidence integrity", d:"Don't alter captured evidence; keep originals. Clearly label any redactions."},
    {t:"Privacy protection", d:"Use your own test accounts/synthetic data. If you encounter real PII, stop, minimize, and note it — don't collect it."},
    {t:"Minimal PoC requirements", d:"Demonstrate the vulnerability class and impact with the least intrusive proof (e.g. version() for SQLi, alert(document.domain) for XSS, your-own-account cross-access for IDOR)."},
  ],
  redaction:"Redact: real emails/names, tokens/keys, full card/ID numbers, and any third-party data. Keep enough to prove the point (e.g. a key's first few chars, a masked email)."
};

/* ---------------- Practice labs ---------------- */
BHCC.content.labs = {
  intro:"Build skills on INTENTIONALLY vulnerable, locally-hosted or sanctioned targets. These are where you practice full exploitation safely — never rehearse on live programs. On an 8 GB RAM machine, run one lab at a time; Juice Shop and DVWA are the lightest.",
  envs:[
    {name:"OWASP Juice Shop", difficulty:"Beginner–Advanced", type:"Modern JS app (Node)", objectives:["Full OWASP coverage","Gamified challenges","Realistic SPA/API testing"], tools:["Browser","Burp"], install:"docker run --rm -p 3000:3000 bkimminich/juice-shop  (or npm start from source). ~Light on RAM.", exercises:["XSS (reflected + DOM)","Broken access control / IDOR on baskets","JWT issues","SQLi in login/search"], outcomes:"Confident across the OWASP Top 10 in a realistic app.", note:"Start here — excellent breadth and feedback."},
    {name:"DVWA", difficulty:"Beginner–Intermediate", type:"Classic PHP/MySQL", objectives:["Core web vulns with adjustable security levels","See how fixes defeat payloads"], tools:["Browser","Burp","sqlmap (local)"], install:"docker run --rm -it -p 80:80 vulnerables/web-dvwa  (lightweight).", exercises:["SQLi (low→high)","Command injection","File inclusion/upload","CSRF","Brute force"], outcomes:"Solid grasp of fundamentals and the effect of security controls.", note:"The security-level toggle is great for learning remediation."},
    {name:"OWASP WebGoat", difficulty:"Beginner–Intermediate", type:"Guided Java lessons", objectives:["Lesson-based, explains the 'why'","Hands-on with built-in guidance"], tools:["Browser","Burp"], install:"docker run --rm -p 8080:8080 -p 9090:9090 webgoat/webgoat (uses more RAM than DVWA/Juice Shop).", exercises:["Injection lessons","Access control","Deserialization","JWT"], outcomes:"Conceptual understanding paired with practice.", note:"Good when you want explanation alongside exploitation."},
    {name:"PortSwigger Web Security Academy", difficulty:"Beginner–Expert", type:"Free online labs (hosted)", objectives:["Authoritative, class-by-class labs","Realistic, well-explained scenarios"], tools:["Browser","Burp"], install:"Free account at portswigger.net/web-security — hosted, no local install (great for 8 GB machines).", exercises:["Dedicated labs for nearly every class in the arsenal","Mystery/exam labs"], outcomes:"Deep, structured mastery per vulnerability class.", note:"The single best free resource — map each arsenal module to its labs."},
    {name:"TryHackMe", difficulty:"Beginner–Intermediate", type:"Guided rooms (hosted VMs)", objectives:["Guided learning paths","Browser-based access"], tools:["Browser","AttackBox/VPN"], install:"Hosted; use the in-browser AttackBox or connect via VPN. Minimal local resources.", exercises:["Web fundamentals rooms","Recon/OSINT rooms","CTF-style rooms"], outcomes:"Gentle, guided ramp with hosted infrastructure.", note:"Good for structured beginners and quick sessions."},
    {name:"Hack The Box Academy", difficulty:"Intermediate–Expert", type:"Structured modules + labs", objectives:["Professional skill paths","Realistic enterprise-like targets"], tools:["Browser","Pwnbox/VPN"], install:"Hosted Academy modules; Pwnbox in-browser or VPN. Heavier targets — use hosted compute.", exercises:["Web, recon, and privilege-escalation modules","Hands-on skill assessments"], outcomes:"Job-ready depth and breadth.", note:"Step up here once fundamentals are solid."},
  ],
  reminder:"Everything you practice here must stay here (or on explicitly-authorized targets). The skills transfer to bug bounty; the unrestricted exploitation does NOT — on live programs you always minimize impact."
};

/* ---------------- Learning roadmap ---------------- */
BHCC.content.roadmap = {
  intro:"A structured path from fundamentals to bug-bounty research. Mark items complete to track progress on the dashboard. Depth over speed — each level builds the foundation for the next.",
  levels:[
    {id:"L1", name:"Foundation", color:"p4", summary:"The groundwork everything else relies on.",
      topics:[
        {id:"l1-linux", t:"Linux", d:"Shell navigation, permissions, processes, pipes/redirection, package management on Kali.", exercise:"Do 20 common tasks purely in the terminal; build a one-line recon pipeline with grep/sort/uniq."},
        {id:"l1-net", t:"Networking", d:"TCP/IP, ports, the OSI model, NAT, and how packets flow.", exercise:"Use nmap + tcpdump to observe a connection end-to-end."},
        {id:"l1-http", t:"HTTP", d:"Methods, status codes, headers, cookies, and the request/response lifecycle.", exercise:"Reconstruct a full request/response by hand with curl -v."},
        {id:"l1-dns", t:"DNS", d:"Record types, resolution, and how DNS underpins recon.", exercise:"Enumerate records with dig and explain each."},
        {id:"l1-web", t:"Web fundamentals", d:"How browsers, servers, sessions, and the same-origin policy work.", exercise:"Map how a login sets and uses a session cookie."},
      ]},
    {id:"L2", name:"Reconnaissance", color:"p3", summary:"Find and map the attack surface.",
      topics:[
        {id:"l2-osint", t:"OSINT", d:"Lawful public-source intelligence and corroboration.", exercise:"Profile an authorized target's public footprint using crt.sh + Shodan + GitHub."},
        {id:"l2-dork", t:"Google Dorking", d:"Operators and query construction for scoped discovery.", exercise:"Build 10 dorks with the Dork Builder for a practice domain."},
        {id:"l2-subs", t:"Subdomain discovery", d:"Passive + active enumeration and validation.", exercise:"subfinder+amass → dnsx → httpx pipeline on a lab domain."},
        {id:"l2-fp", t:"Technology fingerprinting", d:"Identify the stack to pick the right tests.", exercise:"whatweb + httpx -tech-detect across discovered hosts."},
      ]},
    {id:"L3", name:"Web Security", color:"p2", summary:"The core vulnerability classes.",
      topics:[
        {id:"l3-owasp", t:"OWASP Top 10", d:"Work through each class with labs.", exercise:"Complete the matching PortSwigger lab for each Top 10 category."},
        {id:"l3-authn", t:"Authentication", d:"Login, sessions, MFA, and their failures.", exercise:"Exploit an auth bypass and a 2FA flaw in the labs."},
        {id:"l3-authz", t:"Authorization", d:"IDOR/BOLA/BFLA and access control.", exercise:"Build an authz matrix and find an IDOR with two accounts."},
        {id:"l3-inj", t:"Injection", d:"SQLi, XSS, command/template injection.", exercise:"Prove SQLi (version) and XSS (document.domain) in labs."},
      ]},
    {id:"L4", name:"Advanced Testing", color:"p2", summary:"Deeper techniques and APIs.",
      topics:[
        {id:"l4-api", t:"API Security", d:"REST/GraphQL testing and the API Top 10.", exercise:"Find BOLA + mass assignment in crAPI."},
        {id:"l4-burp", t:"Burp Suite", d:"Repeater/Intruder/Comparer/extensions mastery.", exercise:"Automate authz testing with Autorize."},
        {id:"l4-logic", t:"Business Logic", d:"Abusing intended functionality.", exercise:"Exploit a negative-quantity / step-skip flaw."},
        {id:"l4-race", t:"Race Conditions", d:"Concurrency/TOCTOU exploitation.", exercise:"Use the single-packet attack on a limit-overrun lab."},
        {id:"l4-valid", t:"Advanced validation", d:"Confirming bugs minimally and ruling out false positives.", exercise:"Write a crisp validation + evidence set for one finding."},
      ]},
    {id:"L5", name:"Bug Bounty Research", color:"green", summary:"Turn skills into accepted reports.",
      topics:[
        {id:"l5-flow", t:"Bugcrowd workflow", d:"Account → scope → recon → report → triage.", exercise:"Dry-run the 27-step workflow on a VDP (e.g. read NASA VDP scope)."},
        {id:"l5-scope", t:"Scope analysis", d:"Reading briefs precisely; staying in-scope.", exercise:"Summarize a real program's in/out-of-scope into a checklist."},
        {id:"l5-report", t:"Report writing", d:"Clear, reproducible, accurately-rated reports.", exercise:"Produce one excellent report with the Report Generator."},
        {id:"l5-triage", t:"Triage communication", d:"Professional, efficient responses.", exercise:"Draft responses to a dup and an info-request scenario."},
        {id:"l5-sev", t:"Severity assessment", d:"CVSS/VRT reasoning without inflation.", exercise:"Score three findings with the calculator and justify each."},
      ]},
  ]
};

/* ---------------- Checklists ---------------- */
BHCC.content.checklists = {
  "subdomain-recon":{
    title:"Subdomain / Recon Checklist",
    desc:"A repeatable recon pass. Tick items as you complete them (saved locally).",
    items:[
      {id:"r1", t:"Confirm the target is in scope", s:"Cross-check the program brief before anything else."},
      {id:"r2", t:"Passive subdomain enum (subfinder, assetfinder)", s:"Multiple sources for coverage."},
      {id:"r3", t:"CT-log enumeration (crt.sh)", s:"%.domain — often finds unique hosts."},
      {id:"r4", t:"Deeper enum (amass passive)", s:"Union + dedupe with sort -u."},
      {id:"r5", t:"Resolve hosts (dnsx)", s:"Drop non-resolving; capture CNAMEs."},
      {id:"r6", t:"Check dangling CNAMEs (takeover)", s:"Flag s3/github/heroku/azure targets."},
      {id:"r7", t:"Probe live hosts (httpx + status/title/tech)", s:"Prioritize 401/403 and odd titles."},
      {id:"r8", t:"Port scan live IPs (naabu/nmap)", s:"Respect rate rules; -sV on open ports."},
      {id:"r9", t:"Historical URLs (gau, waybackurls)", s:"Hunt old params and sensitive extensions."},
      {id:"r10", t:"Crawl HTML+JS (katana)", s:"Extract endpoints/params from JS."},
      {id:"r11", t:"Fingerprint tech (whatweb) + detect WAF (wafw00f)", s:"Pick the right vuln modules; understand blocks."},
      {id:"r12", t:"Content discovery on key hosts (ffuf)", s:"Throttle; filter soft-404s."},
      {id:"r13", t:"Catalog params for testing", s:"IDOR/redirect/injection candidates."},
      {id:"r14", t:"Record everything (notebook)", s:"Hosts, tech, interesting endpoints, scope notes."},
    ]
  },
  "vuln-testing":{
    title:"Vulnerability Testing Checklist",
    desc:"Per-target testing pass across common classes. Adapt to the stack and scope.",
    items:[
      {id:"v1", t:"Map roles & build an authz matrix", s:"anon / userA / userB / admin."},
      {id:"v2", t:"Access control: IDOR/BOLA (two accounts)", s:"Test read + write + delete."},
      {id:"v3", t:"Function-level authz (BFLA)", s:"Call admin functions as a low-priv user."},
      {id:"v4", t:"Authentication & session", s:"Bypass, fixation, cookie flags, logout invalidation."},
      {id:"v5", t:"MFA enforcement", s:"Step-skip, OTP rate limit, API vs UI."},
      {id:"v6", t:"Injection: SQLi", s:"Quote/boolean/time probes per param."},
      {id:"v7", t:"Injection: XSS (reflected/stored/DOM)", s:"alert(document.domain) proof."},
      {id:"v8", t:"SSRF on URL-fetching features", s:"OOB confirm; internal/metadata reach."},
      {id:"v9", t:"File inclusion / path traversal / upload", s:"Benign files; safe PoCs."},
      {id:"v10", t:"CSRF on state-changing actions", s:"Check token/SameSite/origin."},
      {id:"v11", t:"CORS / Host header / open redirect", s:"Headers + redirect sinks."},
      {id:"v12", t:"API: mass assignment & data exposure", s:"Inspect every returned field."},
      {id:"v13", t:"Rate limiting on sensitive flows", s:"Small controlled sample only."},
      {id:"v14", t:"Business logic", s:"Negatives, step order, price/qty tampering."},
      {id:"v15", t:"Info disclosure / misconfig", s:".git/.env, source maps, headers, debug."},
      {id:"v16", t:"Validate & collect minimal evidence", s:"Rule out false positives; redact PII."},
    ]
  }
};

/* ---------------- Security headers reference ---------------- */
BHCC.content.securityHeaders = [
  {h:"Strict-Transport-Security", purpose:"Forces HTTPS for future requests (prevents SSL-strip).", rec:"max-age=31536000; includeSubDomains; preload", missing:"P4/Info (higher if downgrade attacks are realistic)"},
  {h:"Content-Security-Policy", purpose:"Restricts resource origins — strong XSS mitigation.", rec:"A strict policy (e.g. default-src 'self'; object-src 'none'; base-uri 'none')", missing:"P3/P4 — defense-in-depth; strengthens XSS impact when absent"},
  {h:"X-Content-Type-Options", purpose:"Stops MIME-type sniffing.", rec:"nosniff", missing:"P4/Info"},
  {h:"X-Frame-Options", purpose:"Clickjacking protection (legacy; CSP frame-ancestors preferred).", rec:"DENY or SAMEORIGIN (or CSP frame-ancestors)", missing:"P4 (higher if sensitive actions are clickjackable)"},
  {h:"Referrer-Policy", purpose:"Controls Referer leakage to other origins.", rec:"strict-origin-when-cross-origin or no-referrer", missing:"P4/Info"},
  {h:"Permissions-Policy", purpose:"Restricts powerful browser features (camera, geolocation).", rec:"Disable unused features, e.g. geolocation=(), camera=()", missing:"Info"},
  {h:"Set-Cookie: HttpOnly", purpose:"Blocks JS access to cookies (limits XSS theft).", rec:"Set on session cookies", missing:"P3/P4 — raises XSS impact"},
  {h:"Set-Cookie: Secure", purpose:"Cookie sent only over HTTPS.", rec:"Set on all sensitive cookies", missing:"P3/P4"},
  {h:"Set-Cookie: SameSite", purpose:"CSRF mitigation by limiting cross-site cookie sending.", rec:"Lax or Strict for session cookies", missing:"P3/P4 — enables CSRF"},
  {h:"Cache-Control", purpose:"Prevents caching of sensitive responses.", rec:"no-store on sensitive/authenticated responses", missing:"P4 — relevant to cache deception"},
];

/* ---------------- Report generator: fields + examples ---------------- */
BHCC.content.report = {
  fields:[
    {id:"title", label:"Report Title", type:"text", ph:"e.g. IDOR in /api/v1/orders exposes other users' orders", req:true, hint:"Concise: vulnerability + location + impact."},
    {id:"category", label:"Vulnerability Category", type:"select", req:true, hint:"Pick the closest arsenal/VRT class."},
    {id:"asset", label:"Affected Asset", type:"text", ph:"e.g. api.example.com", req:true, hint:"The in-scope host/application."},
    {id:"endpoint", label:"Endpoint / Location", type:"text", ph:"e.g. GET /api/v1/orders/{id}", hint:"Exact endpoint or page."},
    {id:"severity", label:"Severity (your estimate)", type:"select", req:true, hint:"Use the Severity Calculator; be accurate, not inflated."},
    {id:"description", label:"Description", type:"area", ph:"What the vulnerability is and where it occurs.", req:true, hint:"Clear summary a triager can grasp in seconds."},
    {id:"precond", label:"Preconditions", type:"area", ph:"e.g. Two standard user accounts (A and B).", hint:"Accounts/roles/state needed to reproduce."},
    {id:"steps", label:"Reproduction Steps", type:"area", ph:"1. Log in as B...\n2. Capture...\n3. Replace id with A's...", req:true, hint:"Numbered, deterministic, minimal."},
    {id:"poc", label:"Proof of Concept", type:"area", ph:"Request/response or payload demonstrating impact (minimal, redacted).", req:true, hint:"The evidence — keep it minimal and non-destructive."},
    {id:"actual", label:"Actual Result", type:"area", ph:"What happened (the insecure behavior).", hint:"Observed outcome proving the issue."},
    {id:"expected", label:"Expected Result", type:"area", ph:"What a secure app should do.", hint:"The correct, secure behavior."},
    {id:"impact", label:"Impact", type:"area", ph:"What an attacker can achieve and why it matters to the business.", req:true, hint:"Honest, concrete real-world impact."},
    {id:"sevjust", label:"Severity Justification", type:"area", ph:"Why this priority (tie to impact + CVSS/VRT reasoning).", hint:"Make the case with evidence, not adjectives."},
    {id:"remediation", label:"Remediation", type:"area", ph:"Specific, actionable fix recommendations.", hint:"Concrete guidance helps the fix land."},
    {id:"evidence", label:"Supporting Evidence", type:"area", ph:"Screenshots/recordings references; note redactions.", hint:"List attachments; keep PII redacted."},
  ],
  qualityChecklist:[
    "Title states vuln + location + impact succinctly",
    "Scope confirmed: asset is in-scope",
    "Steps are numbered, deterministic, and minimal",
    "PoC proves impact with the least intrusive evidence",
    "Used your own test accounts / synthetic data (no real PII)",
    "Severity is justified by demonstrated impact (not inflated)",
    "Remediation is specific and actionable",
    "Evidence is redacted and integrity-preserving",
    "No duplicate/known-issue (checked program notes)",
    "Professional, factual tone",
  ],
  examples:{
    excellent:{ label:"Excellent report", quality:"good", md:
"# IDOR in GET /api/v1/orders/{id} exposes other users' orders\n\n**Asset:** api.example.com  \n**Category:** Broken Object Level Authorization (BOLA/IDOR)  \n**Severity:** P2 (High)\n\n## Description\nThe order-detail endpoint returns any order by numeric ID without verifying that the authenticated user owns it. A user can read other users' order details (including name, address, and items) by changing the `id`.\n\n## Preconditions\n- Two standard accounts created by me: User A (order #10432) and User B.\n\n## Reproduction Steps\n1. Log in as **User B** and capture the session token.\n2. Send: `GET /api/v1/orders/10432` with User B's token (10432 belongs to User A).\n3. Observe User A's full order is returned.\n\n## Proof of Concept\n```\nGET /api/v1/orders/10432 HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer <USER_B_TOKEN>\n\nHTTP/1.1 200 OK\n{\"id\":10432,\"owner\":\"userA\",\"name\":\"A—[redacted]\",\"address\":\"[redacted]\",\"items\":[...]}\n```\n*(Both accounts are mine; User A data redacted.)*\n\n## Impact\nAny authenticated user can enumerate sequential order IDs and read every customer's order details (PII + purchase history) — a large-scale confidentiality breach.\n\n## Severity Justification\nCVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N ≈ 6.5. High due to PII exposure at scale with only a standard account required.\n\n## Remediation\nEnforce object-level authorization: verify the order's owner matches the authenticated user on every request; deny by default.\n\n## Supporting Evidence\n- Screenshot of B's session retrieving A's order (PII redacted).\n- Both account IDs provided for verification."},
    weak:{ label:"Weak report (what to avoid)", quality:"bad", md:
"# XSS found!!!\n\nI found XSS on your site it is very critical P1 you should fix ASAP.\n\nurl: example.com/search?q=<script>alert(1)</script>\n\nThis is a huge security hole hackers can steal everything. Please reward me.\n\n(no steps, no impact analysis, inflated severity, no context on where it reflects, no proof it executes in your origin, unprofessional tone)"},
    duplicate:{ label:"Duplicate (context)", quality:"neutral", md:
"# (Duplicate) Reflected XSS in /search\n\nThis report is valid but was already submitted by another researcher earlier and is marked **Duplicate**.\n\n**Takeaway:** Duplicates are normal on popular public programs. Reduce them by: moving fast on fresh scope, hunting less-obvious endpoints (JS-sourced, API, old versions), and focusing where competition is lower (private programs/VDPs). A duplicate isn't a reflection on quality — the report itself was fine."},
    informative:{ label:"Informative (context)", quality:"neutral", md:
"# (Informative) Missing X-Frame-Options on marketing page\n\nThe static marketing page `/about` lacks X-Frame-Options/CSP frame-ancestors.\n\n**Why it's Informative:** There is no sensitive, state-changing action on this page, so clickjacking yields no real impact. The program marked it **Informative** (valid observation, no actionable impact).\n\n**Takeaway:** Report headers where they protect something exploitable, and bundle low-impact best-practice items rather than filing each as a separate high-severity issue. Accurate, honest severity preserves your signal."},
  }
};

/* ---------------- Ethics & authorization ---------------- */
BHCC.content.ethics = {
  intro:"This platform is strictly for AUTHORIZED vulnerability research. Everything here assumes you are testing assets you own, run in a lab, or are explicitly permitted to test under a program's scope and rules. Unauthorized testing is unethical and illegal in most jurisdictions.",
  principles:[
    {t:"Respect program scope", d:"Test only what the brief explicitly authorizes. When unsure, treat it as out of scope and ask."},
    {t:"Follow program-specific rules", d:"Rate limits, forbidden techniques, required test accounts, and allowed hours are binding."},
    {t:"Test only authorized assets", d:"A discovered host isn't automatically in scope. Verify every target against the brief."},
    {t:"Never conduct destructive testing", d:"No data deletion, corruption, or service disruption. Prove impact non-destructively."},
    {t:"Avoid DoS unless explicitly authorized", d:"No load/stress/flooding. Demonstrate missing rate limits with a small controlled sample only."},
    {t:"Do not access or expose real customer data", d:"Use your own test accounts and synthetic data. If you hit real PII, stop and minimize."},
    {t:"Do not use discovered credentials", d:"Report leaked secrets; never authenticate with them. Using them exceeds authorization."},
    {t:"No unauthorized persistence", d:"Don't install backdoors, maintain access, or alter systems beyond proof."},
    {t:"No phishing of real users", d:"Social engineering against real people is off-limits unless a program explicitly authorizes it (most forbid it)."},
    {t:"Use synthetic accounts and data", d:"Create your own accounts to demonstrate cross-user issues safely."},
    {t:"Use controlled labs for unrestricted exploitation", d:"Full exploitation belongs in DVWA/Juice Shop/PortSwigger, never on live programs."},
    {t:"Stop when sensitive data is encountered", d:"The moment you can prove impact, stop. Don't dig further into real data."},
    {t:"Report vulnerabilities responsibly", d:"Disclose through the program; follow coordinated-disclosure terms; don't go public without permission."},
  ],
  closing:"The difference between a security researcher and an attacker is authorization and intent. Stay in scope, minimize impact, protect data and privacy, and disclose responsibly — every time."
};
