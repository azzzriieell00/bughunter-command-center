/* ============================================================================
   BUGHUNTER COMMAND CENTER — app.js
   Framework: router, search, progress, notebook, and all interactive tools.
   Dependency-free vanilla JS. All user input is escaped before DOM insertion.
   ========================================================================== */
(function () {
"use strict";
var C = (window.BHCC && window.BHCC.content) || {};

/* ---------------- utils ---------------- */
function esc(s){ s = (s==null?"":String(s)); return s.replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function $(sel, root){ return (root||document).querySelector(sel); }
function $all(sel, root){ return Array.prototype.slice.call((root||document).querySelectorAll(sel)); }
function debounce(fn, ms){ var t; return function(){ var a=arguments, c=this; clearTimeout(t); t=setTimeout(function(){ fn.apply(c,a); }, ms||120); }; }

var store = {
  get:function(k, def){ try{ var v=localStorage.getItem("bhcc:"+k); return v==null?def:JSON.parse(v); }catch(e){ return def; } },
  set:function(k, v){ try{ localStorage.setItem("bhcc:"+k, JSON.stringify(v)); return true; }catch(e){ toast("Couldn't save (storage unavailable)", "err"); return false; } },
  del:function(k){ try{ localStorage.removeItem("bhcc:"+k); }catch(e){} }
};

function toast(msg, kind){
  var w = $("#toast-wrap"); if(!w){ w=document.createElement("div"); w.id="toast-wrap"; w.className="toast-wrap"; document.body.appendChild(w); }
  var t=document.createElement("div"); t.className="toast"+(kind==="err"?" err":""); t.textContent=msg; w.appendChild(t);
  setTimeout(function(){ t.style.opacity="0"; t.style.transition="opacity .3s"; setTimeout(function(){ t.remove(); }, 300); }, 2200);
}

function copyText(text){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){ toast("Copied to clipboard"); }, function(){ fallbackCopy(text); });
  } else { fallbackCopy(text); }
}
function fallbackCopy(text){
  try{ var ta=document.createElement("textarea"); ta.value=text; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.focus(); ta.select();
    var ok=document.execCommand("copy"); ta.remove(); toast(ok?"Copied to clipboard":"Copy failed — select manually", ok?"":"err");
  }catch(e){ toast("Copy failed — select the text manually","err"); }
}
function flashCopied(btn){ btn.classList.add("copied"); var o=btn.innerHTML; btn.innerHTML=IC.check+" Copied"; setTimeout(function(){ btn.classList.remove("copied"); btn.innerHTML=o; }, 1300); }

