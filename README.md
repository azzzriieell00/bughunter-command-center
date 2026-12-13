# BUGHUNTER COMMAND CENTER

**Vulnerability Research & Disclosure Intelligence Platform**
A complete, dependency-free reference and workspace for **authorized** bug bounty, VDP, OSINT, and CTF research.

Built as a zero-build static web app (HTML/CSS/vanilla JS). No Node, no `npm install`, no
server required — it runs fully offline, which also keeps it light on an 8 GB machine.

---

## Running it

**Option A — just open it (simplest):**
```bash
xdg-open index.html        # or double-click index.html in your file manager
```
Everything works from `file://`. Progress, notes, saved items, and report drafts persist in
your browser's localStorage.

**Option B — serve it locally (optional, e.g. to share on your LAN):**
```bash
cd bughunter
python3 -m http.server 8000
# then browse to http://localhost:8000
```

No internet connection is used at any point.

---

## What's inside

| Module | Contents |
|--------|----------|
| **Dashboard** | Progress stats, checklists, recently accessed, module grid |
| **Learning Roadmap** | 5-level curriculum (23 modules) with completion tracking |
| **Reconnaissance** | 15 passive/active tools, each with install, flags, examples, output, safety |
| **Google Dorking** | 122 categorized templates, operator reference, **live Dork Builder** |
| **OSINT** | 12 intelligence sources with usage + ethics |
| **Vulnerability Arsenal** | 45 classes, each with the full 18-field breakdown + safe lab PoCs |
| **Kali Command Library** | 35 commands with flag tables, output, interpretation, safety |
| **Burp Suite / API Security** | Components, workflows, OWASP API Top 10 |
| **Bugcrowd Workflow** | The full 27-step researcher workflow |
| **Severity** | P1–P4 reference + interactive **CVSS v3.1 calculator** |
| **LoR / Evidence** | Recognition guidance; minimal-evidence collection |
| **Practice Labs** | Juice Shop, DVWA, WebGoat, PortSwigger, THM, HTB |
| **Tools Center** | 15 working utilities (below) |
| **Report Generator** | Live Markdown report builder + export + examples |
| **Research Notebook** | Save/search/export commands, dorks, findings (local) |
| **Ethics & Authorization** | The rules that keep research legal and responsible |

### Interactive tools (all client-side, all functional)
Dork Builder · Command Generator · Subdomain Recon Checklist · Vuln Testing Checklist ·
CVSS Severity Calculator · Report Generator · HTTP Request Analyzer · URL Parser ·
Base64 Encoder/Decoder · URL Encoder/Decoder · JWT Decoder (offline) ·
HTTP Header Analyzer · Security Header Reference · Regex Tester · Research Notebook.

---

## Important notes on accuracy & ethics

- **Authorized research only.** Everything assumes assets you own, lab environments, or
  explicit program scope. Unauthorized testing is illegal.
- **PoCs are for intentionally-vulnerable labs** (DVWA / Juice Shop / WebGoat / PortSwigger).
  On real programs: validate with the *minimum* evidence, never exfiltrate real data, stay in scope.
- **Example tool outputs are illustrative**, not captured from a real target. Always verify tool
  install/version (`tool -version`, `--help`) — flags and behavior change between releases.
- **The CVSS calculator gives an educational estimate**, not an official Bugcrowd priority.
- **Bugcrowd policies/VRT can change** — verify current rules against official documentation.

---

## Structure

```
bughunter/
  index.html                 # shell: sidebar, topbar, search modal
  assets/
    styles.css               # dark theme (black/charcoal, restrained green)
    app.js                   # router, search, progress, all 15 tools
    content-dorks.js         # operators + 122 dork templates
    content-recon.js         # recon tools, Kali commands, OSINT sources
    content-vulns-a.js       # injection / access control / server-side
    content-vulns-b.js       # auth-session / API / other
    content-workflow.js      # burp, apisec, bugcrowd, severity, lor, evidence, labs, roadmap, checklists, report
```

The knowledge base lives entirely in the `content-*.js` data files — edit those to extend or
correct any module. Rendering is data-driven, so new entries appear automatically.
