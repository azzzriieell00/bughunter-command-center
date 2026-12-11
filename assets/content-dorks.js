/* ============================================================================
   content-dorks.js  —  Google Dorking knowledge base
   Operators, categories, and 100+ categorized query templates.
   All templates use example.com as a placeholder. These construct SEARCH
   QUERIES only. A search hit never proves a vulnerability, and these must
   only ever be pointed at assets you are authorized to test. Do not use any
   of these to retrieve credentials, personal data, or private files.
   ========================================================================== */
window.BHCC = window.BHCC || { content: {} };

BHCC.content.dorkOperators = [
  { op: "site:", syntax: "site:example.com", purpose: "Restrict results to a single domain or subdomain. The backbone of scoped recon.", example: "site:example.com", limitations: "Only returns pages the engine has indexed. Robots-blocked or noindex pages won't appear.", apps: "Enumerate indexed pages/subdomains of an in-scope domain; estimate indexed footprint." },
  { op: "inurl:", syntax: "inurl:admin", purpose: "Match a substring in the URL path or query string.", example: "site:example.com inurl:login", limitations: "Matches anywhere in the URL; noisy on common words. Use allinurl: for multiple required terms.", apps: "Find login/admin/API/debug paths by URL convention." },
  { op: "allinurl:", syntax: "allinurl: admin login", purpose: "Require ALL following terms to appear in the URL.", example: "allinurl: example.com admin", limitations: "Cannot combine cleanly with other operators; keep it simple.", apps: "Narrow to URLs containing several path keywords at once." },
  { op: "intitle:", syntax: "intitle:\"index of\"", purpose: "Match text in the page <title>.", example: "site:example.com intitle:dashboard", limitations: "Only the title tag, not body. Titles are easily changed.", apps: "Spot directory-listing titles, admin panels, framework default titles." },
  { op: "allintitle:", syntax: "allintitle: admin panel", purpose: "Require ALL terms in the title.", example: "allintitle: example dashboard login", limitations: "Does not mix well with site:/inurl:.", apps: "Precise title matching for panel discovery." },
  { op: "intext:", syntax: "intext:\"sql syntax\"", purpose: "Match text in the page body.", example: "site:example.com intext:\"stack trace\"", limitations: "Body text is huge and noisy; combine with site: to scope.", apps: "Find error strings, version banners, disclosure keywords." },
  { op: "allintext:", syntax: "allintext: username password", purpose: "Require ALL terms in the body.", example: "site:example.com allintext: internal confidential", limitations: "Very broad; does not mix with other operators well.", apps: "Locate pages mentioning several body keywords together." },
  { op: "filetype:", syntax: "filetype:pdf", purpose: "Return only a given file extension (indexed by content type).", example: "site:example.com filetype:pdf", limitations: "Depends on the engine recognizing/indexing the type.", apps: "Document discovery — PDFs, spreadsheets, configs that are publicly linked." },
  { op: "ext:", syntax: "ext:log", purpose: "Alias of filetype: — match by file extension.", example: "site:example.com ext:xml", limitations: "Same as filetype:; results depend on indexing.", apps: "Hunt for config/log/backup extensions that were publicly exposed." },
  { op: "before:", syntax: "before:2024-01-01", purpose: "Limit to pages dated before a date (YYYY-MM-DD).", example: "site:example.com before:2023-06-01", limitations: "Relies on the engine's date attribution, which is approximate.", apps: "Scope recon to a time window; find stale/old content." },
  { op: "after:", syntax: "after:2024-01-01", purpose: "Limit to pages dated after a date.", example: "site:example.com after:2024-01-01", limitations: "Same date-attribution caveat as before:.", apps: "Find recently indexed assets, new subdomains, fresh docs." },
  { op: "related:", syntax: "related:example.com", purpose: "Find sites the engine considers similar to a domain.", example: "related:example.com", limitations: "Largely deprecated / unreliable on modern Google; results are sparse.", apps: "Loosely discover competitors or related infrastructure (low confidence)." },
  { op: "cache:", syntax: "cache:example.com", purpose: "Historically showed Google's cached copy of a page.", example: "cache:example.com/page", limitations: "Google retired the cache: operator in 2024. Use the Internet Archive (Wayback) instead.", apps: "Historical page content — now via web.archive.org, not cache:." },
  { op: "link:", syntax: "link:example.com", purpose: "Historically listed pages linking to a URL.", example: "link:example.com", limitations: "Deprecated by Google; returns little/no data. Use backlink tools instead.", apps: "Backlink/relationship mapping (now via dedicated tools)." },
  { op: "\"exact phrase\"", syntax: "\"internal use only\"", purpose: "Match an exact, contiguous phrase.", example: "site:example.com \"api key\"", limitations: "Too specific can miss variants; still never retrieve the secret itself.", apps: "Pin down disclosure-indicator strings and banners." },
  { op: "- (minus)", syntax: "-www", purpose: "Exclude results containing a term.", example: "site:example.com -www", limitations: "Excludes aggressively; can hide valid results.", apps: "Strip the main www host to surface other subdomains." },
  { op: "OR", syntax: "a OR b", purpose: "Logical OR between terms (must be uppercase).", example: "site:example.com (inurl:login OR inurl:signin)", limitations: "Lowercase 'or' is treated as a stop word.", apps: "Cover synonyms/variants in one query." },
  { op: "* (wildcard)", syntax: "\"admin * panel\"", purpose: "Wildcard placeholder for one or more words inside a phrase.", example: "site:example.com intitle:\"index of *\"", limitations: "Works inside quoted phrases; not a regex.", apps: "Match phrase variants and unknown middle terms." },
  { op: "( ) grouping", syntax: "(a OR b) c", purpose: "Group sub-expressions to control Boolean precedence.", example: "site:example.com (inurl:api OR inurl:v1) intext:swagger", limitations: "Deep nesting gets unpredictable; keep groups shallow.", apps: "Combine OR-sets with required terms cleanly." },
  { op: "AROUND(n)", syntax: "term1 AROUND(3) term2", purpose: "Terms within n words of each other.", example: "example AROUND(5) breach", limitations: "Approximate; undocumented edge behavior.", apps: "Proximity search for related concepts on a page." },
];