/* ---------------- icons (inline SVG) ---------------- */
function svg(p, extra){ return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" '+(extra||"")+'>'+p+'</svg>'; }
var IC = {
  dashboard: svg('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'),
  roadmap: svg('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
  recon: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  dork: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M11 8v6M8 11h6"/>'),
  osint: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  vuln: svg('<path d="M12 2l9 5v6c0 5-4 8-9 9-5-1-9-4-9-9V7z"/><path d="M12 8v4M12 16h.01"/>'),
  cmd: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>'),
  burp: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  api: svg('<path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18" cy="17" r="2"/>'),
  crowd: svg('<path d="M3 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/><circle cx="9" cy="7" r="3"/><path d="M16 11a3 3 0 100-6M21 21v-2a4 4 0 00-3-3.8"/>'),
  pipeline: svg('<circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="9" r="2.4"/><path d="M6 8.4v7.2M18 11.4V13a4 4 0 01-4 4H8.4"/>'),
  severity: svg('<path d="M12 2l10 18H2z"/><path d="M12 9v5M12 17h.01"/>'),
  lor: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/><circle cx="17" cy="18" r="3" fill="none"/>'),
  evidence: svg('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M9 13l2 2 4-4"/>'),
  labs: svg('<path d="M9 3v6l-5 9a2 2 0 002 3h12a2 2 0 002-3l-5-9V3"/><path d="M8 3h8"/>'),
  tools: svg('<path d="M14 7a4 4 0 00-5.5 5.2L3 18v3h3l5.8-5.5A4 4 0 0014 7z"/><path d="M14 7l3-3 3 3-3 3"/>'),
  report: svg('<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  notebook: svg('<path d="M4 4a2 2 0 012-2h12v20H6a2 2 0 01-2-2z"/><path d="M8 2v20M12 7h4M12 11h4"/>'),
  ethics: svg('<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M9 12l2 2 4-4"/>'),
  check: svg('<path d="M20 6L9 17l-5-5"/>'),
  chevron: svg('<path d="M9 6l6 6-6 6"/>'),
  copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>'),
  ext: svg('<path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6M10 14L21 3"/>'),
  save: svg('<path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>'),
  trash: svg('<path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  book: svg('<path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/>'),
  shield: svg('<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>'),
  star: svg('<path d="M12 2l3 7 7 .5-5.3 4.5 1.7 7L12 17l-6.1 4 1.7-7L2 9.5 9 9z"/>'),
};

/* ---------------- shell highlighting ---------------- */
function highlightCmd(raw){
  var lines = String(raw).split("\n");
  return lines.map(function(line){
    var lead = (line.match(/^\s*/)||[""])[0];
    var rest = line.slice(lead.length);
    // first token = command (until space)
    var cmdWord="", after=rest;
    var cm = rest.match(/^([A-Za-z_][\w.\/-]*)/);
    if(cm){ cmdWord=cm[1]; after=rest.slice(cmdWord.length); }
    var out = esc(lead) + (cmdWord?('<span class="tok-cmd">'+esc(cmdWord)+'</span>'):"");
    var re=/(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\s--?[A-Za-z0-9][\w-]*)|(\$\{?\w+\}?)|(\b\d+\b)/g;
    var last=0,m;
    while((m=re.exec(after))){
      if(m.index>last) out+=esc(after.slice(last,m.index));
      var t=m[0];
      if(m[1]) out+='<span class="tok-comment">'+esc(t)+'</span>';
      else if(m[2]) out+='<span class="tok-str">'+esc(t)+'</span>';
      else if(m[3]) out+='<span class="tok-flag">'+esc(t)+'</span>';
      else if(m[4]) out+='<span class="tok-var">'+esc(t)+'</span>';
      else if(m[5]) out+='<span class="tok-num">'+esc(t)+'</span>';
      last=re.lastIndex;
    }
    out+=esc(after.slice(last));
    return out;
  }).join("\n");
}
function codeBlock(raw, label, opts){
  opts=opts||{};
  var lbl = label || "shell";
  var body = opts.plain ? esc(raw) : highlightCmd(raw);
  return '<div class="code'+(opts.wrap?" wrap":"")+'">'+
    '<div class="code__bar"><span class="lbl">'+esc(lbl)+'</span><span class="spacer"></span>'+
    '<button class="copybtn" data-copy="'+encodeURIComponent(raw)+'">'+IC.copy+'Copy</button></div>'+
    '<pre>'+body+'</pre></div>';
}

/* ---------------- progress / saved state ---------------- */
function getProgress(){ return store.get("progress", {}); }
function setProgress(p){ store.set("progress", p); }
function roadmapTopicIds(){ var ids=[]; (C.roadmap&&C.roadmap.levels||[]).forEach(function(l){ l.topics.forEach(function(t){ ids.push(t.id); }); }); return ids; }
function totalModules(){ return roadmapTopicIds().length; }
function completedModules(){ var p=getProgress(); return roadmapTopicIds().filter(function(id){ return p[id]; }).length; }

function getSaved(key){ return store.get(key, []); }
function toggleSaved(key, id){ var a=getSaved(key); var i=a.indexOf(id); if(i>=0){ a.splice(i,1); } else { a.push(id); } store.set(key,a); return i<0; }
function isSaved(key, id){ return getSaved(key).indexOf(id)>=0; }

function pushRecent(route, title){
  if(route==="dashboard") return;
  var r=store.get("recent", []);
  r = r.filter(function(x){ return x.route!==route; });
  r.unshift({route:route, title:title, ts:Date.now()});
  if(r.length>8) r=r.slice(0,8);
  store.set("recent", r);
}

/* ---------------- module registry ---------------- */
var MOD = {
  dashboard:{ title:"Dashboard", group:"Overview", icon:IC.dashboard, render:renderDashboard },
  roadmap:{ title:"Learning Roadmap", group:"Overview", icon:IC.roadmap, render:renderRoadmap },
  recon:{ title:"Reconnaissance", group:"Reconnaissance", icon:IC.recon, render:renderRecon },
  dorking:{ title:"Google Dorking", group:"Reconnaissance", icon:IC.dork, render:renderDorking },
  osint:{ title:"OSINT", group:"Reconnaissance", icon:IC.osint, render:renderOsint },
  vulns:{ title:"Vulnerability Arsenal", group:"Vulnerabilities", icon:IC.vuln, render:renderVulns },
  commands:{ title:"Kali Command Library", group:"Reference", icon:IC.cmd, render:renderCommands },
  burp:{ title:"Burp Suite", group:"Reference", icon:IC.burp, render:renderBurp },
  apisec:{ title:"API Security", group:"Reference", icon:IC.api, render:renderApiSec },
  bugcrowd:{ title:"Bugcrowd Workflow", group:"Bug Bounty", icon:IC.crowd, render:renderBugcrowd },
  pipelines:{ title:"Bug Bounty Pipelines", group:"Bug Bounty", icon:IC.pipeline, render:renderPipelines },
  severity:{ title:"Severity (P1–P4 / CVSS)", group:"Bug Bounty", icon:IC.severity, render:renderSeverity },
  lor:{ title:"Letter of Recognition", group:"Bug Bounty", icon:IC.lor, render:renderLoR },
  evidence:{ title:"Evidence Collection", group:"Bug Bounty", icon:IC.evidence, render:renderEvidence },
  labs:{ title:"Practice Labs", group:"Practice", icon:IC.labs, render:renderLabs },
  tools:{ title:"Tools Center", group:"Tools", icon:IC.tools, render:renderTools },
  report:{ title:"Report Generator", group:"Tools", icon:IC.report, render:renderReport },
  notebook:{ title:"Research Notebook", group:"Tools", icon:IC.notebook, render:renderNotebook },
  ethics:{ title:"Ethics & Authorization", group:"Info", icon:IC.ethics, render:renderEthics },
};
var GROUPS = ["Overview","Reconnaissance","Vulnerabilities","Reference","Bug Bounty","Practice","Tools","Info"];

/* ---------------- sidebar ---------------- */
function renderSidebar(active){
  var counts = {
    vulns: (C.vulns||[]).length,
    dorking: (C.dorks||[]).length,
    commands: (C.commands||[]).length,
    osint: (C.osint&&C.osint.tools||[]).length,
  };
  var html="";
  GROUPS.forEach(function(g){
    var items = Object.keys(MOD).filter(function(k){ return MOD[k].group===g; });
    if(!items.length) return;
    html+='<div class="navgroup"><div class="navgroup__label">'+esc(g)+'</div>';
    items.forEach(function(k){
      var m=MOD[k];
      html+='<a class="navlink'+(active===k?" active":"")+'" href="#/'+k+'">'+m.icon+'<span>'+esc(m.title)+'</span>'+
        (counts[k]?'<span class="navlink__count">'+counts[k]+'</span>':"")+'</a>';
    });
    html+='</div>';
  });
  $("#nav").innerHTML=html;
}

/* ---------------- router ---------------- */
function parseHash(){
  var h=(location.hash||"#/dashboard").replace(/^#\/?/,"");
  var parts=h.split("/");
  return { route: parts[0]||"dashboard", param: parts[1]||null };
}
function navigate(){
  var r=parseHash();
  var mod=MOD[r.route]||MOD.dashboard;
  renderSidebar(MOD[r.route]?r.route:"dashboard");
  $("#crumbs").innerHTML='<b>'+esc(mod.title)+'</b>'+(r.param?(' / '+esc(r.param)):"");
  var app=$("#app-content"); app.scrollTop=0; window.scrollTo(0,0);
  try{ mod.render(app, r.param); }catch(e){ app.innerHTML='<div class="empty">Render error: '+esc(e.message)+'</div>'; }
  pushRecent(r.route, mod.title);
  closeMobileNav();
}
window.addEventListener("hashchange", navigate);

/* ---------------- shared render helpers ---------------- */
function pageHead(eyebrow, title, desc){
  return '<div class="page-head">'+(eyebrow?'<div class="eyebrow">'+esc(eyebrow)+'</div>':"")+
    '<h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':"")+'</div>';
}
function ethicsRibbon(text){
  return '<div class="ethics-ribbon">'+IC.shield+'<span>'+esc(text||"Authorized research only — stay in scope, minimize impact, protect data, disclose responsibly.")+'</span></div>';
}
function flagTable(flags){
  if(!flags||!flags.length) return "";
  var rows=flags.map(function(f){ return '<tr><td><span class="mono">'+esc(f.f)+'</span></td><td>'+esc(f.m)+'</td><td class="dim">'+esc(f.p)+'</td></tr>'; }).join("");
  return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Command / Option</th><th>Meaning</th><th>Purpose</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function fieldBlock(label, bodyHtml){ return '<div class="fieldblock"><div class="fb-label">'+esc(label)+'</div><div class="fb-body">'+bodyHtml+'</div></div>'; }
function list(items){ return '<ul>'+items.map(function(i){ return '<li>'+esc(i)+'</li>'; }).join("")+'</ul>'; }
function olist(items){ return '<ol>'+items.map(function(i){ return '<li>'+esc(i)+'</li>'; }).join("")+'</ol>'; }

/* ======================================================================
   DASHBOARD
   ====================================================================== */
function renderDashboard(app){
  var tot=totalModules(), done=completedModules();
  var pct = tot? Math.round(done/tot*100) : 0;
  var savedC=getSaved("savedCommands").length, savedV=getSaved("savedVulns").length;
  var notes=store.get("notebook",[]).length;
  var recent=store.get("recent",[]);
  var clSub=checklistProgress("subdomain-recon"), clVuln=checklistProgress("vuln-testing");

  var moduleCards = [
    ["recon","Reconnaissance","Passive & active recon with 15 tools and full workflows."],
    ["dorking","Google Dorking","100+ query templates, operator reference, and a live builder."],
    ["osint","OSINT","12 intelligence sources with usage and ethics."],
    ["vulns","Vulnerability Arsenal",(C.vulns||[]).length+" classes, each with testing methodology & safe PoCs."],
    ["commands","Kali Command Library",(C.commands||[]).length+" commands with flags, output, and safety notes."],
    ["burp","Burp Suite","Components and practical testing workflows."],
    ["apisec","API Security","REST/GraphQL testing and the API Top 10."],
    ["bugcrowd","Bugcrowd Workflow","The full 27-step researcher workflow."],
    ["pipelines","Bug Bounty Pipelines","Chained recon→testing workflows: subdomain, JS mining, XSS, takeover."],
    ["severity","Severity & CVSS","P1–P4 guide plus an interactive CVSS calculator."],
    ["lor","Letter of Recognition","How recognition works and how to earn it."],
    ["evidence","Evidence Collection","Minimal, reproducible, privacy-respecting proof."],
    ["report","Report Generator","Build a professional, copy/export-ready report."],
    ["tools","Tools Center","15 working utilities (encoders, JWT, analyzers…)."],
    ["notebook","Research Notebook","Save commands, queries, findings — stored locally."],
  ];

  var html = pageHead("Command Center", "root@patoo404 — Research Overview",
    "A complete reference and practical workspace for authorized bug bounty, VDP, and OSINT research. Progress and notes are saved locally in this browser.");

  html += ethicsRibbon();

  html += '<div class="grid cols-4">'+
    stat("Learning Modules", tot, "across 5 roadmap levels")+
    stat("Completed", done+'<small>/'+tot+'</small>', pct+"% complete")+
    stat("Saved Commands", savedC, "bookmarked from the library")+
    stat("Saved Vulnerabilities", savedV, "bookmarked from the arsenal")+
  '</div>';

  html += '<div class="grid cols-2 mt16">'+
    '<div class="card pad-lg"><div class="card__title">'+IC.roadmap+' Research Progress</div>'+
      '<div class="flex between items-center" style="margin:10px 0 6px"><span class="dim">Roadmap completion</span><span class="mono" style="color:var(--accent-bright)">'+pct+'%</span></div>'+
      progressBar(pct)+
      '<div class="dim" style="font-size:12px;margin-top:10px">'+done+' of '+tot+' modules complete. '+(done===0?"Start with Level 1 — Foundation.":"Keep going — open the roadmap to continue.")+'</div>'+
      '<a class="btn sm mt16" href="#/roadmap">Open roadmap</a></div>'+
    '<div class="card pad-lg"><div class="card__title">'+IC.evidence+' Research Checklists</div>'+
      checklistMini("Subdomain / Recon", clSub, "#/tools?t=checklist-recon")+
      checklistMini("Vulnerability Testing", clVuln, "#/tools?t=checklist-vuln")+
      '<div class="dim" style="font-size:12px;margin-top:8px">'+notes+' note'+(notes===1?"":"s")+' saved in your research notebook.</div>'+
      '<a class="btn sm mt16" href="#/notebook">Open notebook</a></div>'+
  '</div>';

  // recent
  html += '<h2 class="section">Recently accessed</h2>';
  if(recent.length){
    html += '<div class="grid cols-4">'+recent.slice(0,4).map(function(r){
      return '<a class="card hover" href="#/'+esc(r.route)+'"><div class="card__title">'+(MOD[r.route]?MOD[r.route].icon:"")+esc(r.title)+'</div><div class="card__desc">'+timeAgo(r.ts)+'</div></a>';
    }).join("")+'</div>';
  } else {
    html += '<div class="card"><div class="dim">Modules you open will appear here for quick access.</div></div>';
  }

  // module grid
  html += '<h2 class="section">All modules</h2><div class="grid cols-3">';
  moduleCards.forEach(function(m){
    html += '<a class="card hover" href="#/'+m[0]+'"><div class="card__title">'+(MOD[m[0]]?MOD[m[0]].icon:"")+esc(m[1])+'</div><div class="card__desc">'+esc(m[2])+'</div></a>';
  });
  html += '</div>';

  app.innerHTML=html;
}
function stat(label, val, foot){ return '<div class="stat"><div class="stat__label">'+esc(label)+'</div><div class="stat__value">'+val+'</div>'+(foot?'<div class="stat__foot">'+esc(foot)+'</div>':"")+'</div>'; }
function progressBar(pct){ return '<div class="progress"><div class="progress__fill" style="width:'+pct+'%"></div></div>'; }
function checklistMini(name, p, href){
  return '<div style="margin:8px 0"><div class="flex between" style="font-size:12.5px;margin-bottom:5px"><a href="'+href+'" style="color:var(--text)">'+esc(name)+'</a><span class="mono dim">'+p.done+'/'+p.total+'</span></div>'+progressBar(p.total?Math.round(p.done/p.total*100):0)+'</div>';
}
function checklistProgress(id){
  var items=(C.checklists&&C.checklists[id]&&C.checklists[id].items)||[];
  var state=store.get("checklist:"+id, {});
  var done=items.filter(function(i){ return state[i.id]; }).length;
  return { done:done, total:items.length };
}
function timeAgo(ts){ var s=Math.floor((Date.now()-ts)/1000); if(s<60)return "just now"; var m=Math.floor(s/60); if(m<60)return m+"m ago"; var h=Math.floor(m/60); if(h<24)return h+"h ago"; return Math.floor(h/24)+"d ago"; }

/* ======================================================================
   ROADMAP
   ====================================================================== */
function renderRoadmap(app){
  var r=C.roadmap||{levels:[]}; var p=getProgress();
  var html=pageHead("Curriculum", "Interactive Learning Roadmap", r.intro);
  html+=ethicsRibbon("Practice exploitation only on labs or authorized targets as you progress.");
  var tot=totalModules(), done=completedModules();
  html+='<div class="card"><div class="flex between items-center"><div class="card__title mb0">Overall progress</div><span class="mono" style="color:var(--accent-bright)">'+done+'/'+tot+' ('+(tot?Math.round(done/tot*100):0)+'%)</span></div><div style="margin-top:10px">'+progressBar(tot?Math.round(done/tot*100):0)+'</div></div>';

  r.levels.forEach(function(lv){
    var ldone=lv.topics.filter(function(t){return p[t.id];}).length;
    html+='<h2 class="section"><span class="badge '+lv.color+'">'+esc(lv.id)+'</span> &nbsp;'+esc(lv.name)+' <span class="dim" style="font-weight:400;font-size:13px">— '+esc(lv.summary)+'</span> <span class="mono dim" style="float:right;font-size:13px">'+ldone+'/'+lv.topics.length+'</span></h2>';
    lv.topics.forEach(function(t){
      var isDone=!!p[t.id];
      html+='<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span>'+
        '<button class="box-toggle checklist" data-toggle-topic="'+esc(t.id)+'" style="all:unset;cursor:pointer"><span class="box" style="display:inline-grid;width:18px;height:18px;border:1px solid var(--border-2);border-radius:5px;place-items:center;'+(isDone?'background:var(--accent-faint);border-color:var(--accent-dim)':'')+'">'+(isDone?IC.check:"")+'</span></button>'+
        '<span class="t">'+esc(t.t)+'</span></div>'+
        '<div class="acc__body"><p class="dim" style="margin-top:12px">'+esc(t.d)+'</p>'+
        fieldBlock("Practice exercise", '<p>'+esc(t.exercise)+'</p>')+'</div></div>';
    });
  });
  app.innerHTML=html;
  wireAccordions(app);
  $all("[data-toggle-topic]",app).forEach(function(btn){
    btn.addEventListener("click", function(e){
      e.stopPropagation();
      var id=btn.getAttribute("data-toggle-topic"); var pr=getProgress(); pr[id]=!pr[id]; if(!pr[id]) delete pr[id]; setProgress(pr);
      var box=btn.querySelector(".box"); var on=!!getProgress()[id];
      box.style.background=on?"var(--accent-faint)":""; box.style.borderColor=on?"var(--accent-dim)":"var(--border-2)"; box.innerHTML=on?IC.check:"";
      toast(on?"Marked complete":"Marked incomplete");
    });
  });
}

/* ======================================================================
   RECON
   ====================================================================== */
function renderRecon(app){
  var r=C.recon||{tools:[]};
  var html=pageHead("Attack surface", "Advanced Reconnaissance", r.intro);
  html+=ethicsRibbon("Passive recon never touches the target. Active recon must stay within authorized scope and rate limits.");
  html+='<div class="chips" id="recon-filter">'+
    '<span class="chip active" data-f="all">All ('+r.tools.length+')</span>'+
    '<span class="chip" data-f="passive">Passive</span>'+
    '<span class="chip" data-f="active">Active</span>'+
    '<span class="chip" data-f="both">Both</span></div>';
  html+='<div id="recon-list">'+r.tools.map(reconToolCard).join("")+'</div>';
  app.innerHTML=html;
  wireAccordions(app);
  $all("#recon-filter .chip",app).forEach(function(ch){
    ch.addEventListener("click", function(){
      $all("#recon-filter .chip",app).forEach(function(c){c.classList.remove("active");}); ch.classList.add("active");
      var f=ch.getAttribute("data-f");
      $all("#recon-list [data-phase]",app).forEach(function(el){
        el.style.display = (f==="all"||el.getAttribute("data-phase")===f) ? "" : "none";
      });
    });
  });
}
function reconToolCard(t){
  var ex=t.examples.map(function(e){ return '<div style="margin:8px 0"><span class="badge diff-'+e.lvl+'">'+e.lvl+'</span>'+codeBlock(e.cmd,"bash")+(e.note?'<div class="dim" style="font-size:12.5px;margin-top:-4px">'+esc(e.note)+'</div>':"")+'</div>'; }).join("");
  var errs=(t.errors||[]).map(function(e){ return '<li><b>'+esc(e.e)+'</b> — '+esc(e.fix)+'</li>'; }).join("");
  return '<div class="acc" data-acc data-phase="'+esc(t.phase)+'"><div class="acc__head"><span class="caret">'+IC.chevron+'</span>'+
    '<span class="t">'+esc(t.name)+'</span><span class="badge '+(t.phase==="passive"?"green":(t.phase==="active"?"warn":"info"))+'" style="margin-left:4px">'+esc(t.phase)+'</span>'+
    '<span class="dim" style="margin-left:auto;font-size:12.5px">'+esc(t.cat)+'</span></div>'+
    '<div class="acc__body"><p class="dim" style="margin-top:12px">'+esc(t.oneLine)+'</p>'+
    fieldBlock("What it does", '<p>'+esc(t.what)+'</p>')+
    fieldBlock("Why researchers use it", '<p>'+esc(t.why)+'</p>')+
    fieldBlock("Kali install & verify", codeBlock(t.install,"bash",{wrap:true}))+
    fieldBlock("Syntax", codeBlock(t.syntax,"syntax"))+
    fieldBlock("Flags", flagTable(t.flags))+
    fieldBlock("Examples (beginner → advanced)", ex)+
    fieldBlock("Expected output (illustrative)", codeBlock(t.output,"output",{plain:true,wrap:true}))+
    fieldBlock("Interpreting the output", '<p>'+esc(t.interpret)+'</p>')+
    (errs?fieldBlock("Common errors & fixes", '<ul>'+errs+'</ul>'):"")+
    fieldBlock("Next investigation steps", list(t.next))+
    '<div class="callout warn">'+IC.shield+'<div class="callout__body"><b>Scope & safety.</b> '+esc(t.safety)+'</div></div>'+
    '</div></div>';
}

/* ======================================================================
   GOOGLE DORKING
   ====================================================================== */
function renderDorking(app){
  var html=pageHead("Search-engine reconnaissance", "Advanced Google Dorking",
    "Operators, "+ (C.dorks||[]).length +" categorized query templates, and a live query builder. Every template uses example.com — swap in an AUTHORIZED domain. A search hit never proves a vulnerability.");
  html+=ethicsRibbon("Dorks construct search queries only. Never use them to retrieve credentials, personal data, or private files — confirm existence and report, don't harvest.");
  html+='<div class="tabs" id="dork-tabs">'+
    '<div class="tab active" data-t="builder">Dork Builder</div>'+
    '<div class="tab" data-t="library">Query Library</div>'+
    '<div class="tab" data-t="operators">Operators</div>'+
    '<div class="tab" data-t="engines">Search Engines</div></div>';
  html+='<div id="dork-panel"></div>';
  app.innerHTML=html;
  var panel=$("#dork-panel",app);
  function show(t){
    $all("#dork-tabs .tab",app).forEach(function(x){ x.classList.toggle("active", x.getAttribute("data-t")===t); });
    if(t==="builder") dorkBuilder(panel);
    else if(t==="library") dorkLibrary(panel);
    else if(t==="operators") dorkOperators(panel);
    else dorkEngines(panel);
  }
  $all("#dork-tabs .tab",app).forEach(function(tab){ tab.addEventListener("click", function(){ show(tab.getAttribute("data-t")); }); });
  show("builder");
}
function dorkOperators(panel){
  var rows=(C.dorkOperators||[]).map(function(o){
    return '<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t mono">'+esc(o.op)+'</span><span class="dim" style="margin-left:auto;font-size:12.5px">'+esc(o.purpose.slice(0,60))+(o.purpose.length>60?"…":"")+'</span></div>'+
    '<div class="acc__body"><div class="kv" style="margin-top:12px"><dt>Purpose</dt><dd>'+esc(o.purpose)+'</dd><dt>Syntax</dt><dd><code class="inline">'+esc(o.syntax)+'</code></dd><dt>Example</dt><dd><code class="inline">'+esc(o.example)+'</code></dd><dt>Limitations</dt><dd class="dim">'+esc(o.limitations)+'</dd><dt>Applications</dt><dd>'+esc(o.apps)+'</dd></div></div></div>';
  }).join("");
  panel.innerHTML='<h3 class="sub">Google search operators</h3>'+rows;
  wireAccordions(panel);
}
function dorkEngines(panel){
  var data=[
    ["Google","Largest index, richest operators. Core for site:/inurl:/filetype:. Some operators (cache:, link:) retired."],
    ["Bing","Different index; supports ip:, feed:, contains:. Good second opinion and sometimes indexes what Google doesn't."],
    ["DuckDuckGo","Privacy-focused; bang syntax; weaker advanced operators but useful for cross-checking."],
    ["Certificate Transparency (crt.sh)","Not a search engine — queries public CT logs for subdomains via issued certs. Best passive subdomain source."],
    ["GitHub Search","Searches public code/commits/issues; use qualifiers (org:, filename:). Finds leaked secrets/endpoints — report, don't use."],
    ["Internet Archive (Wayback)","Historical page snapshots; replaces the retired Google cache: for old content. Pair with gau/waybackurls."],
    ["Public DNS intelligence (SecurityTrails, VirusTotal)","Passive DNS & subdomain history; corroborates search-engine findings."],
  ];
  panel.innerHTML='<h3 class="sub">Search-engine &amp; source integration</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Source</th><th>What it is best for</th></tr></thead><tbody>'+
    data.map(function(d){ return '<tr><td><b>'+esc(d[0])+'</b></td><td class="dim">'+esc(d[1])+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    '<div class="callout info">'+IC.book+'<div class="callout__body">Combine sources for coverage: CT logs + passive DNS for hosts, Google/Bing for indexed content, GitHub for code leaks, Wayback for history. No single source is complete.</div></div>';
}
function dorkLibrary(panel){
  var cats=C.dorkCategories||[], dorks=C.dorks||[];
  var opts='<option value="all">All categories ('+dorks.length+')</option>'+cats.map(function(c){ var n=dorks.filter(function(d){return d.cat===c.id;}).length; return '<option value="'+esc(c.id)+'">'+esc(c.name)+' ('+n+')</option>'; }).join("");
  panel.innerHTML='<div class="row" style="margin-bottom:14px"><div class="field mb0"><label>Filter by category</label><select class="inp" id="dl-cat">'+opts+'</select></div>'+
    '<div class="field mb0"><label>Search templates</label><input class="inp" id="dl-search" placeholder="e.g. swagger, backup, login"></div></div>'+
    '<div id="dl-catnote"></div><div id="dl-list"></div>';
  var catSel=$("#dl-cat",panel), search=$("#dl-search",panel), listEl=$("#dl-list",panel), note=$("#dl-catnote",panel);
  function draw(){
    var cat=catSel.value, q=(search.value||"").toLowerCase().trim();
    note.innerHTML = (cat!=="all") ? ('<div class="callout info" style="margin-top:0">'+IC.book+'<div class="callout__body">'+esc((cats.filter(function(c){return c.id===cat;})[0]||{}).note||"")+'</div></div>') : "";
    var filtered=dorks.filter(function(d){
      if(cat!=="all" && d.cat!==cat) return false;
      if(q && (d.q+" "+d.purpose+" "+(d.note||"")).toLowerCase().indexOf(q)<0) return false;
      return true;
    });
    if(!filtered.length){ listEl.innerHTML='<div class="empty">No templates match.</div>'; return; }
    var byCat={}; filtered.forEach(function(d){ (byCat[d.cat]=byCat[d.cat]||[]).push(d); });
    var html="";
    Object.keys(byCat).forEach(function(cid){
      var cname=(cats.filter(function(c){return c.id===cid;})[0]||{}).name||cid;
      html+='<h3 class="sub">'+esc(cname)+' <span class="dim" style="font-size:12px;font-weight:400">('+byCat[cid].length+')</span></h3>';
      byCat[cid].forEach(function(d){
        html+='<div class="card" style="margin-bottom:10px"><div class="flex between items-center gap12"><code class="inline" style="flex:1;color:var(--accent-bright);background:#0b0e12;padding:7px 10px;overflow-x:auto">'+esc(d.q)+'</code>'+
          '<button class="btn sm" data-copy="'+encodeURIComponent(d.q)+'">'+IC.copy+'Copy</button>'+
          '<a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/search?q='+encodeURIComponent(d.q)+'">'+IC.ext+'Search</a></div>'+
          '<div class="dim" style="font-size:12.8px;margin-top:8px">'+esc(d.purpose)+'</div>'+
          (d.note?'<div class="callout warn" style="margin:8px 0 0;padding:8px 11px">'+IC.shield+'<div class="callout__body" style="font-size:12.5px">'+esc(d.note)+'</div></div>':"")+'</div>';
      });
    });
    listEl.innerHTML=html;
  }
  catSel.addEventListener("change", draw);
  search.addEventListener("input", debounce(draw,120));
  draw();
}
function dorkBuilder(panel){
  panel.innerHTML=
    '<div class="callout info">'+IC.tools+'<div class="callout__body">Fill any fields and the query builds live. It only constructs a search string — it does not run anything. Point it at an <b>authorized</b> domain.</div></div>'+
    '<div class="split" style="grid-template-columns:1fr 1fr">'+
    '<div>'+
      field("Domain (site:)","db-domain","example.com")+
      '<div class="field"><label>Category preset</label><select class="inp" id="db-preset"><option value="">— none —</option>'+
        '<option value="login">Login pages</option><option value="api">API docs / Swagger</option><option value="config">Config/backup indicators</option><option value="docs">Documents</option><option value="errors">Error indicators</option><option value="dev">Dev/staging</option><option value="params">Parameters</option></select></div>'+
      field("URL contains (inurl:)","db-inurl","admin")+
      field("Title contains (intitle:)","db-intitle","")+
      field("Body text (intext: / exact phrase)","db-intext","internal")+
      '<div class="row"><div class="field"><label>File type (filetype:)</label><input class="inp" id="db-filetype" placeholder="pdf"></div>'+
      '<div class="field"><label>Exclude term (-)</label><input class="inp" id="db-exclude" placeholder="www"></div></div>'+
      '<div class="field"><label>Boolean for multi-values</label><select class="inp" id="db-bool"><option value="OR">OR (match any)</option><option value="AND">AND (match all)</option></select><div class="dim" style="font-size:11.5px;margin-top:4px">Comma-separate values in inurl/intitle to combine them with this operator.</div></div>'+
    '</div>'+
    '<div>'+
      '<label style="font-size:12px;color:var(--text-dim);font-weight:600">Live query preview</label>'+
      '<div class="code" style="margin-top:5px"><div class="code__bar"><span class="lbl">google dork</span><span class="spacer"></span><button class="copybtn" id="db-copy">'+IC.copy+'Copy</button></div><pre id="db-preview" style="white-space:pre-wrap;word-break:break-word;min-height:46px;color:var(--accent-bright)"></pre></div>'+
      '<div class="inline-controls" style="margin-top:12px"><a class="btn primary sm" id="db-open" target="_blank" rel="noopener">'+IC.ext+'Open in Google</a>'+
      '<button class="btn sm" id="db-bing" >'+IC.ext+'Open in Bing</button>'+
      '<button class="btn sm" id="db-save">'+IC.save+'Save to notebook</button></div>'+
      '<div class="callout warn" style="margin-top:16px">'+IC.shield+'<div class="callout__body" style="font-size:12.5px">Results may be indexed, cached, or stale. A hit does not prove a vulnerability or that content is currently live. Do not open/retrieve files that may contain secrets or personal data.</div></div>'+
    '</div></div>';

  function v(id){ return ($("#"+id,panel).value||"").trim(); }
  function multi(prefix, raw){
    var parts=raw.split(",").map(function(s){return s.trim();}).filter(Boolean);
    if(!parts.length) return "";
    if(parts.length===1) return prefix+parts[0];
    var bool=v("db-bool");
    return "("+parts.map(function(p){return prefix+p;}).join(" "+bool+" ")+")";
  }
  function build(){
    var parts=[];
    var dom=v("db-domain"); if(dom) parts.push("site:"+dom);
    var inurl=v("db-inurl"); if(inurl) parts.push(multi("inurl:", inurl));
    var intitle=v("db-intitle"); if(intitle) parts.push(multi("intitle:", intitle));
    var intext=v("db-intext"); if(intext){ intext.split(",").map(function(s){return s.trim();}).filter(Boolean).forEach(function(t){ parts.push(/\s/.test(t)?('"'+t+'"'):("intext:"+t)); }); }
    var ft=v("db-filetype"); if(ft) parts.push(multi("filetype:", ft));
    var ex=v("db-exclude"); if(ex) ex.split(",").map(function(s){return s.trim();}).filter(Boolean).forEach(function(t){ parts.push("-"+t); });
    return parts.filter(Boolean).join(" ");
  }
  function refresh(){
    var q=build();
    $("#db-preview",panel).textContent=q||"(fill in fields above to build a query)";
    var enc=encodeURIComponent(q);
    $("#db-open",panel).href = q? ("https://www.google.com/search?q="+enc) : "javascript:void(0)";
  }
  var presets={
    login:{inurl:"login,signin,auth,admin"},
    api:{inurl:"swagger,api-docs,openapi,graphql"},
    config:{filetype:"env,json,yaml,bak,config", intext:"api_key"},
    docs:{filetype:"pdf,docx,xlsx"},
    errors:{intext:"stack trace,exception,sql syntax"},
    dev:{inurl:"dev,staging,test,uat"},
    params:{inurl:"id=,redirect=,file=,url="}
  };
  $("#db-preset",panel).addEventListener("change", function(){
    var p=presets[this.value]; if(!p){ return; }
    if(p.inurl!=null) $("#db-inurl",panel).value=p.inurl;
    if(p.filetype!=null) $("#db-filetype",panel).value=p.filetype;
    if(p.intext!=null) $("#db-intext",panel).value=p.intext;
    refresh();
  });
  $all("input,select",panel).forEach(function(el){ el.addEventListener("input", refresh); });
  $("#db-copy",panel).addEventListener("click", function(){ var q=build(); if(!q){ toast("Build a query first","err"); return; } copyText(q); flashCopied(this); });
  $("#db-bing",panel).addEventListener("click", function(){ var q=build(); if(!q){ toast("Build a query first","err"); return; } window.open("https://www.bing.com/search?q="+encodeURIComponent(q),"_blank","noopener"); });
  $("#db-save",panel).addEventListener("click", function(){ var q=build(); if(!q){ toast("Build a query first","err"); return; } addNote({type:"Dork", title:"Dork: "+(v("db-domain")||"query"), body:q}); });
  refresh();
}
function field(label, id, ph){ return '<div class="field"><label>'+esc(label)+'</label><input class="inp" id="'+id+'" placeholder="'+esc(ph||"")+'"></div>'; }

/* ======================================================================
   OSINT
   ====================================================================== */
function renderOsint(app){
  var o=C.osint||{tools:[]};
  var html=pageHead("Open-source intelligence","Advanced OSINT", o.intro);
  html+=ethicsRibbon("Lawful public sources only. Corroborate before concluding, record provenance, respect privacy, and never make unsupported accusations.");
  html+='<h2 class="section">Research areas</h2>';
  var areas=["Domain intelligence","IP intelligence","DNS intelligence","WHOIS analysis","Certificate Transparency","Public code intelligence","Metadata analysis","Technology identification","Infrastructure mapping","Historical analysis","Source correlation","Entity resolution","Intelligence fusion","Data provenance","Confidence assessment"];
  html+='<div class="pill-row">'+areas.map(function(a){return '<span class="tag">'+esc(a)+'</span>';}).join("")+'</div>';
  html+='<h2 class="section">Tools & sources ('+o.tools.length+')</h2>';
  html+=o.tools.map(function(t){
    return '<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t">'+esc(t.name)+'</span><span class="dim" style="margin-left:auto;font-size:12.5px">'+esc(t.kind)+'</span></div>'+
      '<div class="acc__body"><p class="dim" style="margin-top:12px">'+esc(t.purpose)+'</p>'+
      fieldBlock("Key features", list(t.features))+
      fieldBlock("Practical usage", '<p>'+esc(t.usage)+'</p>')+
      fieldBlock("Limitations", '<p class="dim">'+esc(t.limits)+'</p>')+
      '<div class="callout warn">'+IC.shield+'<div class="callout__body"><b>Ethics.</b> '+esc(t.ethics)+'</div></div></div></div>';
  }).join("");
  app.innerHTML=html;
  wireAccordions(app);
}

/* ======================================================================
   VULNERABILITIES (list + detail)
   ====================================================================== */
function renderVulns(app, param){
  var vulns=C.vulns||[];
  if(param){ var v=vulns.filter(function(x){return x.id===param;})[0]; if(v){ renderVulnDetail(app, v); return; } }
  var cats=[]; vulns.forEach(function(v){ if(cats.indexOf(v.category)<0) cats.push(v.category); });
  var html=pageHead("Web application security","Vulnerability Arsenal",
    vulns.length+" vulnerability classes. Each includes definition, root cause, testing methodology, Kali tooling, safe lab PoCs, impact, remediation, and Bugcrowd reporting guidance.");
  html+=ethicsRibbon("All PoCs target intentionally-vulnerable labs. On real programs, validate minimally, never exfiltrate real data, and stay in scope.");
  html+='<div class="row" style="margin-bottom:14px"><div class="field mb0"><label>Search</label><input class="inp" id="v-search" placeholder="e.g. idor, ssrf, jwt, race"></div>'+
    '<div class="field mb0"><label>Category</label><select class="inp" id="v-cat"><option value="all">All ('+vulns.length+')</option>'+cats.map(function(c){ var n=vulns.filter(function(v){return v.category===c;}).length; return '<option value="'+esc(c)+'">'+esc(c)+' ('+n+')</option>'; }).join("")+'</select></div></div>';
  html+='<div id="v-list"></div>';
  app.innerHTML=html;
  var listEl=$("#v-list",app), search=$("#v-search",app), catSel=$("#v-cat",app);
  function draw(){
    var q=(search.value||"").toLowerCase().trim(), cat=catSel.value;
    var filtered=vulns.filter(function(v){
      if(cat!=="all"&&v.category!==cat) return false;
      if(q && (v.name+" "+(v.aka||[]).join(" ")+" "+v.oneLine+" "+v.category).toLowerCase().indexOf(q)<0) return false;
      return true;
    });
    if(!filtered.length){ listEl.innerHTML='<div class="empty">No vulnerabilities match.</div>'; return; }
    var byCat={}; filtered.forEach(function(v){ (byCat[v.category]=byCat[v.category]||[]).push(v); });
    var html="";
    Object.keys(byCat).forEach(function(cat){
      html+='<h3 class="sub">'+esc(cat)+'</h3><div class="grid cols-2">';
      byCat[cat].forEach(function(v){
        var saved=isSaved("savedVulns",v.id);
        html+='<a class="card hover" href="#/vulns/'+esc(v.id)+'"><div class="flex between items-center"><div class="card__title mb0">'+esc(v.name)+'</div>'+pbadge(v.typicalPriority)+'</div>'+
          '<div class="card__desc" style="margin-top:6px">'+esc(v.oneLine)+'</div>'+
          '<div class="flex between items-center" style="margin-top:10px"><span class="tag">'+esc(v.owasp)+'</span>'+(saved?'<span class="badge green">'+IC.star+' saved</span>':"")+'</div></a>';
      });
      html+='</div>';
    });
    listEl.innerHTML=html;
  }
  search.addEventListener("input", debounce(draw,120));
  catSel.addEventListener("change", draw);
  draw();
}
function pbadge(pri){
  var cls="info"; if(/P1/.test(pri)) cls="p1"; else if(/P2/.test(pri)) cls="p2"; else if(/P3/.test(pri)) cls="p3"; else if(/P4/.test(pri)) cls="p4";
  return '<span class="badge '+cls+'">'+esc(pri)+'</span>';
}
function renderVulnDetail(app, v){
  var saved=isSaved("savedVulns",v.id);
  var html='<a class="btn ghost sm" href="#/vulns" style="margin-bottom:14px">← All vulnerabilities</a>';
  html+='<div class="flex between items-center wrap gap12"><div><div class="eyebrow" style="color:var(--accent)">'+esc(v.category)+'</div><h1 style="margin:4px 0 6px">'+esc(v.name)+'</h1></div>'+
    '<div class="inline-controls">'+pbadge(v.typicalPriority)+'<button class="btn sm '+(saved?"primary":"")+'" id="v-save">'+IC.star+(saved?"Saved":"Save")+'</button></div></div>';
  if(v.aka&&v.aka.length) html+='<div class="pill-row" style="margin:4px 0 10px">'+v.aka.map(function(a){return '<span class="tag">'+esc(a)+'</span>';}).join("")+'<span class="tag">'+esc(v.owasp)+'</span></div>';
  html+='<p class="lead">'+esc(v.oneLine)+'</p>';
  html+=ethicsRibbon("PoCs below are for intentionally-vulnerable labs. On authorized programs, prove minimally and never touch real user data.");

  html+=fieldBlock("1. Definition", '<p>'+esc(v.definition)+'</p>');
  html+=fieldBlock("2. Technical explanation", '<p>'+esc(v.technical)+'</p>');
  html+=fieldBlock("3. Root cause", '<p>'+esc(v.rootCause)+'</p>');
  html+=fieldBlock("4. How it works", '<p>'+esc(v.how)+'</p>');
  html+=fieldBlock("5. Attack surface", '<p>'+esc(v.attackSurface)+'</p>');
  html+=fieldBlock("6. Indicators", list(v.indicators));
  html+=fieldBlock("7. Testing methodology", olist(v.methodology));
  html+=fieldBlock("8. Kali tools", '<div class="pill-row">'+v.tools.map(function(t){return '<span class="tag">'+esc(t)+'</span>';}).join("")+'</div>');
  html+=fieldBlock("9–10. Commands & explanations", (v.commands||[]).map(function(c){ return codeBlock(c.cmd,"bash")+(c.note?'<div class="dim" style="font-size:12.5px;margin-top:-4px">'+esc(c.note)+'</div>':""); }).join(""));
  html+=fieldBlock("11. Safe proof-of-concept (lab)", (v.poc||[]).map(function(p){ return '<div style="margin-bottom:8px"><div style="font-size:12.5px;color:var(--heading);font-weight:600;margin-bottom:4px">'+esc(p.title)+'</div>'+codeBlock(p.code,"payload",{plain:true,wrap:true})+(p.note?'<div class="dim" style="font-size:12.5px;margin-top:-4px">'+esc(p.note)+'</div>':"")+'</div>'; }).join(""));
  if(v.http) html+=fieldBlock("12. Example HTTP request / response", codeBlock(v.http.request,"http request",{plain:true,wrap:true})+codeBlock(v.http.response,"http response",{plain:true,wrap:true})+(v.http.note?'<div class="dim" style="font-size:12.5px">'+esc(v.http.note)+'</div>':""));
  html+=fieldBlock("13. Identifying false positives", list(v.falsePositives));
  html+=fieldBlock("14. Impact", '<p>'+esc(v.impact)+'</p>');
  html+=fieldBlock("15. Remediation", list(v.remediation));
  if(v.reporting) html+=fieldBlock("16. Bugcrowd reporting guidance", '<p>'+esc(v.reporting.summary)+'</p>'+'<div class="callout warn">'+IC.shield+'<div class="callout__body"><b>Severity note.</b> '+esc(v.reporting.severityNote)+'</div></div>'+'<div style="font-size:12.5px;color:var(--text-dim);font-weight:600;margin:8px 0 4px">Suggested evidence</div>'+list(v.reporting.evidence));
  if(v.lab) html+=fieldBlock("17. Practical lab exercise", '<div class="callout info">'+IC.labs+'<div class="callout__body"><b>Environment:</b> '+esc(v.lab.env)+'<br><b>Exercise:</b> '+esc(v.lab.exercise)+'</div></div>');
  if(v.assessment) html+=fieldBlock("18. Knowledge assessment", v.assessment.map(function(a,i){ return '<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t" style="font-size:13.5px">Q'+(i+1)+': '+esc(a.q)+'</span></div><div class="acc__body"><p style="margin-top:12px"><b style="color:var(--accent-bright)">Answer:</b> '+esc(a.a)+'</p></div></div>'; }).join(""));

  if(v.safetyNote) html+='<div class="callout danger">'+IC.shield+'<div class="callout__body"><b>Important.</b> '+esc(v.safetyNote)+'</div></div>';

  html+='<hr class="divider"><div class="inline-controls"><button class="btn" id="v-report">'+IC.report+'Start a report for this vuln</button><button class="btn" id="v-note">'+IC.save+'Save to notebook</button></div>';

  app.innerHTML=html;
  wireAccordions(app);
  $("#v-save",app).addEventListener("click", function(){ var on=toggleSaved("savedVulns",v.id); this.classList.toggle("primary",on); this.innerHTML=IC.star+(on?"Saved":"Save"); toast(on?"Saved to dashboard":"Removed"); });
  $("#v-report",app).addEventListener("click", function(){ store.set("reportSeed",{title:v.name+" in [endpoint]", category:v.name}); location.hash="#/report"; });
  $("#v-note",app).addEventListener("click", function(){ addNote({type:"Vulnerability", title:v.name+" — testing notes", body:"Methodology:\n- "+v.methodology.join("\n- ")}); });
}

/* ======================================================================
   KALI COMMAND LIBRARY
   ====================================================================== */
function renderCommands(app){
  var cmds=C.commands||[];
  var cats=[]; cmds.forEach(function(c){ if(cats.indexOf(c.cat)<0) cats.push(c.cat); });
  var html=pageHead("Reference","Kali Linux Command Library",
    cmds.length+" commands across "+cats.length+" categories. Each entry: purpose, syntax, a flag table, example, expected output, interpretation, next step, and operational safety.");
  html+=ethicsRibbon("Commands run against real systems are active. Verify tool install/version first, and only target authorized assets.");
  html+='<div class="row" style="margin-bottom:14px"><div class="field mb0"><label>Search</label><input class="inp" id="c-search" placeholder="e.g. nmap, dns, json, traffic"></div>'+
    '<div class="field mb0"><label>Category</label><select class="inp" id="c-cat"><option value="all">All ('+cmds.length+')</option>'+cats.map(function(c){ var n=cmds.filter(function(x){return x.cat===c;}).length; return '<option value="'+esc(c)+'">'+esc(c)+' ('+n+')</option>'; }).join("")+'</select></div></div>';
  html+='<div id="c-list"></div>';
  app.innerHTML=html;
  var listEl=$("#c-list",app), search=$("#c-search",app), catSel=$("#c-cat",app);
  function draw(){
    var q=(search.value||"").toLowerCase().trim(), cat=catSel.value;
    var f=cmds.filter(function(c){ if(cat!=="all"&&c.cat!==cat) return false; if(q&&(c.name+" "+c.command+" "+c.purpose+" "+c.cat).toLowerCase().indexOf(q)<0) return false; return true; });
    if(!f.length){ listEl.innerHTML='<div class="empty">No commands match.</div>'; return; }
    var byCat={}; f.forEach(function(c){ (byCat[c.cat]=byCat[c.cat]||[]).push(c); });
    var html="";
    Object.keys(byCat).forEach(function(cat){
      html+='<h3 class="sub">'+esc(cat)+'</h3>';
      byCat[cat].forEach(function(c){
        var saved=isSaved("savedCommands",c.id);
        html+='<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t mono">'+esc(c.name)+'</span>'+
          '<span class="dim" style="margin-left:auto;font-size:12.5px">'+esc(c.purpose.slice(0,54))+(c.purpose.length>54?"…":"")+'</span>'+
          '<button class="btn sm '+(saved?"primary":"")+'" data-save-cmd="'+esc(c.id)+'" style="margin-left:8px">'+IC.star+'</button></div>'+
          '<div class="acc__body">'+
          fieldBlock("Command", codeBlock(c.command,"bash",{wrap:true}))+
          fieldBlock("Purpose", '<p>'+esc(c.purpose)+'</p>')+
          fieldBlock("Syntax", codeBlock(c.syntax,"syntax"))+
          fieldBlock("Flags", flagTable(c.flags))+
          fieldBlock("Example", codeBlock(c.example,"bash"))+
          fieldBlock("Expected output (illustrative)", codeBlock(c.output,"output",{plain:true,wrap:true}))+
          fieldBlock("Interpretation", '<p>'+esc(c.interpret)+'</p>')+
          fieldBlock("Next step", list(c.next))+
          '<div class="callout warn">'+IC.shield+'<div class="callout__body"><b>Safety.</b> '+esc(c.safety)+'</div></div>'+
          '</div></div>';
      });
    });
    listEl.innerHTML=html;
    wireAccordions(listEl);
    $all("[data-save-cmd]",listEl).forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); var id=b.getAttribute("data-save-cmd"); var on=toggleSaved("savedCommands",id); b.classList.toggle("primary",on); toast(on?"Saved command":"Removed"); }); });
  }
  search.addEventListener("input", debounce(draw,120));
  catSel.addEventListener("change", draw);
  draw();
}

/* ======================================================================
   BURP
   ====================================================================== */
function renderBurp(app){
  var b=C.burp||{components:[],workflows:[]};
  var html=pageHead("Reference","Burp Suite Advanced Workflow", b.intro);
  html+=ethicsRibbon("Set your Target scope before testing so tools never touch out-of-scope hosts.");
  html+='<h2 class="section">Core components</h2><div class="grid cols-2">';
  b.components.forEach(function(c){ html+='<div class="card"><div class="card__title">'+esc(c.name)+'</div><div class="card__desc">'+esc(c.what)+'</div><p style="font-size:13px;margin:8px 0 0">'+esc(c.use)+'</p><div class="callout info" style="margin:8px 0 0;padding:8px 11px"><div class="callout__body" style="font-size:12.3px"><b>Tip:</b> '+esc(c.tip)+'</div></div></div>'; });
  html+='</div>';
  html+='<h2 class="section">Practical workflows</h2>';
  b.workflows.forEach(function(w){ html+='<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t">'+esc(w.title)+'</span></div><div class="acc__body" style="padding-top:12px">'+olist(w.steps)+'</div></div>'; });
  html+='<h2 class="section">Useful extensions</h2><div class="pill-row">'+b.extensions.map(function(e){return '<span class="tag">'+esc(e)+'</span>';}).join("")+'</div>';
  app.innerHTML=html;
  wireAccordions(app);
}

/* ======================================================================
   API SECURITY
   ====================================================================== */
function renderApiSec(app){
  var a=C.apisec||{};
  var html=pageHead("Reference","API Security Research", a.intro);
  html+=ethicsRibbon("Prove API authz issues with two accounts you control; never read other users' real data.");
  html+='<h2 class="section">OWASP API Security Top 10 (2023)</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Risk</th><th>Notes</th></tr></thead><tbody>'+
    (a.owaspApiTop10||[]).map(function(x){ return '<tr><td class="mono">'+esc(x.id)+'</td><td><b>'+esc(x.name)+'</b></td><td class="dim">'+esc(x.note)+'</td></tr>'; }).join("")+'</tbody></table></div>';
  html+='<h2 class="section">Formats & where bugs hide</h2><div class="grid cols-2">'+
    (a.formats||[]).map(function(f){ return '<div class="card"><div class="card__title">'+esc(f.name)+'</div><div class="card__desc">'+esc(f.note)+'</div></div>'; }).join("")+'</div>';
  html+='<h2 class="section">Toolchain</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tool</th><th>Role</th></tr></thead><tbody>'+
    (a.toolchain||[]).map(function(t){ return '<tr><td><b>'+esc(t.tool)+'</b></td><td class="dim">'+esc(t.role)+'</td></tr>'; }).join("")+'</tbody></table></div>';
  if(a.sample){ html+='<h2 class="section">'+esc(a.sample.title)+'</h2>'+codeBlock(a.sample.request,"http request",{plain:true,wrap:true})+codeBlock(a.sample.response,"http response",{plain:true,wrap:true})+'<div class="callout info">'+IC.book+'<div class="callout__body">'+esc(a.sample.explain)+'</div></div>'; }
  app.innerHTML=html;
}

/* ======================================================================
   BUGCROWD WORKFLOW
   ====================================================================== */
function renderBugcrowd(app){
  var b=C.bugcrowd||{steps:[]};
  var html=pageHead("Bug bounty","Bugcrowd Complete Research Workflow", b.intro);
  html+='<div class="callout warn">'+IC.shield+'<div class="callout__body">'+esc(b.disclaimer)+'</div></div>';
  var phases=[["Setup & scope",1,10],["Recon & testing",11,17],["Reporting & triage",18,27]];
  phases.forEach(function(ph){
    html+='<h2 class="section">'+esc(ph[0])+'</h2>';
    b.steps.filter(function(s){return s.n>=ph[1]&&s.n<=ph[2];}).forEach(function(s){
      html+='<div class="card" style="margin-bottom:9px"><div class="flex gap12"><div class="mono" style="color:var(--accent-bright);font-weight:700;min-width:28px">'+(s.n<10?"0":"")+s.n+'</div><div><div class="card__title mb0">'+esc(s.t)+'</div><div class="card__desc" style="margin-top:4px">'+esc(s.d)+'</div></div></div></div>';
    });
  });
  html+='<div class="callout info">'+IC.book+'<div class="callout__body">Build the report in step 18 with the <a href="#/report">Report Generator</a>, and estimate severity in step 16–17 with the <a href="#/severity">Severity Calculator</a>.</div></div>';
  app.innerHTML=html;
}

/* ======================================================================
   BUG BOUNTY PIPELINES
   ====================================================================== */
function renderPipelines(app){
  var p=C.pipelines||{flows:[]};
  var html=pageHead("Methodology","Bug Bounty Pipelines", p.intro);
  html+=ethicsRibbon("These chains send real traffic. Swap example.com for an AUTHORIZED target, throttle, and keep every stage in scope.");
  html+='<div class="callout info">'+IC.book+'<div class="callout__body">Tool install & flag details live in the <a href="#/commands">Kali Command Library</a>. Verify each tool is installed (<code class="inline">tool -h</code>) before running a chain.</div></div>';
  (p.flows||[]).forEach(function(f){
    html+='<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t">'+esc(f.name)+'</span>'+
      '<span class="badge diff-'+esc(f.difficulty)+'" style="margin-left:6px">'+esc(f.difficulty)+'</span></div>'+
      '<div class="acc__body" style="padding-top:12px">'+
      '<p class="dim"><b style="color:var(--heading)">Goal:</b> '+esc(f.goal)+'</p>'+
      fieldBlock("Pipeline", codeBlock(f.chain,"bash",{wrap:true}))+
      fieldBlock("What each stage does", olist(f.stages))+
      '<div class="callout warn">'+IC.shield+'<div class="callout__body"><b>Safety.</b> '+esc(f.safety)+'</div></div>'+
      '<button class="btn sm" data-pipe-note="'+esc(f.id)+'">'+IC.save+'Save pipeline to notebook</button>'+
      '</div></div>';
  });
  app.innerHTML=html;
  wireAccordions(app);
  $all("[data-pipe-note]",app).forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); var id=b.getAttribute("data-pipe-note"); var f=(p.flows||[]).filter(function(x){return x.id===id;})[0]; if(f) addNote({type:"Command", title:"Pipeline: "+f.name, body:f.chain}); }); });
}

