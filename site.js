(function(){
"use strict";
/* ---------- what's on the page ----------
   One entry per project, in the order shown. "repo" is its GitHub name; versions and files come from its releases.
   "play": it runs in the browser, so it goes at the top and into the phone and tablet steps (add a QR code in the page too).
   "page": its own page, written by tools/pages.py from the words in tools/pages.json. Run that after any change here.
   A new repo with a release that isn't listed here still shows up by itself, under Apps, or Games if it has the topic "game". */
var LIST=[
 {id:"solitaire",page:"/games/solitaire-trio/",repo:"T-S-Solitaire-Trio",name:"T&S Solitaire Trio",play:"/tssolitaire/",icon:"/icons/T-S-Solitaire-Trio.svg",shots:3,
  line:"Klondike, Pyramid and TriPeaks, with daily challenges and levels to climb.",on:["Windows","macOS","Linux"]},
 {id:"nana",page:"/games/nanas-puzzle-search/",repo:"newshound",name:"Nana’s Puzzle Search",play:"/nana/",icon:"/icons/newshound.png",shots:3,
  line:"A word search on an old newspaper page, with big letters and a missing word to solve.",on:["Windows","Linux","Android"]},
 {id:"nubby",page:"/games/nubby-nibbles/",repo:"nubby-nibbles",name:"Nubby Nibbles",icon:"/icons/nubby-nibbles.png",shots:3,
  line:"A neon maze chase through five worlds, each with its own trick and its own boss.",on:["Windows","macOS","Linux","Android TV"]},
 {id:"orbit",page:"/games/orbit-runner/",repo:"orbit-runner",name:"Orbit Runner",icon:"/icons/orbit-runner.png",shots:3,
  line:"Run, leap and slingshot round planets to put five broken worlds back together.",on:["Windows","Linux"]},
 {id:"horizon",page:"/games/horizon-breaker/",repo:"horizon-breaker",name:"Horizon Breaker",icon:"/icons/horizon-breaker.png",shots:2,
  line:"A marble shooter at the edge of a black hole. Match three before the chain falls in.",on:["Windows","macOS","Linux","Android TV"]},
 {id:"starhive",page:"/games/starhive/",repo:"starhive",name:"STARHIVE",icon:"/icons/starhive.png",shots:3,
  line:"An arcade shoot ’em up in the old style: swarms, sieges and very large bosses.",on:["Windows","macOS","Linux","Android TV"]},
 {id:"whosees",page:"/apps/whosees/",repo:"whosees",app:1,name:"WhoSees",icon:"/icons/whosees.svg",shots:1,site:"https://whosees.app",
  line:"See who your apps are talking to, live on a map. Nothing leaves your device.",on:["Windows","Linux","Android"]},
 {id:"lattice",page:"/apps/lattice/",repo:"lattice",app:1,name:"Lattice",icon:"/icons/lattice.png",shots:0,
  line:"Arranges your Windows desktop for you, side by side with no overlap, driven from the keyboard.",on:["Windows"]},
 {id:"tjlauncher",page:"/apps/tjlauncher/",repo:"tjlauncher",app:1,name:"TJLauncher",icon:"/icons/tjlauncher.svg",shots:0,tv:1,
  line:"A clean home screen for Android TV and Google TV, built around the remote.",on:["Android TV"]}
];
var USER="techytj",KEY="techytj:releases:v4",HOUR=36e5,DAY=864e5,root=document.documentElement;
/* on a project's own page this is its id; on the front page it is empty */
var PAGE=root.getAttribute("data-page")||"";
function $(id){return document.getElementById(id);}
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function put(k,v){try{localStorage.setItem(k,v);}catch(e){}}

/* ---------- pictures in code ---------- */
function ico(d,n,w){return '<svg width="'+(n||18)+'" height="'+(n||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';}
function sol(d,n){return '<svg width="'+(n||18)+'" height="'+(n||18)+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+d+'</svg>';}
var I={
 play:sol('<path d="M8 5.2v13.6a1 1 0 001.5.8l11-6.8a1 1 0 000-1.6l-11-6.8A1 1 0 008 5.2z"/>'),
 down:ico('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
 phone:ico('<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M11 18.500h2"/>'),
 chev:ico('<path d="M6 9l6 6 6-6"/>'), x:ico('<path d="M6 6l12 12M18 6L6 18"/>',20), tick:ico('<path d="M5 12.500l4.500 4.500L19 7.500"/>',19,2.4),
 more:ico('<path d="M5 12h14M13 6l6 6-6 6"/>'),
 code:ico('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>'),
 Windows:sol('<path d="M3 5.500l7.500-1v7H3zM11.500 4.300L21 3v8.500h-9.500zM3 12.500h7.500v7L3 18.500zM11.500 12.500H21V21l-9.500-1.300z"/>',17),
 macOS:ico('<path d="M5 5h14v10H5zM2.500 19h19"/>',17), Linux:ico('<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M7 9l3 2.500L7 14M12.500 14.500h4"/>',17),
 Android:ico('<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M11 18.500h2"/>',17),
 "Android TV":ico('<rect x="2.500" y="5" width="19" height="12" rx="2"/><path d="M8 20.500h8"/>',17)
};
var LABEL={Windows:"Windows",macOS:"Mac",Linux:"Linux",Android:"Android","Android TV":"Android TV"};

/* ---------- theme ---------- */
function theme(){var s=get("techytj:theme");return s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}
function paint(){var t=theme();root.setAttribute("data-theme",t);
  $("theme-btn").innerHTML=t==="dark"?ico('<circle cx="12" cy="12" r="4.200"/><path d="M12 2.600v2.200M12 19.200v2.200M2.600 12h2.200M19.200 12h2.200M5.300 5.300l1.600 1.600M17.100 17.100l1.600 1.600M18.700 5.300l-1.600 1.600M6.900 17.100l-1.600 1.600"/>',19,1.8):ico('<path d="M20 14.200A8.200 8.200 0 019.800 4 8.600 8.600 0 1020 14.200z"/>',19,1.8);}
paint();
$("theme-btn").addEventListener("click",function(){put("techytj:theme",theme()==="dark"?"light":"dark");paint();});
$("yr").textContent=new Date().getFullYear();

/* ---------- the visitor's device ---------- */
var ua=navigator.userAgent;
var OS=/Android/i.test(ua)?"Android":/iPhone|iPad|iPod/i.test(ua)||(/Mac OS X/i.test(ua)&&navigator.maxTouchPoints>1)?"iOS":/Windows/i.test(ua)?"Windows":/Mac OS X/i.test(ua)?"macOS":/Linux|X11|CrOS/i.test(ua)?"Linux":"";
if(OS!=="iOS"&&OS!=="Android")root.classList.add("pc");
/* which Linux isn't in the address most browsers send, so the first choice is remembered */
function distro(){return /Ubuntu|Debian/i.test(ua)?"deb":/Fedora/i.test(ua)?"rpm":get("techytj:linux")||"";}

/* ---------- text ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function url(u){return /^https?:\/\//i.test(u)?esc(u):"#";}
function inline(s){
  s=esc(s).replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<em>$2</em>");
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(_,t,u){return '<a href="'+url(u.replace(/&amp;/g,"&"))+'" rel="noopener">'+t+"</a>";});
  return s.replace(/(^|\s)(https?:\/\/[^\s<]*[^\s<.,;:!?)'"])/g,function(_,p,u){return p+'<a href="'+url(u.replace(/&amp;/g,"&"))+'" rel="noopener">'+u.replace(/^https?:\/\//,"").replace(/\/$/,"")+"</a>";});
}
/* small, safe markdown: paragraphs, bullet lists, headings, inline styles */
function md(src){
  var out=[],list=false,para=[];
  function flush(){if(para.length){out.push("<p>"+inline(para.join(" "))+"</p>");para=[];}}
  function end(){if(list){out.push("</ul>");list=false;}}
  String(src||"").replace(/\r/g,"").split("\n").forEach(function(line){
    var t=line.trim(),m;
    if(!t){flush();end();return;}
    if((m=t.match(/^#{1,6}\s+(.*)/))){flush();end();out.push("<h4>"+inline(m[1])+"</h4>");return;}
    if((m=t.match(/^[-*+]\s+(.*)/))){flush();if(!list){out.push("<ul>");list=true;}out.push("<li>"+inline(m[1])+"</li>");return;}
    if(list&&/^\s{2,}/.test(line)){var last=out.pop();out.push(last.replace(/<\/li>$/," "+inline(t)+"</li>"));return;}
    end();para.push(t);
  });
  flush();end();return out.join("");
}
function size(b){return b<1048576?Math.round(b/1024)+" KB":b<104857600?(b/1048576).toFixed(1)+" MB":b<1073741824?Math.round(b/1048576)+" MB":(b/1073741824).toFixed(1)+" GB";}
function day(d){return new Date(d).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"});}

/* ---------- releases: the copy kept on this site first, then anything newer from GitHub ---------- */
var DATA={};
function kind(n,p){
  n=n.toLowerCase();var tv=p.tv||/android-?tv/.test(n);
  if(/\.exe$|\.msi$/.test(n))return {os:"Windows",t:"Windows installer",x:"exe",r:1};
  if(/win.*\.zip$/.test(n))return {os:"Windows",t:"Windows, no install (.zip)",x:"zip",r:2};
  if(/\.dmg$/.test(n))return {os:"macOS",t:"Mac",x:"dmg",r:1};
  if(/\.apk$/.test(n))return tv?{os:"Android TV",t:"Android TV",x:"apk",r:1}:{os:"Android",t:"Android phone or tablet",x:"apk",r:1};
  if(/\.deb$/.test(n))return {os:"Linux",t:"Debian, Ubuntu, Mint",x:"deb",r:2};
  if(/\.rpm$/.test(n))return {os:"Linux",t:"Fedora",x:"rpm",r:3};
  if(/\.pkg\.tar\.(zst|xz)$/.test(n))return {os:"Linux",t:"Arch",x:"arch",r:4};
  if(/\.appimage$/.test(n))return {os:"Linux",t:"Any Linux (AppImage)",x:"AppImage",r:1};
  if(/linux.*\.(tar\.gz|tgz|tar\.xz)$/.test(n))return {os:"Linux",t:"Any Linux (.tar.gz)",x:"tar",r:5};
  return null;
}
var ORDER=["Windows","macOS","Linux","Android","Android TV"];
function latest(p){var d=DATA[p.repo];return d&&(d.releases.filter(function(r){return r.assets;})[0]||null);}
function files(p){
  var l=latest(p);if(!l)return [];
  return l.assets.map(function(a){var k=kind(a.name,p);return k&&{os:k.os,t:k.t,x:k.x,r:k.r,name:a.name,url:a.url,size:a.size};}).filter(Boolean)
    .sort(function(a,b){return (b.os===OS)-(a.os===OS)||ORDER.indexOf(a.os)-ORDER.indexOf(b.os)||a.r-b.r;});
}
function plats(p){var f=files(p);return f.length?ORDER.filter(function(o){return f.some(function(x){return x.os===o;});}):p.on||[];}
/* the one file that suits this visitor; null when there's none, or when only they know which Linux they use */
function best(p){
  var m=files(p).filter(function(f){return f.os===OS;});
  if(OS==="Linux"){var d=distro();return m.filter(function(f){return f.x===d;})[0]||m.filter(function(f){return f.x==="AppImage";})[0]||null;}
  return m[0]||null;
}
/* a release whose installers are still being built doesn't count yet: keep offering the one before */
var READY=/\.(exe|dmg|apk|deb|rpm|appimage)$/i;
function slim(rels){
  var full=false;
  return rels.filter(function(r){return !r.draft;}).map(function(r){
    var e={name:r.name,tag:r.tag_name,url:r.html_url,date:r.published_at,pre:r.prerelease};
    if(!full&&!r.prerelease&&r.assets.some(function(a){return READY.test(a.name);})){full=true;e.body=r.body;e.assets=r.assets.map(function(a){return {name:a.name,url:a.browser_download_url,size:a.size};});}
    return e;});
}
function api(p){return fetch("https://api.github.com"+p,{headers:{Accept:"application/vnd.github+json"}}).then(function(r){if(!r.ok)throw r.status;return r.json();});}
function use(d){DATA=d.repos;draw();}
function start(){
  var kept=null;try{kept=JSON.parse(get(KEY)||"null");}catch(e){}
  if(kept&&kept.repos)use(kept);
  fetch("/releases.json").then(function(r){if(!r.ok)throw r.status;return r.json();}).catch(function(){return null;}).then(function(site){
    var d=kept&&kept.repos&&(!site||kept.checked>=site.checked)?kept:site||{checked:"",repos:{}};
    if(d!==kept)use(d);
    if(d.checked&&Date.now()-new Date(d.checked)<HOUR)return;
    /* GitHub allows few questions an hour, so only ask about projects touched since the last look */
    var now=new Date().toISOString(),since=d.checked?new Date(new Date(d.checked)-3*DAY).toISOString():"";
    return api("/users/"+USER+"/repos?per_page=100&type=owner&sort=pushed").then(function(rs){
      var next={checked:now,repos:JSON.parse(JSON.stringify(d.repos))};
      return Promise.all(rs.filter(function(r){return !r.fork&&!r.archived&&!r.private&&(!next.repos[r.name]||r.pushed_at>since);}).map(function(r){
        return api("/repos/"+USER+"/"+r.name+"/releases?per_page=20").then(function(x){x=slim(x);
          if(x.length)next.repos[r.name]={about:r.description,topics:r.topics||[],releases:x};});
      })).then(function(){put(KEY,JSON.stringify(next));use(next);});
    });
  }).catch(function(){});
}

/* ---------- the page ---------- */
function shot(p,n,sizes,lazy){var b="/img/"+p.id+"-"+n;
  return '<img src="'+b+'-640.webp" srcset="'+b+'-640.webp 640w, '+b+'-1280.webp 1280w" sizes="'+sizes+'" width="1280" height="720" alt=""'+(lazy?' loading="lazy"':'')+'>';}
function icon(p){return p.icon?'<img src="'+p.icon+'" alt="" width="68" height="68">':'<span class="letter" aria-hidden="true">'+esc(p.name.charAt(0).toUpperCase())+'</span>';}
function platHtml(p){return '<div class="plats"><span class="sr">For </span>'+plats(p).map(function(o){return '<span>'+I[o]+LABEL[o]+'</span>';}).join("")+'</div>';}
function at(p){return p.page||"#"+p.id;}
function buttons(p){
  var f=best(p),n=esc(p.name);
  var more='<a class="btn btn-line" href="'+at(p)+'" data-open="'+p.id+'" aria-label="More about '+n+'">Details</a>';
  if(f)return '<a class="btn btn-main" href="'+url(f.url)+'" data-file="'+esc(f.name)+'" data-x="'+f.x+'" data-p="'+p.id+'">'+I.down+'<span>Download for '+(OS==="Linux"?({deb:"Ubuntu or Debian",rpm:"Fedora",arch:"Arch"}[f.x]||"Linux"):LABEL[f.os])+'<span class="sr">: '+n+'</span> <small>'+size(f.size)+'</small></span></a>'+more;
  if(OS==="Linux"&&plats(p).indexOf("Linux")>=0)return '<a class="btn btn-main" href="'+at(p)+(p.page?"#downloads":"")+'" data-open="'+p.id+'" data-files>'+I.down+'Download for Linux</a>'+more;
  return '<a class="btn btn-line" href="'+at(p)+'" data-open="'+p.id+'">'+(OS==="iOS"?"Details":"Details and downloads")+'<span class="sr">: '+n+'</span></a>';
}
function all(){
  var known=LIST.map(function(p){return p.repo;});
  return LIST.concat(Object.keys(DATA).filter(function(r){return known.indexOf(r)<0;}).map(function(r){
    var d=DATA[r],g=(d.topics||[]).indexOf("game")>=0;
    return {id:r.toLowerCase(),repo:r,name:r.replace(/[-_]+/g," "),line:d.about||"",app:!g,shots:0,on:[]};}));
}
function draw(){
  if(PAGE){drawPage();return;}
  var ps=all();
  $("g-games").innerHTML=ps.filter(function(p){return !p.app&&!p.play;}).map(function(p){
    return '<article class="game">'+(p.shots?'<a class="pic" href="'+at(p)+'" data-open="'+p.id+'" tabindex="-1" aria-hidden="true">'+shot(p,1,"(max-width:760px) 100vw, 560px",1)+'</a>':'<div class="ph">'+icon(p)+'</div>')+
      '<div class="game-in"><h4><a href="'+at(p)+'">'+esc(p.name)+'</a></h4><p>'+esc(p.line)+'</p>'+platHtml(p)+'<div class="go">'+buttons(p)+'</div></div></article>';}).join("");
  $("g-apps").innerHTML=ps.filter(function(p){return p.app;}).map(function(p){
    return '<article class="app">'+icon(p)+'<div><h4><a href="'+at(p)+'">'+esc(p.name)+'</a></h4><p>'+esc(p.line)+'</p>'+platHtml(p)+'</div><div class="go">'+buttons(p)+'</div></article>';}).join("");
  if(dlg.open&&dlg.dataset.id)fill(dlg.dataset.id);
}
/* a project's own page: its words are already there, this keeps the version, button and files current */
function drawPage(){
  var p=find(PAGE),l=latest(p),f=best(p),h="",n=esc(p.name);if(!l)return;
  $("p-ver").textContent="Version "+l.tag.replace(/^v/,"")+", "+day(l.date);
  $("p-files").innerHTML=fileList(p);
  if(p.play)h+='<a class="btn btn-main" href="'+p.play+'">'+I.play+'Play now</a>';
  if(f)h+='<a class="btn '+(p.play?"btn-line":"btn-main")+'" href="'+url(f.url)+'" data-file="'+esc(f.name)+'" data-x="'+f.x+'" data-p="'+p.id+'">'+I.down+'<span>Download for '+LABEL[f.os]+' <small>'+size(f.size)+'</small></span></a>';
  else if(!p.play||OS==="Linux")h+='<a class="btn '+(p.play?"btn-line":"btn-main")+'" href="#downloads">'+I.down+(OS==="Linux"&&plats(p).indexOf("Linux")>=0?"Download for Linux":"See the downloads")+'</a>';
  if(p.play)h+='<a class="btn btn-line" href="/#webapps">'+I.phone+'Put it on my phone or tablet</a>';
  $("p-go").innerHTML=h;
  $("p-note").textContent=f||p.play||OS==="Linux"&&plats(p).indexOf("Linux")>=0||!OS?"":"This one doesn’t run on "+({iOS:"an iPhone or iPad",macOS:"a Mac",Windows:"Windows",Linux:"Linux",Android:"this phone or tablet"}[OS])+". It’s for "+plats(p).map(function(o){return LABEL[o];}).join(", ").replace(/, ([^,]*)$/," and $1")+".";
}
var WEB=LIST.filter(function(p){return p.play;});
if(!PAGE)$("tiles").innerHTML=WEB.map(function(p){
  return '<article class="tile"><a class="pic" href="'+p.play+'" tabindex="-1" aria-hidden="true">'+shot(p,1,"(max-width:760px) 100vw, 560px")+'</a><div class="tile-in"><h2><a href="'+at(p)+'">'+esc(p.name)+'</a></h2><p>'+esc(p.line)+'</p>'+
    '<div class="tile-go"><a class="btn btn-main" href="'+p.play+'">'+I.play+'Play now<span class="sr">: '+esc(p.name)+'</span></a><a class="btn btn-line" href="#webapps" data-for="'+p.id+'">'+I.phone+'Put it on my phone or tablet</a></div>'+
    '<a class="tile-more" href="'+at(p)+'" data-open="'+p.id+'">Details and computer downloads</a></div></article>';}).join("");

/* ---------- phone and tablet steps ---------- */
var S={open:ico('<circle cx="12" cy="12" r="9"/><path d="M10 8.500v7l5.500-3.500z"/>',28,1.9),share:ico('<path d="M12 3v12M8 6.500 12 3l4 3.500M7.500 10H5.500v10.500h13V10h-2"/>',28,1.9),
 add:ico('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>',28,1.9),dots:ico('<path d="M12 5.500v.01M12 12v.01M12 18.500v.01"/>',28,3.4),home:ico('<path d="M4 11l8-7 8 7v8.500a1 1 0 01-1 1h-4.500V15h-5v5.500H5a1 1 0 01-1-1z"/>',28,1.9)};
function steps(a){return '<ol class="steps">'+a.map(function(s){return '<li><span class="ic">'+S[s[0]]+'</span><div><h3>'+s[1]+'</h3><p>'+s[2]+'</p>'+(s[0]==="open"?pick():"")+'</div></li>';}).join("")+'</ol>';}
function pick(){return '<div class="pick">'+WEB.map(function(p){return '<a href="'+p.play+'" data-web="'+p.id+'"><img src="'+p.icon+'" alt="" width="42" height="42"><span>'+esc(p.name)+'<small>techytj.cc'+p.play.replace(/\/$/,"")+'</small></span></a>';}).join("")+'</div>';}
if(!PAGE){
$("p-apple").innerHTML=steps([
 ["open","Open the game in Safari","Tap one here, or type its address into Safari."],
 ["share","Tap the Share button","It’s the square with an arrow pointing up. If you don’t see it, tap the three dots <b>•••</b> by the address first."],
 ["add","Tap “Add to Home Screen”","Scroll down the list if you don’t see it right away."],
 ["home","Tap “Add”","If you see <b>Open as Web App</b>, leave it on. Then open the game from its new icon."]]);
$("p-android").innerHTML=steps([
 ["open","Open the game in Chrome","Tap one here, or type its address into Chrome."],
 ["dots","Tap the three dots","They’re in the top right corner. If Chrome offers to <b>Install</b> the game by itself, tap that and you’re done."],
 ["add","Tap “Add to Home screen”","Scroll down the menu if you don’t see it. It may say <b>Install app</b> instead."],
 ["home","Tap “Install”","Then open the game from its new icon, like any other app."]]);
$("know").innerHTML=[["Install it first, then play.","On an iPhone or iPad, the icon keeps its own saved games, separate from Safari."],
 ["It works without internet.","Open it once from the icon while you’re online and let it finish loading."],
 ["Your games stay on your device.","There’s no account. Removing the game can erase its progress."]].map(function(k){return '<li>'+I.tick+'<span><b>'+k[0]+'</b> '+k[1]+'</span></li>';}).join("");
}

function tabs(box,first){
  var t=[].slice.call($(box).querySelectorAll("[role=tab]"));
  function show(b){t.forEach(function(x){var on=x===b;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1;$(x.getAttribute("aria-controls")).hidden=!on;});}
  t.forEach(function(b,i){
    b.addEventListener("click",function(){show(b);});
    b.addEventListener("keydown",function(e){var k=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(!k)return;e.preventDefault();var n=t[(i+k+t.length)%t.length];n.focus();show(n);});});
  show($(first));return show;
}
if(!PAGE)tabs("dev-tabs",OS==="Android"?"t-android":"t-apple");
var helpTab=PAGE?null:tabs("os-tabs",{macOS:"t-macOS",Linux:"t-Linux",Android:"t-TV"}[OS]||"t-Windows");
if(OS==="iOS"&&!PAGE)$("dl-p").textContent="These don’t run on an iPhone or iPad. Have a look here, then open techytj.cc on your computer to get them.";

/* ---------- details window; each has its own address, and Back closes it ---------- */
var dlg=$("dlg"),slot=$("after-slot");
function find(id){return all().filter(function(p){return p.id===id;})[0];}
function fileList(p){var b=best(p);return files(p).map(function(f){return '<li'+(f===b||(b&&f.url===b.url)?' class="mine"':'')+'><a href="'+url(f.url)+'" data-file="'+esc(f.name)+'" data-x="'+f.x+'" data-p="'+p.id+'">'+I[f.os]+'<b>'+esc(f.t)+(b&&f.url===b.url?'<small>Best for this device</small>':'')+'</b><em>'+size(f.size)+'</em>'+I.down+'</a></li>';}).join("")||
    '<li><a href="https://github.com/'+USER+'/'+encodeURIComponent(p.repo)+'/releases/latest" rel="noopener">'+I.down+'<b>See the files on GitHub</b></a></li>';}
function fill(id){
  var p=find(id),l=latest(p),b=best(p),top=dlg.querySelector(".d-body"),y=top&&dlg.dataset.id===id?top.scrollTop:0,h="";
  dlg.dataset.id=id;
  h+='<div class="d-top">'+icon(p)+'<div><h2 id="dlg-h">'+esc(p.name)+'</h2>'+(l?'<small>Version '+esc(l.tag.replace(/^v/,""))+', '+esc(day(l.date))+'</small>':'')+'</div><button class="d-x" type="button" data-close aria-label="Close">'+I.x+'</button></div><div class="d-body" tabindex="-1">';
  if(p.shots){h+='<div class="shots'+(p.shots===1?' one':'')+'">';for(var i=1;i<=p.shots;i++)h+=shot(p,i,p.shots===1?"640px":"(max-width:760px) 86vw, 290px");h+='</div>';}
  h+='<p class="d-about">'+esc(p.line)+'</p>';
  if(p.play)h+='<div class="d-play"><a class="btn btn-main" href="'+p.play+'">'+I.play+'Play now</a><a class="btn btn-line" href="#webapps" data-for="'+p.id+'">'+I.phone+'Put it on my phone or tablet</a></div>';
  if(p.site)h+='<div class="d-play"><a class="btn btn-line" href="'+url(p.site)+'" rel="noopener">Visit '+esc(p.site.replace("https://",""))+'</a></div>';
  h+='<h3 class="d-h">Downloads</h3><ul class="files">';
  h+=fileList(p);
  h+='</ul>';
  if(p.page)h+='<a class="d-src d-page" href="'+p.page+'">'+I.more+'Read more about '+esc(p.name)+'</a>';
  if(l&&l.body)h+='<details><summary>What’s new in '+esc(l.tag.replace(/^v/,""))+I.chev+'</summary><div class="md">'+md(l.body)+'</div></details>';
  var old=(DATA[p.repo]?DATA[p.repo].releases:[]).filter(function(r){return r!==l;});
  if(old.length)h+='<details><summary>Earlier versions'+I.chev+'</summary><ul class="old">'+old.map(function(r){return '<li><a href="'+url(r.url)+'" rel="noopener">'+esc(r.name||r.tag)+'</a><span>'+esc(day(r.date))+'</span></li>';}).join("")+'</ul></details>';
  h+='<a class="d-src" href="https://github.com/'+USER+'/'+encodeURIComponent(p.repo)+'" rel="noopener">'+I.code+'Source code on GitHub</a></div>';
  dlg.innerHTML=h;if(y)dlg.querySelector(".d-body").scrollTop=y;
}
function show(id){fill(id);if(!dlg.open){dlg.showModal();document.body.classList.add("locked");}dlg.querySelector(".d-body").scrollTop=0;}
function hide(){if(dlg.open)dlg.close();}
function leave(){if(history.state&&history.state.win)history.back();else{history.replaceState(null,"",location.pathname);hide();}}
dlg.addEventListener("close",function(){document.body.classList.remove("locked");if(slot.parentNode===dlg){document.body.appendChild(slot);}dlg.dataset.id="";});
dlg.addEventListener("cancel",function(e){e.preventDefault();leave();});
dlg.addEventListener("click",function(e){if(e.target===dlg)leave();});
function route(){if(PAGE)return;var id=location.hash.slice(1);var p=id&&find(id);if(p&&p.page)location.replace(p.page);else if(p)show(id);else hide();}
addEventListener("popstate",route);

/* ---------- a download: say what to do with the file, right then ---------- */
function after(a){
  var x=a.dataset.x,f=a.dataset.file,p=find(a.dataset.p),t="",cmd="",tab="";
  if(/^(deb|rpm|arch)$/.test(x))put("techytj:linux",x);
  if(x==="exe"){tab="t-Windows";t="Open the file when it’s done. If you see <b>“Windows protected your PC”</b>, click <b>More info</b>, then <b>Run anyway</b>.";}
  else if(x==="zip"){tab="t-Windows";t="Unzip it into a folder, then open the game from there. If Windows warns you, click <b>More info</b>, then <b>Run anyway</b>.";}
  else if(x==="dmg"){tab="t-macOS";t="Drag the app into <b>Applications</b> and open it. If macOS can’t verify it, click <b>Done</b>, then choose <b>Open Anyway</b> in System Settings → Privacy &amp; Security.";}
  else if(x==="apk"){tab="t-TV";t="Open the file when it’s done. If Android asks, allow your browser to <b>install unknown apps</b>, then tap <b>Install</b>.";}
  else{tab="t-Linux";t="When it’s done, run this in your Downloads folder:";
    cmd=x==="deb"?"sudo apt install ./"+f:x==="rpm"?"sudo dnf install ./"+f:x==="arch"?"sudo pacman -U ./"+f:x==="AppImage"?"chmod +x "+f+" && ./"+f:"tar xf "+f;}
  (dlg.open?dlg:document.body).appendChild(slot);
  slot.innerHTML='<div class="after"><button class="d-x" type="button" data-bye aria-label="Close">'+I.x+'</button><h3>Downloading '+esc(p.name)+'</h3><p>'+t+'</p>'+(cmd?'<div class="cmd"><code>'+esc(cmd)+'</code><button class="btn btn-main" type="button" data-copy="'+esc(cmd)+'">Copy</button></div>':'')+'<a class="all" href="'+(PAGE?"/":"")+'#install" data-tab="'+tab+'">See all the steps</a></div>';
  if(/^(deb|rpm|arch)$/.test(x)&&!dlg.open)setTimeout(draw,0);
}
document.addEventListener("click",function(e){
  var q=function(s){return e.target.closest(s);},a;
  if((a=q("[data-open]"))){if(e.ctrlKey||e.metaKey||e.shiftKey||a.getAttribute("href").charAt(0)==="/")return;e.preventDefault();var id=a.dataset.open;history.pushState({win:1},"","#"+id);show(id);if("files" in a.dataset)dlg.querySelector(".d-h").scrollIntoView();return;}
  if(q("[data-close]")){leave();return;}
  if(q("[data-bye]")){slot.innerHTML="";return;}
  if((a=q("[data-copy]"))){var say=function(s){a.textContent=s;};
    (navigator.clipboard?navigator.clipboard.writeText(a.dataset.copy):Promise.reject()).then(function(){say("Copied");},function(){getSelection().selectAllChildren(a.previousSibling);say("Selected");});return;}
  if((a=q("[data-file]"))){after(a);return;}
  /* links to a section, also from inside the window */
  if((a=q('a[href^="#"]'))){
    var to=$(a.getAttribute("href").slice(1));if(!to)return;e.preventDefault();
    if(a.dataset.tab){helpTab($(a.dataset.tab));slot.innerHTML="";}
    if(a.dataset.for)document.querySelectorAll("[data-web]").forEach(function(w){w.classList.toggle("on",w.dataset.web===a.dataset.for);});
    var was=dlg.open;hide();history[was?"replaceState":"pushState"](null,"",a.getAttribute("href"));
    if(a.getAttribute("href")==="#play")scrollTo(0,0);else to.scrollIntoView();
  }
});

/* ---------- where you are ---------- */
var links=PAGE?[]:[].slice.call(document.querySelectorAll("nav.main a")),marks=links.map(function(a){return $(a.getAttribute("href").slice(1));}),tick=0;
function here(){tick=0;var n=0,line=innerHeight*.35;marks.forEach(function(m,i){if(m.getBoundingClientRect().top<=line)n=i;});
  if(innerHeight+scrollY>=root.scrollHeight-4)n=marks.length-1;
  links.forEach(function(a,i){if(i===n)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");});}
addEventListener("scroll",function(){if(!tick)tick=requestAnimationFrame(here);},{passive:true});
draw();here();route();
start();
})();