BHCC.content.dorkCategories = [
  { id: "domain",     name: "Domain discovery",              note: "Map indexed pages of an authorized domain to understand footprint." },
  { id: "subdomain",  name: "Subdomain references",          note: "Surface subdomains the engine has indexed. Corroborate with CT logs/DNS." },
  { id: "login",      name: "Login page discovery",          note: "Locate auth entry points. Discovery only — never brute force." },
  { id: "authep",     name: "Authentication endpoints",      note: "Find SSO/OAuth/token endpoints for mapping, not exploitation." },
  { id: "apidocs",    name: "Public API documentation",      note: "Public API docs expand your understanding of the attack surface." },
  { id: "swagger",    name: "Swagger / OpenAPI",             note: "Interactive API specs. Only interact within authorized scope." },
  { id: "config",     name: "Configuration references",      note: "Indicators only. Do NOT open/download files that may contain secrets." },
  { id: "dev",        name: "Development environments",      note: "Dev hosts are often in-scope caveated differently — check the brief." },
  { id: "staging",    name: "Staging environments",          note: "Staging may be explicitly out of scope; verify before touching." },
  { id: "debug",      name: "Debugging information",         note: "Debug output can reveal versions/paths. Report the exposure, don't hoard data." },
  { id: "errors",     name: "Error messages",                note: "Error strings indicate misconfig/version. A string is not proof of exploitability." },
  { id: "listing",    name: "Directory listing indicators",  note: "Open directory listings may expose files. Note the exposure; avoid sensitive files." },
  { id: "backup",     name: "Backup references",             note: "Backups can contain secrets. Treat as sensitive — stop at discovery." },
  { id: "docs",       name: "PDF / document discovery",      note: "Public documents may carry metadata. Review ethically, respect privacy." },
  { id: "tech",       name: "Technology identification",     note: "Fingerprint frameworks/CMS from URL and title patterns." },
  { id: "js",         name: "Indexed JavaScript files",      note: "JS files reveal endpoints/keys clients use. Analyze client-side logic lawfully." },
  { id: "cloud",      name: "Cloud storage references",      note: "Public buckets may be intended or misconfigured. Don't exfiltrate data." },
  { id: "github",     name: "Public code references",        note: "Use GitHub's own search too. Report leaked secrets; never use them." },
  { id: "disclosure", name: "Information disclosure indicators", note: "Keywords that often accompany leaks. A hit warrants careful, minimal review." },
  { id: "params",     name: "Parameters & redirects",        note: "Parameterized URLs are testing candidates for IDOR/redirect/injection in scope." },
];