/* ======================================================================
   SEVERITY + CVSS CALCULATOR
   ====================================================================== */
function renderSeverity(app){
  var s=C.severity||{priorities:[],cvss:{metrics:[]}};
  var html=pageHead("Bug bounty","Severity — P1–P4 & CVSS", s.intro);
  html+='<div class="callout warn">'+IC.shield+'<div class="callout__body">'+esc(s.cvssNote)+' Never exaggerate findings to obtain a higher priority.</div></div>';
  html+='<div class="tabs" id="sev-tabs"><div class="tab active" data-t="calc">CVSS Calculator</div><div class="tab" data-t="p">P1–P4 Reference</div><div class="tab" data-t="vrt">Severity concepts</div></div>';
  html+='<div id="sev-panel"></div>';
  app.innerHTML=html;
  var panel=$("#sev-panel",app);
  function show(t){ $all("#sev-tabs .tab",app).forEach(function(x){x.classList.toggle("active",x.getAttribute("data-t")===t);}); if(t==="calc") cvssCalc(panel); else if(t==="p") pRef(panel); else vrtConcepts(panel); }
  $all("#sev-tabs .tab",app).forEach(function(tab){ tab.addEventListener("click", function(){ show(tab.getAttribute("data-t")); }); });
  show("calc");
}
function pRef(panel){
  var s=C.severity;
  panel.innerHTML=s.priorities.map(function(p){
    return '<div class="card" style="margin-bottom:12px;border-left:3px solid var(--'+p.color+')"><div class="flex between items-center"><div class="card__title mb0"><span class="badge '+p.color+'">'+esc(p.p)+'</span> &nbsp;'+esc(p.label)+'</div></div>'+
      '<p style="margin:8px 0">'+esc(p.def)+'</p>'+
      '<div class="kv"><dt>Typical impact</dt><dd>'+esc(p.impact)+'</dd><dt>Exploitability</dt><dd>'+esc(p.exploit)+'</dd><dt>Required evidence</dt><dd>'+esc(p.evidence)+'</dd></div>'+
      '<div style="font-size:12.5px;color:var(--text-dim);font-weight:600;margin:6px 0 4px">Examples</div><div class="pill-row">'+p.examples.map(function(e){return '<span class="tag">'+esc(e)+'</span>';}).join("")+'</div>'+
      (p.downgrade&&p.downgrade[0]!=="—"?'<div style="font-size:12.5px;color:var(--text-dim);font-weight:600;margin:10px 0 4px">Common downgrade reasons</div>'+list(p.downgrade):"")+'</div>';
  }).join("");
}
function vrtConcepts(panel){
  panel.innerHTML=
    '<div class="grid cols-2">'+
    '<div class="card"><div class="card__title">Severity vs Impact</div><div class="card__desc">Severity is a rating; impact is the real-world consequence. Severity should always be justified BY the demonstrated impact — not the other way around.</div></div>'+
    '<div class="card"><div class="card__title">Severity vs Bounty</div><div class="card__desc">Higher severity often means higher reward, but bounties depend on each program\'s budget and policy. Chasing severity by inflating impact damages your reputation and signal.</div></div>'+
    '<div class="card"><div class="card__title">Bugcrowd VRT</div><div class="card__desc">The Vulnerability Rating Taxonomy maps vulnerability types to baseline priorities. Programs can and do adjust based on their context and scope. Always check the current VRT and program notes.</div></div>'+
    '<div class="card"><div class="card__title">CVSS fundamentals</div><div class="card__desc">CVSS scores a vulnerability\'s technical characteristics (0–10). It\'s an input to severity reasoning, not a substitute for program-specific priority.</div></div>'+
    '<div class="card"><div class="card__title">Program-specific classification</div><div class="card__desc">The same bug can be rated differently across programs depending on asset criticality, data sensitivity, and scope. Read each brief.</div></div>'+
    '<div class="card"><div class="card__title">False-positive identification</div><div class="card__desc">Before rating anything, confirm the finding is real and exploitable. A WAF block, a reflected-but-encoded value, or a scanner hit is not a confirmed vulnerability.</div></div>'+
    '</div>'+
    '<div class="callout warn" style="margin-top:14px">'+IC.shield+'<div class="callout__body">The calculator provides an EDUCATIONAL estimate. It does not and cannot determine official Bugcrowd priority — that is always the program\'s decision via their VRT.</div></div>';
}
function cvssRoundup(x){ var i=Math.round(x*100000); if(i%10000===0) return i/100000; return (Math.floor(i/10000)+1)/10; }
function cvssCalc(panel){
  var metrics=C.severity.cvss.metrics, ratings=C.severity.cvss.ratings;
  var sel={}; metrics.forEach(function(m){ sel[m.id]=m.options[0].v; });
  var ctx={asset:"med", data:"med"};
  panel.innerHTML=
    '<div class="split" style="grid-template-columns:1.4fr 1fr">'+
    '<div id="cvss-metrics"></div>'+
    '<div><div class="card" style="position:sticky;top:70px"><div class="card__title">Result</div>'+
      '<div style="text-align:center;margin:14px 0"><div class="stat__value" id="cvss-score" style="font-size:46px">0.0</div><div id="cvss-rating" class="badge" style="margin-top:6px">None</div></div>'+
      '<div class="field"><label>CVSS v3.1 Base Vector</label><div class="code wrap"><div class="code__bar"><span class="lbl">vector</span><span class="spacer"></span><button class="copybtn" id="cvss-copy">'+IC.copy+'Copy</button></div><pre id="cvss-vector" style="font-size:11.5px"></pre></div></div>'+
      '<hr class="divider"><div class="card__title" style="font-size:13px">Contextual P-estimate</div>'+
      '<div class="field" style="margin-top:8px"><label>Affected asset criticality</label><select class="inp" id="ctx-asset"><option value="low">Low</option><option value="med" selected>Medium</option><option value="high">High</option></select></div>'+
      '<div class="field"><label>Data sensitivity / business impact</label><select class="inp" id="ctx-data"><option value="low">Low</option><option value="med" selected>Medium</option><option value="high">High</option></select></div>'+
      '<div id="cvss-pest"></div>'+
      '<button class="btn sm mt16" id="cvss-save" style="width:100%">'+IC.save+'Save estimate to notebook</button>'+
    '</div></div></div>';

  var mWrap=$("#cvss-metrics",panel);
  mWrap.innerHTML=metrics.map(function(m){
    return '<div class="field"><label>'+esc(m.name)+' <span class="hint">— '+esc(m.help)+'</span></label><div class="chips" data-metric="'+m.id+'">'+
      m.options.map(function(o,i){ return '<span class="chip'+(i===0?" active":"")+'" data-v="'+o.v+'">'+esc(o.label)+'</span>'; }).join("")+'</div></div>';
  }).join("");

  function compute(){
    function w(id){ var m=metrics.filter(function(x){return x.id===id;})[0]; var o=m.options.filter(function(x){return x.v===sel[id];})[0]; var ww=o.w; if(ww&&typeof ww==="object") ww=ww[sel.S]; return ww; }
    var C_=w("C"),I_=w("I"),A_=w("A");
    var iss=1-((1-C_)*(1-I_)*(1-A_));
    var impact = sel.S==="U" ? 6.42*iss : 7.52*(iss-0.029)-3.25*Math.pow(iss-0.02,15);
    var expl = 8.22*w("AV")*w("AC")*w("PR")*w("UI");
    var base;
    if(impact<=0) base=0;
    else base = sel.S==="U" ? cvssRoundup(Math.min(impact+expl,10)) : cvssRoundup(Math.min(1.08*(impact+expl),10));
    var rating=ratings.filter(function(r){return base>=r.min;})[0]||ratings[ratings.length-1];
    var vector="CVSS:3.1/AV:"+sel.AV+"/AC:"+sel.AC+"/PR:"+sel.PR+"/UI:"+sel.UI+"/S:"+sel.S+"/C:"+sel.C+"/I:"+sel.I+"/A:"+sel.A;
    $("#cvss-score",panel).textContent=base.toFixed(1);
    var rb=$("#cvss-rating",panel); rb.textContent=rating.label; rb.className="badge "+rating.cls;
    $("#cvss-score",panel).style.color="var(--"+rating.cls+")";
    $("#cvss-vector",panel).textContent=vector;
    // P-estimate
    var map={Critical:"P1",High:"P2",Medium:"P3",Low:"P4",None:"P5"};
    var pEst=map[rating.label];
    var note="";
    var hi=(ctx.asset==="high"&&ctx.data==="high"), lo=(ctx.asset==="low"&&ctx.data==="low");
    if(hi && (pEst==="P2"||pEst==="P3"||pEst==="P4")) note="On a critical asset with sensitive data, a program could argue one level higher. ";
    if(lo && (pEst==="P1"||pEst==="P2"||pEst==="P3")) note="On a low-criticality asset with non-sensitive data, a program may rate it lower. ";
    var pcls=pEst==="P1"?"p1":pEst==="P2"?"p2":pEst==="P3"?"p3":pEst==="P4"?"p4":"p5";
    $("#cvss-pest",panel).innerHTML='<div style="margin-top:6px"><span class="badge '+pcls+'">Estimated '+pEst+'</span></div>'+
      '<div class="dim" style="font-size:12px;margin-top:8px">'+esc(note)+'Educational estimate only — the program decides the official priority via its VRT.</div>';
    return {vector:vector, base:base, rating:rating.label, pEst:pEst};
  }
  var current=compute();
  $all("[data-metric]",panel).forEach(function(grp){
    var id=grp.getAttribute("data-metric");
    $all(".chip",grp).forEach(function(ch){ ch.addEventListener("click", function(){ $all(".chip",grp).forEach(function(c){c.classList.remove("active");}); ch.classList.add("active"); sel[id]=ch.getAttribute("data-v"); current=compute(); }); });
  });
  $("#ctx-asset",panel).addEventListener("change",function(){ctx.asset=this.value;current=compute();});
  $("#ctx-data",panel).addEventListener("change",function(){ctx.data=this.value;current=compute();});
  $("#cvss-copy",panel).addEventListener("click",function(){ copyText(current.vector); flashCopied(this); });
  $("#cvss-save",panel).addEventListener("click",function(){ addNote({type:"Severity", title:"CVSS "+current.base.toFixed(1)+" ("+current.rating+") / est "+current.pEst, body:current.vector+"\nEstimated priority: "+current.pEst+" (educational)"}); });
}

/* ======================================================================
   LOR
   ====================================================================== */
function renderLoR(app){
  var l=C.lor||{sections:[]};
  var html=pageHead("Bug bounty","Letter of Recognition (LoR)", l.intro);
  html+='<div class="grid cols-2">';
  l.sections.forEach(function(s){ html+='<div class="card"><div class="card__title">'+esc(s.t)+'</div><div class="card__desc">'+esc(s.d)+'</div></div>'; });
  html+='</div>';
  html+='<div class="callout warn" style="margin-top:16px">'+IC.shield+'<div class="callout__body">'+esc(l.caution)+'</div></div>';
  app.innerHTML=html;
}

/* ======================================================================
   EVIDENCE
   ====================================================================== */
function renderEvidence(app){
  var e=C.evidence||{items:[]};
  var html=pageHead("Bug bounty","Evidence Collection", e.intro);
  html+='<div class="callout safe">'+IC.shield+'<div class="callout__body"><b>Minimal PoC principle.</b> '+esc(e.principle)+'</div></div>';
  html+='<div class="grid cols-2">';
  e.items.forEach(function(i){ html+='<div class="card"><div class="card__title">'+esc(i.t)+'</div><div class="card__desc">'+esc(i.d)+'</div></div>'; });
  html+='</div>';
  html+='<div class="callout warn" style="margin-top:16px">'+IC.shield+'<div class="callout__body"><b>Redaction.</b> '+esc(e.redaction)+'</div></div>';
  app.innerHTML=html;
}