/* Each dork: {id, cat, q, purpose, note?} . 100+ templates. */
BHCC.content.dorks = [
  // Domain discovery
  { id:"d001", cat:"domain", q:"site:example.com", purpose:"All indexed pages for the domain — baseline footprint." },
  { id:"d002", cat:"domain", q:"site:*.example.com", purpose:"Indexed pages across any subdomain." },
  { id:"d003", cat:"domain", q:"site:example.com -www", purpose:"Everything except the main www host (surfaces other hosts/subdomains)." },
  { id:"d004", cat:"domain", q:"site:example.com -www -blog -shop", purpose:"Strip common well-known hosts to find the long tail." },
  { id:"d005", cat:"domain", q:"site:example.com after:2024-01-01", purpose:"Recently indexed pages — newer assets and content." },
  { id:"d006", cat:"domain", q:"site:example.com intitle:example", purpose:"Pages whose title carries the brand — first-party content." },
  // Subdomain references
  { id:"d010", cat:"subdomain", q:"site:*.example.com -www", purpose:"Subdomains other than www.", note:"Corroborate with crt.sh and subfinder; indexing is incomplete." },
  { id:"d011", cat:"subdomain", q:"site:*.example.com (inurl:dev OR inurl:test OR inurl:stage)", purpose:"Non-production subdomains by naming convention." },
  { id:"d012", cat:"subdomain", q:"site:*.example.com intitle:\"index of\"", purpose:"Subdomains serving open directory listings." },
  { id:"d013", cat:"subdomain", q:"-site:www.example.com site:example.com", purpose:"Alternative phrasing to exclude the primary host." },
  { id:"d014", cat:"subdomain", q:"site:example.com inurl:api", purpose:"API-flavored hosts/paths across the domain." },
  // Login pages
  { id:"d020", cat:"login", q:"site:example.com (inurl:login OR inurl:signin OR inurl:auth)", purpose:"Common login entry points.", note:"Discovery only. Never attempt credential stuffing/brute force." },
  { id:"d021", cat:"login", q:"site:example.com intitle:(login OR \"sign in\")", purpose:"Login pages by title." },
  { id:"d022", cat:"login", q:"site:example.com inurl:(admin OR administrator OR adminpanel)", purpose:"Admin entry points by URL convention." },
  { id:"d023", cat:"login", q:"site:example.com inurl:wp-login.php", purpose:"WordPress login endpoint." },
  { id:"d024", cat:"login", q:"site:example.com (inurl:portal OR inurl:dashboard) intitle:login", purpose:"Portal/dashboard login screens." },
  { id:"d025", cat:"login", q:"site:example.com inurl:(sso OR saml OR idp)", purpose:"Single sign-on / identity provider endpoints." },
  // Authentication endpoints
  { id:"d030", cat:"authep", q:"site:example.com (inurl:oauth OR inurl:authorize OR inurl:token)", purpose:"OAuth / token endpoints for mapping the auth flow." },
  { id:"d031", cat:"authep", q:"site:example.com inurl:(callback OR redirect_uri)", purpose:"OAuth callback/redirect endpoints (open-redirect candidates in scope)." },
  { id:"d032", cat:"authep", q:"site:example.com (inurl:reset OR inurl:forgot) intext:password", purpose:"Password-reset flows (test reset-token logic only if authorized)." },
  { id:"d033", cat:"authep", q:"site:example.com inurl:(logout OR signout)", purpose:"Session-termination endpoints (session-fixation mapping)." },
  { id:"d034", cat:"authep", q:"site:example.com inurl:mfa OR inurl:2fa OR inurl:otp", purpose:"Multi-factor / OTP endpoints." },
  // Public API docs
  { id:"d040", cat:"apidocs", q:"site:example.com (inurl:api-docs OR inurl:apidocs OR inurl:docs)", purpose:"Hosted API documentation." },
  { id:"d041", cat:"apidocs", q:"site:example.com intitle:\"API reference\"", purpose:"API reference portals." },
  { id:"d042", cat:"apidocs", q:"site:example.com (inurl:developer OR inurl:developers)", purpose:"Developer portals that describe endpoints and auth." },
  { id:"d043", cat:"apidocs", q:"site:example.com inurl:graphql", purpose:"GraphQL endpoints / docs (introspection candidate in scope)." },
  { id:"d044", cat:"apidocs", q:"site:example.com (inurl:v1 OR inurl:v2 OR inurl:v3) intext:endpoint", purpose:"Versioned API paths referenced in content." },
  // Swagger / OpenAPI
  { id:"d050", cat:"swagger", q:"site:example.com (inurl:swagger OR inurl:swagger-ui)", purpose:"Swagger UI instances." },
  { id:"d051", cat:"swagger", q:"site:example.com (inurl:openapi OR filetype:json intitle:swagger)", purpose:"OpenAPI specs." },
  { id:"d052", cat:"swagger", q:"site:example.com inurl:swagger.json", purpose:"Raw Swagger spec file." },
  { id:"d053", cat:"swagger", q:"site:example.com (inurl:api-docs OR inurl:v2/api-docs)", purpose:"Springfox/common OpenAPI doc routes." },
  { id:"d054", cat:"swagger", q:"site:example.com intitle:\"Swagger UI\"", purpose:"Swagger UI by page title." },
  // Configuration references
  { id:"d060", cat:"config", q:"site:example.com (filetype:json OR filetype:xml OR filetype:yaml)", purpose:"Indexed structured config/data files.", note:"Indicator only — do NOT download files that may contain secrets." },
  { id:"d061", cat:"config", q:"site:example.com (ext:env OR inurl:.env)", purpose:"Environment files (frequently hold secrets).", note:"If exposed, this is a reportable misconfig — stop at confirming existence; never read secrets." },
  { id:"d062", cat:"config", q:"site:example.com (ext:ini OR ext:conf OR ext:cfg)", purpose:"Classic config extensions." },
  { id:"d063", cat:"config", q:"site:example.com filetype:xml inurl:web.config", purpose:"IIS web.config exposure indicator." },
  { id:"d064", cat:"config", q:"site:example.com (inurl:config OR inurl:settings) (ext:json OR ext:yml)", purpose:"Config endpoints/files by path + extension." },
  { id:"d065", cat:"config", q:"site:example.com ext:properties", purpose:"Java .properties files." },
  // Development environments
  { id:"d070", cat:"dev", q:"site:example.com (inurl:dev OR inurl:development)", purpose:"Development hosts/paths." },
  { id:"d071", cat:"dev", q:"site:dev.example.com", purpose:"Explicit dev subdomain footprint." },
  { id:"d072", cat:"dev", q:"site:example.com (inurl:local OR inurl:sandbox)", purpose:"Sandbox/local-style environments exposed publicly." },
  { id:"d073", cat:"dev", q:"site:example.com intitle:(dev OR debug) inurl:app", purpose:"Dev app instances by title+path." },
  // Staging
  { id:"d080", cat:"staging", q:"site:example.com (inurl:staging OR inurl:stage OR inurl:stg)", purpose:"Staging environments.", note:"Often explicitly out of scope — verify the program brief first." },
  { id:"d081", cat:"staging", q:"site:staging.example.com", purpose:"Explicit staging subdomain." },
  { id:"d082", cat:"staging", q:"site:example.com (inurl:uat OR inurl:preprod OR inurl:qa)", purpose:"UAT/pre-prod/QA environments." },
  // Debug info
  { id:"d090", cat:"debug", q:"site:example.com intext:(\"debug=true\" OR \"debug mode\")", purpose:"Debug flags enabled in responses." },
  { id:"d091", cat:"debug", q:"site:example.com intitle:phpinfo", purpose:"phpinfo() pages (version + path + module disclosure)." },
  { id:"d092", cat:"debug", q:"site:example.com (inurl:debug OR inurl:trace)", purpose:"Debug/trace endpoints." },
  { id:"d093", cat:"debug", q:"site:example.com intext:\"Whoops, looks like something went wrong\"", purpose:"Laravel debug error page." },
  { id:"d094", cat:"debug", q:"site:example.com intext:\"Werkzeug Debugger\"", purpose:"Flask/Werkzeug interactive debugger (serious if exposed)." },
  // Errors
  { id:"d100", cat:"errors", q:"site:example.com (intext:\"stack trace\" OR intext:exception)", purpose:"Unhandled exceptions / stack traces." },
  { id:"d101", cat:"errors", q:"site:example.com intext:\"sql syntax\" OR intext:\"mysql_fetch\"", purpose:"SQL error strings (SQLi indicator — validate safely in scope)." },
  { id:"d102", cat:"errors", q:"site:example.com intext:\"Warning: include\" OR intext:\"Fatal error\"", purpose:"PHP include/fatal errors (path disclosure/LFI hints)." },
  { id:"d103", cat:"errors", q:"site:example.com intext:\"Microsoft OLE DB Provider\"", purpose:"Classic ASP/MSSQL error disclosure." },
  { id:"d104", cat:"errors", q:"site:example.com intext:\"Traceback (most recent call last)\"", purpose:"Python traceback exposure." },
  { id:"d105", cat:"errors", q:"site:example.com intext:\"java.lang.\" intext:Exception", purpose:"Java stack traces." },
  // Directory listing
  { id:"d110", cat:"listing", q:"site:example.com intitle:\"index of /\"", purpose:"Apache/nginx auto-index directory listings." },
  { id:"d111", cat:"listing", q:"site:example.com intitle:\"index of\" (backup OR bak OR old)", purpose:"Listings exposing backup-named folders." },
  { id:"d112", cat:"listing", q:"site:example.com intitle:\"index of\" (uploads OR files OR documents)", purpose:"Open upload/file directories." },
  { id:"d113", cat:"listing", q:"site:example.com intitle:\"index of\" \"parent directory\"", purpose:"Directory listing by common body text." },
  { id:"d114", cat:"listing", q:"site:example.com intitle:\"index of\" (.git OR .svn)", purpose:"Exposed VCS metadata directories (source leak risk)." },
  // Backup references
  { id:"d120", cat:"backup", q:"site:example.com (ext:bak OR ext:old OR ext:backup)", purpose:"Backup file extensions.", note:"Backups may contain secrets — confirm existence and report; do not download contents." },
  { id:"d121", cat:"backup", q:"site:example.com (ext:sql OR ext:db OR ext:sqlite)", purpose:"Database dump/backup files." },
  { id:"d122", cat:"backup", q:"site:example.com (ext:zip OR ext:tar OR ext:gz OR ext:7z)", purpose:"Archive files that may hold source/backups." },
  { id:"d123", cat:"backup", q:"site:example.com inurl:(backup OR dump OR archive)", purpose:"Backup/dump paths by convention." },
  { id:"d124", cat:"backup", q:"site:example.com ext:bak inurl:wp-config", purpose:"WordPress config backup indicator." },
  // Documents
  { id:"d130", cat:"docs", q:"site:example.com (filetype:pdf OR filetype:docx OR filetype:xlsx)", purpose:"Public documents — often carry author/software metadata." },
  { id:"d131", cat:"docs", q:"site:example.com filetype:pdf intext:(confidential OR internal)", purpose:"Documents labeled internal/confidential (handle ethically)." },
  { id:"d132", cat:"docs", q:"site:example.com filetype:xlsx", purpose:"Spreadsheets (may contain structured data)." },
  { id:"d133", cat:"docs", q:"site:example.com (filetype:pptx OR filetype:ppt)", purpose:"Presentations." },
  { id:"d134", cat:"docs", q:"site:example.com filetype:csv", purpose:"CSV exports." },
  { id:"d135", cat:"docs", q:"site:example.com filetype:txt (inurl:robots OR inurl:security)", purpose:"robots.txt / security.txt policy files." },
  // Technology identification
  { id:"d140", cat:"tech", q:"site:example.com inurl:wp-content", purpose:"WordPress fingerprint (themes/plugins paths)." },
  { id:"d141", cat:"tech", q:"site:example.com inurl:wp-json", purpose:"WordPress REST API exposure." },
  { id:"d142", cat:"tech", q:"site:example.com (inurl:/sites/default OR inurl:/node)", purpose:"Drupal fingerprint." },
  { id:"d143", cat:"tech", q:"site:example.com inurl:/administrator intitle:Joomla", purpose:"Joomla admin fingerprint." },
  { id:"d144", cat:"tech", q:"site:example.com (inurl:.aspx OR inurl:.asp)", purpose:"ASP.NET stack indicator." },
  { id:"d145", cat:"tech", q:"site:example.com (inurl:.jsp OR inurl:.do OR inurl:.action)", purpose:"Java (JSP/Struts) stack indicator." },
  { id:"d146", cat:"tech", q:"site:example.com inurl:.php", purpose:"PHP stack indicator." },
  { id:"d147", cat:"tech", q:"site:example.com intext:\"Powered by\"", purpose:"Footer technology banners." },
  // Indexed JS
  { id:"d150", cat:"js", q:"site:example.com ext:js", purpose:"Indexed JavaScript bundles (endpoints, config, keys live here)." },
  { id:"d151", cat:"js", q:"site:example.com ext:js intext:(apiKey OR api_key OR token)", purpose:"JS files mentioning key/token identifiers (analyze client logic; report leaks)." },
  { id:"d152", cat:"js", q:"site:example.com inurl:(main OR bundle OR app) ext:js", purpose:"Primary application bundles." },
  { id:"d153", cat:"js", q:"site:example.com ext:map", purpose:"Source maps (reconstruct original source — info disclosure)." },
  { id:"d154", cat:"js", q:"site:example.com ext:js intext:\"/api/\"", purpose:"JS referencing API routes for endpoint mapping." },
  // Cloud storage
  { id:"d160", cat:"cloud", q:"site:s3.amazonaws.com example", purpose:"S3 buckets referencing the brand.", note:"Public ≠ authorized. Do not list/exfiltrate bucket contents." },
  { id:"d161", cat:"cloud", q:"site:storage.googleapis.com example", purpose:"Google Cloud Storage objects referencing the brand." },
  { id:"d162", cat:"cloud", q:"site:blob.core.windows.net example", purpose:"Azure Blob storage references." },
  { id:"d163", cat:"cloud", q:"site:example.com (inurl:s3 OR inurl:cloudfront)", purpose:"References to AWS assets in first-party pages." },
  { id:"d164", cat:"cloud", q:"site:digitaloceanspaces.com example", purpose:"DigitalOcean Spaces references." },
  // GitHub / public code
  { id:"d170", cat:"github", q:"site:github.com example.com", purpose:"GitHub pages/repos referencing the domain.", note:"Also use GitHub's native search. Report leaked secrets; never use them." },
  { id:"d171", cat:"github", q:"site:github.com \"example.com\" (password OR secret OR api_key)", purpose:"Public repos mentioning the domain alongside secret keywords." },
  { id:"d172", cat:"github", q:"site:gitlab.com example", purpose:"GitLab references." },
  { id:"d173", cat:"github", q:"site:gist.github.com example", purpose:"Gists referencing the brand/domain." },
  { id:"d174", cat:"github", q:"site:raw.githubusercontent.com example.com", purpose:"Raw file content referencing the domain." },
  { id:"d175", cat:"github", q:"site:bitbucket.org example", purpose:"Bitbucket references." },
  // Information disclosure
  { id:"d180", cat:"disclosure", q:"site:example.com intext:(\"BEGIN RSA PRIVATE KEY\" OR \"BEGIN PRIVATE KEY\")", purpose:"Private-key material indicator.", note:"If real, this is a critical leak — confirm existence, report immediately, read nothing further." },
  { id:"d181", cat:"disclosure", q:"site:example.com intext:(\"api_key\" OR \"client_secret\")", purpose:"Secret-identifier strings in indexed pages." },
  { id:"d182", cat:"disclosure", q:"site:example.com intext:\"internal use only\"", purpose:"Internal-labeled content exposed publicly." },
  { id:"d183", cat:"disclosure", q:"site:example.com filetype:log", purpose:"Log files (may contain tokens/paths/PII — handle minimally)." },
  { id:"d184", cat:"disclosure", q:"site:example.com (intext:\"DB_PASSWORD\" OR intext:\"DATABASE_URL\")", purpose:"Env-style credential variable names." },
  { id:"d185", cat:"disclosure", q:"site:example.com intext:(\"-----BEGIN OPENSSH\" OR id_rsa)", purpose:"SSH key indicators." },
  { id:"d186", cat:"disclosure", q:"site:example.com (inurl:.git/config OR inurl:.git/HEAD)", purpose:"Exposed .git repository files." },
  // Parameters & redirects
  { id:"d190", cat:"params", q:"site:example.com inurl:(id= OR uid= OR user=)", purpose:"ID parameters — IDOR/BOLA testing candidates in scope." },
  { id:"d191", cat:"params", q:"site:example.com inurl:(redirect= OR url= OR next= OR return=)", purpose:"Redirect parameters — open-redirect/SSRF candidates in scope." },
  { id:"d192", cat:"params", q:"site:example.com inurl:(file= OR path= OR page= OR doc=)", purpose:"File/path parameters — LFI/path-traversal candidates in scope." },
  { id:"d193", cat:"params", q:"site:example.com inurl:(q= OR search= OR query=)", purpose:"Search parameters — reflected-XSS candidates in scope." },
  { id:"d194", cat:"params", q:"site:example.com inurl:(callback= OR jsonp=)", purpose:"JSONP/callback params — info-leak/XSS candidates." },
  { id:"d195", cat:"params", q:"site:example.com inurl:(debug= OR test= OR admin=)", purpose:"Toggle-style params that may change app behavior." },
  { id:"d196", cat:"params", q:"site:example.com inurl:(token= OR auth= OR key=)", purpose:"Secrets passed in URLs (logging/leak risk)." },
  { id:"d197", cat:"params", q:"site:example.com inurl:(lang= OR locale=) inurl:file", purpose:"Locale + file params (traversal via language include)." },
  // Extra tech / misc
  { id:"d200", cat:"tech", q:"site:example.com inurl:(jenkins OR /job/)", purpose:"Jenkins CI exposure." },
  { id:"d201", cat:"tech", q:"site:example.com intitle:\"Grafana\"", purpose:"Grafana dashboards." },
  { id:"d202", cat:"tech", q:"site:example.com intitle:\"Kibana\"", purpose:"Kibana instances." },
  { id:"d203", cat:"tech", q:"site:example.com (inurl:phpmyadmin OR intitle:phpMyAdmin)", purpose:"phpMyAdmin exposure." },
  { id:"d204", cat:"tech", q:"site:example.com intitle:\"Dashboard\" inurl:actuator", purpose:"Spring Boot Actuator endpoints." },
  { id:"d205", cat:"debug", q:"site:example.com inurl:actuator/env", purpose:"Spring Actuator /env (config/secret disclosure)." },
  { id:"d206", cat:"login", q:"site:example.com inurl:(cpanel OR webmail OR /rdweb)", purpose:"Hosting/remote-access panels." },
  { id:"d207", cat:"apidocs", q:"site:example.com (inurl:postman OR inurl:collection.json)", purpose:"Exposed Postman collections (endpoints + sometimes tokens)." },
  { id:"d208", cat:"disclosure", q:"site:trello.com example.com", purpose:"Public Trello boards referencing the org (planning leaks)." },
  { id:"d209", cat:"disclosure", q:"site:pastebin.com example.com", purpose:"Pastes referencing the domain (leaked configs/creds)." },
  { id:"d210", cat:"subdomain", q:"site:example.com -inurl:www -inurl:blog -inurl:support", purpose:"Trim common hosts to reveal less-obvious subdomains." },
];