/* ======================================================================
   LABS
   ====================================================================== */
function renderLabs(app){
  var l=C.labs||{envs:[]};
  var html=pageHead("Practice","Practice Laboratory", l.intro);
  html+=ethicsRibbon("Unrestricted exploitation belongs here — on labs and authorized targets only. The skills transfer to live programs; the no-limits approach does not.");
  l.envs.forEach(function(e){
    html+='<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t">'+esc(e.name)+'</span>'+
      '<span class="badge diff-'+(/Beginner/.test(e.difficulty)?"beginner":(/Expert|Advanced/.test(e.difficulty)?"advanced":"intermediate"))+'" style="margin-left:6px">'+esc(e.difficulty)+'</span>'+
      '<span class="dim" style="margin-left:auto;font-size:12.5px">'+esc(e.type)+'</span></div>'+
      '<div class="acc__body" style="padding-top:12px">'+
      fieldBlock("Learning objectives", list(e.objectives))+
      fieldBlock("Required tools", '<div class="pill-row">'+e.tools.map(function(t){return '<span class="tag">'+esc(t)+'</span>';}).join("")+'</div>')+
      fieldBlock("Install / access", codeBlock(e.install,"setup",{wrap:true}))+
      fieldBlock("Suggested exercises", list(e.exercises))+
      fieldBlock("Expected outcomes", '<p>'+esc(e.outcomes)+'</p>')+
      '<div class="callout info">'+IC.book+'<div class="callout__body">'+esc(e.note)+'</div></div></div></div>';
  });
  html+='<div class="callout safe" style="margin-top:14px">'+IC.shield+'<div class="callout__body">'+esc(l.reminder)+'</div></div>';
  app.innerHTML=html;
  wireAccordions(app);
}

/* ======================================================================
   TOOLS CENTER
   ====================================================================== */
var TOOLS=[
  {id:"dork", name:"Google Dork Builder", fn:function(c){ dorkBuilder(c); }},
  {id:"command", name:"Command Generator", fn:cmdGenerator},
  {id:"checklist-recon", name:"Subdomain Recon Checklist", fn:function(c){ renderChecklist(c,"subdomain-recon"); }},
  {id:"checklist-vuln", name:"Vulnerability Testing Checklist", fn:function(c){ renderChecklist(c,"vuln-testing"); }},
  {id:"severity", name:"Severity Calculator", fn:cvssCalc},
  {id:"report", name:"Report Generator", fn:function(c){ reportGenerator(c); }},
  {id:"httpreq", name:"HTTP Request Analyzer", fn:httpReqAnalyzer},
  {id:"url", name:"URL Parser", fn:urlParser},
  {id:"base64", name:"Base64 Encoder/Decoder", fn:base64Tool},
  {id:"urlcode", name:"URL Encoder/Decoder", fn:urlCodeTool},
  {id:"jwt", name:"JWT Decoder", fn:jwtTool},
  {id:"headers", name:"HTTP Header Analyzer", fn:headerAnalyzer},
  {id:"headref", name:"Security Header Reference", fn:headerRef},
  {id:"regex", name:"Regex Tester", fn:regexTester},
  {id:"notebook", name:"Research Notebook", fn:function(c){ notebookUI(c); }},
];
function renderTools(app){
  var html=pageHead("Interactive utilities","Tools Center","15 working, client-side utilities. Nothing is sent anywhere — everything runs locally in your browser.");
  html+='<div class="chips" id="tool-chips">'+TOOLS.map(function(t){ return '<span class="chip" data-tool="'+t.id+'">'+esc(t.name)+'</span>'; }).join("")+'</div>';
  html+='<div id="tool-host"></div>';
  app.innerHTML=html;
  var host=$("#tool-host",app);
  function open(id){
    $all("#tool-chips .chip",app).forEach(function(c){ c.classList.toggle("active",c.getAttribute("data-tool")===id); });
    host.innerHTML=""; var t=TOOLS.filter(function(x){return x.id===id;})[0]; if(t) t.fn(host);
  }
  $all("#tool-chips .chip",app).forEach(function(ch){ ch.addEventListener("click", function(){ open(ch.getAttribute("data-tool")); }); });
  // deep link ?t=
  var r=parseHash(); var want=null;
  if(location.hash.indexOf("?t=")>=0){ want=location.hash.split("?t=")[1]; }
  open(want && TOOLS.some(function(t){return t.id===want;}) ? want : "dork");
}

/* ---- Command Generator ---- */
function cmdGenerator(host){
  var templates=[
    {id:"subfinder", name:"Subdomain enum (subfinder)", tmpl:"subfinder -d {domain} -all -silent -o subs.txt", needs:["domain"]},
    {id:"httpx", name:"Probe live hosts (httpx)", tmpl:"cat {file} | httpx -silent -sc -title -tech-detect -o live.txt", needs:["file"]},
    {id:"nmap", name:"Service scan (nmap)", tmpl:"nmap -sV -sC -p {ports} -Pn {target}", needs:["target","ports"]},
    {id:"ffuf", name:"Content discovery (ffuf)", tmpl:"ffuf -u {url}/FUZZ -w {wordlist} -mc 200,301,401,403 -fs 0 -rate 50", needs:["url","wordlist"]},
    {id:"katana", name:"Crawl endpoints (katana)", tmpl:"katana -u {url} -d 3 -jc -silent -o urls.txt", needs:["url"]},
    {id:"gau", name:"Historical URLs (gau)", tmpl:"gau --subs {domain} --blacklist png,css,woff | sort -u > urls.txt", needs:["domain"]},
    {id:"nuclei", name:"Known-issue scan (nuclei)", tmpl:"nuclei -l {file} -severity medium,high,critical -rl 50", needs:["file"]},
    {id:"dig", name:"DNS records (dig)", tmpl:"dig {domain} ANY +noall +answer", needs:["domain"]},
  ];
  host.innerHTML=
    '<div class="card"><div class="card__title">'+IC.cmd+' Command Generator</div><div class="card__desc">Pick a task and fill in the targets — it builds a ready-to-run command. Verify the tool is installed first.</div>'+
    '<div class="field mt16"><label>Task</label><select class="inp" id="cg-task">'+templates.map(function(t){return '<option value="'+t.id+'">'+esc(t.name)+'</option>';}).join("")+'</select></div>'+
    '<div id="cg-fields"></div>'+
    '<label style="font-size:12px;color:var(--text-dim);font-weight:600">Generated command</label>'+
    '<div class="code" style="margin-top:5px"><div class="code__bar"><span class="lbl">bash</span><span class="spacer"></span><button class="copybtn" id="cg-copy">'+IC.copy+'Copy</button></div><pre id="cg-out" style="white-space:pre-wrap;word-break:break-word"></pre></div>'+
    '<button class="btn sm" id="cg-save">'+IC.save+'Save to notebook</button>'+
    '<div class="callout warn" style="margin-top:12px">'+IC.shield+'<div class="callout__body" style="font-size:12.5px">Generated for convenience — confirm the tool/version and that the target is authorized before running.</div></div></div>';
  var defaults={domain:"example.com",target:"example.com",url:"https://example.com",file:"subs.txt",wordlist:"/usr/share/seclists/Discovery/Web-Content/common.txt",ports:"80,443"};
  var taskSel=$("#cg-task",host), fieldsEl=$("#cg-fields",host), out=$("#cg-out",host);
  function cur(){ return templates.filter(function(t){return t.id===taskSel.value;})[0]; }
  function drawFields(){ var t=cur(); fieldsEl.innerHTML='<div class="row">'+t.needs.map(function(n){ return '<div class="field"><label>'+esc(n)+'</label><input class="inp cg-in" data-k="'+n+'" value="'+esc(defaults[n]||"")+'"></div>'; }).join("")+'</div>'; $all(".cg-in",host).forEach(function(i){ i.addEventListener("input",build); }); build(); }
  function build(){ var t=cur(); var s=t.tmpl; $all(".cg-in",host).forEach(function(i){ s=s.split("{"+i.getAttribute("data-k")+"}").join(i.value||("{"+i.getAttribute("data-k")+"}")); }); out.textContent=s; }
  taskSel.addEventListener("change",drawFields);
  $("#cg-copy",host).addEventListener("click",function(){ copyText(out.textContent); flashCopied(this); });
  $("#cg-save",host).addEventListener("click",function(){ addNote({type:"Command", title:cur().name, body:out.textContent}); });
  drawFields();
}

/* ---- Checklist ---- */
function renderChecklist(host, id){
  var cl=C.checklists[id]; var state=store.get("checklist:"+id,{});
  var done=cl.items.filter(function(i){return state[i.id];}).length;
  host.innerHTML='<div class="card"><div class="flex between items-center"><div class="card__title mb0">'+esc(cl.title)+'</div><span class="mono dim" id="cl-count">'+done+'/'+cl.items.length+'</span></div>'+
    '<div class="card__desc" style="margin:6px 0 10px">'+esc(cl.desc)+'</div>'+progressBar(cl.items.length?Math.round(done/cl.items.length*100):0).replace('class="progress"','class="progress" id="cl-bar-wrap"')+
    '<ul class="checklist" style="margin-top:12px" id="cl-list">'+cl.items.map(function(i){ return '<li class="'+(state[i.id]?"done":"")+'" data-id="'+esc(i.id)+'"><span class="box">'+(state[i.id]?IC.check:"")+'</span><span class="txt">'+esc(i.t)+(i.s?'<small>'+esc(i.s)+'</small>':"")+'</span></li>'; }).join("")+'</ul>'+
    '<button class="btn sm danger" id="cl-reset">'+IC.trash+'Reset checklist</button></div>';
  function refresh(){ var st=store.get("checklist:"+id,{}); var d=cl.items.filter(function(i){return st[i.id];}).length; $("#cl-count",host).textContent=d+"/"+cl.items.length; $(".progress__fill",host).style.width=(cl.items.length?Math.round(d/cl.items.length*100):0)+"%"; }
  $all("#cl-list li",host).forEach(function(li){ li.addEventListener("click", function(){ var st=store.get("checklist:"+id,{}); var k=li.getAttribute("data-id"); st[k]=!st[k]; if(!st[k])delete st[k]; store.set("checklist:"+id,st); li.classList.toggle("done",!!st[k]); li.querySelector(".box").innerHTML=st[k]?IC.check:""; refresh(); }); });
  $("#cl-reset",host).addEventListener("click", function(){ store.set("checklist:"+id,{}); renderChecklist(host,id); toast("Checklist reset"); });
}

/* ---- HTTP Request Analyzer ---- */
function httpReqAnalyzer(host){
  var sample="POST /api/v1/login?debug=true HTTP/1.1\nHost: api.example.com\nContent-Type: application/json\nAuthorization: Bearer eyJhb...\nUser-Agent: Mozilla/5.0\n\n{\"username\":\"test\",\"remember\":true}";
  host.innerHTML='<div class="card"><div class="card__title">'+IC.api+' HTTP Request Analyzer</div><div class="card__desc">Paste a raw HTTP request to break it into method, path, query params, headers, and body.</div>'+
    '<div class="field mt16"><label>Raw HTTP request</label><textarea class="inp" id="hr-in" rows="9">'+esc(sample)+'</textarea></div>'+
    '<button class="btn sm primary" id="hr-go">Analyze</button> <button class="btn sm" id="hr-clear">Clear</button><div id="hr-out" style="margin-top:14px"></div></div>';
  function analyze(){
    var raw=$("#hr-in",host).value; var out=$("#hr-out",host);
    if(!raw.trim()){ out.innerHTML=""; return; }
    var idx=raw.indexOf("\n\n"); if(idx<0) idx=raw.indexOf("\r\n\r\n");
    var head = idx<0?raw:raw.slice(0, idx>=0?idx:raw.length);
    var body = idx<0?"":raw.slice(idx).trim();
    var lines=head.split(/\r?\n/).filter(Boolean);
    var first=(lines.shift()||"").split(" ");
    var method=first[0]||"?", target=first[1]||"", ver=first[2]||"";
    var path=target, query="";
    if(target.indexOf("?")>=0){ path=target.slice(0,target.indexOf("?")); query=target.slice(target.indexOf("?")+1); }
    var params=query?query.split("&").map(function(p){ var kv=p.split("="); return {k:decodeURIComponent(kv[0]||""), v:decodeURIComponent(kv.slice(1).join("=")||"")}; }):[];
    var headers=lines.map(function(l){ var i=l.indexOf(":"); return {k:l.slice(0,i).trim(), v:l.slice(i+1).trim()}; });
    var secNotes=[];
    headers.forEach(function(h){ var k=h.k.toLowerCase();
      if(k==="authorization") secNotes.push("Authorization header present ("+(/bearer/i.test(h.v)?"Bearer token — inspect with JWT Decoder":h.v.split(" ")[0]||"scheme")+").");
      if(k==="cookie") secNotes.push("Cookie header present — check flags on the Set-Cookie in the response.");
      if(k==="x-forwarded-for"||k==="x-forwarded-host") secNotes.push(h.k+" present — test header-injection/SSRF/trust behavior.");
    });
    if(method!=="GET"&&method!=="HEAD"&&!headers.some(function(h){return /^(x-csrf|x-xsrf|csrf)/i.test(h.k);})) secNotes.push("State-changing method with no obvious CSRF token header — check CSRF defenses.");
    var html='<div class="kv"><dt>Method</dt><dd><span class="badge '+(method==="GET"?"info":"warn")+'">'+esc(method)+'</span></dd><dt>Path</dt><dd class="mono">'+esc(path)+'</dd><dt>Version</dt><dd class="mono dim">'+esc(ver)+'</dd></div>';
    html+='<h3 class="sub">Query parameters ('+params.length+')</h3>'+(params.length?('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody>'+params.map(function(p){return '<tr><td class="mono">'+esc(p.k)+'</td><td>'+esc(p.v)+'</td></tr>';}).join("")+'</tbody></table></div>'):'<div class="dim">None.</div>');
    html+='<h3 class="sub">Headers ('+headers.length+')</h3>'+(headers.length?('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Header</th><th>Value</th></tr></thead><tbody>'+headers.map(function(h){return '<tr><td class="mono">'+esc(h.k)+'</td><td style="word-break:break-all">'+esc(h.v)+'</td></tr>';}).join("")+'</tbody></table></div>'):'<div class="dim">None.</div>');
    if(body){ html+='<h3 class="sub">Body</h3>'+codeBlock(body,"body",{plain:true,wrap:true}); }
    if(secNotes.length){ html+='<div class="callout info" style="margin-top:12px">'+IC.book+'<div class="callout__body"><b>Testing notes</b><ul style="margin:6px 0 0">'+secNotes.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul></div></div>'; }
    out.innerHTML=html;
  }
  $("#hr-go",host).addEventListener("click",analyze);
  $("#hr-clear",host).addEventListener("click",function(){ $("#hr-in",host).value=""; $("#hr-out",host).innerHTML=""; });
  analyze();
}

/* ---- URL Parser ---- */
function urlParser(host){
  host.innerHTML='<div class="card"><div class="card__title">'+IC.ext+' URL Parser</div><div class="card__desc">Break a URL into its components and decode query parameters.</div>'+
    '<div class="field mt16"><label>URL</label><input class="inp" id="up-in" value="https://user:pass@api.example.com:8443/v1/items?id=42&redirect=%2Fhome&q=a%20b#section"></div>'+
    '<div id="up-out" style="margin-top:12px"></div></div>';
  function parse(){
    var out=$("#up-out",host); var val=$("#up-in",host).value.trim(); if(!val){ out.innerHTML=""; return; }
    try{
      var u=new URL(val);
      var params=[]; u.searchParams.forEach(function(v,k){ params.push({k:k,v:v}); });
      out.innerHTML='<div class="kv"><dt>Protocol</dt><dd class="mono">'+esc(u.protocol)+'</dd>'+
        (u.username?'<dt>Username</dt><dd class="mono">'+esc(u.username)+'</dd>':"")+
        (u.password?'<dt>Password</dt><dd class="mono">'+esc(u.password)+' <span class="badge warn">secret in URL</span></dd>':"")+
        '<dt>Host</dt><dd class="mono">'+esc(u.hostname)+'</dd><dt>Port</dt><dd class="mono">'+esc(u.port||"(default)")+'</dd>'+
        '<dt>Path</dt><dd class="mono">'+esc(u.pathname)+'</dd><dt>Hash</dt><dd class="mono">'+esc(u.hash||"(none)")+'</dd></div>'+
        '<h3 class="sub">Query parameters ('+params.length+')</h3>'+(params.length?('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Raw</th><th>Decoded</th></tr></thead><tbody>'+params.map(function(p){return '<tr><td class="mono">'+esc(p.k)+'</td><td class="mono dim">'+esc(u.searchParams.toString().split("&").filter(function(x){return x.indexOf(encodeURIComponent(p.k)+"=")===0;})[0]||"")+'</td><td>'+esc(p.v)+'</td></tr>';}).join("")+'</tbody></table></div>'):'<div class="dim">None.</div>');
    }catch(e){ out.innerHTML='<div class="callout danger">'+IC.shield+'<div class="callout__body">Invalid URL: '+esc(e.message)+'</div></div>'; }
  }
  $("#up-in",host).addEventListener("input",debounce(parse,120)); parse();
}

/* ---- Base64 ---- */
function base64Tool(host){
  host.innerHTML='<div class="card"><div class="card__title">'+IC.cmd+' Base64 Encoder / Decoder</div><div class="card__desc">UTF-8 safe. Runs entirely in your browser.</div>'+
    '<div class="field mt16"><label>Input</label><textarea class="inp" id="b64-in" rows="4" placeholder="Type text or Base64…"></textarea></div>'+
    '<div class="inline-controls"><button class="btn sm primary" id="b64-enc">Encode →</button><button class="btn sm" id="b64-dec">← Decode</button><button class="btn sm" id="b64-url">Base64URL</button></div>'+
    '<div class="field mt16"><label>Output</label><textarea class="inp" id="b64-out" rows="4" readonly></textarea></div>'+
    '<button class="btn sm" id="b64-copy">'+IC.copy+'Copy output</button></div>';
  function b64enc(s){ return btoa(unescape(encodeURIComponent(s))); }
  function b64dec(s){ return decodeURIComponent(escape(atob(s.replace(/\s+/g,"")))); }
  $("#b64-enc",host).addEventListener("click",function(){ try{ $("#b64-out",host).value=b64enc($("#b64-in",host).value); }catch(e){ toast("Encode failed","err"); } });
  $("#b64-dec",host).addEventListener("click",function(){ try{ $("#b64-out",host).value=b64dec($("#b64-in",host).value); }catch(e){ $("#b64-out",host).value=""; toast("Not valid Base64","err"); } });
  $("#b64-url",host).addEventListener("click",function(){ try{ $("#b64-out",host).value=b64enc($("#b64-in",host).value).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }catch(e){ toast("Failed","err"); } });
  $("#b64-copy",host).addEventListener("click",function(){ var v=$("#b64-out",host).value; if(!v){toast("Nothing to copy","err");return;} copyText(v); flashCopied(this); });
}

/* ---- URL encode/decode ---- */
function urlCodeTool(host){
  host.innerHTML='<div class="card"><div class="card__title">'+IC.ext+' URL Encoder / Decoder</div><div class="card__desc">Component and full-URI encoding for crafting and reading payloads.</div>'+
    '<div class="field mt16"><label>Input</label><textarea class="inp" id="uc-in" rows="4" placeholder="Text or encoded string…"></textarea></div>'+
    '<div class="inline-controls"><button class="btn sm primary" id="uc-enc">Encode (component)</button><button class="btn sm" id="uc-encf">Encode (URI)</button><button class="btn sm" id="uc-dec">Decode</button></div>'+
    '<div class="field mt16"><label>Output</label><textarea class="inp" id="uc-out" rows="4" readonly></textarea></div>'+
    '<button class="btn sm" id="uc-copy">'+IC.copy+'Copy output</button></div>';
  $("#uc-enc",host).addEventListener("click",function(){ $("#uc-out",host).value=encodeURIComponent($("#uc-in",host).value); });
  $("#uc-encf",host).addEventListener("click",function(){ $("#uc-out",host).value=encodeURI($("#uc-in",host).value); });
  $("#uc-dec",host).addEventListener("click",function(){ try{ $("#uc-out",host).value=decodeURIComponent($("#uc-in",host).value.replace(/\+/g," ")); }catch(e){ toast("Malformed encoding","err"); } });
  $("#uc-copy",host).addEventListener("click",function(){ var v=$("#uc-out",host).value; if(!v){toast("Nothing to copy","err");return;} copyText(v); flashCopied(this); });
}

/* ---- JWT Decoder ---- */
function jwtTool(host){
  var sample="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0IiwibmFtZSI6IlJlc2VhcmNoZXIiLCJyb2xlIjoidXNlciIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAzNjAwfQ.k2x8Jq3t0Yd7Zf5rT3p1cQ9mN0oP2wE4sD6aB8cH1kM";
  host.innerHTML='<div class="card"><div class="card__title">'+IC.vuln+' JWT Decoder (offline)</div><div class="card__desc">Decodes header & payload locally. It does NOT verify the signature — decoding a token is not proof of a vulnerability.</div>'+
    '<div class="field mt16"><label>JWT</label><textarea class="inp" id="jwt-in" rows="4">'+esc(sample)+'</textarea></div>'+
    '<button class="btn sm primary" id="jwt-go">Decode</button><div id="jwt-out" style="margin-top:14px"></div></div>';
  function b64urlDec(s){ s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="="; return decodeURIComponent(escape(atob(s))); }
  function decode(){
    var out=$("#jwt-out",host); var raw=$("#jwt-in",host).value.trim(); if(!raw){ out.innerHTML=""; return; }
    var parts=raw.split("."); if(parts.length<2){ out.innerHTML='<div class="callout danger">'+IC.shield+'<div class="callout__body">Not a JWT (expected header.payload.signature).</div></div>'; return; }
    var header,payload,herr,perr;
    try{ header=JSON.stringify(JSON.parse(b64urlDec(parts[0])),null,2); }catch(e){ herr=e.message; }
    try{ payload=JSON.stringify(JSON.parse(b64urlDec(parts[1])),null,2); }catch(e){ perr=e.message; }
    var notes=[];
    try{ var h=JSON.parse(b64urlDec(parts[0])); if(h.alg&&/^none$/i.test(h.alg)) notes.push("alg is 'none' — if the server accepts this, signatures aren't verified (critical)."); if(h.alg&&/^HS/.test(h.alg)) notes.push("HMAC alg ("+h.alg+") — if the secret is weak, the token can be forged offline."); }catch(e){}
    try{ var p=JSON.parse(b64urlDec(parts[1])); if(p.exp){ var ex=new Date(p.exp*1000); notes.push("exp = "+ex.toISOString()+(Date.now()>p.exp*1000?" (EXPIRED)":" (valid window)")); } else notes.push("No exp claim — tokens may never expire (check server enforcement)."); if(!p.aud) notes.push("No aud claim — verify the server validates audience."); }catch(e){}
    notes.push("Signature segment is "+(parts[2]?"present ("+parts[2].length+" chars) — NOT verified here":"ABSENT")+".");
    out.innerHTML='<h3 class="sub">Header</h3>'+(herr?'<div class="callout danger"><div class="callout__body">Decode error: '+esc(herr)+'</div></div>':codeBlock(header,"json",{plain:true,wrap:true}))+
      '<h3 class="sub">Payload</h3>'+(perr?'<div class="callout danger"><div class="callout__body">Decode error: '+esc(perr)+'</div></div>':codeBlock(payload,"json",{plain:true,wrap:true}))+
      '<div class="callout info" style="margin-top:12px">'+IC.book+'<div class="callout__body"><b>Observations</b><ul style="margin:6px 0 0">'+notes.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul></div></div>'+
      '<div class="callout warn">'+IC.shield+'<div class="callout__body" style="font-size:12.5px">The payload is only base64url-encoded, not encrypted — anyone can read it. Never put secrets in a JWT payload.</div></div>';
  }
  $("#jwt-go",host).addEventListener("click",decode);
  decode();
}

/* ---- HTTP Header Analyzer ---- */
function headerAnalyzer(host){
  var sample="HTTP/2 200\nserver: nginx\ncontent-type: text/html; charset=UTF-8\nstrict-transport-security: max-age=31536000\nset-cookie: session=abc; Path=/\nx-powered-by: PHP/8.1.2";
  host.innerHTML='<div class="card"><div class="card__title">'+IC.shield+' HTTP Header Analyzer</div><div class="card__desc">Paste response headers to check security headers and flag issues. Compare against the Security Header Reference.</div>'+
    '<div class="field mt16"><label>Response headers</label><textarea class="inp" id="ha-in" rows="8">'+esc(sample)+'</textarea></div>'+
    '<button class="btn sm primary" id="ha-go">Analyze</button><div id="ha-out" style="margin-top:14px"></div></div>';
  function analyze(){
    var raw=$("#ha-in",host).value; var out=$("#ha-out",host);
    var map={}; var setCookies=[];
    raw.split(/\r?\n/).forEach(function(l){ var i=l.indexOf(":"); if(i<0) return; var k=l.slice(0,i).trim().toLowerCase(), v=l.slice(i+1).trim(); if(k==="set-cookie") setCookies.push(v); else map[k]=v; });
    var checks=[
      {h:"strict-transport-security", name:"HSTS", good:function(v){return v;}, miss:"Missing — add HSTS to force HTTPS."},
      {h:"content-security-policy", name:"CSP", good:function(v){return v;}, miss:"Missing — a strong CSP significantly mitigates XSS."},
      {h:"x-content-type-options", name:"X-Content-Type-Options", good:function(v){return /nosniff/i.test(v);}, miss:"Missing/!nosniff — set 'nosniff'."},
      {h:"x-frame-options", name:"X-Frame-Options", good:function(v){return v;}, miss:"Missing — set DENY/SAMEORIGIN or use CSP frame-ancestors."},
      {h:"referrer-policy", name:"Referrer-Policy", good:function(v){return v;}, miss:"Missing — set e.g. strict-origin-when-cross-origin."},
    ];
    var rows=checks.map(function(c){ var v=map[c.h]; var ok=v&&c.good(v); return '<tr><td>'+esc(c.name)+'</td><td>'+(ok?'<span class="badge green">'+IC.check+' present</span>':'<span class="badge warn">missing</span>')+'</td><td class="dim">'+(ok?esc(v):esc(c.miss))+'</td></tr>'; }).join("");
    var info=[];
    if(map["server"]) info.push("Server banner exposed: "+map["server"]+" (version disclosure).");
    if(map["x-powered-by"]) info.push("X-Powered-By exposed: "+map["x-powered-by"]+" (tech/version disclosure — consider removing).");
    setCookies.forEach(function(c){ var flags=[]; if(!/httponly/i.test(c))flags.push("HttpOnly"); if(!/secure/i.test(c))flags.push("Secure"); if(!/samesite/i.test(c))flags.push("SameSite"); if(flags.length) info.push("Set-Cookie missing flag(s): "+flags.join(", ")+" → "+c.split(";")[0]); });
    out.innerHTML='<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Security header</th><th>Status</th><th>Detail</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      (info.length?'<div class="callout warn" style="margin-top:12px">'+IC.shield+'<div class="callout__body"><b>Other observations</b><ul style="margin:6px 0 0">'+info.map(function(n){return '<li>'+esc(n)+'</li>';}).join("")+'</ul></div></div>':'<div class="callout safe" style="margin-top:12px">'+IC.check+'<div class="callout__body">No cookie-flag or banner issues detected in the pasted headers.</div></div>')+
      '<div class="dim" style="font-size:12px;margin-top:8px">Severity of a missing header depends on context — see the Security Header Reference. Don\'t report low-impact headers as critical.</div>';
  }
  $("#ha-go",host).addEventListener("click",analyze); analyze();
}

/* ---- Security Header Reference ---- */
function headerRef(host){
  host.innerHTML='<div class="card"><div class="card__title">'+IC.book+' Security Header Reference</div><div class="card__desc">Purpose, recommended value, and typical severity-if-missing for key headers.</div>'+
    '<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Header</th><th>Purpose</th><th>Recommended</th><th>If missing</th></tr></thead><tbody>'+
    (C.securityHeaders||[]).map(function(h){ return '<tr><td class="mono">'+esc(h.h)+'</td><td class="dim">'+esc(h.purpose)+'</td><td class="mono" style="font-size:11.5px">'+esc(h.rec)+'</td><td>'+esc(h.missing)+'</td></tr>'; }).join("")+
    '</tbody></table></div></div>';
}

/* ---- Regex Tester ---- */
function regexTester(host){
  host.innerHTML='<div class="card"><div class="card__title">'+IC.cmd+' Regex Tester</div><div class="card__desc">Test JavaScript regular expressions against sample text. Matches are highlighted live.</div>'+
    '<div class="row mt16"><div class="field" style="flex:3"><label>Pattern</label><input class="inp mono" id="rx-pat" value="(?:https?://)[\\w.-]+(?:/\\S*)?"></div>'+
    '<div class="field" style="flex:1"><label>Flags</label><input class="inp mono" id="rx-flags" value="gi"></div></div>'+
    '<div class="field"><label>Test string</label><textarea class="inp" id="rx-text" rows="6">Visit https://api.example.com/v1/users and http://dev.example.com/login for endpoints. Bad: ftp://x</textarea></div>'+
    '<div id="rx-status" style="font-size:12.5px;margin-bottom:8px"></div>'+
    '<label style="font-size:12px;color:var(--text-dim);font-weight:600">Result (matches highlighted)</label>'+
    '<div class="code wrap" style="margin-top:5px"><pre id="rx-out"></pre></div>'+
    '<div id="rx-groups" style="margin-top:10px"></div></div>';
  function run(){
    var pat=$("#rx-pat",host).value, flags=$("#rx-flags",host).value, text=$("#rx-text",host).value;
    var status=$("#rx-status",host), out=$("#rx-out",host), groups=$("#rx-groups",host);
    if(!pat){ out.textContent=text; status.innerHTML=""; groups.innerHTML=""; return; }
    var re; try{ re=new RegExp(pat, flags); }catch(e){ status.innerHTML='<span style="color:var(--p1)">Invalid regex: '+esc(e.message)+'</span>'; out.textContent=text; groups.innerHTML=""; return; }
    var count=0, html="", last=0, matchList=[];
    if(flags.indexOf("g")>=0){
      var m; var guard=0;
      while((m=re.exec(text))&&guard<10000){ guard++; if(m.index>=last){ html+=esc(text.slice(last,m.index))+'<mark style="background:var(--accent-glow);color:#fff;border-radius:3px;padding:0 1px">'+esc(m[0]||"")+'</mark>'; last=m.index+(m[0].length||0); count++; matchList.push(m); } if(m.index===re.lastIndex) re.lastIndex++; }
      html+=esc(text.slice(last));
    } else {
      var mm=re.exec(text);
      if(mm){ html=esc(text.slice(0,mm.index))+'<mark style="background:var(--accent-glow);color:#fff;border-radius:3px;padding:0 1px">'+esc(mm[0])+'</mark>'+esc(text.slice(mm.index+mm[0].length)); count=1; matchList.push(mm); }
      else html=esc(text);
    }
    out.innerHTML=html||esc(text);
    status.innerHTML=count? '<span style="color:var(--accent-bright)">'+count+' match'+(count===1?"":"es")+' found</span>' : '<span class="dim">No matches</span>';
    if(matchList.length && matchList[0].length>1){
      groups.innerHTML='<div class="dim" style="font-size:12px;margin-bottom:4px">Capture groups (first match):</div>'+matchList[0].slice(1).map(function(g,i){ return '<span class="tag">$'+(i+1)+': '+esc(g==null?"(none)":g)+'</span>'; }).join("");
    } else groups.innerHTML="";
  }
  $all("#rx-pat,#rx-flags,#rx-text",host).forEach(function(el){ el.addEventListener("input",debounce(run,120)); });
  run();
}

/* ======================================================================
   REPORT GENERATOR
   ====================================================================== */
function renderReport(app){
  var html=pageHead("Bug bounty","Vulnerability Report Generator","Fill the fields, preview the Markdown live, then copy, export, or save a draft. Includes a quality checklist and example reports.");
  html+='<div id="report-host"></div>';
  app.innerHTML=html;
  reportGenerator($("#report-host",app));
}
function reportGenerator(host){
  var fields=(C.report&&C.report.fields)||[];
  var cats=(C.vulns||[]).map(function(v){return v.name;});
  var saved=store.get("reportDraft",{});
  var seed=store.get("reportSeed",null); if(seed){ saved.title=saved.title||seed.title; saved.category=saved.category||seed.category; store.del("reportSeed"); }
  host.innerHTML=
    '<div class="tabs" id="rg-tabs"><div class="tab active" data-t="edit">Editor</div><div class="tab" data-t="examples">Example reports</div><div class="tab" data-t="quality">Quality checklist</div></div>'+
    '<div id="rg-panel"></div>';
  var panel=$("#rg-panel",host);
  function show(t){ $all("#rg-tabs .tab",host).forEach(function(x){x.classList.toggle("active",x.getAttribute("data-t")===t);}); if(t==="edit") editor(); else if(t==="examples") examples(); else quality(); }
  $all("#rg-tabs .tab",host).forEach(function(tab){ tab.addEventListener("click",function(){ show(tab.getAttribute("data-t")); }); });

  function editor(){
    panel.innerHTML='<div class="split" style="grid-template-columns:1fr 1fr">'+
      '<div id="rg-form"></div>'+
      '<div><div style="position:sticky;top:70px"><label style="font-size:12px;color:var(--text-dim);font-weight:600">Live Markdown preview</label>'+
      '<div class="code wrap" style="margin-top:5px;max-height:62vh;overflow:auto"><div class="code__bar"><span class="lbl">report.md</span><span class="spacer"></span><button class="copybtn" id="rg-copy">'+IC.copy+'Copy</button></div><pre id="rg-preview" style="font-size:12px"></pre></div>'+
      '<div class="inline-controls" style="margin-top:12px"><button class="btn sm primary" id="rg-export">'+IC.save+'Export .md</button><button class="btn sm" id="rg-savedraft">Save draft</button><button class="btn sm" id="rg-note">To notebook</button><button class="btn sm danger" id="rg-clear">'+IC.trash+'Clear</button></div>'+
      '<div class="dim" style="font-size:11.5px;margin-top:8px">Draft auto-saves locally as you type.</div></div></div></div>';
    var form=$("#rg-form",panel);
    form.innerHTML=fields.map(function(f){
      var val=esc(saved[f.id]||"");
      if(f.type==="area") return '<div class="field"><label>'+esc(f.label)+(f.req?' <span style="color:var(--p1)">*</span>':"")+(f.hint?' <span class="hint">— '+esc(f.hint)+'</span>':"")+'</label><textarea class="inp rg-in" data-k="'+f.id+'" rows="3" placeholder="'+esc(f.ph||"")+'">'+val+'</textarea></div>';
      if(f.type==="select"){
        var opts;
        if(f.id==="category") opts=['<option value="">— select —</option>'].concat(cats.map(function(c){return '<option'+(saved.category===c?" selected":"")+'>'+esc(c)+'</option>';}));
        else opts=['<option value="">— select —</option>'].concat(["P1 (Critical)","P2 (High)","P3 (Medium)","P4 (Low)","P5 (Informational)"].map(function(c){return '<option'+(saved[f.id]===c?" selected":"")+'>'+esc(c)+'</option>';}));
        return '<div class="field"><label>'+esc(f.label)+(f.req?' <span style="color:var(--p1)">*</span>':"")+(f.hint?' <span class="hint">— '+esc(f.hint)+'</span>':"")+'</label><select class="inp rg-in" data-k="'+f.id+'">'+opts.join("")+'</select></div>';
      }
      return '<div class="field"><label>'+esc(f.label)+(f.req?' <span style="color:var(--p1)">*</span>':"")+(f.hint?' <span class="hint">— '+esc(f.hint)+'</span>':"")+'</label><input class="inp rg-in" data-k="'+f.id+'" placeholder="'+esc(f.ph||"")+'" value="'+val+'"></div>';
    }).join("");
    function collect(){ var o={}; $all(".rg-in",panel).forEach(function(el){ o[el.getAttribute("data-k")]=el.value; }); return o; }
    function md(o){
      function sec(t,v){ return v&&v.trim()? ("## "+t+"\n"+v.trim()+"\n\n") : ""; }
      var s="# "+(o.title||"[Report Title]")+"\n\n";
      s+="**Asset:** "+(o.asset||"[asset]")+"  \n";
      s+="**Category:** "+(o.category||"[category]")+"  \n";
      if(o.endpoint) s+="**Endpoint:** `"+o.endpoint+"`  \n";
      s+="**Severity:** "+(o.severity||"[severity]")+"\n\n";
      s+=sec("Description",o.description);
      s+=sec("Preconditions",o.precond);
      s+=sec("Reproduction Steps",o.steps);
      if(o.poc&&o.poc.trim()) s+="## Proof of Concept\n```\n"+o.poc.trim()+"\n```\n\n";
      s+=sec("Actual Result",o.actual);
      s+=sec("Expected Result",o.expected);
      s+=sec("Impact",o.impact);
      s+=sec("Severity Justification",o.sevjust);
      s+=sec("Remediation",o.remediation);
      s+=sec("Supporting Evidence",o.evidence);
      return s;
    }
    function refresh(){ var o=collect(); $("#rg-preview",panel).textContent=md(o); store.set("reportDraft",o); }
    $all(".rg-in",panel).forEach(function(el){ el.addEventListener("input",debounce(refresh,150)); });
    $("#rg-copy",panel).addEventListener("click",function(){ copyText(md(collect())); flashCopied(this); });
    $("#rg-export",panel).addEventListener("click",function(){ var o=collect(); downloadText((o.title||"vulnerability-report").replace(/[^\w.-]+/g,"-")+".md", md(o)); toast("Exported report.md"); });
    $("#rg-savedraft",panel).addEventListener("click",function(){ store.set("reportDraft",collect()); toast("Draft saved locally"); });
    $("#rg-note",panel).addEventListener("click",function(){ var o=collect(); addNote({type:"Report draft", title:o.title||"Report draft", body:md(o)}); });
    $("#rg-clear",panel).addEventListener("click",function(){ store.del("reportDraft"); saved={}; editor(); toast("Draft cleared"); });
    refresh();
  }
  function examples(){
    var ex=C.report.examples;
    panel.innerHTML=Object.keys(ex).map(function(k){ var e=ex[k]; var badge=e.quality==="good"?'<span class="badge green">'+IC.check+' good</span>':e.quality==="bad"?'<span class="badge p1">avoid</span>':'<span class="badge info">context</span>';
      return '<div class="acc" data-acc><div class="acc__head"><span class="caret">'+IC.chevron+'</span><span class="t">'+esc(e.label)+'</span><span style="margin-left:auto">'+badge+'</span></div><div class="acc__body" style="padding-top:12px">'+codeBlock(e.md,"report.md",{plain:true,wrap:true})+'</div></div>'; }).join("");
    wireAccordions(panel);
  }
  function quality(){
    panel.innerHTML='<div class="card"><div class="card__title">'+IC.check+' Report quality checklist</div><div class="card__desc">Self-review before submitting. A clean, accurate report triages faster and builds your reputation.</div>'+
      '<ul class="checklist" id="rq-list" style="margin-top:12px">'+(C.report.qualityChecklist||[]).map(function(q,i){ var st=store.get("reportQuality",{}); return '<li class="'+(st["q"+i]?"done":"")+'" data-id="q'+i+'"><span class="box">'+(st["q"+i]?IC.check:"")+'</span><span class="txt">'+esc(q)+'</span></li>'; }).join("")+'</ul></div>';
    $all("#rq-list li",panel).forEach(function(li){ li.addEventListener("click",function(){ var st=store.get("reportQuality",{}); var k=li.getAttribute("data-id"); st[k]=!st[k]; if(!st[k])delete st[k]; store.set("reportQuality",st); li.classList.toggle("done",!!st[k]); li.querySelector(".box").innerHTML=st[k]?IC.check:""; }); });
  }
  show("edit");
}
function downloadText(name, text){
  try{ var blob=new Blob([text],{type:"text/markdown"}); var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },100); }
  catch(e){ toast("Download failed — copy the text instead","err"); }
}

/* ======================================================================
   RESEARCH NOTEBOOK
   ====================================================================== */
function renderNotebook(app){
  var html=pageHead("Workspace","Research Notebook","Save commands, queries, findings, and notes. Everything is stored locally in this browser only.");
  html+='<div id="nb-host"></div>'; app.innerHTML=html; notebookUI($("#nb-host",app));
}
function addNote(n){ var notes=store.get("notebook",[]); n.id="n"+Date.now()+Math.floor(Math.random()*1000); n.ts=Date.now(); notes.unshift(n); store.set("notebook",notes); toast("Saved to notebook"); }
function notebookUI(host){
  function notes(){ return store.get("notebook",[]); }
  var types=["Note","Command","Dork","Vulnerability","Finding","Scope","Report draft","Severity","False positive","Lesson"];
  host.innerHTML=
    '<div class="card" style="margin-bottom:14px"><div class="card__title">'+IC.plus+' New entry</div>'+
    '<div class="row mt16"><div class="field" style="flex:1"><label>Type</label><select class="inp" id="nb-type">'+types.map(function(t){return '<option>'+esc(t)+'</option>';}).join("")+'</select></div>'+
    '<div class="field" style="flex:2"><label>Title</label><input class="inp" id="nb-title" placeholder="Short title"></div></div>'+
    '<div class="field"><label>Content</label><textarea class="inp" id="nb-body" rows="4" placeholder="Command, query, finding, scope note…"></textarea></div>'+
    '<button class="btn sm primary" id="nb-add">'+IC.plus+'Add entry</button></div>'+
    '<div class="row" style="margin-bottom:12px"><div class="field mb0" style="flex:2"><label>Search</label><input class="inp" id="nb-search" placeholder="Filter notes…"></div>'+
    '<div class="field mb0" style="flex:1"><label>Type</label><select class="inp" id="nb-filter"><option value="all">All</option>'+types.map(function(t){return '<option>'+esc(t)+'</option>';}).join("")+'</select></div>'+
    '<div class="field mb0" style="flex:0 0 auto;align-self:flex-end"><button class="btn sm" id="nb-export">'+IC.save+'Export all</button></div></div>'+
    '<div id="nb-list"></div>';
  function draw(){
    var q=($("#nb-search",host).value||"").toLowerCase(), f=$("#nb-filter",host).value;
    var list=notes().filter(function(n){ if(f!=="all"&&n.type!==f) return false; if(q&&((n.title||"")+" "+(n.body||"")+" "+(n.type||"")).toLowerCase().indexOf(q)<0) return false; return true; });
    var el=$("#nb-list",host);
    if(!notes().length){ el.innerHTML='<div class="empty">'+IC.notebook+'<div>No notes yet. Save commands, dorks, severity estimates, and findings from across the platform.</div></div>'; return; }
    if(!list.length){ el.innerHTML='<div class="empty">No notes match your filter.</div>'; return; }
    el.innerHTML=list.map(function(n){
      return '<div class="card" style="margin-bottom:10px" data-note="'+esc(n.id)+'"><div class="flex between items-center"><div class="card__title mb0"><span class="badge info" style="margin-right:6px">'+esc(n.type)+'</span>'+esc(n.title||"(untitled)")+'</div>'+
        '<div class="inline-controls"><span class="dim" style="font-size:11.5px">'+timeAgo(n.ts)+'</span>'+
        '<button class="btn sm" data-copy="'+encodeURIComponent(n.body||"")+'">'+IC.copy+'</button>'+
        '<button class="btn sm danger" data-del="'+esc(n.id)+'">'+IC.trash+'</button></div></div>'+
        (n.body?'<pre style="margin:10px 0 0;white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:12.3px;color:#cdd6e0;background:#0b0e12;border:1px solid var(--border);border-radius:6px;padding:10px">'+esc(n.body)+'</pre>':"")+'</div>';
    }).join("");
    $all("[data-del]",el).forEach(function(b){ b.addEventListener("click",function(){ var id=b.getAttribute("data-del"); store.set("notebook", notes().filter(function(x){return x.id!==id;})); draw(); toast("Note deleted"); }); });
  }
  $("#nb-add",host).addEventListener("click",function(){ var t=$("#nb-title",host).value.trim(), b=$("#nb-body",host).value.trim(); if(!t&&!b){ toast("Enter a title or content","err"); return; } addNote({type:$("#nb-type",host).value, title:t, body:b}); $("#nb-title",host).value=""; $("#nb-body",host).value=""; draw(); });
  $("#nb-search",host).addEventListener("input",debounce(draw,120));
  $("#nb-filter",host).addEventListener("change",draw);
  $("#nb-export",host).addEventListener("click",function(){ var n=notes(); if(!n.length){ toast("Nothing to export","err"); return; } var md="# BugHunter Research Notebook\n\n"+n.map(function(x){ return "## ["+x.type+"] "+(x.title||"(untitled)")+"\n_"+new Date(x.ts).toISOString()+"_\n\n"+(x.body?("```\n"+x.body+"\n```\n"):""); }).join("\n"); downloadText("research-notebook.md", md); toast("Exported notebook"); });
  draw();
}

/* ======================================================================
   ETHICS
   ====================================================================== */
function renderEthics(app){
  var e=C.ethics||{principles:[]};
  var html=pageHead("Responsible research","Security, Ethics & Authorization", e.intro);
  html+='<div class="callout danger">'+IC.shield+'<div class="callout__body"><b>Authorization is everything.</b> The only difference between research and an attack is permission. Test only what you own, run in a lab, or are explicitly authorized to test under a program\'s scope and rules.</div></div>';
  html+='<div class="grid cols-2">';
  e.principles.forEach(function(p){ html+='<div class="card"><div class="card__title">'+IC.check+' '+esc(p.t)+'</div><div class="card__desc">'+esc(p.d)+'</div></div>'; });
  html+='</div>';
  html+='<div class="callout safe" style="margin-top:16px">'+IC.shield+'<div class="callout__body">'+esc(e.closing)+'</div></div>';
  app.innerHTML=html;
}

/* ======================================================================
   SEARCH (global)
   ====================================================================== */
var SEARCH_INDEX=null;
function buildIndex(){
  var idx=[];
  Object.keys(MOD).forEach(function(k){ idx.push({t:MOD[k].title, d:"Module", route:"#/"+k, g:"Modules"}); });
  (C.vulns||[]).forEach(function(v){ idx.push({t:v.name, d:v.category, route:"#/vulns/"+v.id, g:"Vulnerabilities", extra:(v.aka||[]).join(" ")+" "+v.oneLine}); });
  (C.commands||[]).forEach(function(c){ idx.push({t:c.name, d:c.cat, route:"#/commands", g:"Commands", extra:c.command+" "+c.purpose}); });
  (C.recon&&C.recon.tools||[]).forEach(function(t){ idx.push({t:t.name, d:t.cat, route:"#/recon", g:"Recon tools", extra:t.oneLine}); });
  (C.osint&&C.osint.tools||[]).forEach(function(t){ idx.push({t:t.name, d:t.kind, route:"#/osint", g:"OSINT", extra:t.purpose}); });
  (C.dorks||[]).forEach(function(d){ idx.push({t:d.q, d:"Dork", route:"#/dorking", g:"Dorks", extra:d.purpose}); });
  TOOLS.forEach(function(t){ idx.push({t:t.name, d:"Utility", route:"#/tools?t="+t.id, g:"Tools", extra:""}); });
  SEARCH_INDEX=idx;
}
function openSearch(){
  buildIndex();
  $("#search-scrim").classList.add("open"); var m=$("#searchmodal"); m.classList.add("open");
  var inp=$("#search-input"); inp.value=""; setTimeout(function(){ inp.focus(); },30); runSearch("");
}
function closeSearch(){ $("#search-scrim").classList.remove("open"); $("#searchmodal").classList.remove("open"); }
function runSearch(q){
  q=(q||"").toLowerCase().trim();
  var res= !q ? SEARCH_INDEX.filter(function(x){return x.g==="Modules";}) :
    SEARCH_INDEX.filter(function(x){ return (x.t+" "+(x.extra||"")+" "+x.d).toLowerCase().indexOf(q)>=0; });
  // rank: title startsWith first
  if(q) res.sort(function(a,b){ var as=a.t.toLowerCase().indexOf(q)===0?0:1, bs=b.t.toLowerCase().indexOf(q)===0?0:1; return as-bs; });
  res=res.slice(0,40);
  var groups={}; res.forEach(function(r){ (groups[r.g]=groups[r.g]||[]).push(r); });
  var html="";
  Object.keys(groups).forEach(function(g){ html+='<div class="sr-group"><div class="sr-group__label">'+esc(g)+'</div>'+groups[g].map(function(r){ return '<div class="sr-item" data-route="'+esc(r.route)+'"><span class="sr-t">'+esc(r.t.length>70?r.t.slice(0,70)+"…":r.t)+'</span><span class="sr-d">'+esc(r.d)+'</span></div>'; }).join("")+'</div>'; });
  $("#search-results").innerHTML=html||'<div class="empty">No results.</div>';
  $all("#search-results .sr-item").forEach(function(it){ it.addEventListener("click",function(){ location.hash=it.getAttribute("data-route"); closeSearch(); if(location.hash.indexOf("?t=")>=0) navigate(); }); });
}

/* ======================================================================
   accordions + mobile nav
   ====================================================================== */
function wireAccordions(root){
  $all("[data-acc] .acc__head",root).forEach(function(h){
    h.addEventListener("click",function(e){ if(e.target.closest("[data-toggle-topic]")||e.target.closest("[data-save-cmd]")||e.target.closest("button")&&!e.target.closest(".acc__head")) {} h.parentElement.classList.toggle("open"); });
  });
}
function openMobileNav(){ $(".sidebar").classList.add("open"); var s=$("#mscrim"); if(s) s.classList.add("open"); }
function closeMobileNav(){ var sb=$(".sidebar"); if(sb) sb.classList.remove("open"); var s=$("#mscrim"); if(s) s.classList.remove("open"); }

/* ======================================================================
   BACKGROUND FX — crimson "Matrix" digital rain (cosmetic, never blocks)
   Transparent overlay behind all content; honors reduced-motion; pauses
   when the tab is hidden; throttled + DPR-capped for low-end machines.
   ====================================================================== */
function initFX(){
  try{
    if(document.getElementById("fx-canvas")) return;
    if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var cvs=document.createElement("canvas");
    cvs.id="fx-canvas"; cvs.setAttribute("aria-hidden","true");
    cvs.style.cssText="position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0.5;";
    document.body.appendChild(cvs);
    var ctx=cvs.getContext("2d");
    var chars="アカサタナハマヤラワ0123456789ABCDEF<>/\\{}[]$#%*=+".split("");
    var fs=15, cols=0, drops=[], W=0, H=0, dpr=1;
    function size(){
      dpr=Math.min(window.devicePixelRatio||1, 1.5);
      W=window.innerWidth; H=window.innerHeight;
      cvs.width=Math.floor(W*dpr); cvs.height=Math.floor(H*dpr);
      cvs.style.width=W+"px"; cvs.style.height=H+"px";
      ctx.setTransform(dpr,0,0,dpr,0,0);
      cols=Math.ceil(W/fs);
      drops=[]; for(var i=0;i<cols;i++) drops[i]=Math.random()*-60;
    }
    size();
    var frame=0, running=true, raf=null;
    function draw(){
      if(!running) return;
      frame++;
      // fade existing trails WITHOUT painting opaque black (keeps canvas transparent)
      ctx.globalCompositeOperation="destination-out";
      ctx.fillStyle="rgba(0,0,0,0.11)";
      ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation="source-over";
      ctx.font="600 "+fs+"px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace";
      for(var i=0;i<cols;i++){
        var y=drops[i]*fs;
        if(y>0){
          var ch=chars[(Math.random()*chars.length)|0];
          ctx.fillStyle = (Math.random()>0.972) ? "rgba(255,170,180,0.92)" : "rgba(255,46,69,0.52)";
          ctx.fillText(ch, i*fs, y);
        }
        if(frame%2===0){
          if(y>H && Math.random()>0.975) drops[i]=Math.random()*-20;
          else drops[i]+= (i%4===0?0.5:1);
        }
      }
      raf=requestAnimationFrame(draw);
    }
    draw();
    var rt; window.addEventListener("resize", function(){ clearTimeout(rt); rt=setTimeout(size,200); });
    document.addEventListener("visibilitychange", function(){
      running=!document.hidden;
      if(running && !document.hidden){ cancelAnimationFrame(raf); draw(); }
    });
  }catch(e){ /* FX is cosmetic — swallow any error so the app is unaffected */ }
}

/* ======================================================================
   INIT
   ====================================================================== */
function init(){
  // global copy delegation
  document.addEventListener("click", function(e){
    var cb=e.target.closest("[data-copy]");
    if(cb){ copyText(decodeURIComponent(cb.getAttribute("data-copy"))); flashCopied(cb); return; }
  });
  // search triggers
  $("#search-btn").addEventListener("click", openSearch);
  $("#search-scrim").addEventListener("click", closeSearch);
  $("#search-input").addEventListener("input", function(){ runSearch(this.value); });
  document.addEventListener("keydown", function(e){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){ e.preventDefault(); openSearch(); }
    if(e.key==="Escape"){ closeSearch(); }
  });
  // mobile nav
  $("#navtoggle").addEventListener("click", openMobileNav);
  var ms=$("#mscrim"); if(ms) ms.addEventListener("click", closeMobileNav);
  initFX();
  navigate();
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", init); else init();

})();
