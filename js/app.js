/* InfoSecDeck — Application Logic */
// ══════════════════════ NAVIGATION ══════════════════════
// Retired page ids -> where their links go now (old #hash links and bookmarks keep working).
var _PAGE_ALIASES = { reviews: 'feedback', stories: 'blog', quiz: 'home' };
function showPage(p){
  if(_PAGE_ALIASES[p]){ var _was = p; p = _PAGE_ALIASES[p]; if(_was === 'quiz' && typeof openHomeQuiz === 'function') setTimeout(openHomeQuiz, 0); }
  document.querySelectorAll('.page').forEach(function(x){
    x.classList.remove('active');
    x.style.display='';
  });
  document.querySelectorAll('.nl').forEach(function(x){x.classList.remove('active');});
  var pg=document.getElementById('page-'+p);
  if(pg){
    pg.classList.add('active');
    pg.style.display='block';
  }
  var nav=document.getElementById('nav-'+p);
  if(nav)nav.classList.add('active');
  window.scrollTo(0,0);
  closeMobileNav();
  closeAllDrops();
  setActiveNav(p);
  // Close interview modal if open (prevent stuck overflow:hidden)
  var im=document.getElementById('iprep-modal');
  if(im&&im.classList.contains('open')){im.classList.remove('open');document.body.style.overflow='';}
  if(typeof closeCert==='function')closeCert();
  // Re-init hero animations when returning to home
  if (p === 'home' && typeof heroRestartTyped === 'function') { heroRestartTyped(); }
  _syncUrl(p);
  _applyPageMeta(p);
  _renderHubTabs(p, pg);
  _focusPage(pg);
  // Page-specific init hooks
  if(typeof _pageInits!=='undefined'&&_pageInits[p]){_pageInits[p]();}
}

// Tab title and meta description per page (data/pages.js). Detail views pass their own {t, d}.
var _isdPage = 'home';
function _applyPageMeta(p, over){
  _isdPage = p;
  var m = over || ((window.ISD_DATA && ISD_DATA.pageMeta) || {})[p];
  if(!m) return;
  var title = p === 'home' && !over ? 'InfoSecDeck — ' + m.t : m.t + ' — InfoSecDeck';
  document.title = title;
  var d = document.querySelector('meta[name="description"]'); if(d) d.setAttribute('content', m.d);
  var ot = document.querySelector('meta[property="og:title"]'); if(ot) ot.setAttribute('content', title);
  var od = document.querySelector('meta[property="og:description"]'); if(od) od.setAttribute('content', m.d);
  var url = _SITE_ORIGIN + (over && over.u ? over.u : _pagePath(p));
  var cn = document.querySelector('link[rel="canonical"]'); if(cn) cn.setAttribute('href', url);
  var ou = document.querySelector('meta[property="og:url"]'); if(ou) ou.setAttribute('content', url);
  var rb = document.querySelector('meta[name="robots"]'); if(rb) rb.setAttribute('content', m.noindex ? 'noindex, follow' : 'index, follow');
}

// Related pages share one nav entry; a tab strip at the top of each page links the group.
var _HUBS = [
  { label: 'Resume tools',       pages: [['roaster', 'Resume Roaster'], ['ats', 'ATS Job Match', 'Pro'], ['resume', 'Templates']] },
  { label: 'Interview practice', pages: [['interview', 'Interview Prep'], ['mock', 'AI Mock Interview']] },
  { label: 'Certifications',     pages: [['certs', 'Roadmap'], ['certranks', 'Rankings']] }
];
function _renderHubTabs(p, pg){
  if(!pg) return;
  var old = pg.querySelector(':scope > .hub-tabs'); if(old) old.remove();
  var hub = null;
  _HUBS.forEach(function(h){ h.pages.forEach(function(x){ if(x[0] === p) hub = h; }); });
  if(!hub) return;
  var el = document.createElement('div');
  el.className = 'hub-tabs';
  el.setAttribute('role', 'navigation');
  el.setAttribute('aria-label', hub.label);
  el.innerHTML = hub.pages.map(function(x){
    return '<button type="button" class="hub-tab' + (x[0] === p ? ' active' : '') + '"' + (x[0] === p ? ' aria-current="page"' : '') + ' onclick="showPage(\'' + x[0] + '\')">' + x[1] + (x[2] ? ' <span class="ndi-pro-badge">' + x[2] + '</span>' : '') + '</button>';
  }).join('');
  pg.insertBefore(el, pg.firstChild);
}

// Move focus to the new page so keyboard and screen reader users start at its top, not in the nav they just used.
// Skipped on first load and whenever the user is typing in a field.
var _isdFocused = false;
function _focusPage(pg){
  if(!pg) return;
  var first = !_isdFocused; _isdFocused = true;
  if(first) return;
  var a = document.activeElement;
  if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || (a && a.isContentEditable)) return;
  try{ pg.focus({preventScroll:true}); }catch(e){}
}
function skipToMain(e){
  if(e) e.preventDefault();
  var pg = document.querySelector('.page.active');
  if(pg){ pg.focus(); }
  return false;
}

// ══════════════════════ URL ROUTING ══════════════════════
// Every page has a real path (data/pages.js "p", default the page id): /glossary, /cert-rankings, /domains/soc,
// /home-lab/lab-siem. showPage() pushes it with the History API so links are shareable, Back works and search
// engines can index each page. vercel.json rewrites those paths to index.html (tools/sync-routes.js keeps the
// list in sync). Old #hash links (#glossary, #domain-soc) still work and are rewritten to the path on load.
var _isdRestoring = false;
var _SITE_ORIGIN = 'https://infosecdeck.com';
function _pagePath(p){
  if(p === 'home') return '/';
  var m = (window.ISD_DATA && ISD_DATA.pageMeta || {})[p];
  return '/' + ((m && m.p) || p);
}
function _domainPath(id){ return _pagePath('domains') + '/' + id; }
function _labPath(id){ return _pagePath('homelab') + '/' + id; }
// pathname -> {page} | {domain} | {lab} | null
function _urlTarget(pathname){
  var parts = pathname.replace(/^\/+|\/+$/g, '').split('/');
  if(!parts[0] || parts[0] === 'index.html') return {page: 'home'};
  var meta = (window.ISD_DATA && ISD_DATA.pageMeta) || {}, id, hit = null;
  for(id in meta){ if(id !== 'home' && (meta[id].p || id) === parts[0]) hit = id; }
  if(!hit) return null;
  if(parts.length === 1) return {page: hit};
  if(parts.length === 2 && hit === 'domains' && D[parts[1]]) return {domain: parts[1]};
  if(parts.length === 2 && hit === 'homelab' && typeof HOMELAB_LABS !== 'undefined' && HOMELAB_LABS[parts[1]]) return {lab: parts[1]};
  return null;
}
function _syncUrl(p){
  if(_isdRestoring) return;
  var s = window.location.search;
  if(s.indexOf('post=') !== -1 || s.indexOf('checkout=') !== -1) return;
  if(p === 'domain' || p === 'homelab-detail') return;
  var desired = _pagePath(p);
  if(window.location.pathname !== desired || window.location.hash) history.pushState({page:p}, '', desired);
}
function _routeFromHash(){
  var t = _urlTarget(window.location.pathname), h = window.location.hash.replace(/^#/, ''), legacy = false, m;
  if(!t){ t = {page: 'home'}; }
  else if(t.page === 'home' && h){
    // a pre-path link such as /#glossary or /#domain-soc
    if((m = h.match(/^domain-(.+)$/)) && D[m[1]]){ t = {domain: m[1]}; legacy = true; }
    else if((m = h.match(/^homelab-(.+)$/)) && typeof HOMELAB_LABS !== 'undefined' && HOMELAB_LABS[m[1]]){ t = {lab: m[1]}; legacy = true; }
    else if(_PAGE_ALIASES[h] || (h !== 'domain' && h !== 'homelab-detail' && document.getElementById('page-' + h))){ t = {page: h}; legacy = true; }
  }
  _isdRestoring = true;
  try {
    if(t.domain) showDomain(t.domain);
    else if(t.lab) showHomelabDetail(t.lab);
    else showPage(t.page);
  } finally { _isdRestoring = false; }
  if(legacy){
    var url = t.domain ? _domainPath(t.domain) : t.lab ? _labPath(t.lab) : _pagePath(_isdPage);
    history.replaceState({page: _isdPage}, '', url);
  }
}

// ══════════════════════ CAREER QUIZ ══════════════════════
// Scoring map: QUIZ_SCORES[questionIndex][optionIndex] = {key: points, ...}
var QUIZ_SCORES=[
  [{soc:3,de:2,vm:1},{de:3,as:2,cs:2,se:1},{pt:3,rt:2,vm:2},{grc:3,ciso:2,iam:1}],
  [{ir:3,ti:1,soc:1},{ma:3,rt:2,ir:2,ti:1},{ciso:3,grc:2},{se:3,cs:2,vm:2,iam:1}],
  [{as:3,de:2,cs:2,ma:1},{soc:2,se:2,ir:1,cs:1},{iam:2,vm:2,grc:1,ti:1},{grc:3,ciso:2,vm:1}],
  [{pt:3,rt:3,ma:2},{iam:3,sa:1,se:1},{cs:3,sa:2,se:1},{grc:3,ciso:2}],
  [{soc:3,ir:2},{de:2,se:2,as:1,cs:1,iam:1},{grc:3,ciso:2,ti:1,vm:2},{pt:3,rt:2,ma:1}],
  [{rt:2,pt:2,ma:2,ir:1},{de:3,soc:2,ti:2},{sa:3,se:2,vm:2},{grc:3,ciso:2}],
  [{as:3,se:2,cs:1,de:1},{se:2,cs:2,soc:1,iam:1},{grc:3,ciso:3,ti:1},{pt:3,rt:2,ma:2,soc:1}],
  [{grc:2,ciso:2,ti:3,ir:2},{soc:1,se:1,vm:1},{de:2,as:2,cs:2,ma:1},{pt:2,rt:1,vm:2}],
  [{ciso:3,grc:1},{sa:3,cs:2,as:1,iam:1},{rt:3,pt:2},{ti:3,ma:3,ir:2}],
  [{pt:2,rt:2,ma:2,soc:1},{grc:2,iam:2,ciso:1,vm:1},{as:3,de:2,se:2,cs:1},{ti:3,ir:2,soc:2,ma:1}],
  [{cs:3,sa:2,se:1},{as:2,de:1,se:2},{soc:1,iam:2,ir:1},{grc:2,ciso:2,vm:1}],
  [{rt:3,ma:2,ti:2},{grc:2,iam:2,vm:2},{as:3,se:2,cs:1},{ir:2,pt:2,de:1}],
  [{as:3,cs:2,se:1},{soc:2,de:2,ciso:1},{sa:3,grc:2,ti:1,vm:2},{rt:3,ma:3,pt:2}],
  [{soc:3,de:3,ti:1},{pt:3,rt:3},{cs:3,se:2,as:1},{iam:3,sa:1}],
  [{soc:2,de:2,se:1,iam:1},{ma:3,pt:2,rt:2},{grc:3,ciso:3},{as:2,cs:2,sa:3,se:2}]
];

var JT = ISD_DATA.roles;

// ── quiz state ──
var qz={cur:0,ans:[]};

function quizInit(){
  qz={cur:0,ans:[]};
  // reset all selected options
  document.querySelectorAll('#home-quiz .qopt').forEach(function(el){el.classList.remove('selected');});
  // hide results, show nav
  var res=document.getElementById('quiz-results');
  if(res)res.style.display='none';
  var nav=document.getElementById('qnav');
  if(nav)nav.style.display='flex';
  quizShow(0);
}

function openHomeQuiz(){
  // If not on home page, navigate there first
  if(!document.getElementById('page-home').classList.contains('active')){showPage('home');}
  var s=document.getElementById('home-quiz');
  var btn=document.getElementById('quiz-toggle-btn');
  var wrap=btn?btn.closest('.hero-quiz-wrap'):null;
  if(!s)return;
  var isOpen=s.dataset.open==='1';
  if(isOpen){
    // Fade OUT
    s.style.opacity='0';
    s.dataset.open='0';
    s.classList.remove('quiz-visible');
    if(btn){var ar=btn.querySelector('.quiz-arrow');if(ar)ar.textContent='\u25BC';btn.classList.remove('quiz-open');}
    if(wrap)wrap.classList.remove('quiz-open');
    setTimeout(function(){s.style.display='none';s.style.opacity='';},340);
  } else {
    // Fade IN
    s.dataset.open='1';
    s.style.opacity='0';
    s.style.display='block';
    s.classList.add('quiz-visible');
    if(btn){var ar=btn.querySelector('.quiz-arrow');if(ar)ar.textContent='\u25B2';btn.classList.add('quiz-open');}
    if(wrap)wrap.classList.add('quiz-open');
    quizInit();
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      s.style.opacity='1';
      // Measure connector gap before scrolling (layout gap is fixed)
      if(wrap&&btn){
        var btnRect=btn.getBoundingClientRect();
        var quizRect=s.getBoundingClientRect();
        var gap=quizRect.top-btnRect.bottom-2;
        wrap.style.setProperty('--connector-h',Math.max(24,Math.round(gap))+'px');
      }
      // Scroll so the top of the quiz card is visible (with nav offset) — slight delay for smooth feel
      setTimeout(function(){
        var rect=s.getBoundingClientRect();
        var target=window.pageYOffset+rect.top-68;
        window.scrollTo({top:Math.max(0,target),behavior:'smooth'});
      },80);
    });});
  }
}

function quizShow(n){
  var total=15;
  // hide all questions
  for(var i=0;i<total;i++){
    var el=document.getElementById('qq-'+i);
    if(el)el.style.display='none';
  }
  // show current
  var cur=document.getElementById('qq-'+n);
  if(cur)cur.style.display='block';
  // progress
  var pct=Math.round((n/total)*100);
  var bar=document.getElementById('qprog');
  if(bar)bar.style.width=pct+'%';
  var num=document.getElementById('qnum');
  if(num)num.textContent='Question '+(n+1)+' of '+total;
  var cnt=document.getElementById('qcount');
  if(cnt)cnt.textContent=(n+1)+' / '+total;
  // back button
  var back=document.getElementById('qbtn-back');
  if(back)back.style.visibility=n>0?'visible':'hidden';
  // next button
  var next=document.getElementById('qbtn-next');
  if(next){
    next.disabled=qz.ans[n]===undefined;
    next.textContent=n===total-1?'See Results \u2192':'Next \u2192';
  }
}

function quizPick(q,o){
  qz.ans[q]=o;
  var qEl=document.getElementById('qq-'+q);
  if(qEl){
    qEl.querySelectorAll('.qopt').forEach(function(el){el.classList.remove('selected');});
    var opts=qEl.querySelectorAll('.qopt');
    if(opts[o])opts[o].classList.add('selected');
  }
  var next=document.getElementById('qbtn-next');
  if(next)next.disabled=false;
}

function quizNext(){
  if(qz.ans[qz.cur]===undefined)return;
  if(qz.cur===14){quizShowResults();return;}
  qz.cur++;
  quizShow(qz.cur);
}

function quizBack(){
  if(qz.cur>0){qz.cur--;quizShow(qz.cur);}
}

function quizShowResults(){
  var sc={soc:0,de:0,ir:0,ti:0,pt:0,rt:0,cs:0,se:0,sa:0,as:0,iam:0,grc:0,ciso:0,ma:0,vm:0};
  for(var i=0;i<15;i++){
    if(qz.ans[i]===undefined)continue;
    var s=QUIZ_SCORES[i][qz.ans[i]];
    for(var k in s)sc[k]=(sc[k]||0)+s[k];
  }
  var sorted=Object.keys(sc).sort(function(a,b){return sc[b]-sc[a];});
  var top5=sorted.slice(0,5);
  var max=sc[sorted[0]]||1;
  var medalColors=['rgba(251,191,36,.16)','rgba(148,163,184,.1)','rgba(180,120,60,.1)','rgba(255,255,255,.04)','rgba(255,255,255,.03)'];
  var borderColors=['rgba(251,191,36,.38)','rgba(148,163,184,.22)','rgba(180,120,60,.22)','rgba(255,255,255,.08)','rgba(255,255,255,.07)'];
  var accentColors=['#fbbf24','#94a3b8','#b4783c','#6b7280','#6b7280'];
  var barColors=['linear-gradient(90deg,#fbbf24,#f59e0b)','linear-gradient(90deg,#94a3b8,#64748b)','linear-gradient(90deg,#c2773c,#92400e)','linear-gradient(90deg,var(--bl),var(--pu))','linear-gradient(90deg,var(--bl),var(--pu))'];
  var medals=['\uD83E\uDD47','\uD83E\uDD48','\uD83E\uDD49','4th','5th'];
  var cards=top5.map(function(id,i){
    var jt=JT[id];
    if(!jt)return '';
    var pct=Math.round((sc[id]/max)*100);
    var rankLabel=i<3?medals[i]:(i+1)+'th';
    return '<div class="qj-card" style="border-color:'+borderColors[i]+';background:'+medalColors[i]+';">'
      +'<div class="qjc-head">'
      +'<div class="qjc-rank" style="background:'+medalColors[i]+';border-color:'+borderColors[i]+';color:'+accentColors[i]+';">'+rankLabel+'</div>'
      +'<div style="flex:1;min-width:0;">'
      +'<div class="qjc-title">'+jt.icon+' '+jt.title+'</div>'
      +'<div class="qjc-meta"><span class="qjc-domain-tag">'+jt.domain+'</span><span class="qjc-sep"> &middot; </span><span class="qjc-level">'+jt.level+'</span></div>'
      +'</div>'
      +'<div class="qjc-pct" style="color:'+accentColors[i]+';">'+pct+'%<span class="qjc-pct-lbl">match</span></div>'
      +'</div>'
      +'<div class="qjc-bar-wrap"><div class="qjc-bar-fill" style="width:'+pct+'%;background:'+barColors[i]+';"></div></div>'
      +'<div class="qjc-desc">'+jt.desc+'</div>'
      +'<div class="qjc-daily"><span class="qjc-daily-lbl">Daily: </span>'+jt.daily+'</div>'
      +'<div class="qjc-footer">'
      +'<div class="qjc-salary">'+jt.salary+'</div>'
      +'<div class="qjc-actions">'
      +'<button class="qjc-btn-primary" style="border-color:'+borderColors[i]+';color:'+accentColors[i]+'" onclick="showPage(\'domains\')">Explore Domain &rarr;</button>'
      +'</div></div></div>';
  }).join('');
  // hide questions and nav, show results
  for(var i=0;i<15;i++){var el=document.getElementById('qq-'+i);if(el)el.style.display='none';}
  var nav=document.getElementById('qnav');
  if(nav)nav.style.display='none';
  var res=document.getElementById('quiz-results');
  if(res){
    res.innerHTML='<div style="text-align:center;margin-bottom:20px;"><div style="font-size:2rem;margin-bottom:8px;">\uD83C\uDFAF</div>'
      +'<div class="qr-title">Your Top 5 Cybersecurity Roles</div>'
      +'<div class="qr-sub">Based on your answers, here are the roles that best fit your strengths and working style.</div></div>'
      +'<div class="qj-cards">'+cards+'</div>'
      +'<div style="text-align:center;margin-top:28px;">'
      +'<button class="qretry" onclick="quizInit()">&#x21BA; Retake Quiz</button>'
      +'</div>';
    res.style.display='block';
  }
}

// ══════════════════════ CERT DATA ══════════════════════
var CERTS = ISD_DATA.certs;

// ── CERTS Aliases (HTML badge IDs → canonical CERTS key) ──
Object.keys(ISD_DATA.certAliases).forEach(function(k){ CERTS[k] = CERTS[ISD_DATA.certAliases[k]]; });

// ── Certification ladder: badges are rendered from data/ladder.js into the empty .cdomain-col containers ──
(function renderCertLadder(){
  var rows = document.querySelectorAll('.ctier-row .cdomains');
  var L = ISD_DATA.ladder && ISD_DATA.ladder.rows;
  if (!L) return;
  // Domain names label each column in the stacked (narrow-screen) layout, where the header row is hidden
  var names = Array.prototype.map.call(document.querySelectorAll('.cdom-hname'), function(n){ return n.textContent.replace(/\s*New$/, '').trim(); });
  document.querySelectorAll('.cdomain-col').forEach(function(col){
    var i = Array.prototype.indexOf.call(col.parentNode.children, col);
    if (names[i]) col.setAttribute('data-domain', names[i]);
  });
  L.forEach(function(row, ri){
    var cols = rows[ri] && rows[ri].querySelectorAll('.cdomain-col');
    if (!cols) return;
    row.cols.forEach(function(items, ci){
      var col = cols[ci]; if (!col) return;
      items.forEach(function(b){
        var el;
        if (b.more) {
          el = document.createElement('span');
          el.className = 'cb-placeholder';
          el.setAttribute('style', 'font-size:11px;color:var(--mt);opacity:.6;padding:4px 0;display:block;');
          el.textContent = b.more;
        } else {
          el = document.createElement('span');
          el.className = 'cb ' + b.tier + ' ' + b.kind;
          el.setAttribute('data-full', b.full);
          el.setAttribute('data-desc', b.desc);
          el.setAttribute('data-cert-key', b.id);
          el.setAttribute('onclick', "openCert('" + b.id + "')");
          el.innerHTML = b.short; // trusted repo data; a few labels carry a NEW chip
          // Hover extras: exam cost and validity, pulled from the cert record
          var rec = CERTS[b.id], meta = [];
          if (rec) {
            var pm = (rec.issuer || '').match(/\$[\d,]+/), vm = ((rec.issuer || '') + ' ' + (rec.desc || '')).match(/(\d+)[- ]year validity/i);
            if (pm) meta.push('Exam ~' + pm[0]);
            if (vm) meta.push(vm[1] + '-yr validity');
          }
          if (meta.length) el.setAttribute('data-meta', '\n' + meta.join(' · '));
        }
        col.appendChild(el);
      });
    });
  });
  // Long cells show 4 badges plus a "+N more" toggle so rows stay even
  document.querySelectorAll('.cdomain-col').forEach(function(col){
    var badges = col.querySelectorAll('.cb');
    if (badges.length <= 5) return;
    var extra = Array.prototype.slice.call(badges, 4);
    extra.forEach(function(e){ e.classList.add('cb-extra'); });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cb-more';
    btn.textContent = '+' + extra.length + ' more';
    btn.onclick = function(){
      var open = col.classList.toggle('expanded');
      btn.textContent = open ? 'Show less' : '+' + extra.length + ' more';
    };
    col.appendChild(btn);
  });
})();

// ── Ladder filters: domain, vendor-neutral only, my certs ──
var _certFilter = { dom: -1, vn: false, mine: false };
function _certNavKeys(){
  var out = [], seen = [];
  var rows = document.querySelectorAll('#page-certs .ctier-row .cdomains');
  var ncols = rows.length ? rows[0].children.length : 0;
  for (var ci = 0; ci < ncols; ci++) {
    rows.forEach(function(r){
      var col = r.children[ci];
      if (!col || col.classList.contains('cdom-off')) return;
      col.querySelectorAll('.cb[data-cert-key]').forEach(function(b){
        var k = b.getAttribute('data-cert-key');
        if (b.classList.contains('cf-hide') || !CERTS[k] || seen.indexOf(CERTS[k]) !== -1) return;
        seen.push(CERTS[k]); out.push(k);
      });
    });
  }
  return out;
}
function certFilterApply(){
  var f = _certFilter, box = document.querySelector('#page-certs .cw-inner');
  if (!box) return;
  box.querySelectorAll('.cdomains').forEach(function(r){
    Array.prototype.forEach.call(r.children, function(c, i){ c.classList.toggle('cdom-off', f.dom >= 0 && i !== f.dom); });
  });
  box.querySelectorAll('.cdom-hcell').forEach(function(c, i){ c.classList.toggle('cdom-off', f.dom >= 0 && i !== f.dom); });
  box.querySelectorAll('.cb').forEach(function(b){
    var mineOk = b.classList.contains('cb-planned') || b.classList.contains('cb-inprog') || b.classList.contains('cb-done');
    b.classList.toggle('cf-hide', (f.vn && !b.classList.contains('vn')) || (f.mine && !mineOk));
  });
  var on = f.dom >= 0 || f.vn || f.mine;
  box.classList.toggle('filtering', on);
  var n = _certNavKeys().length;
  var cnt = document.getElementById('cf-count');
  if (cnt) cnt.textContent = on ? n + (n === 1 ? ' cert' : ' certs') + ' shown' : '';
  var empty = document.getElementById('cf-empty');
  if (empty) empty.style.display = (on && !n) ? 'block' : 'none';
  document.querySelectorAll('#cert-filters .cr-chip').forEach(function(c){
    var k = c.getAttribute('data-f');
    c.classList.toggle('active', k === 'vn' ? f.vn : k === 'mine' ? f.mine : k === 'clear' ? false : Number(k.slice(1)) === f.dom || (k === 'd-1' && f.dom === -1));
  });
}
function certFilterSet(k){
  var f = _certFilter;
  if (k === 'vn') f.vn = !f.vn;
  else if (k === 'mine') f.mine = !f.mine;
  else if (k === 'clear') { f.dom = -1; f.vn = false; f.mine = false; }
  else f.dom = Number(k.slice(1));
  certFilterApply();
}
(function buildCertFilters(){
  var wrap = document.getElementById('cert-filters');
  if (!wrap) return;
  var names = Array.prototype.map.call(document.querySelectorAll('.cdom-hname'), function(n){ return n.textContent.replace(/\s*New$/, '').trim(); });
  var short = ['General', 'Identity', 'SOC & IR', 'Sec Eng', 'Cloud', 'AppSec', 'Offensive', 'GRC', 'DFIR', 'AI Security'];
  var h = '<div class="cr-chips" role="group" aria-label="Filter by domain"><button class="cr-chip active" data-f="d-1" onclick="certFilterSet(\'d-1\')">All domains</button>';
  names.forEach(function(n, i){ h += '<button class="cr-chip" data-f="d' + i + '" title="' + n + '" onclick="certFilterSet(\'d' + i + '\')">' + (short[i] || n) + '</button>'; });
  h += '</div><div class="cr-chips" role="group" aria-label="More filters">'
    + '<button class="cr-chip" data-f="vn" onclick="certFilterSet(\'vn\')">Vendor-neutral only</button>'
    + '<button class="cr-chip" data-f="mine" onclick="certFilterSet(\'mine\')">My certs</button>'
    + '<button class="cr-chip" data-f="clear" onclick="certFilterSet(\'clear\')">Clear</button>'
    + '<span class="cf-count" id="cf-count"></span></div>';
  wrap.innerHTML = h;
})();

// Tier→Ladder mapping
var TIER_TO_LADDER={
  'Entry (Tier 1–2)':'Tier 1–2: Entry Level / Early Career (0–3 yrs exp)',
  'Mid-Level (Tier 2–3)':'Tier 2–3: Early Career / Domain Specialist (2–6 yrs exp)',
  'Senior (Tier 3–4)':'Tier 3–4: Domain Specialist / Senior IC (5–10 yrs exp)',
  'Mid-Level / Senior':'Tier 2–4: Mid through Senior levels',
  'Senior / Principal':'Tier 3–5: Senior through Principal IC',
  'Principal (Tier 4–5)':'Tier 4–5: Senior / Principal IC (10–15 yrs exp)',
  'Principal / Executive':'Tier 5–6: Principal IC / Executive (12+ yrs exp)',
  'Executive (Tier 5–6)':'Tier 5–6: Executive / C-Suite (15+ yrs exp)'
};

function openCert(id){
  var c=CERTS[id];
  if(!c)return;
  var panel=document.getElementById('cert-detail-panel');
  var inner=document.getElementById('cert-detail-inner');
  var tags=c.tags.map(function(t){return '<span class="cd-tag">'+t+'</span>';}).join('');
  var links=c.links.map(function(l){return '<a class="rl '+l.t+'" href="'+l.l+'" target="_blank" rel="noopener">'+l.tx+'</a>';}).join('');
  var tierColor={entry:'var(--gn)',mid:'var(--lb)',senior:'#7cb3ff',principal:'var(--db)',exec:'#c084fc'};
  var tcls=c.tierClass.replace('tier-','');
  var col=tierColor[tcls]||'var(--tx)';
  var ladderNote=TIER_TO_LADDER[c.tier]||c.tier;
  inner.innerHTML='<div class="cd-top">'
    +'<div><div class="cd-name">'+c.name+'</div>'
    +'<div class="cd-issuer">'+c.issuer+'</div>'
    +'<div class="cd-tags"><span class="cd-tag" style="background:rgba(59,130,246,.09);color:'+col+';">'+c.tier+'</span>'+tags+'</div></div>'
    +'</div>'
    +'<div class="cd-desc">'+c.desc+'</div>'
    +'<div class="cd-ladder-link" onclick="showPage(\'ladder\')" title="Go to Career Ladder">🪜 Career Ladder Position: '+ladderNote+'</div>'
    +'<div class="cd-res-label">Your Progress</div>'
    +'<div class="cd-status" id="cd-status"></div>'
    +'<div class="cd-res-label">Study Resources</div>'
    +'<div class="rlinks">'+links+'</div>'
    +'<p class="affn" style="margin-top:10px;">★ Course and book links may be affiliate links.</p>'
    +'<div class="cd-nav" id="cd-nav"></div>';
  _certCurId=id;
  _certProgKey=id;
  document.querySelectorAll('#page-certs .cb[data-cert-key]').forEach(function(b){
    if(_certProgKey===id&&CERTS[b.getAttribute('data-cert-key')]===c)_certProgKey=b.getAttribute('data-cert-key');
  });
  _renderCertStatus();
  var keys=_certNavKeys(),idx=-1;
  keys.forEach(function(k,i){if(CERTS[k]===c)idx=i;});
  var nav=document.getElementById('cd-nav');
  if(idx<0||keys.length<2){nav.style.display='none';}
  else{nav.innerHTML='<button class="cd-nav-btn" onclick="certNav(-1)" aria-label="Previous certification">&larr; Prev</button>'
    +'<span class="cd-nav-pos">'+(idx+1)+' / '+keys.length+'</span>'
    +'<button class="cd-nav-btn" onclick="certNav(1)" aria-label="Next certification">Next &rarr;</button>';}
  panel.querySelector('.cdm-card').scrollTop=0;
  panel.classList.add('open');
  document.body.style.overflow='hidden';
}

var _certCurId=null,_certProgKey=null;
var _CERT_STATES=[['planned','Planned'],['inprog','In progress'],['done','Earned']];
function _renderCertStatus(){
  var el=document.getElementById('cd-status');
  if(!el)return;
  var cur=getCertProgress()[_certProgKey];
  el.innerHTML=_CERT_STATES.map(function(s){
    return '<button class="cd-st'+(cur===s[0]?' on':'')+'" data-s="'+s[0]+'" aria-pressed="'+(cur===s[0])+'" onclick="setCertStatus(\''+s[0]+'\')">'+s[1]+'</button>';
  }).join('');
}
// Sets (or, on a second click, clears) this cert's progress, same storage and sync as the right-click cycle
function setCertStatus(status){
  var key=_certProgKey;
  if(!key)return;
  var prog=getCertProgress();
  if(prog[key]===status){delete prog[key];status=null;}else{prog[key]=status;}
  saveCertProgress(prog);
  if(typeof syncCertProgressToDB==='function')syncCertProgressToDB(key,status);
  document.querySelectorAll('.cb[data-cert-key="'+key+'"]').forEach(function(b){
    b.classList.remove('cb-planned','cb-inprog','cb-done');
    if(status)b.classList.add('cb-'+status);
  });
  updateCPTSummary();
  _renderCertStatus();
}
function certNav(dir){
  var keys=_certNavKeys(),idx=-1;
  keys.forEach(function(k,i){if(CERTS[k]===CERTS[_certCurId])idx=i;});
  if(idx<0||keys.length<2)return;
  openCert(keys[(idx+dir+keys.length)%keys.length]);
}
document.addEventListener('keydown',function(e){
  var p=document.getElementById('cert-detail-panel');
  if(!p||!p.classList.contains('open')||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  e.preventDefault();
  certNav(e.key==='ArrowRight'?1:-1);
});

function closeCert(){
  var panel=document.getElementById('cert-detail-panel');
  if(!panel||!panel.classList.contains('open'))return;
  panel.classList.remove('open');
  document.body.style.overflow='';
}


// ══════════════════════ DOMAIN DATA ══════════════════════
var D = ISD_DATA.domains;

function showDomain(id){
  var d=D[id];
  if(!d){
    if(typeof showToast==='function') showToast('That domain page is not available yet.');
    showPage('domains');
    return;
  }
  var jobs=d.jobs.map(function(j){return '<div class="jcard"><div class="jct">'+j.t+'</div><div class="jcl" style="color:'+j.c+'">'+j.s+'</div><div class="jcd">'+j.d+'</div></div>';}).join('');
  var skills=d.skills.map(function(s){return '<div class="ddli">'+s+'</div>';}).join('');
  var tools=d.tools.map(function(t){return '<span class="ddtool">'+t+'</span>';}).join('');
  var certs=d.certs.map(function(c){
    if(typeof c==='string') return '<div class="citem"><div class="cin">'+c+'</div></div>';
    var links=(c.links||[]).map(function(l){return '<a class="rl '+l.t+'" href="'+l.l+'" target="_blank" rel="noopener">'+l.tx+'</a>';}).join('');
    return '<div class="citem"><div class="cin">'+c.n+'</div><div class="cii">'+c.i+'</div><div class="cid">'+c.d+'</div><div class="cres"><div class="cresl">Study Resources</div><div class="rlinks">'+links+'</div></div></div>';
  }).join('');
  var steps=(d.steps||[]).map(function(s,i){return '<div class="step"><div class="stepn">'+(i+1)+'</div><div class="stept">'+s+'</div></div>';}).join('');
  var fit=d.fit.map(function(f){return '<span class="pill pfit">'+f+'</span>';}).join('');
  var html='<div class="bbtn" onclick="showPage(\'domains\')">← Back to Domains</div>'
    +'<div class="ddh"><div class="ddhi">'+d.icon+'</div><div class="ddht"><h1>'+d.name+'</h1><div class="ddhtag">'+d.tag+'</div><div class="ddpills"><span class="pill psal">💰 '+d.salary+'</span><span class="pill phot">🔥 '+d.hot+'</span>'+fit+'<span class="pill pno">⚠️ Not ideal if: '+d.no+'</span></div></div></div>'
    +'<div class="dds"><div class="ddst">Overview</div><div class="ddp">'+(d.overview||'')+'</div></div>'
    +(d.ai?'<div class="dds"><div class="ddst">AI in This Role</div><div class="ddp">'+d.ai+'</div></div>':'')
    +'<div class="dds"><div class="ddst">Key Job Titles & Salary Ranges</div><div class="jgrid">'+jobs+'</div></div>'
    +'<div class="dds"><div class="ddst">Core Skills & Knowledge</div><div class="dd2"><div class="ddlist">'+skills+'</div><div><div class="ddst" style="margin-top:0;">Common Tools</div><div class="ddtools">'+tools+'</div></div></div></div>'
    +'<div class="dds"><div class="ddst">Key Certifications & Study Resources</div><div class="clist">'+certs+'</div></div>'
    +'<div class="dds"><div class="ddst">A Day in the Life</div><div class="daybox">'+d.day+'</div></div>'
    +(steps ? '<div class="dds"><div class="ddst">How to Break In — 6 Steps</div><div class="steps">'+steps+'</div></div>' : '');
  document.getElementById('domain-content').innerHTML=html;
  // Use showPage to properly hide all pages (clears inline display styles)
  showPage('domain');
  _applyPageMeta('domain', { u: _domainPath(id), t: d.name + ' \u2014 Security Domain', d: d.name + ': ' + String(d.tag || '').replace(/[.\s]+$/, '') + '. Skills, tools, certifications and how to break in.' });
  // Override nav highlight to show Domains as active
  document.querySelectorAll('.nl').forEach(function(x){x.classList.remove('active');});
  var navDomains=document.getElementById('nav-domains');
  if(navDomains)navDomains.classList.add('active');
  // Push the domain's own path for shareable URLs
  var desired = _domainPath(id);
  if (!_isdRestoring && (window.location.pathname !== desired || window.location.hash)) {
    history.pushState({ page: 'domain', domainId: id }, '', desired);
  }
}

// Nav handled by unified showPage below

function escHtml(t){ return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
// Escapes any value for HTML text or a quoted attribute. AI output and member-supplied text must pass through this before innerHTML.
// Only http(s) links from AI or feed content; anything else (javascript:, data:) becomes '#'.
function _safeUrl(u){ return /^https?:\/\//i.test(String(u||'')) ? String(u) : '#'; }
function _e(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }


// ══════════ CTF GAME ══════════
var ctfChallenges = [
  {
    id:0,
    title:'Recon: Hidden in Plain Sight',
    briefing:[
      'infosecdeck-ctf:~$ <span class="term-cmd">ls -la /challenges/01/</span>',
      '<span class="term-out">total 3 | briefing.txt | index.html | .hidden</span>',
      'infosecdeck-ctf:~$ <span class="term-cmd">cat briefing.txt</span>',
      '<span style="color:#e2e8f0;">CHALLENGE 01 — RECON</span>',
      '<span class="term-out">A threat actor left a flag hidden somewhere accessible to anyone who knows where to look.</span>',
      '<span class="term-out">In real-world recon, analysts inspect page source code, HTTP headers, and robots.txt</span>',
      '<span class="term-out">for information that developers accidentally left exposed.</span>',
      '&nbsp;',
      '<span class="term-hint" onclick="ctfHint1()">💡 Hint: Right-click this page → View Page Source. Search for "FLAG"</span>',
      '&nbsp;',
      '<span class="term-out">Enter the flag in the format: FLAG{...}</span>'
    ],
    flag:'FLAG{R3C0N_M4ST3R}',
    successMsg:'🎯 <strong>Correct!</strong> You found the hidden flag using source code inspection — exactly how real security analysts find exposed credentials, API keys, and debug comments left in production code. In real breaches, developers accidentally commit secrets to public GitHub repos or leave debug endpoints exposed.',
    failMsg:'Not quite. Hint: Right-click this page → "View Page Source" (or press Ctrl+U / Cmd+U), then use Ctrl+F to search for "FLAG". Real analysts do this on every target.',
    solvedXP:100
  },
  {
    id:1,
    title:'Crypto: Decode the Message',
    briefing:[
      'infosecdeck-ctf:~$ <span class="term-cmd">cat intercepted_message.txt</span>',
      '&nbsp;',
      '<span style="color:#fbbf24;">INTERCEPTED TRANSMISSION:</span>',
      '<span style="color:#22d3ee;font-family:var(--fm);font-size:.7rem;letter-spacing:.05em;">RkxBR3tCNDUzX0VOQzBESU5HX0RFVEVDVEVEfQ==</span>',
      '&nbsp;',
      '<span class="term-out">The threat actor encoded their command-and-control password.</span>',
      '<span class="term-out">This encoding scheme is commonly used to obfuscate data — but it\'s NOT encryption.</span>',
      '<span class="term-out">It can be decoded by anyone who recognizes the format.</span>',
      '&nbsp;',
      '<span class="term-hint" onclick="ctfHint2()">💡 Hint: This is Base64. Use atob() in browser console, or search "base64 decoder online"</span>',
      '&nbsp;',
      '<span class="term-out">Decode the message and enter the flag you find inside.</span>'
    ],
    flag:'FLAG{B453_ENC0DING_DETECTED}',
    successMsg:'🔐 <strong>Correct!</strong> You decoded Base64 encoding — a critical skill for incident responders and malware analysts. Base64 is NOT encryption; it\'s encoding. Real attackers use it to obfuscate payloads, commands in PowerShell scripts, and C2 traffic. Tools like CyberChef let you decode dozens of encoding schemes instantly.',
    failMsg:'Not quite. The encoded string is Base64. In your browser\'s developer console (F12 → Console), type: <code style="color:var(--gn);">atob("RkxBR3tCNDUzX0VOQzBESU5HX0RFVEVDVEVEfQ==")</code>',
    solvedXP:150
  },
  {
    id:2,
    title:'OSINT: Find the Threat Actor',
    briefing:[
      'infosecdeck-ctf:~$ <span class="term-cmd">cat case_file.txt</span>',
      '&nbsp;',
      '<span style="color:#f43f5e;">INCIDENT BRIEF — CLASSIFIED</span>',
      '<span class="term-out">A phishing email was sent from: supp0rt@micros0ft-helpdesk.net</span>',
      '<span class="term-out">The attacker signed their message: "- Alex, IT Security Team"</span>',
      '<span class="term-out">The email contained a link to: http://login.micros0ft-helpdesk.net/secure</span>',
      '&nbsp;',
      '<span style="color:#fbbf24;">QUESTION: What MITRE ATT&CK technique did this attacker primarily use?</span>',
      '<span class="term-out">Options: T1566 (Phishing) | T1078 (Valid Accounts) | T1110 (Brute Force) | T1190 (Exploit Public-Facing App)</span>',
      '&nbsp;',
      '<span class="term-hint" onclick="ctfHint3()">💡 Hint: The attacker impersonated Microsoft via a lookalike domain. What technique covers deceptive emails?</span>',
      '&nbsp;',
      '<span class="term-out">Enter the flag in format: FLAG{T[technique number]}</span>'
    ],
    flag:'FLAG{T1566}',
    successMsg:'🕵️ <strong>Correct! T1566 — Phishing.</strong> The attacker used a typosquat domain (micros0ft with a zero) and impersonated IT staff — classic spear phishing. MITRE ATT&CK is the industry-standard framework for categorizing adversary techniques. Every SOC analyst and threat intel professional uses it daily. The \'0\' replacing \'o\' is called a homoglyph substitution.',
    failMsg:'Not quite. Look at the technique: the attacker sent a deceptive email from a fake domain impersonating Microsoft. That\'s phishing. MITRE ATT&CK T1566 = Phishing. Enter: FLAG{T1566}',
    solvedXP:200
  }
];
var ctfSolved = [false,false,false];
var ctfCurrent = 0;

function loadCTF(idx){
  if(idx>0 && !ctfSolved[idx-1]){ return; }
  ctfCurrent = idx;
  var ch = ctfChallenges[idx];
  document.querySelectorAll('.ctf-level').forEach(function(el,i){
    el.classList.toggle('active', i===idx);
  });
  document.getElementById('ctf-briefing').innerHTML = ch.briefing.join('<br>');
  document.getElementById('ctf-answer').value='';
  var res = document.getElementById('ctf-result');
  res.classList.remove('show','win','fail');
  res.innerHTML='';
}

function ctfHint1(){ alert('Right-click this page → "View Page Source" or press Ctrl+U (Windows) / Cmd+U (Mac). Then use Ctrl+F to search for "FLAG". The flag is hidden in an HTML comment.'); }
function ctfHint2(){ alert('Open browser developer tools (F12), go to Console tab, and type:\natob("RkxBR3tCNDUzX0VOQzBESU5HX0RFVEVDVEVEfQ==")\nPress Enter.'); }
function ctfHint3(){ alert('The attacker sent a deceptive email from a fake domain impersonating a trusted company. In MITRE ATT\&CK, this is T1566 (Phishing). Enter: FLAG{T1566}'); }

function checkCTF(){
  var answer = document.getElementById('ctf-answer').value.trim().toUpperCase();
  var ch = ctfChallenges[ctfCurrent];
  var res = document.getElementById('ctf-result');
  res.classList.remove('show','win','fail');
  if(answer === ch.flag.toUpperCase()){
    res.className='ctf-result show win';
    res.innerHTML = ch.successMsg + '<br><br><strong style="color:var(--gn);">+'+ch.solvedXP+' XP</strong> · Challenge complete!';
    ctfSolved[ctfCurrent]=true;
    document.getElementById('ctf-status-'+ctfCurrent).innerHTML='<span style="color:var(--gn);">✓ Solved</span>';
    document.getElementById('ctf-lvl-'+ctfCurrent).classList.add('solved');
    if(ctfCurrent<2){
      document.getElementById('ctf-status-'+(ctfCurrent+1)).innerHTML='Unlocked';
      document.getElementById('ctf-lvl-'+(ctfCurrent+1)).style.opacity='1';
    }
  } else {
    res.className='ctf-result show fail';
    res.innerHTML='❌ Incorrect. '+ch.failMsg;
  }
}

// Unlock first level
document.getElementById('ctf-status-0').innerHTML='Active';
loadCTF(0);

// Hidden flag in comment (for challenge 1)
// FLAG{R3C0N_M4ST3R}

// ══════════ PACKET DETECTIVE ══════════
var pdCases = [
  {
    id:0,
    title:'Operation Night Owl',
    narrative:'A financial services firm detected unauthorized data transfer at 3:17 AM. The SIEM alerted on 4.2GB of outbound traffic to an IP geolocated in Eastern Europe. Investigate the network and identify the breach origin.',
    clues:[
      {icon:'🌍',text:'Network traffic logs show the data left the building to an IP address geolocated in Romania — not a known business partner.'},
      {icon:'⏰',text:'The transfer occurred at 3:17 AM. The only device active on the network at that time was the HP LaserJet on the 3rd floor (192.168.1.45).'},
      {icon:'🔓',text:'The printer firmware hasn\'t been updated in 3 years and runs an unpatched web admin panel accessible on port 9100 — no authentication required.'}
    ],
    devices:[
      {id:'workstation',icon:'💻',label:'Workstation',ip:'192.168.1.12',x:'left'},
      {id:'server',icon:'🖥️',label:'File Server',ip:'192.168.1.5',x:'center'},
      {id:'printer',icon:'🖨️',label:'HP Printer',ip:'192.168.1.45',x:'right'},
      {id:'router',icon:'📡',label:'Router',ip:'192.168.1.1',x:'center'}
    ],
    answer:'printer',
    winMsg:'<strong style="color:var(--gn);">🎯 Correct! The HP LaserJet was the entry point.</strong><br><br>This mirrors real-world IoT attacks. Unpatched printers, cameras, and smart devices are consistently among the easiest entry points for attackers. The printer\'s web admin panel (port 9100, no auth) let the attacker install persistent firmware backdoor firmware. In the 2016 Deutsche Telekom attack, a Mirai variant compromised 900,000 routers via their management ports.<br><br><strong>What a real analyst would do:</strong> Isolate the device immediately, image its flash storage for forensics, audit all other IoT firmware, and implement network segmentation.',
    failMsg:'Incorrect. Review clue #2: the only device active at 3:17 AM was the printer (192.168.1.45). And clue #3 revealed it ran an unpatched, auth-free web admin panel. IoT devices are frequently the weakest link in enterprise security.'
  },
  {
    id:1,
    title:'Operation Shadow Broker',
    narrative:'A healthcare company\'s SOC detected lateral movement after business hours. An attacker appears to have used valid credentials to pivot through the network. Identify the initial point of compromise.',
    clues:[
      {icon:'👤',text:'A domain admin account (DA_backup_svc) logged in from two countries simultaneously — the US and Vietnam — within a 4-minute window. This is physically impossible.'},
      {icon:'🖥️',text:'The file server shows normal access patterns. No unusual ports open, all patches current, monitored by EDR with no alerts.'},
      {icon:'💻',text:'The executive workstation has no EDR agent installed ("it slowed things down"), runs Windows 10 1903 (EOL), and the exec received a LinkedIn connection request from an unknown profile 2 days ago.'}
    ],
    devices:[
      {id:'workstation',icon:'💻',label:'Exec Workstation',ip:'10.0.0.87',x:'left'},
      {id:'server',icon:'🖥️',label:'File Server',ip:'10.0.0.5',x:'center'},
      {id:'printer',icon:'🖨️',label:'Network Printer',ip:'10.0.0.44',x:'right'},
      {id:'router',icon:'📡',label:'Core Switch',ip:'10.0.0.1',x:'center'}
    ],
    answer:'workstation',
    winMsg:'<strong style="color:var(--gn);">🎯 Correct! The executive\'s workstation was the initial access point.</strong><br><br>Classic spear phishing targeting an executive (whaling). The LinkedIn message likely led to a credential harvesting page or delivered a malicious document. No EDR + EOL Windows = no detection. The attacker used the exec\'s cached domain admin credentials to move laterally. The "impossible travel" alert (US + Vietnam in 4 minutes) was the first indicator of compromise (IOC).<br><br><strong>Key lessons:</strong> Every device needs EDR. Executives are high-value targets. Patch management applies to all endpoints, including the CEO\'s laptop.',
    failMsg:'Not quite. Review clue #3: the executive workstation has no EDR, runs an EOL OS, and the exec was targeted via LinkedIn. These are classic conditions for initial access via spear phishing. The impossible travel alert (clue #1) confirms credentials were stolen and used remotely.'
  },
  {
    id:2,
    title:'Operation Red October',
    narrative:'A manufacturing plant running industrial control systems detected anomalous commands being sent to the production floor PLC. A targeted attack on critical infrastructure is underway. Find the breach entry point.',
    clues:[
      {icon:'📧',text:'Three days ago, an employee in the engineering department opened an email attachment titled "Q4_Production_Schedule_FINAL.xlsx" — the email came from a spoofed internal address.'},
      {icon:'🏭',text:'The production server and PLCs operate on an air-gapped OT network — theoretically isolated from corporate IT. However, one workstation has a dual network adapter bridging both networks.'},
      {icon:'🖨️',text:'The printer and router are on the corporate IT network only and cannot send commands to OT systems. Both are fully patched and monitored.'}
    ],
    devices:[
      {id:'workstation',icon:'💻',label:'Engineering WS',ip:'172.16.0.22',x:'left'},
      {id:'server',icon:'🏭',label:'OT/PLC Server',ip:'192.168.100.5',x:'center'},
      {id:'printer',icon:'🖨️',label:'Corporate Printer',ip:'172.16.0.44',x:'right'},
      {id:'router',icon:'📡',label:'IT Router',ip:'172.16.0.1',x:'center'}
    ],
    answer:'workstation',
    winMsg:'<strong style="color:var(--gn);">🎯 Correct! The engineering workstation was the pivot point.</strong><br><br>This mirrors the Stuxnet attack model. The malicious Excel macro (in the attachment) ran on the engineering workstation and used its dual network adapter to bridge the air gap between corporate IT and the OT network. The attacker could then send malicious commands to the PLCs.<br><br><strong>This is exactly how Stuxnet destroyed Iranian centrifuges in 2010</strong> — via infected USB drives reaching air-gapped systems through human hands. Air gaps only work if humans can\'t cross them. The weakest link is always a person with access to both networks.',
    failMsg:'Review clue #2: one workstation has a dual network adapter bridging the IT and OT networks. Combined with clue #1 (the malicious Excel file was opened by engineering staff), the workstation is the only device that could reach both the corporate network (where the infection started) and the OT/PLC network.'
  }
];
var pdActiveCaseIdx = 0;
var pdAnswered = [false,false,false];
var pdSelected = null;

function initPacketDetective(){
  var nav = document.getElementById('pd-cases-nav');
  nav.innerHTML = pdCases.map(function(c,i){
    var cls = 'pd-case-btn'+(i===0?' active':'')+(pdAnswered[i]?' solved':'');
    return '<button class="'+cls+'" id="pd-nav-'+i+'" onclick="loadPDCase('+i+')">Case #'+(i+1)+': '+c.title+'</button>';
  }).join('');
  loadPDCase(0);
}

function loadPDCase(idx){
  pdActiveCaseIdx=idx; pdSelected=null;
  var c = pdCases[idx];
  document.querySelectorAll('.pd-case-btn').forEach(function(b,i){
    b.classList.toggle('active',i===idx);
  });
  var clues = c.clues.map(function(cl){
    return '<div class="pd-clue"><div class="pd-clue-icon">'+cl.icon+'</div><div>'+cl.text+'</div></div>';
  }).join('');
  var devices = c.devices.map(function(d){
    return '<div class="pd-device" id="pd-dev-'+d.id+'" onclick="selectDevice(\''+d.id+'\')">'
      +'<div class="pd-device-icon">'+d.icon+'</div>'
      +'<div class="pd-device-label">'+d.label+'</div>'
      +'<div class="pd-device-ip">'+d.ip+'</div>'
      +'</div>';
  }).join('');
  document.getElementById('pd-case-content').innerHTML = 
    '<div class="pd-case">'
    +'<div class="pd-case-header"><span class="pd-case-badge">🚨 Active Breach</span><div class="pd-case-title">Case #'+(idx+1)+': '+c.title+'</div></div>'
    +'<p style="font-size:.8rem;color:#94a3b8;margin-bottom:16px;line-height:1.7;">'+c.narrative+'</p>'
    +'<div style="font-family:var(--fm);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;color:var(--mt);margin-bottom:10px;">Evidence & Clues</div>'
    +'<div class="pd-clues">'+clues+'</div>'
    +'<div style="font-family:var(--fm);font-size:.56rem;text-transform:uppercase;letter-spacing:.14em;color:var(--mt);margin-bottom:12px;">Network Diagram — Click the Breach Origin</div>'
    +'<div class="pd-network">'+devices+'</div>'
    +'<button class="pd-submit" onclick="submitPD()">Submit Analysis</button>'
    +'<div class="pd-result" id="pd-result"></div>'
    +'</div>';
  if(pdAnswered[idx]){
    document.getElementById('pd-result').className='pd-result show win';
    document.getElementById('pd-result').innerHTML='<strong style="color:var(--gn);">✓ Case already solved!</strong> You correctly identified the breach origin.';
  }
}

function selectDevice(id){
  pdSelected=id;
  document.querySelectorAll('.pd-device').forEach(function(d){ d.classList.remove('selected'); });
  var el=document.getElementById('pd-dev-'+id);
  if(el) el.classList.add('selected');
}

function submitPD(){
  if(!pdSelected){ alert('Click a device on the network diagram to select it as the breach origin.'); return; }
  var c=pdCases[pdActiveCaseIdx];
  var res=document.getElementById('pd-result');
  res.classList.remove('show','win','fail');
  if(pdSelected===c.answer){
    res.className='pd-result show win';
    res.innerHTML=c.winMsg;
    pdAnswered[pdActiveCaseIdx]=true;
    document.getElementById('pd-dev-'+pdSelected).classList.add('correct');
    var navBtn=document.getElementById('pd-nav-'+pdActiveCaseIdx);
    if(navBtn){ navBtn.classList.add('solved'); navBtn.classList.remove('active'); }
  } else {
    res.className='pd-result show fail';
    res.innerHTML='<strong style="color:var(--rd);">❌ Incorrect.</strong> '+c.failMsg;
    document.getElementById('pd-dev-'+pdSelected).classList.add('wrong');
  }
  res.scrollIntoView({behavior:'smooth',block:'nearest'});
}

initPacketDetective();

// ══════════ PHISHING GAME ══════════
var phEmails = [
  {
    id:0,
    from_name:'IT Security Team',
    from_email:'security-noreply@c0mpany-helpdesk.net',
    subject:'URGENT: Your account will be suspended in 24 hours',
    time:'8:47 AM',
    avatar:'🔒',
    avatar_bg:'rgba(244,63,94,.15)',
    preview:'Your account shows suspicious login attempts...',
    body:'Your corporate account has been flagged for suspicious activity. You must verify your credentials within 24 hours or your account will be permanently suspended.\n\nClick here to verify: <span class="link">http://corporate-verify.c0mpany-helpdesk.net/login</span>\n\nFailure to act will result in immediate account suspension.\n\n- IT Security Team',
    suspicious_field:'from_email',
    correct:'delete',
    explanation:'<strong>🚨 Delete / Obvious Phish.</strong> Multiple red flags: (1) The domain is "c0mpany-helpdesk.net" — not your company\'s domain. The letter O is replaced with a zero. (2) Real IT departments never threaten "permanent suspension" via email. (3) The link points to a third-party domain, not your company\'s. (4) Urgency + threat = social engineering tactics. <strong>72% of data breaches begin with phishing emails exactly like this.</strong>',
    type:'delete'
  },
  {
    id:1,
    from_name:'Sarah Chen (CEO)',
    from_email:'sarah.chen@yourcompany.com',
    subject:'Quick favor — need help ASAP',
    time:'9:12 AM',
    avatar:'👔',
    avatar_bg:'rgba(59,130,246,.15)',
    preview:'Hi, are you free right now? I\'m in a meeting...',
    body:'Hi,\n\nI\'m currently in an important board meeting and can\'t talk. I need you to purchase 5x $200 Amazon gift cards ASAP for client appreciation gifts. It\'s urgent — please buy them at any nearby CVS or Walgreens and email me the redemption codes.\n\nI\'ll reimburse you as soon as I\'m out of the meeting. Please keep this between us for now.\n\nThanks,\nSarah',
    suspicious_field:null,
    correct:'phish',
    explanation:'<strong>🔶 Mark as Phish — CEO Gift Card Scam.</strong> This looks legitimate — the email address matches the CEO\'s real address. But this is a classic Business Email Compromise (BEC) scam. Red flags: (1) Requests gift card purchases — no legitimate business need requires this. (2) "Keep this between us" — isolates the target. (3) Urgency while CEO is "unavailable to talk." (4) Real executives use procurement systems for client gifts. <strong>BEC scams cost businesses $2.9 billion in 2023 (FBI IC3).</strong>',
    type:'phish'
  },
  {
    id:2,
    from_name:'Zoom',
    from_email:'no-reply@z00m-meetings.io',
    subject:'You have a Zoom meeting starting in 5 minutes',
    time:'9:58 AM',
    avatar:'📹',
    avatar_bg:'rgba(34,211,238,.1)',
    preview:'Your 10:00 AM standup is starting soon...',
    body:'Your scheduled meeting is starting in 5 minutes.\n\nMeeting: Daily Standup\nHost: Michael Torres\nTime: 10:00 AM EST\n\nJoin Meeting: <span class="link">https://z00m-meetings.io/j/84726381929?pwd=xKj2</span>\n\n— The Zoom Team\n\nUnsubscribe | Privacy Policy | Terms of Service',
    suspicious_field:'from_email',
    correct:'delete',
    explanation:'<strong>🚨 Delete — Typosquat Domain.</strong> Did you catch it? The email is from "z00m-meetings.io" not "zoom.us." Two zeros replace the O\'s in "Zoom." The link also uses the fake domain. This is a typosquatting attack — registering a lookalike domain to harvest credentials. <strong>Only 3% of people spot this on their first read.</strong> Real Zoom notifications come from @zoom.us. When in doubt, navigate directly to zoom.us and check your meetings there.',
    type:'delete'
  },
  {
    id:3,
    from_name:'Marcus Williams',
    from_email:'m.williams@yourcompany.com',
    subject:'Re: Q4 Budget Review — updated spreadsheet attached',
    time:'10:34 AM',
    avatar:'👤',
    avatar_bg:'rgba(148,163,184,.1)',
    preview:'Hey, I updated the numbers you asked for...',
    body:'Hey,\n\nI updated the Q4 numbers you asked about in this morning\'s call. The spreadsheet is attached — I also fixed the formula errors in column F that were throwing off the totals.\n\nLet me know if you need anything else before the 3 PM review.\n\nMarcus',
    suspicious_field:null,
    correct:'reply',
    explanation:'<strong>✅ Safe to Reply.</strong> This email has no red flags. The sender domain matches your company, the context matches a prior conversation (the call), the request is reasonable, and there\'s no urgency or strange ask. The hallmarks of a safe internal email: known sender, matching domain, contextually appropriate request, no suspicious links or attachments demanding credentials. Always verify unexpected attachments, but this one is expected.',
    type:'reply'
  },
  {
    id:4,
    from_name:'Microsoft Security',
    from_email:'security@microsoft.com',
    subject:'Suspicious sign-in blocked from new device',
    time:'11:22 AM',
    avatar:'🪟',
    avatar_bg:'rgba(0,120,212,.15)',
    preview:'We blocked a sign-in attempt from Minsk, Belarus...',
    body:'Microsoft account\n\nWe blocked a suspicious sign-in attempt.\n\nAccount: your.name@company.com\nLocation: Minsk, Belarus\nDevice: Unknown Windows 11 device\nTime: 11:19 AM EST\n\nIf this was you, click here to confirm: <span class="link">https://account.microsoft.com/security</span>\n\nIf this wasn\'t you, your account may be compromised. Secure your account now.\n\n— Microsoft Account Team',
    suspicious_field:null,
    correct:'phish',
    explanation:'<strong>🔶 Mark as Phish — Verify Before Acting.</strong> This one is designed to fool you. The from address looks legitimate (microsoft.com), and the content is plausible. However: (1) You should NEVER click email links to verify security alerts — always navigate directly to account.microsoft.com in a new browser. (2) Real Microsoft security alerts don\'t ask you to click to "confirm" a blocked sign-in. (3) The correct response is to open a new tab and go directly to account.microsoft.com. Mark suspicious, report to IT, and verify directly. <strong>This exact email pattern was used in the 2022 Lapsus$ attacks.</strong>',
    type:'phish'
  },
  {
    id:5,
    from_name:'HR Team',
    from_email:'hr@yourcompany.com',
    subject:'Open Enrollment reminder — deadline Friday',
    time:'2:15 PM',
    avatar:'👥',
    avatar_bg:'rgba(0,224,122,.1)',
    preview:'Reminder: benefits open enrollment closes this Friday...',
    body:'Hi Team,\n\nThis is a reminder that benefits open enrollment closes this Friday at 5:00 PM EST.\n\nIf you\'d like to make changes to your health, dental, or vision coverage, please log in to the benefits portal at hr.yourcompany.com/benefits by Friday.\n\nIf you have questions, reply to this email or stop by HR on the 4th floor.\n\nThanks,\nHR Team',
    suspicious_field:null,
    correct:'reply',
    explanation:'<strong>✅ Safe — Legitimate Internal HR Email.</strong> All signals are clean: known internal sender domain, clear business purpose tied to a known event (open enrollment), link points to your own company\'s HR portal (hr.yourcompany.com), no urgency pressure tactics, offers multiple contact options including in-person. The gold standard of a legitimate internal communication.',
    type:'reply'
  }
];

var phState = {current:0, score:0, answers:[], viewing:null};

function initPhish(){
  phState = {current:0, score:0, answers:[], viewing:null};
  renderPhish();
}

function renderPhish(){
  var answered = phState.answers.length;
  var total = phEmails.length;
  if(answered===total && total>0){
    renderPhishFinal(); return;
  }
  var dots = phEmails.map(function(e,i){
    var cls='ph-prog-dot';
    if(i<answered){ cls+=' '+(phState.answers[i].correct?'correct':'wrong'); }
    else if(i===answered){ cls+=' current'; }
    return '<div class="'+cls+'"></div>';
  }).join('');
  var emails = phEmails.map(function(e,i){
    var isActive = i===(phState.viewing!==null?phState.viewing:answered);
    var isReviewed = i<answered;
    return '<div class="ph-email'+(isActive?' active':'')+(isReviewed?' reviewed':'')+'" onclick="viewEmail('+i+')">'
      +'<div class="ph-email-avatar" style="background:'+e.avatar_bg+';font-size:1rem;">'+e.avatar+'</div>'
      +'<div class="ph-email-meta">'
      +'<div class="ph-email-from">'+escHtml(e.from_name)+'</div>'
      +'<div class="ph-email-subject">'+escHtml(e.subject)+'</div>'
      +'<div class="ph-email-preview">'+escHtml(e.preview)+'</div>'
      +'</div>'
      +'<div class="ph-email-time">'+e.time+'</div>'
      +'</div>';
  }).join('');
  var viewIdx = phState.viewing!==null?phState.viewing:answered;
  var viewEmail = phEmails[viewIdx]||phEmails[0];
  var fromColor = viewEmail.suspicious_field==='from_email'?'suspicious':'';
  var domainParts = viewEmail.from_email.split('@');
  var fromHtml = escHtml(viewEmail.from_name)+' &lt;<span class="'+fromColor+'">'+escHtml(viewEmail.from_email)+'</span>&gt;';
  var isCurrentEmail = viewIdx===answered;
  var bodyHtml = viewEmail.body.replace(/\n/g,'<br>');
  var fbHtml = '';
  if(viewIdx<answered){
    var ans=phState.answers[viewIdx];
    var fbCls = ans.correct?'correct':(viewEmail.correct==='reply'&&ans.action==='phish'?'partial':'wrong');
    fbHtml='<div class="ph-feedback '+fbCls+' show">'+viewEmail.explanation+'</div>';
  }
  document.getElementById('phish-inner').innerHTML=
    '<div class="ph-progress">'+dots+'</div>'
    +'<div class="phish-grid">'
    +'<div class="ph-inbox">'
    +'<div class="ph-inbox-header"><div class="ph-inbox-title">📥 Inbox ('+total+' emails)</div><div class="ph-score-display">'+answered+'/'+total+' reviewed</div></div>'
    +'<div class="ph-email-list">'+emails+'</div>'
    +'</div>'
    +'<div>'
    +'<div class="ph-viewer">'
    +(viewEmail?'<div class="ph-viewer-header"><div class="ph-field"><div class="ph-field-label">From</div><div class="ph-field-val">'+fromHtml+'</div></div><div class="ph-field"><div class="ph-field-label">Subject</div><div class="ph-field-val">'+escHtml(viewEmail.subject)+'</div></div><div class="ph-field"><div class="ph-field-label">Time</div><div class="ph-field-val" style="color:var(--dm);">'+viewEmail.time+'</div></div></div><div class="ph-body">'+bodyHtml+'</div>':'<div class="ph-viewer-placeholder">Select an email</div>')
    +'</div>'
    +fbHtml
    +(isCurrentEmail&&!fbHtml?'<div class="ph-actions"><button class="ph-action ph-action-reply" onclick="answerPhish(\'reply\')">✅ Reply — Safe</button><button class="ph-action ph-action-phish" onclick="answerPhish(\'phish\')">⚠️ Mark as Phish</button><button class="ph-action ph-action-delete" onclick="answerPhish(\'delete\')">🗑️ Delete — Obvious Fake</button></div>':'')
    +'</div>'
    +'</div>';
}

function viewEmail(idx){ phState.viewing=idx; renderPhish(); }

function answerPhish(action){
  var idx=phState.answers.length;
  var email=phEmails[idx];
  var correct=action===email.correct;
  if(!correct && email.correct==='phish' && action==='delete') correct=true; // delete also acceptable for phish
  phState.answers.push({action:action,correct:correct});
  if(correct) phState.score++;
  phState.viewing=idx;
  renderPhish();
}

function renderPhishFinal(){
  var pct=Math.round((phState.score/phEmails.length)*100);
  var grade=pct>=90?'A+ Security Awareness Expert':pct>=75?'B+ Strong Detection Skills':pct>=60?'C Average — Room to Improve':'D — You Got Phished. A lot.';
  var msg=pct>=90?'Outstanding! You spotted every deceptive indicator including the typosquat domain and the BEC gift card scam. You think like a security analyst.':pct>=75?'Good instincts! You caught most threats. Review the ones you missed — the subtle BEC and lookalike domain attacks trip up even experienced users.':pct>=60?'You\'re getting there. The subtler attacks (CEO gift cards, Microsoft lookalike) are specifically designed to bypass your instincts. Practice and pattern recognition are key.':'Attackers would have a field day. But that\'s OK — you now know their playbook. The domain substitution tricks (z00m, micros0ft) are designed to fool everyone on first glance. Keep practicing.';
  document.getElementById('phish-inner').innerHTML=
    '<div class="ph-final">'
    +'<div class="ph-final-score" style="color:'+(pct>=80?'var(--gn)':pct>=60?'var(--am)':'var(--rd)')+'">'+phState.score+'/'+phEmails.length+'</div>'
    +'<div class="ph-final-grade">'+grade+'</div>'
    +'<div class="ph-final-msg">'+msg+'</div>'
    +'<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
    +'<button class="r-retry-btn primary" onclick="initPhish()" style="display:inline-flex;align-items:center;gap:6px;padding:9px 18px;border-radius:8px;font-family:var(--fd);font-size:.78rem;font-weight:700;cursor:pointer;border:none;background:linear-gradient(135deg,var(--bl),var(--pu));color:#fff;">↺ Play Again</button>'
    +'<button class="r-retry-btn" onclick="showDomain(\'soc\')" style="display:inline-flex;align-items:center;gap:6px;padding:9px 18px;border-radius:8px;font-family:var(--fd);font-size:.78rem;font-weight:700;cursor:pointer;border:1px solid var(--bd);background:rgba(255,255,255,.025);color:var(--mt);">🛡️ SOC Career Guide</button>'
    +'<button class="r-retry-btn" onclick="switchGame(\'ctf\')" style="display:inline-flex;align-items:center;gap:6px;padding:9px 18px;border-radius:8px;font-family:var(--fd);font-size:.78rem;font-weight:700;cursor:pointer;border:1px solid var(--bd);background:rgba(255,255,255,.025);color:var(--mt);">🚩 Try CTF Challenge</button>'
    +'</div>'
    +'</div>';
}

function switchGame(g){
  ['ctf','packet','phish','attack','logs','ir'].forEach(function(id){
    var gp=document.getElementById('game-'+id);
    var gt=document.getElementById('gtab-'+id);
    if(gp) gp.classList.toggle('active',id===g);
    if(gt) gt.classList.toggle('active',id===g);
  });
  if(g==='phish' && phState.answers.length===0) initPhish();
  if(g==='attack' && atkState.answers.length===0) initAttackMapper();
  if(g==='logs' && logState.answers.length===0) initLogAnalysis();
  if(g==='ir' && irState.answers.length===0) initIR();
}

initPhish();

// ══════════ MITRE ATT&CK MAPPER ══════════
var attackScenarios=[
  {id:0,scenario:'The attacker registers a domain nearly identical to the victim company\'s domain (paypa1.com vs paypal.com) and sends credential-harvesting emails.',answer:0,options:['T1566.002 – Spear Phishing Link / Initial Access','T1078 – Valid Accounts / Defense Evasion','T1059 – Command Scripting / Execution','T1110 – Brute Force / Credential Access'],explain:'Typosquatting + phishing link = T1566.002, under Initial Access tactic.',xp:100},
  {id:1,scenario:'After gaining a foothold, the attacker runs "net user /domain" and "net group /domain" on the compromised workstation.',answer:1,options:['T1059.001 – PowerShell / Execution','T1069 – Permission Groups Discovery / Discovery','T1021 – Remote Services / Lateral Movement','T1082 – System Information Discovery / Discovery'],explain:'Querying domain users and groups = T1069 Permission Groups Discovery.',xp:100},
  {id:2,scenario:'The malware checks in with its C2 server every 300 seconds using HTTPS to a cloud service that also hosts legitimate traffic.',answer:0,options:['T1071.001 – Web Protocols / Command and Control','T1105 – Ingress Tool Transfer / Command and Control','T1071.004 – DNS / Command and Control','T1568 – Dynamic Resolution / C2'],explain:'HTTPS C2 blended with legitimate cloud traffic = T1071.001 Web Protocols C2, a common defense-evasion technique.',xp:150},
  {id:3,scenario:'The attacker dumps the LSASS process memory to extract plaintext credentials and NTLM hashes from active sessions.',answer:3,options:['T1003.003 – NTDS / Credential Access','T1110.002 – Password Cracking / Credential Access','T1021.002 – SMB/Windows Admin Shares / Lateral Movement','T1003.001 – LSASS Memory / Credential Access'],explain:'Dumping LSASS memory is T1003.001 OS Credential Dumping: LSASS Memory — a classic Mimikatz technique.',xp:150},
  {id:4,scenario:'An attacker adds a scheduled task named "WindowsUpdateCheck" that runs a payload every morning at 8AM.',answer:1,options:['T1055 – Process Injection / Defense Evasion','T1053.005 – Scheduled Task / Persistence','T1547.001 – Registry Run Keys / Persistence','T1078 – Valid Accounts / Persistence'],explain:'Scheduled task = T1053.005 Scheduled Task/Job. A top persistence mechanism because it survives reboots and looks legitimate.',xp:100},
  {id:5,scenario:'The attacker exfiltrates 12GB of data by encoding it in DNS TXT record queries to a domain they control.',answer:0,options:['T1048.003 – Exfiltration Over Unencrypted Protocol','T1020 – Automated Exfiltration / Exfiltration','T1041 – Exfiltration Over C2 Channel','T1071.004 – DNS / C2'],explain:'DNS exfiltration = T1048.003. DNS is rarely inspected deeply, making it a popular covert channel for data theft.',xp:200},
  {id:6,scenario:'Attackers deploy ransomware that encrypts all files and deletes Volume Shadow Copies to prevent recovery.',answer:2,options:['T1486 – Data Encrypted for Impact / Impact','T1490 – Inhibit System Recovery / Impact','Both T1486 + T1490 are correct — this scenario uses two techniques','T1561 – Disk Wipe / Impact'],explain:'Ransomware = T1486 (encryption) + T1490 (shadow copy deletion). Both techniques work together in a single ransomware campaign.',xp:200},
  {id:7,scenario:'A threat actor sends a fake invoice PDF to an employee. When opened, the PDF silently installs a trojan using a known Acrobat vulnerability.',answer:1,options:['T1566.001 – Spear Phishing Attachment','T1203 – Exploitation for Client Execution','T1204.002 – Malicious File / Execution','T1091 – Replication Through Removable Media'],explain:'Exploiting a client-side Acrobat vulnerability = T1203. The phishing was the delivery, but the technique is exploitation of the PDF reader.',xp:150},
];
var atkState={current:0,score:0,answers:[],done:false};

function initAttackMapper(){
  atkState={current:0,score:0,answers:[],done:false};
  renderAttackMapper();
}
function renderAttackMapper(){
  var panel=document.getElementById('game-attack');
  if(!panel) return;
  if(atkState.done){renderAttackFinal();return;}
  var s=attackScenarios[atkState.current];
  var opts=s.options.map(function(o,i){
    return '<button class="atk-option" onclick="answerAttack('+i+')">'+ o +'</button>';
  }).join('');
  panel.querySelector('#atk-inner').innerHTML=
    '<div class="atk-progress">Scenario '+(atkState.current+1)+' of '+attackScenarios.length+'</div>'
    +'<div class="atk-scenario"><div class="atk-scenario-label">🎯 Attack Scenario</div><div class="atk-scenario-text">'+s.scenario+'</div></div>'
    +'<div class="atk-options">'+opts+'</div>'
    +'<div id="atk-feedback" class="atk-feedback" style="display:none"></div>';
}
function answerAttack(idx){
  var s=attackScenarios[atkState.current];
  var correct=idx===s.answer;
  if(correct) atkState.score+=s.xp;
  atkState.answers.push(correct);
  var fb=document.getElementById('atk-feedback');
  if(fb){
    fb.style.display='';
    fb.className='atk-feedback '+(correct?'correct':'wrong');
    fb.innerHTML=(correct?'✅ Correct! ':'❌ Incorrect. ')+'<strong>'+s.options[s.answer]+'</strong><br><span>'+s.explain+'</span>'
      +'<button class="atk-next-btn" onclick="nextAttack()">'+(atkState.current<attackScenarios.length-1?'Next Scenario →':'See Results')+'</button>';
    document.querySelectorAll('.atk-option').forEach(function(b){b.disabled=true;});
  }
}
function nextAttack(){
  atkState.current++;
  if(atkState.current>=attackScenarios.length) atkState.done=true;
  renderAttackMapper();
}
function renderAttackFinal(){
  var correct=atkState.answers.filter(Boolean).length;
  var pct=Math.round(correct/attackScenarios.length*100);
  var grade=pct>=90?'ATT&CK Expert 🔴':pct>=75?'Threat Hunter 🟠':pct>=60?'Analyst 🟡':'Apprentice 🔵';
  document.getElementById('atk-inner').innerHTML=
    '<div class="ph-final">'
    +'<div class="ph-grade">'+grade+'</div>'
    +'<div class="ph-score-big">'+pct+'%</div>'
    +'<div class="ph-score-sub">'+correct+' of '+attackScenarios.length+' correct &middot; '+atkState.score+' XP earned</div>'
    +'<button class="ctf-submit" style="margin-top:16px" onclick="initAttackMapper()">Play Again</button>'
    +'</div>';
}

// ══════════ LOG ANALYSIS CHALLENGE ══════════
var logCases=[
  {id:0,title:'Web Server Auth Logs',log:'[2026-03-09 03:17:01] FAILED login for admin from 45.33.12.91\n[2026-03-09 03:17:02] FAILED login for admin from 45.33.12.91\n[2026-03-09 03:17:03] FAILED login for root from 45.33.12.91\n[2026-03-09 03:17:04] FAILED login for administrator from 45.33.12.91\n[2026-03-09 03:17:05] FAILED login for user from 45.33.12.91\n[2026-03-09 03:17:06] FAILED login for test from 45.33.12.91\n[2026-03-09 03:17:07] FAILED login for admin from 45.33.12.91\n[2026-03-09 03:17:08] SUCCESS login for admin from 45.33.12.91',options:['SQL Injection Attack','Credential Stuffing / Brute Force','Directory Traversal','DNS Tunneling'],answer:1,explain:'Rapid sequential login attempts from a single IP using common usernames = brute force / credential stuffing. The 8-second window (7 failures then success) confirms automated tooling. Detection rule: >5 failed logins from 1 IP in 60 seconds.',difficulty:'Beginner'},
  {id:1,title:'Apache Web Server Access Log',log:'192.168.10.5 - - [09/Mar/2026:14:22:01] "GET /products.php?id=1 HTTP/1.1" 200 4521\n192.168.10.5 - - [09/Mar/2026:14:22:03] "GET /products.php?id=1\' HTTP/1.1" 500 312\n192.168.10.5 - - [09/Mar/2026:14:22:05] "GET /products.php?id=1+AND+1=1-- HTTP/1.1" 200 4521\n192.168.10.5 - - [09/Mar/2026:14:22:07] "GET /products.php?id=1+AND+1=2-- HTTP/1.1" 200 118\n192.168.10.5 - - [09/Mar/2026:14:22:09] "GET /products.php?id=1+UNION+SELECT+null,username,password+FROM+users-- HTTP/1.1" 200 8842',options:['Blind SQL Injection (Boolean-based)','Cross-Site Scripting (XSS)','Path Traversal','Server-Side Request Forgery (SSRF)'],answer:0,explain:'The AND 1=1 vs AND 1=2 test (different response sizes: 4521 vs 118 bytes) is the hallmark of boolean-based blind SQL injection. The attacker probes the DB structure before the UNION SELECT to extract credentials.',difficulty:'Intermediate'},
  {id:2,title:'Windows Security Event Log',log:'Event 4624 - Logon Type 3 (Network): CORP\\svc-backup from 10.0.1.45 [DC01]\nEvent 4624 - Logon Type 3 (Network): CORP\\svc-backup from 10.0.1.45 [FS01]\nEvent 4624 - Logon Type 3 (Network): CORP\\svc-backup from 10.0.1.45 [HR-PC01]\nEvent 4624 - Logon Type 3 (Network): CORP\\svc-backup from 10.0.1.45 [EXEC-PC01]\nEvent 4624 - Logon Type 3 (Network): CORP\\svc-backup from 10.0.1.45 [CFO-PC01]\nEvent 4688 - Process Created: cmd.exe → net use \\\\192.168.1.10\\C$ (PsExec)\nEvent 7045 - New Service Installed: "WindowsUpdateSvc" on EXEC-PC01',options:['Ransomware Staging','Lateral Movement via Pass-the-Hash','DNS Poisoning Attack','Privilege Escalation via Token Impersonation'],answer:1,explain:'Network logons (Type 3) using svc-backup credentials across multiple hosts from a single source, followed by PsExec and a suspicious new service = classic lateral movement via Pass-the-Hash/Pass-the-Ticket.',difficulty:'Intermediate'},
  {id:3,title:'DNS Query Logs (Recursive Resolver)',log:'2026-03-09 02:13:01 client 192.168.1.22: query "aGVsbG8gd29ybGQ.c2data.evil.xyz" TXT\n2026-03-09 02:13:06 client 192.168.1.22: query "dGhpcyBpcyBh.c2data.evil.xyz" TXT\n2026-03-09 02:13:11 client 192.168.1.22: query "c2VjcmV0.c2data.evil.xyz" TXT\n2026-03-09 02:13:16 client 192.168.1.22: query "bWVzc2FnZQ.c2data.evil.xyz" TXT\n2026-03-09 02:13:21 client 192.168.1.22: query "dG8gc3RlYWw.c2data.evil.xyz" TXT',options:['DDoS Amplification Attack','Command & Control via DNS Tunneling','Zone Transfer Attempt (AXFR)','Subdomain Enumeration'],answer:1,explain:'Base64-encoded subdomains queried at regular 5-second intervals = DNS tunneling for C2 communication. The data is encoded in subdomain labels to bypass firewalls that allow DNS. Detection: high-entropy subdomain names + regular timing intervals.',difficulty:'Advanced'},
  {id:4,title:'Firewall / Proxy Logs',log:'2026-03-09 08:14:22 ALLOW TCP 10.0.0.55:49234 → 203.0.113.45:443 HTTPS 512B\n2026-03-09 08:24:22 ALLOW TCP 10.0.0.55:49235 → 203.0.113.45:443 HTTPS 512B\n2026-03-09 08:34:22 ALLOW TCP 10.0.0.55:49236 → 203.0.113.45:443 HTTPS 512B\n2026-03-09 08:44:22 ALLOW TCP 10.0.0.55:49237 → 203.0.113.45:443 HTTPS 512B\n2026-03-09 08:54:22 ALLOW TCP 10.0.0.55:49238 → 203.0.113.45:443 HTTPS 512B\n[Pattern continues: exactly every 600 seconds, 512 bytes each, same destination IP]',options:['Data Exfiltration via HTTPS','C2 Beaconing (Scheduled Check-in)','Port Scanning / Reconnaissance','Credential Harvesting'],answer:1,explain:'Perfectly timed connections every 600 seconds (10 minutes) with identical payload sizes = C2 beacon. Malware "checks in" with its command-and-control server on a schedule. Look for: regular timing, consistent bytes, rare/unknown external IP.',difficulty:'Advanced'},
];
var logState={current:0,score:0,answers:[],done:false};

function initLogAnalysis(){
  logState={current:0,score:0,answers:[],done:false};
  renderLogAnalysis();
}
function renderLogAnalysis(){
  var panel=document.getElementById('game-logs');
  if(!panel) return;
  if(logState.done){renderLogFinal();return;}
  var c=logCases[logState.current];
  var diffCls='log-diff-'+c.difficulty.toLowerCase();
  var opts=c.options.map(function(o,i){
    return '<button class="atk-option" onclick="answerLog('+i+')">'+ o +'</button>';
  }).join('');
  panel.querySelector('#log-inner').innerHTML=
    '<div class="atk-progress">Case '+(logState.current+1)+' of '+logCases.length+'</div>'
    +'<div class="log-case-title">'+c.title+'<span class="log-difficulty '+diffCls+'">'+c.difficulty+'</span></div>'
    +'<div class="log-terminal">'+c.log+'</div>'
    +'<div class="atk-options">'+opts+'</div>'
    +'<div id="log-feedback" class="atk-feedback" style="display:none"></div>';
}
function answerLog(idx){
  var c=logCases[logState.current];
  var correct=idx===c.answer;
  if(correct) logState.score+=100;
  logState.answers.push(correct);
  var fb=document.getElementById('log-feedback');
  if(fb){
    fb.style.display='';
    fb.className='atk-feedback '+(correct?'correct':'wrong');
    fb.innerHTML=(correct?'✅ Correct! ':'❌ Incorrect. ')+'<strong>'+c.options[c.answer]+'</strong><br><span>'+c.explain+'</span>'
      +'<button class="atk-next-btn" onclick="nextLog()">'+(logState.current<logCases.length-1?'Next Case →':'See Results')+'</button>';
    document.querySelectorAll('#log-inner .atk-option').forEach(function(b){b.disabled=true;});
  }
}
function nextLog(){
  logState.current++;
  if(logState.current>=logCases.length) logState.done=true;
  renderLogAnalysis();
}
function renderLogFinal(){
  var correct=logState.answers.filter(Boolean).length;
  var pct=Math.round(correct/logCases.length*100);
  var grade=pct>=90?'SOC Lead 🔴':pct>=75?'Senior Analyst 🟠':pct>=60?'Analyst 🟡':'Trainee 🔵';
  document.getElementById('log-inner').innerHTML=
    '<div class="ph-final">'
    +'<div class="ph-grade">'+grade+'</div>'
    +'<div class="ph-score-big">'+pct+'%</div>'
    +'<div class="ph-score-sub">'+correct+' of '+logCases.length+' cases correct &middot; '+logState.score+' XP earned</div>'
    +'<button class="ctf-submit" style="margin-top:16px" onclick="initLogAnalysis()">Play Again</button>'
    +'</div>';
}

// ══════════ INCIDENT RESPONSE SIMULATOR ══════════
var irScenarios=[
  {id:0,title:'🔴 Active Ransomware',sub:'A user calls the helpdesk — files are encrypted and a ransom note appeared on their screen. You\'re the incident commander.',
    stages:[
      {prompt:'Your immediate first step?',options:['Disconnect the workstation from the network immediately','Run antivirus scan on the affected machine','Email all employees about the incident','Pay the ransom to restore files quickly'],answer:0,phase:'Contain',explain:'Isolation is the #1 priority. Every second the endpoint stays connected, ransomware can spread laterally to file shares and other endpoints via SMB. Disconnect first — investigate second.'},
      {prompt:'The endpoint is isolated. Now what?',options:['Reimage the machine immediately','Identify the patient zero and timeline using EDR forensics','Restore from backup and close the ticket','Negotiate with the ransomware operator'],answer:1,phase:'Identify',explain:'Before you eradicate anything, you need the full picture: when did infection start? What credentials were used? Which other systems beaconed to the same C2? EDR telemetry answers these questions.'},
      {prompt:'Forensics shows the attacker accessed the environment for 14 days. What\'s the correct recovery order?',options:['Restore backups → reset all AD passwords → patch the entry point → monitor','Reset AD passwords → eradicate malware from all systems → restore clean backups → monitor for 30 days','Reimage all systems immediately → restore backups → done','Pay ransom → get decryptor → restore → done'],answer:1,phase:'Recover',explain:'You must eradicate the attacker\'s presence BEFORE restoring — otherwise you\'re restoring into a compromised environment. And AD password resets come first to cut off credential-based re-entry.'},
    ]},
  {id:1,title:'🟠 Business Email Compromise',sub:'Finance receives a wire transfer request from the "CEO" for $187,000. They\'ve already processed half of it. A second transfer is pending.',
    stages:[
      {prompt:'The transfer is already partially sent. First action?',options:['Call the bank immediately to attempt a SWIFT recall','Email the "CEO" to ask if the request is legitimate','Quietly investigate without alerting anyone','Reverse the transfer internally in your finance system'],answer:0,phase:'Contain',explain:'Speed is everything — banks have a narrow window to recall wires (often <24 hours). Call your bank and the receiving bank immediately. In real BEC cases, money recovery rates drop to near zero after 24 hours.'},
      {prompt:'Bank recall is in progress. The attacker may still have email access. Next step?',options:['Reset the impersonated CEO account and review all email forwarding rules','Monitor the account and wait to see if more transfers are requested','Disable the entire email domain to be safe','Inform employees via email that BEC occurred'],answer:0,phase:'Eradicate',explain:'Check for hidden mail forwarding rules (attackers use these to stay in the loop after password resets), inbox rules, and OAuth app grants. These are often left behind as persistence mechanisms.'},
      {prompt:'After securing the account, how do you prevent this from happening again?',options:['Require out-of-band verbal confirmation for all wire transfers above a threshold','Trust email verification alone since BEC is rare','Require only that the CFO approves all transfers','Add a CAPTCHA to the email system'],answer:0,phase:'Lessons Learned',explain:'Out-of-band verification (phone call to a known number, NOT the one in the email) is the #1 BEC control. Dual approval for large transfers adds a second layer. This is the FBI and CISA\'s top recommendation.'},
    ]},
  {id:2,title:'🟡 Suspicious Insider Activity',sub:'A UEBA alert fires: a data analyst is downloading 3x their normal volume of files from the data warehouse at 11 PM — files outside their normal scope.',
    stages:[
      {prompt:'Alert fires at 11 PM. What do you do first?',options:['Immediately terminate the employee\'s account','Quietly monitor and log all activity without alerting the employee','Call the employee and ask them about the download','Escalate to HR and Legal before taking any technical action'],answer:3,phase:'Identify',explain:'Insider threat investigations have serious legal implications. Before taking action, loop in HR, Legal, and ideally a People leader. Acting unilaterally can create wrongful termination exposure if you\'re wrong.'},
      {prompt:'Legal and HR are looped in. They ask you for preservation evidence. What do you preserve?',options:['Just the files that were downloaded','All logs: UEBA alerts, DLP events, auth logs, email headers, endpoint activity, and a forensic copy of relevant systems','Only the UEBA alert — that\'s sufficient','Nothing yet — wait for HR to decide if this is worth investigating'],answer:1,phase:'Identify',explain:'Chain of custody matters. Preserve EVERYTHING before any action touches the systems. Courts have strict requirements for digital evidence — if you miss logs now, you may not be able to act on the findings later.'},
      {prompt:'Evidence preserved. Analyst confirms it\'s unauthorized. What\'s the remediation order?',options:['Disable account → revoke all API tokens and OAuth grants → DLP scan to confirm what was exfiltrated → determine if data left the company perimeter','Fire the employee first, then revoke access','Just disable their account and call it done','Publish a company-wide announcement about the incident'],answer:0,phase:'Eradicate',explain:'Access revocation must be comprehensive — AD account, VPN, cloud console, API keys, and any OAuth grants to third-party apps. Then confirm if data actually left the perimeter (DLP, proxy, email gateway). That determines whether you have a reportable breach.'},
    ]},
];
var irState={scenario:0,stage:0,score:0,answers:[],done:false};

function initIR(){
  irState={scenario:0,stage:0,score:0,answers:[],done:false};
  renderIR();
}
function renderIR(){
  var panel=document.getElementById('game-ir');
  if(!panel) return;
  if(irState.done){renderIRFinal();return;}
  var sc=irScenarios[irState.scenario];
  var st=sc.stages[irState.stage];
  var totalStages=irScenarios.reduce(function(a,s){return a+s.stages.length;},0);
  var doneCount=irScenarios.slice(0,irState.scenario).reduce(function(a,s){return a+s.stages.length;},0)+irState.stage;
  var dots=Array.from({length:totalStages},function(_,i){
    var cls=i<doneCount?'ir-dot done-correct':i===doneCount?'ir-dot current':'ir-dot';
    return '<div class="'+cls+'"></div>';
  }).join('');
  var opts=st.options.map(function(o,i){
    return '<button class="atk-option" onclick="answerIR('+i+')">'+ o +'</button>';
  }).join('');
  panel.querySelector('#ir-inner').innerHTML=
    '<div class="ir-progress">'+dots+'</div>'
    +'<div class="ir-scenario-header"><div class="ir-scenario-title">'+sc.title+'</div><div class="ir-scenario-sub">'+sc.sub+'</div></div>'
    +'<div class="ir-stage-label">Stage '+(irState.stage+1)+' of '+sc.stages.length+' &middot; Decision</div>'
    +'<div class="atk-scenario"><div class="atk-scenario-text" style="font-weight:600">'+st.prompt+'</div></div>'
    +'<div class="atk-options">'+opts+'</div>'
    +'<div id="ir-feedback" class="atk-feedback" style="display:none"></div>';
}
function answerIR(idx){
  var sc=irScenarios[irState.scenario];
  var st=sc.stages[irState.stage];
  var correct=idx===st.answer;
  if(correct) irState.score+=100;
  irState.answers.push(correct);
  var fb=document.getElementById('ir-feedback');
  if(fb){
    fb.style.display='';
    fb.className='atk-feedback '+(correct?'correct':'wrong');
    var isLast=irState.stage===sc.stages.length-1&&irState.scenario===irScenarios.length-1;
    fb.innerHTML=(correct?'✅ Correct! ':'❌ Incorrect. ')+'<span class="ir-phase-pill">'+st.phase+'</span><br><span>'+st.explain+'</span>'
      +'<button class="atk-next-btn" onclick="nextIRStage()">'+(isLast?'See Final Score':'Next Decision →')+'</button>';
    document.querySelectorAll('#ir-inner .atk-option').forEach(function(b){b.disabled=true;});
  }
}
function nextIRStage(){
  var sc=irScenarios[irState.scenario];
  irState.stage++;
  if(irState.stage>=sc.stages.length){
    irState.scenario++;
    irState.stage=0;
    if(irState.scenario>=irScenarios.length) irState.done=true;
  }
  renderIR();
}
function renderIRFinal(){
  var total=irScenarios.reduce(function(a,s){return a+s.stages.length;},0);
  var correct=irState.answers.filter(Boolean).length;
  var pct=Math.round(correct/total*100);
  var grade=pct>=90?'Incident Commander 🔴':pct>=75?'Senior IR Lead 🟠':pct>=60?'IR Analyst 🟡':'IR Trainee 🔵';
  document.getElementById('ir-inner').innerHTML=
    '<div class="ph-final">'
    +'<div class="ph-grade">'+grade+'</div>'
    +'<div class="ph-score-big">'+pct+'%</div>'
    +'<div class="ph-score-sub">'+correct+' of '+total+' decisions correct &middot; '+irState.score+' XP earned</div>'
    +'<button class="ctf-submit" style="margin-top:16px" onclick="initIR()">Play Again</button>'
    +'</div>';
}

// ══════════ RESUME ROASTER JS ══════════
var rFile=null, rBase64=null, rMime=null;
var rStepTimers=[];

var rDz=document.getElementById('r-dropzone');
var rFi=document.getElementById('r-file-input');
if(rDz){
  rDz.addEventListener('dragover',function(e){e.preventDefault();rDz.classList.add('drag-over');});
  rDz.addEventListener('dragleave',function(){rDz.classList.remove('drag-over');});
  rDz.addEventListener('drop',function(e){e.preventDefault();rDz.classList.remove('drag-over');var f=e.dataTransfer.files[0];if(f)rHandleFile(f);});
}
if(rFi) rFi.addEventListener('change',function(){if(rFi.files[0])rHandleFile(rFi.files[0]);});

function rHandleFile(f){
  var ext=f.name.split('.').pop().toLowerCase();
  if(!['pdf','docx'].includes(ext)){rShowErr('Unsupported file','Please upload a PDF or DOCX file.');return;}
  if(f.size>10*1024*1024){rShowErr('File too large','Max 10MB.');return;}
  rFile=f;
  var mime=f.type||(ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  rMime=mime;
  var reader=new FileReader();
  reader.onload=function(e){
    rBase64=e.target.result.split(',')[1];
    if(rDz) rDz.style.display='none';
    var fp=document.getElementById('r-file-preview');
    if(fp){
      fp.classList.add('show');
      document.getElementById('r-fp-name').textContent=f.name;
      var kb=Math.round(f.size/1024);
      document.getElementById('r-fp-size').textContent=(kb>1024?Math.round(kb/1024)+'MB':kb+'KB')+' · Ready';
      document.getElementById('r-fp-icon').textContent=ext==='pdf'?'📄':'📝';
    }
  };
  reader.readAsDataURL(f);
}

function rClearFile(){
  rFile=null;rBase64=null;rMime=null;
  if(rFi) rFi.value='';
  if(rDz) rDz.style.display='block';
  var fp=document.getElementById('r-file-preview');
  if(fp) fp.classList.remove('show');
}

function rShowErr(title,msg){
  var eb=document.getElementById('r-err');
  if(!eb)return;
  document.getElementById('r-err-title').textContent=title;
  document.getElementById('r-err-msg').textContent=msg;
  eb.classList.add('show');
  setTimeout(function(){eb.classList.remove('show');},5000);
}

async function rSubmit(){
  if (!window._supabaseSession) { if (typeof _showSignInModal === 'function') _showSignInModal(); return; }
  document.getElementById('r-err').classList.remove('show');
  if(!rBase64){rShowErr('No file','Please upload your resume first.');return;}
  var domain=document.getElementById('r-domain').value;
  var tier=document.getElementById('r-tier').value;
  if(!domain){rShowErr('Select domain','Please select a target domain.');return;}
  if(!tier){rShowErr('Select tier','Please select a target tier.');return;}
  var jobTitle=document.getElementById('r-jobtitle').value.trim();
  var intensity=document.querySelector('input[name="rintensity"]:checked').value;
  document.getElementById('r-submit-btn').disabled=true;
  document.getElementById('r-loading').classList.add('show');
  rAnimSteps();
  var intensityInstr={
    'balanced':'Be balanced, honest, and constructive. Note strengths alongside weaknesses.',
    'brutal':'Be brutally direct. No sugarcoating. Call out every weakness clearly.',
    'gentle':'Lead with strengths. Frame weaknesses as growth opportunities. Be encouraging.'
  }[intensity];
  var systemPrompt='You are InfoSecDeck Resume Roaster — a senior cybersecurity hiring manager with 20+ years experience. '+intensityInstr+'\n\nRespond with ONLY valid JSON, no markdown, no preamble:\n{\n  "score": <0-100>,\n  "grade": "<A+/A/A-/B+/B/B-/C+/C/C-/D+/D/F>",\n  "grade_label": "<one-line verdict>",\n  "verdict": "<1-sentence punch>",\n  "summary": "<2-3 sentence assessment>",\n  "dimensions": [\n    {"name":"Relevant Experience","score":<0-100>,"note":"<1-2 sentences>"},\n    {"name":"Technical Skills Match","score":<0-100>,"note":"<1-2 sentences>"},\n    {"name":"Certifications","score":<0-100>,"note":"<1-2 sentences>"},\n    {"name":"Impact & Quantification","score":<0-100>,"note":"<1-2 sentences>"},\n    {"name":"Keywords & ATS","score":<0-100>,"note":"<1-2 sentences>"},\n    {"name":"Formatting & Clarity","score":<0-100>,"note":"<1-2 sentences>"}\n  ],\n  "feedback": [\n    {"type":"<critical|warning|tip|strength>","title":"<short title>","body":"<2-4 sentences specific to resume>","quote":"<excerpt or empty string>"}\n  ],\n  "actions": [\n    {"text":"<start with a verb>","priority":"<high|med|low>"}\n  ]\n}\nRules: 5-8 feedback items, 5-8 actions. Be SPECIFIC. Most resumes score 40-75. 80+ is genuinely strong.';
  var userMsg='Analyze this resume for:\nTarget Domain: '+domain+'\nTarget Tier: '+tier+(jobTitle?'\nJob Title: '+jobTitle:'')+'\n\nReturn complete JSON analysis.';
  var sessionRes=await _sb.auth.getSession();
  var token=(sessionRes.data&&sessionRes.data.session)?sessionRes.data.session.access_token:SUPA_KEY;
  try{
    var resp=await fetch(EDGE_BASE+'/resume-roaster',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({resumeBase64:rBase64,mimeType:rMime,domain:domain,tier:tier,jobTitle:jobTitle,intensity:intensity})});
    if(!resp.ok){var eb=await resp.json();if(resp.status===429){rClearSteps();document.getElementById('r-loading').classList.remove('show');document.getElementById('r-submit-btn').disabled=false;_showRateLimitMsg(eb,'Resume Roaster');return;}throw new Error(eb.error||'API error '+resp.status);}
    var result=await resp.json();
    _updateUsageMeter('roaster', result._usageInfo);
    rClearSteps();
    document.getElementById('r-loading').classList.remove('show');
    rRenderResults(result,domain,tier);
    if (typeof window._onRoastComplete === 'function') window._onRoastComplete();
  }catch(err){
    rClearSteps();
    document.getElementById('r-loading').classList.remove('show');
    document.getElementById('r-submit-btn').disabled=false;
    rShowErr('Analysis failed',err.message||'Please try again.');
  }
}

function rAnimSteps(){
  var ids=['rs1','rs2','rs3','rs4'];
  var delays=[0,3500,7000,11000];
  ids.forEach(function(id,i){
    rStepTimers.push(setTimeout(function(){
      ids.forEach(function(s){var e=document.getElementById(s);if(e){e.classList.remove('active');}});
      if(i>0){var prev=document.getElementById(ids[i-1]);if(prev)prev.classList.add('done');}
      var cur=document.getElementById(id);if(cur)cur.classList.add('active');
    },delays[i]));
  });
}
function rClearSteps(){rStepTimers.forEach(clearTimeout);rStepTimers=[];}

function rRenderResults(r,domain,tier){
  var isPro=_isPro()||_hasOtpAccess('roaster');
  document.getElementById('r-results').classList.add('show');
  document.getElementById('r-results').scrollIntoView({behavior:'smooth',block:'start'});
  var score=Math.max(0,Math.min(100,r.score||0));
  var circ=345;
  var offset=circ-(score/100)*circ;
  var col=score>=80?'var(--gn)':score>=65?'var(--lb)':score>=50?'var(--am)':score>=35?'var(--or)':'var(--rd)';
  var fg=document.getElementById('r-ring-fg');
  if(fg){fg.style.stroke=col;fg.style.strokeDasharray=circ;fg.style.strokeDashoffset=circ;setTimeout(function(){fg.style.strokeDashoffset=offset;},100);}
  var pctEl=document.getElementById('r-pct');if(pctEl){pctEl.textContent=score+'%';pctEl.style.color=col;}
  var grEl=document.getElementById('r-grade');if(grEl){grEl.textContent=r.grade||'?';grEl.style.color=col;}
  var vEl=document.getElementById('r-verdict');if(vEl)vEl.textContent=r.verdict||'';
  var sEl=document.getElementById('r-summary');if(sEl)sEl.textContent=r.summary||'';
  var metaEl=document.getElementById('r-meta-pills');
  if(metaEl)metaEl.innerHTML=['🎯 '+domain.split('(')[0].trim(),'📊 '+(tier.split('—')[1]||tier).split('(')[0].trim()].map(function(t){return '<span class="r-meta-pill">'+_e(t)+'</span>';}).join('');
  // Remove any previous lock block
  var prevLock=document.getElementById('r-pro-locked-block');
  if(prevLock) prevLock.remove();
  var dimsWrap=document.querySelector('.r-dims');
  var fbWrap=document.querySelector('.r-fb-card');
  var actWrap=document.querySelector('.r-actions-card');
  if(isPro) localStorage.removeItem('isd_pending_roaster');
  // Always show and render Pro sections — blur for free users
  if(dimsWrap){dimsWrap.style.display='';dimsWrap.classList.toggle('r-pro-blurred',!isPro);}
  if(fbWrap){fbWrap.style.display='';fbWrap.classList.toggle('r-pro-blurred',!isPro);}
  if(actWrap){actWrap.style.display='';actWrap.classList.toggle('r-pro-blurred',!isPro);}
  var dc=function(s){return s>=80?'var(--gn)':s>=65?'var(--lb)':s>=50?'var(--am)':s>=35?'var(--or)':'var(--rd)';};
  var dg=document.getElementById('r-dims-grid');
  if(dg)dg.innerHTML=(r.dimensions||[]).map(function(d){var s=Number(d.score)||0;var c=dc(s);return '<div class="r-dim"><div class="r-dim-hdr"><div class="r-dim-name">'+_e(d.name)+'</div><div class="r-dim-score" style="color:'+c+'">'+s+'/100</div></div><div class="r-dim-bar"><div class="r-dim-fill" data-t="'+s+'%" style="width:0;background:'+c+';"></div></div><div class="r-dim-note">'+_e(d.note)+'</div></div>';}).join('');
  setTimeout(function(){document.querySelectorAll('.r-dim-fill').forEach(function(el){el.style.width=el.getAttribute('data-t');});},200);
  var tm={'critical':'⚠️ Critical','warning':'🔶 Warning','tip':'💡 Tip','strength':'✅ Strength'};
  var fl=document.getElementById('r-fb-list');
  if(fl)fl.innerHTML=(r.feedback||[]).map(function(f){var t=tm[f.type]?f.type:'tip';var q=f.quote?'<div class="r-fb-quote">"'+_e(f.quote)+'"</div>':'';return '<div class="r-fb-item '+t+'"><div class="r-fb-hdr"><span class="r-fb-badge">'+tm[t]+'</span><div class="r-fb-title">'+_e(f.title)+'</div></div><div class="r-fb-body">'+_e(f.body)+'</div>'+q+'</div>';}).join('');
  var pl={'high':'🔴 High','med':'🟡 Med','low':'🔵 Low'};
  var al=document.getElementById('r-action-list');
  if(al)al.innerHTML=(r.actions||[]).map(function(a,i){var p=pl[a.priority]?a.priority:'med';return '<div class="r-action"><div class="r-action-n">'+(i+1)+'</div><div class="r-action-txt">'+_e(a.text)+'</div><div class="r-action-pri '+p+'">'+pl[p]+'</div></div>';}).join('');
  if(!isPro){
    localStorage.setItem('isd_pending_roaster', JSON.stringify({r:r,domain:domain,tier:tier}));
    var lockDiv=document.createElement('div');
    lockDiv.id='r-pro-locked-block';
    lockDiv.className='r-pro-locked';
    lockDiv.innerHTML='<div class="rpl-icon">🔒</div>'
      +'<div class="rpl-heading">Unlock Your Full Roast</div>'
      +'<div class="rpl-desc">Pro includes your <strong>6-dimension score breakdown</strong>, '+(r.feedback||[]).length+' detailed feedback items, and '+(r.actions||[]).length+' priority action steps.</div>'
      +'<div class="rpl-cta-row"><button class="rpl-btn" onclick="showPage(\'pricing\')">Upgrade to Pro &rarr;</button>'
      +'<span class="upsell-divider">or</span>'
      +'<button class="rpl-otp" onclick="startOtpCheckout(\'roaster\')">One-time roast &mdash; $7.99</button></div>';
    if(dimsWrap) dimsWrap.parentNode.insertBefore(lockDiv,dimsWrap);
  }
}

function rReset(){
  rClearFile();
  document.getElementById('r-results').classList.remove('show');
  document.getElementById('r-submit-btn').disabled=false;
  document.getElementById('r-loading').classList.remove('show');
  ['rs1','rs2','rs3','rs4'].forEach(function(id){var e=document.getElementById(id);if(e){e.classList.remove('active','done');}});
  window.scrollTo({top:0,behavior:'smooth'});
}

// ══════════ BLOG JS ══════════
var _dbPosts = [];
var _TAG_COLORS = {
  'Site Update':'var(--bl)','Certifications':'var(--gn)','Career Paths':'var(--lb)',
  'Resume & Job Search':'var(--or)','Career Advice':'var(--pu)','News':'var(--rd)','Article':'var(--mt)'
};

var POSTS = {
  'welcome': {
    title: 'Welcome to InfoSecDeck — What We\'re Building and Why',
    date: 'February 2026', tag: 'Site Update',
    body: '<p>InfoSecDeck started as a simple question: why is there no single place online that maps out an entire cybersecurity career — from first job to CISO — with real salary data, honest certification advice, and interactive tools?</p><p>Most cybersecurity career resources fall into one of two traps: they\'re either too broad or too narrow. Neither actually helps you understand the landscape, choose a specialization, or navigate the career ladder.</p><p>InfoSecDeck is built to be the resource we wish existed when we were starting out. Salary ranges are estimates compiled from public sources such as BLS, Glassdoor, Motion Recruitment, and Levels.fyi. Certification placements in the grid are our best judgment of how employers use them, and facts like exam codes and prices come from the issuer\'s own page.</p><p>We\'re building this in public, adding features based on community feedback. The Resume Roaster, Security Challenges, and Career Quiz are all live. The Blog is our way of sharing ongoing insights, updates, and the reasoning behind our decisions.</p><p>If you have feedback or suggestions — the <a href="#" onclick="showPage(\'reviews\');closePost();" style="color:var(--bl);">Reviews page</a> is always open.</p>'
  }
};

var _SITE_TITLE    = 'InfoSecDeck \u2014 Cybersecurity Career Guide';
var _SITE_DESC     = 'Map your cybersecurity career path. Explore 9 security domains, 150+ certifications, interview prep, and AI-powered resume feedback \u2014 completely free.';
var _SITE_OG_TITLE = 'InfoSecDeck \u2014 Free Cybersecurity Career Guide & Tools';
var _SITE_URL      = 'https://infosecdeck.com/';

function _postExcerpt(html) {
  var div = document.createElement('div');
  div.innerHTML = html;
  var text = (div.textContent || div.innerText || '').replace(/\s+/g,' ').trim();
  return text.length > 155 ? text.slice(0,155).replace(/\s+\S*$/,'') + '\u2026' : text;
}

function _setPostMeta(slug, post) {
  var excerpt = _postExcerpt(post.body || '');
  var postUrl = 'https://infosecdeck.com/?post=' + encodeURIComponent(slug);
  document.title = (post.title||'') + ' \u2014 InfoSecDeck';
  var d = document.querySelector('meta[name="description"]');   if(d) d.setAttribute('content', excerpt);
  var ot = document.querySelector('meta[property="og:title"]'); if(ot) ot.setAttribute('content', (post.title||'') + ' \u2014 InfoSecDeck');
  var od = document.querySelector('meta[property="og:description"]'); if(od) od.setAttribute('content', excerpt);
  var ou = document.querySelector('meta[property="og:url"]');   if(ou) ou.setAttribute('content', postUrl);
  var cn = document.querySelector('link[rel="canonical"]');     if(cn) cn.setAttribute('href', postUrl);
}

function _resetSiteMeta() {
  if (typeof _applyPageMeta === 'function' && _isdPage && _isdPage !== 'home') { _applyPageMeta(_isdPage); return; }
  document.title = _SITE_TITLE;
  var d = document.querySelector('meta[name="description"]');   if(d) d.setAttribute('content', _SITE_DESC);
  var ot = document.querySelector('meta[property="og:title"]'); if(ot) ot.setAttribute('content', _SITE_OG_TITLE);
  var od = document.querySelector('meta[property="og:description"]'); if(od) od.setAttribute('content', _SITE_DESC);
  var ou = document.querySelector('meta[property="og:url"]');   if(ou) ou.setAttribute('content', _SITE_URL);
  var cn = document.querySelector('link[rel="canonical"]');     if(cn) cn.setAttribute('href', _SITE_URL);
}

function openPost(id, _skipHistory){
  var post = _dbPosts.find(function(p){return p.slug===id;}) || POSTS[id];
  if(!post) return;
  var modal = document.getElementById('blog-modal');
  var content = document.getElementById('blog-post-content');
  if(!modal || !content) return;
  var dateLabel = post.date_label || post.date || '';
  var tag = post.tag || '';
  content.innerHTML = '<div style="font-family:var(--fm);font-size:.54rem;text-transform:uppercase;letter-spacing:.16em;color:var(--bl);margin-bottom:10px;">'+tag+' · '+dateLabel+'</div>'
    + '<h2 style="font-size:1.5rem;font-weight:800;letter-spacing:-.03em;line-height:1.2;margin-bottom:20px;">'+(post.title||'')+'</h2>'
    + '<div style="font-size:.85rem;color:#94a3b8;line-height:1.85;">'+(post.body||'')+'</div>';
  if (!_skipHistory) history.pushState({post:id}, post.title||'', '?post='+encodeURIComponent(id));
  _setPostMeta(id, post);
  modal.style.display = 'block';
  document.body.style.overflow = 'hidden';
}

function _closePostInternal(){
  var modal = document.getElementById('blog-modal');
  if(modal) modal.style.display = 'none';
  document.body.style.overflow = '';
  _resetSiteMeta();
}

function closePost(){
  _closePostInternal();
  if(window.location.search.indexOf('post=') !== -1) history.pushState({}, '', '/');
}

window.addEventListener('popstate', function() {
  var m = window.location.search.match(/[?&]post=([^&]+)/);
  if (m) { openPost(decodeURIComponent(m[1]), true); }
  else {
    var modal = document.getElementById('blog-modal');
    if (modal && modal.style.display !== 'none') _closePostInternal();
    _routeFromHash();
  }
});

function _renderBlogGrid() {
  var el = document.getElementById('blog-grid');
  if (!el) return;
  var staticCards = Object.keys(POSTS).map(function(k){ return {slug:k,_static:true,title:POSTS[k].title,date_label:POSTS[k].date,tag:POSTS[k].tag}; });
  var dbSlugs = _dbPosts.map(function(p){return p.slug;});
  var fallback = staticCards.filter(function(p){ return dbSlugs.indexOf(p.slug)===-1; });
  var all = _dbPosts.concat(fallback);
  if (!all.length) { el.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:32px 0;color:var(--mt);font-size:.82rem;">No posts yet.</div>'; return; }
  el.innerHTML = all.map(function(p) {
    var col = _TAG_COLORS[p.tag] || 'var(--mt)';
    return '<div class="blog-card" onclick="openPost(\''+p.slug+'\')">'
      +'<div class="bc-tag" style="color:'+col+';">'+p.tag+'</div>'
      +'<div class="bc-title">'+p.title+'</div>'
      +'<div class="bc-meta"><span>'+(p.date_label||p.date||'')+'</span></div>'
      +'</div>';
  }).join('')
  +'<div class="blog-card" style="border-style:dashed;cursor:default;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;">'
  +'<div style="font-size:1.6rem;">✍️</div><div style="font-weight:700;font-size:.88rem;">More posts coming soon</div>'
  +'<div style="font-size:.74rem;color:var(--mt);">Career guides, cert breakdowns and job-search tactics.</div>'
  +'<span class="gll-link" onclick="showPage(\'feedback\')" style="margin-top:4px;">💬 Suggest a Topic</span></div>';
}

var _blogLiCache = {};
function copyBlogLi(id) {
  var txt = _blogLiCache[id] || '';
  if (!txt) { showToast('No LinkedIn text saved for this post.'); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(function(){ showToast('LinkedIn post copied — paste into Buffer.'); },
      function(){ showToast('Copy failed — select the text manually.'); });
  } else {
    showToast('Clipboard unavailable in this browser.');
  }
}

function _renderBlogAdminPanel() {
  var el = document.getElementById('admin-blog-panel');
  if (!el || !window._sb) return;
  el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">Loading…</p>';
  _sb.from('blog_posts').select('*').order('created_at',{ascending:false}).then(function(res) {
    if (res.error) { el.innerHTML = '<p style="color:var(--rd);font-size:.78rem;">Error: '+_e(res.error.message)+'</p>'; return; }
    var posts = res.data || [];
    if (!posts.length) { el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">No posts yet. Click "+ New Post" to create one.</p>'; return; }
    _blogLiCache = {};
    el.innerHTML = posts.map(function(p) {
      _blogLiCache[p.id] = p.linkedin_text || '';
      var liBtn = (p.linkedin_text && p.linkedin_text.trim())
        ? '<button onclick="copyBlogLi(\''+p.id+'\')" class="abp-btn">Copy LinkedIn</button>' : '';
      return '<div class="abp-row">'
        +'<div class="abp-info"><div class="abp-title">'+p.title+'</div>'
        +'<div class="abp-meta">'+p.date_label+' · '+p.tag+' · '+(p.published?'<span style="color:var(--gn);">Published</span>':'<span style="color:var(--mt);">Draft</span>')+'</div></div>'
        +'<div class="abp-actions">'
        +liBtn
        +'<button onclick="setBlogPublished(\''+p.id+'\','+(p.published?'false':'true')+')" class="abp-btn '+(p.published?'':'abp-btn-pub')+'">'+(p.published?'Unpublish':'Publish')+'</button>'
        +'<button onclick="openBlogEditor(\''+p.id+'\')" class="abp-btn">Edit</button>'
        +'<button onclick="deleteBlogPost(\''+p.id+'\',\''+p.title.replace(/'/g,"\\'")+'\')" class="abp-btn abp-btn-del">Delete</button>'
        +'</div></div>';
    }).join('');
  });
}

function openBlogEditor(id) {
  var modal = document.getElementById('blog-edit-modal');
  if (!modal) return;
  document.getElementById('bee-post-id').value = '';
  document.getElementById('bee-title').value = '';
  document.getElementById('bee-slug').value = '';
  document.getElementById('bee-date').value = '';
  document.getElementById('bee-tag').value = '';
  document.getElementById('bee-body').value = '';
  var _liReset = document.getElementById('bee-linkedin'); if (_liReset) _liReset.value = '';
  document.getElementById('bee-published').checked = true;
  document.getElementById('bee-modal-title').textContent = 'New Post';
  document.getElementById('bee-save-btn').textContent = 'Save Post';
  if (id) {
    _sb.from('blog_posts').select('*').eq('id',id).maybeSingle().then(function(res) {
      if (res.data) {
        var p = res.data;
        document.getElementById('bee-post-id').value = p.id;
        document.getElementById('bee-title').value = p.title;
        document.getElementById('bee-slug').value = p.slug;
        document.getElementById('bee-date').value = p.date_label;
        document.getElementById('bee-tag').value = p.tag;
        document.getElementById('bee-body').value = p.body;
        var liEl = document.getElementById('bee-linkedin'); if (liEl) liEl.value = p.linkedin_text || '';
        document.getElementById('bee-published').checked = !!p.published;
        document.getElementById('bee-modal-title').textContent = 'Edit Post';
      }
    });
  }
  modal.style.display = 'block';
  document.body.style.overflow = 'hidden';
}

function closeBlogEditor() {
  var modal = document.getElementById('blog-edit-modal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
}

function _beeAutoSlug() {
  var titleEl = document.getElementById('bee-title');
  var slugEl  = document.getElementById('bee-slug');
  if (!titleEl || !slugEl) return;
  slugEl.value = titleEl.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}

function saveBlogPost() {
  var id         = document.getElementById('bee-post-id').value.trim();
  var title      = document.getElementById('bee-title').value.trim();
  var slug       = document.getElementById('bee-slug').value.trim();
  var date_label = document.getElementById('bee-date').value.trim();
  var tag        = document.getElementById('bee-tag').value.trim();
  var body       = document.getElementById('bee-body').value.trim();
  var published  = document.getElementById('bee-published').checked;
  var liEl       = document.getElementById('bee-linkedin');
  var linkedin   = liEl ? liEl.value.trim() : '';
  if (!title || !slug || !date_label || !body) { showToast('Please fill in all required fields.'); return; }
  var btn = document.getElementById('bee-save-btn');
  btn.disabled = true; btn.textContent = 'Saving…';
  var record = {slug:slug,title:title,date_label:date_label,tag:tag||'Article',body:body,linkedin_text:linkedin,published:published,updated_at:new Date().toISOString()};
  var op = id ? _sb.from('blog_posts').update(record).eq('id',id) : _sb.from('blog_posts').insert(record);
  op.then(function(res) {
    btn.disabled = false; btn.textContent = 'Save Post';
    if (res.error) { showToast('Error: '+res.error.message); return; }
    showToast(id ? 'Post updated!' : 'Post published!');
    closeBlogEditor();
    _renderBlogAdminPanel();
    _sb.from('blog_posts').select('*').eq('published',true).order('created_at',{ascending:false}).then(function(r){
      if (!r.error && r.data) { _dbPosts = r.data; _renderBlogGrid(); }
    });
  });
}

function setBlogPublished(id, published) {
  _sb.from('blog_posts').update({published:published,updated_at:new Date().toISOString()}).eq('id',id).then(function(res) {
    if (res.error) { showToast('Error: '+res.error.message); return; }
    showToast(published ? 'Post published!' : 'Post unpublished.');
    _renderBlogAdminPanel();
    _sb.from('blog_posts').select('*').eq('published',true).order('created_at',{ascending:false}).then(function(r){
      if (!r.error && r.data) { _dbPosts = r.data; _renderBlogGrid(); }
    });
  });
}

function deleteBlogPost(id, title) {
  if (!confirm('Delete "'+title+'"? This cannot be undone.')) return;
  _sb.from('blog_posts').delete().eq('id',id).then(function(res) {
    if (res.error) { showToast('Error: '+res.error.message); return; }
    showToast('Post deleted.');
    _renderBlogAdminPanel();
    _dbPosts = _dbPosts.filter(function(p){return p.id!==id;});
    _renderBlogGrid();
  });
}

// ══════════ MEGA-MENU DROPDOWNS ══════════
function toggleDrop(name) {
  var cat = document.getElementById('ncat-' + name);
  if (!cat) return;
  var isOpen = cat.classList.contains('open');
  closeAllDrops();
  if (!isOpen) {
    cat.classList.add('open');
    var cb = cat.querySelector('.ncbtn'); if (cb) cb.setAttribute('aria-expanded', 'true');
    positionDrop(name);
  }
}

function positionDrop(name) {
  var drop = document.getElementById('ndrop-' + name);
  if (!drop) return;
  // Reset positioning first
  drop.style.left = '0';
  drop.style.right = 'auto';
  drop.style.transform = 'none';
  // Measure after it's visible (rAF ensures layout is done)
  requestAnimationFrame(function() {
    var rect = drop.getBoundingClientRect();
    var vw = window.innerWidth;
    if (rect.right > vw - 8) {
      // Clamp: shift left so right edge sits 8px from viewport edge
      var overflow = rect.right - (vw - 8);
      var currentLeft = parseFloat(drop.style.left) || 0;
      drop.style.left = Math.max(-rect.left + 8, currentLeft - overflow) + 'px';
    }
    if (rect.left < 8) {
      drop.style.left = (8 - rect.left + (parseFloat(drop.style.left)||0)) + 'px';
    }
  });
}

function closeAllDrops() {
  document.querySelectorAll('.ncat.open').forEach(function(el) {
    el.classList.remove('open');
  });
  document.querySelectorAll('.ncbtn[aria-expanded]').forEach(function(b) { b.setAttribute('aria-expanded', 'false'); });
}

document.addEventListener('click', function(e) {
  if (!e.target.closest('nav')) closeAllDrops();
});

function setActiveNav(pageId) {
  var pageToNav = {
    home:'home',
    ladder:'career', 'career-ladder':'career', pivot:'career', radar:'career', salary:'career', cipher:'career',
    certs:'learn', certranks:'learn', domains:'learn', domain:'learn', games:'learn', glossary:'learn', homelab:'learn', 'homelab-detail':'learn', training:'learn',
    ats:'tools', interview:'tools', jobs:'tools', mock:'tools', resume:'tools', roaster:'tools',
    calendar:'intel', news:'intel', threats:'intel', tools:'intel',
    about:'community', blog:'community', feedback:'community', pricing:'community', recruiters:'community',
    profile:'home'
  };
  var cat = pageToNav[pageId] || 'home';
  document.querySelectorAll('.ncbtn').forEach(function(b){ b.classList.remove('active'); });
  document.querySelectorAll('.ncat').forEach(function(el){ el.classList.remove('has-active'); });
  if (cat === 'home') {
    var h = document.querySelector('#ncat-home .ncbtn');
    if (h) h.classList.add('active');
  } else {
    var el = document.getElementById('ncat-' + cat);
    if (el) el.classList.add('has-active');
  }
}

// ══════════ MOBILE NAV ══════════
function toggleMobileNav(){
  var hb = document.getElementById('hamburger');
  var nl = document.getElementById('nlinks');
  if(!hb||!nl) return;
  var open = nl.classList.toggle('open');
  hb.classList.toggle('open', open);
  hb.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function closeMobileNav(){
  var hb = document.getElementById('hamburger');
  var nl = document.getElementById('nlinks');
  if(hb){ hb.classList.remove('open'); hb.setAttribute('aria-expanded','false'); }
  if(nl) nl.classList.remove('open');
}

// Close mobile nav when clicking outside
document.addEventListener('click', function(e){
  var nav = document.querySelector('nav');
  if(nav && !nav.contains(e.target)){
    closeMobileNav();
  }
});


// ══════════ HOME LAB GUIDE ══════════
var HOMELAB_LABS = {
  'lab-virt': {
    icon: '🖥️', color: 'rgba(16,232,126,1)', colorMuted: 'rgba(16,232,126,.15)',
    title: 'Foundation: Virtualization',
    sub: 'Set up your isolated practice environment — this is the foundation for every other lab',
    tags: ['All Roles', 'Required First'],
    difficulty: 'Beginner', time: '2–3 hours',
    steps: [
      { title: 'Check hardware requirements', desc: 'You need at least 16GB RAM (32GB recommended), a CPU with VT-x/AMD-V virtualization support (check in BIOS), and 100GB+ of free disk space. An SSD is strongly preferred for performance.', cmd: '' },
      { title: 'Install a hypervisor', desc: 'VMware Workstation Pro (Windows/Linux) and VMware Fusion (Mac) are free for personal use since Broadcom changed its licensing; downloads now sit behind a free Broadcom account. VirtualBox is a solid free alternative on Intel/AMD machines. On Apple Silicon Macs, use VMware Fusion or UTM with ARM64 images (Kali ARM64, Windows 11 ARM), because x86-only lab VMs will not run natively.', cmd: '# VMware Workstation Pro / Fusion: download via the Broadcom support portal (free account)\n# VirtualBox: virtualbox.org\n# Apple Silicon Macs: UTM (mac.getutm.app) or VMware Fusion' },
      { title: 'Create your Kali Linux VM', desc: 'Download the pre-built Kali VMware/VirtualBox image from kali.org — it saves hours vs. a manual install. Allocate 4GB RAM and 60GB disk to start. Enable 3D acceleration if available.', cmd: '# Pre-built VM: kali.org/get-kali/#kali-virtual-machines\n# Default credentials: kali / kali (change immediately)' },
      { title: 'Set up networking modes', desc: 'Use Host-Only networking to isolate your attack lab from the internet. Use NAT when you need internet access for updates. Create a dedicated Host-Only adapter (e.g., 192.168.56.0/24) that only your VMs share.', cmd: '# VMware: Edit → Virtual Network Editor → Add Host-Only\n# VirtualBox: File → Host Network Manager → Create' },
      { title: 'Take snapshots before every lab', desc: 'Snapshots are your safety net — they let you instantly revert a VM to a clean state after a lab exercise. Take a "clean" snapshot right after setup, before you install anything else.', cmd: '# VMware: VM → Snapshot → Take Snapshot\n# VirtualBox: Machine → Take Snapshot\n# Name it: "Clean - [date]"' },
    ],
    tools: ['VMware Workstation Pro', 'VirtualBox', 'Kali Linux'],
    resources: [
      { label: 'Kali Linux VMs', url: 'https://www.kali.org/get-kali/#kali-virtual-machines' },
      { label: 'VirtualBox (free)', url: 'https://www.virtualbox.org/' },
    ],
  },
  'lab-siem': {
    icon: '🛡️', color: 'rgba(34,211,238,1)', colorMuted: 'rgba(34,211,238,.15)',
    title: 'Defensive Lab: SIEM + Detection',
    sub: 'Build a blue team detection lab with Splunk or Wazuh',
    tags: ['Blue Team', 'Splunk / Wazuh'],
    difficulty: 'Intermediate', time: '4–6 hours',
    steps: [
      { title: 'Set up a Windows VM (log source)', desc: 'Create a Windows 11 VM — this will be your log source (Windows 10 reached end of support in October 2025). Use an evaluation version from Microsoft (free for 90 days). Allocate 4GB RAM and 60GB disk. Join it to the same Host-Only network as your Kali VM.', cmd: '# Windows 11 Enterprise Eval: microsoft.com/en-us/evalcenter/\n# Shared folder with Kali for easy file transfer' },
      { title: 'Deploy Sysmon for rich Windows telemetry', desc: 'Sysmon captures process creation, network connections, file hashes, and more — far richer than default Windows event logs. Use the SwiftOnSecurity config, the gold standard for detection coverage.', cmd: '# Download Sysmon: sysinternals.com\n# SwiftOnSecurity config:\ngit clone https://github.com/SwiftOnSecurity/sysmon-config\nSysmon64.exe -accepteula -i sysmon-config/sysmonconfig-export.xml' },
      { title: 'Install Splunk Free (500MB/day)', desc: 'Download Splunk Enterprise with the free license tier — it indexes 500MB/day, more than enough for a lab. Install it on a dedicated Linux VM or your main machine. Enable the web interface on port 8000.', cmd: '# Download: splunk.com/en_us/download/splunk-enterprise.html\n# After install:\n/opt/splunk/bin/splunk start\n# Access: http://localhost:8000' },
      { title: 'Forward Windows logs to Splunk', desc: 'Install the Splunk Universal Forwarder on your Windows VM. Configure it to send Security, System, Application, and Sysmon event logs to your Splunk instance.', cmd: '# On Windows VM: download Universal Forwarder from splunk.com\n# Add inputs in inputs.conf:\n[WinEventLog://Security]\nindex = main\n[WinEventLog://Microsoft-Windows-Sysmon/Operational]\nindex = main' },
      { title: 'Write your first detection rule', desc: 'Search Splunk for suspicious activity — start with PowerShell launched from a non-admin process. Splunk Search Processing Language (SPL) is the skill to develop here.', cmd: 'index=main source="WinEventLog:Microsoft-Windows-Sysmon/Operational"\nEventCode=1 Image="*\\powershell.exe"\n| table _time, User, ParentImage, CommandLine' },
      { title: 'Alternative: Try Wazuh (free open-source SIEM+XDR)', desc: 'Wazuh is a free, open-source SIEM and XDR platform with no daily data cap. It includes an agent, manager, indexer, and dashboard. Install the all-in-one server on a dedicated Ubuntu LTS VM (24.04 or 26.04, with roughly 4 vCPUs and 8GB RAM), then deploy the Wazuh agent to your Windows VM.', cmd: '# The install command is versioned, so copy the current one from the quickstart:\n# documentation.wazuh.com/current/quickstart.html\n# It downloads the installation assistant and runs it in all-in-one mode\n# Then add your Windows VM: dashboard → Agents → Deploy new agent' },
    ],
    tools: ['Splunk Free', 'Sysmon', 'Wazuh', 'Security Onion', 'Universal Forwarder'],
    resources: [
      { label: 'Splunk Fundamentals (free training)', url: 'https://www.splunk.com/en_us/training/free-courses/splunk-fundamentals-1.html' },
      { label: 'Wazuh Quickstart', url: 'https://documentation.wazuh.com/current/quickstart.html' },
      { label: 'SwiftOnSecurity Sysmon Config', url: 'https://github.com/SwiftOnSecurity/sysmon-config' },
    ],
  },
  'lab-offensive': {
    icon: '🔴', color: 'rgba(240,93,120,1)', colorMuted: 'rgba(240,93,120,.15)',
    title: 'Offensive Lab: Attack Practice',
    sub: 'Build an isolated red team lab with Kali Linux and vulnerable targets',
    tags: ['Red Team', 'Kali / Metasploit'],
    difficulty: 'Intermediate', time: '3–5 hours',
    steps: [
      { title: 'Install Kali Linux', desc: 'Use the pre-built Kali VMware/VirtualBox image. Kali ships with hundreds of security tools pre-installed. Update immediately after install.', cmd: 'sudo apt update && sudo apt full-upgrade -y\n# Update tool database:\nsudo apt install kali-tools-top10 -y' },
      { title: 'Set up Metasploitable 3 (intentionally vulnerable target)', desc: 'Metasploitable 3 is a deliberately vulnerable Windows/Linux VM — perfect for practicing exploits legally. Alternatively, download pre-built vulnerable VMs from VulnHub.', cmd: '# Metasploitable 3 (requires Vagrant + VirtualBox):\ngit clone https://github.com/rapid7/metasploitable3\ncd metasploitable3 && vagrant up\n# Or simpler: download a VulnHub VM (vulnhub.com)' },
      { title: 'Configure Host-Only networking (isolated lab)', desc: 'CRITICAL: Both Kali and your target VM must be on a Host-Only network with NO internet access. This prevents accidental attacks outside your lab. Use the 192.168.56.0/24 range.', cmd: '# Verify isolation from Kali:\nip addr  # note your Host-Only IP\nping google.com  # should FAIL if properly isolated' },
      { title: 'Run your first Nmap scan', desc: 'Nmap is the foundation of network reconnaissance. Start with a ping sweep, then do service/version detection on your target.', cmd: '# Ping sweep (find live hosts):\nnmap -sn 192.168.56.0/24\n# Port + service scan:\nnmap -sV -sC -O 192.168.56.20\n# Output to file:\nnmap -sV 192.168.56.20 -oA nmap-results' },
      { title: 'Practice web vulnerabilities with DVWA', desc: 'DVWA (Damn Vulnerable Web Application) runs in Docker via the project\'s official compose file and lets you practice SQL injection, XSS, CSRF, file upload vulnerabilities, and more — with difficulty levels.', cmd: '# Official DVWA (needs Docker with Compose):\ngit clone https://github.com/digininja/DVWA.git && cd DVWA\ndocker compose up -d\n# Access: http://localhost:4280 (bound to localhost only)\n# Login: admin / password → click "Create / Reset Database"' },
      { title: 'Progress to TryHackMe and HackTheBox', desc: 'Once comfortable with your local lab, practice on structured platforms with guided rooms (TryHackMe) or unguided challenges (HackTheBox). These platforms also track your progress for your resume.', cmd: '# TryHackMe: tryhackme.com (great for beginners)\n# HackTheBox: hackthebox.com (more advanced)\n# OSCP prep: OffSec\'s Proving Grounds (offsec.com/labs/)' },
    ],
    tools: ['Kali Linux', 'Metasploit', 'Nmap', 'Burp Suite', 'DVWA', 'VulnHub'],
    resources: [
      { label: 'TryHackMe', url: 'https://tryhackme.com/' },
      { label: 'HackTheBox', url: 'https://www.hackthebox.com/' },
      { label: 'VulnHub', url: 'https://www.vulnhub.com/' },
    ],
  },
  'lab-ad': {
    icon: '🏢', color: 'rgba(107,159,255,1)', colorMuted: 'rgba(107,159,255,.15)',
    title: 'Active Directory Lab',
    sub: 'Build an AD environment to practice attacks and detections',
    tags: ['IAM', 'Windows Server'],
    difficulty: 'Intermediate', time: '5–7 hours',
    steps: [
      { title: 'Download a Windows Server evaluation (2022 or 2025)', desc: 'Microsoft offers free 180-day evaluations of Windows Server 2022 and 2025 — more than enough for a lab. Download the ISO and create a VM with 4GB RAM and 60GB disk.', cmd: '# Download: microsoft.com/en-us/evalcenter (Windows Server 2025 or 2022 evaluation)\n# ISO → create VM in VMware/VirtualBox\n# Allocate: 4GB RAM, 60GB disk, 2 vCPUs' },
      { title: 'Promote to Domain Controller', desc: 'Install Active Directory Domain Services (AD DS) and promote the server to a domain controller for your lab domain (e.g., lab.local). This is the central auth server all other machines will join.', cmd: '# PowerShell (run as Admin on the server):\nInstall-WindowsFeature AD-Domain-Services -IncludeManagementTools\nInstall-ADDSForest -DomainName "lab.local" -InstallDNS\n# Server will reboot — log in as LAB\\Administrator' },
      { title: 'Add Windows client VM and domain users', desc: 'Create a Windows 10/11 client VM and join it to your lab.local domain. Create 3–5 normal user accounts and 1–2 domain admin accounts — this gives you realistic targets for attacks.', cmd: '# On client VM (after joining domain):\n# Join: Settings → System → About → "Join a domain"\n# PowerShell on DC to create users:\nNew-ADUser -Name "jsmith" -AccountPassword (ConvertTo-SecureString "Password1!" -AsPlainText -Force) -Enabled $true' },
      { title: 'Create deliberate misconfigurations', desc: 'Intentionally misconfigure AD to make it vulnerable — this mirrors real-world environments. Add a user with adminCount=1, set up unconstrained delegation, create a weak Service Account SPN for Kerberoasting.', cmd: '# Create a Kerberoastable service account:\nNew-ADUser -Name "svc_sql" -ServicePrincipalNames "MSSQLSvc/sqlserver.lab.local:1433"\n# Enable unconstrained delegation on a computer:\nSet-ADComputer -Identity "WIN10CLIENT" -TrustedForDelegation $true' },
      { title: 'Attack with BloodHound from Kali', desc: 'BloodHound Community Edition maps attack paths through AD using graph theory. Run it in Docker on Kali or your host, collect data with the SharpHound collector from the domain-joined Windows client, then upload the ZIP and look for the shortest paths to Domain Admin.', cmd: '# 1. Install BloodHound CE with the BloodHound CLI, following the quickstart (Docker-based):\n#    bloodhound.specterops.io/get-started/quickstart/community-edition-quickstart\n# 2. Log in at http://localhost:8080/ui/login as admin (generated password; you set a new one)\n# 3. Download the matching SharpHound collector from the BloodHound UI, then on the Windows client:\n.\\SharpHound.exe -c All --outputdirectory C:\\Temp\n# 4. Upload the ZIP (Administration → File Ingest) → Cypher/Pathfinding → Shortest paths to Domain Admins' },
      { title: 'Detect the attacks in your SIEM', desc: 'After practicing attacks, pivot to your SIEM and hunt for the detections. Look for Event ID 4769 (Kerberoasting), 4624 LogonType 3 (pass-the-hash), and 4662 (BloodHound LDAP queries).', cmd: '# Splunk: search for Kerberoasting indicators:\nindex=main EventCode=4769 TicketEncryptionType=0x17\n| table _time, Account_Name, Service_Name, Client_Address' },
    ],
    tools: ['Windows Server 2022/2025', 'BloodHound', 'Mimikatz', 'Impacket', 'PowerView'],
    resources: [
      { label: 'Windows Server Evaluation Center', url: 'https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server-2025' },
      { label: 'BloodHound CE', url: 'https://github.com/SpecterOps/BloodHound' },
      { label: 'AD Attack & Defense (GitHub)', url: 'https://github.com/infosecn1nja/AD-Attack-Defense' },
    ],
  },
  'lab-cloud': {
    icon: '☁️', color: 'rgba(251,191,36,1)', colorMuted: 'rgba(251,191,36,.15)',
    title: 'Cloud Lab: AWS / Azure',
    sub: 'Practice cloud security with AWS Free Tier and Azure Free Account',
    tags: ['Cloud', 'AWS / Azure'],
    difficulty: 'Intermediate', time: '3–5 hours',
    steps: [
      { title: 'Create AWS Free Tier account', desc: 'New AWS accounts start on a Free plan: $100 in credits at sign-up plus up to $100 more for completing getting-started activities, usable for 6 months. The Free plan can\'t run up a surprise bill, but it closes when the credits are gone unless you upgrade to a paid plan. If you upgrade, set a $5 budget alert right away — it\'s easy to leave resources running.', cmd: '# After account creation:\n# If you upgrade to a paid plan:\n# Billing → Budgets → Create Budget → $5 threshold alert\n# Enable Cost Explorer to monitor spending\n# aws.amazon.com/free' },
      { title: 'Harden root account immediately', desc: 'NEVER use the root account for daily work. Create an IAM admin user, enable MFA on the root account, and delete root access keys if they exist. This mirrors real security best practice.', cmd: '# AWS CLI (configure IAM user):\naws configure\naws iam create-user --user-name admin-user\naws iam attach-user-policy --user-name admin-user \\\n  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess' },
      { title: 'Enable CloudTrail + GuardDuty', desc: 'CloudTrail logs every API call in your account — essential for security monitoring. GuardDuty uses ML to detect threats like cryptomining, compromised credentials, and unusual behavior. Both have free tiers.', cmd: '# Enable via console (recommended) or CLI:\naws cloudtrail create-trail --name my-trail --s3-bucket-name my-cloudtrail-bucket\naws cloudtrail start-logging --name my-trail\naws guardduty create-detector --enable' },
      { title: 'Practice with CloudGoat (misconfigured AWS)', desc: 'CloudGoat is Rhino Security\'s intentionally vulnerable AWS environment. It teaches you to exploit common misconfigurations — over-permissive IAM, exposed credentials, S3 misconfigurations — safely.', cmd: '# Needs Python 3, Terraform, and the AWS CLI. Use a throwaway AWS account.\npipx install cloudgoat\ncloudgoat config aws\ncloudgoat config whitelist --auto\ncloudgoat create iam_privesc_by_rollback\n# More scenarios: cloud_breach_s3, iam_privesc_by_attachment, iam_privesc_by_key_rotation\n# Always clean up: cloudgoat destroy all\n# github.com/RhinoSecurityLabs/cloudgoat' },
      { title: 'Set up Azure free account + Microsoft Sentinel', desc: 'Azure gives $200 in credits for 30 days + 12 months of free services. Microsoft Sentinel is a cloud-native SIEM (Microsoft is moving its interface into the Defender portal) — connect it to your Azure resources and practice KQL threat hunting queries.', cmd: '# Azure CLI:\naz login\naz group create --name SecurityLab --location eastus\n# Deploy Sentinel workspace:\naz monitor log-analytics workspace create --resource-group SecurityLab --workspace-name my-sentinel' },
      { title: 'Use Prowler for cloud security auditing', desc: 'Prowler runs hundreds of security checks mapped to frameworks such as CIS Benchmarks, NIST, SOC 2, and GDPR. Run it against your AWS account to find misconfigured resources — it\'s the tool cloud security engineers actually use.', cmd: 'pip3 install prowler\nprowler aws --profile default\n# List supported frameworks, then run one (e.g. a CIS benchmark):\nprowler aws --list-compliance\nprowler aws --compliance cis_5.0_aws\n# Output HTML report:\nprowler aws -M html' },
    ],
    tools: ['AWS Free Tier', 'Azure Free', 'CloudGoat', 'Prowler', 'Microsoft Sentinel', 'GuardDuty'],
    resources: [
      { label: 'AWS Free Tier', url: 'https://aws.amazon.com/free/' },
      { label: 'CloudGoat (GitHub)', url: 'https://github.com/RhinoSecurityLabs/cloudgoat' },
      { label: 'Prowler (GitHub)', url: 'https://github.com/prowler-cloud/prowler' },
    ],
  },
  'lab-ids': {
    icon: '🚨', color: 'rgba(251,146,60,1)', colorMuted: 'rgba(251,146,60,.15)',
    title: 'IDS/IPS Lab: Threat Detection',
    sub: 'Detect attacks in real time with Suricata and Zeek',
    tags: ['Blue Team', 'Suricata / Zeek'],
    difficulty: 'Intermediate', time: '3–4 hours',
    steps: [
      { title: 'Install Suricata on Ubuntu VM', desc: 'Suricata is the leading open-source IDS/IPS — it inspects network traffic against rules to detect attacks, malware, and policy violations. Install it on a fresh Ubuntu LTS VM (24.04 or 26.04).', cmd: 'sudo add-apt-repository ppa:oisf/suricata-stable\nsudo apt-get update\nsudo apt-get install -y suricata\nsuricata --build-info  # verify install' },
      { title: 'Configure network interface', desc: 'Set your network interface to promiscuous mode so Suricata can inspect all traffic passing through — not just traffic destined for this host. This is how a real IDS sensor works.', cmd: 'sudo ip link set eth0 promisc on\n# Start Suricata in IDS mode:\nsudo suricata -c /etc/suricata/suricata.yaml -i eth0 -D\n# Verify it\'s running:\nps aux | grep suricata' },
      { title: 'Apply Emerging Threats ruleset', desc: 'The Emerging Threats Open ruleset is free and covers thousands of known threats. suricata-update downloads and applies it automatically. Update rules daily in production.', cmd: 'sudo suricata-update\n# List enabled rule sources:\nsudo suricata-update list-enabled-sources\n# Reload rules without restart:\nsudo suricatasc -c reload-rules' },
      { title: 'Generate test traffic to trigger alerts', desc: 'From your Kali VM on the same network, run Nmap against the Suricata host and curl a known-bad test URL. This should immediately trigger IDS alerts.', cmd: '# From Kali:\nnmap -sV 192.168.56.30\ncurl http://testmynids.org/uid/index.html\n# The testmynids.org URL triggers ET rules on purpose' },
      { title: 'Analyze Suricata alerts', desc: 'Suricata writes alerts to fast.log (human-readable) and eve.json (machine-readable, rich metadata). Learn to parse eve.json with jq — this is the format SIEMs ingest.', cmd: 'tail -f /var/log/suricata/fast.log\n# Parse eve.json for alerts:\ncat /var/log/suricata/eve.json | jq \'select(.event_type=="alert") | {ts:.timestamp, sig:.alert.signature, src:.src_ip}\'' },
      { title: 'Add Zeek for network metadata analysis', desc: 'Zeek (formerly Bro) doesn\'t write alerts — it writes rich metadata logs (conn.log, dns.log, http.log, ssl.log). This is perfect for threat hunting when you don\'t know what you\'re looking for yet.', cmd: '# Easiest: run Zeek in Docker against a PCAP (no install):\ndocker run --rm -v "$PWD":/data -w /data zeek/zeek zeek -C -r capture.pcap\n# conn.log, dns.log, http.log, ssl.log appear in the current folder\n# Live capture: install Zeek natively (zeek.org/get-zeek — it is not in the default Ubuntu repos)' },
    ],
    tools: ['Suricata', 'Zeek', 'Emerging Threats Rules', 'Wireshark'],
    resources: [
      { label: 'Suricata Docs', url: 'https://suricata.readthedocs.io/' },
      { label: 'Zeek.org', url: 'https://zeek.org/' },
      { label: 'Emerging Threats Rules', url: 'https://rules.emergingthreats.net/' },
    ],
  },
  'lab-malware': {
    icon: '🦠', color: 'rgba(192,38,211,1)', colorMuted: 'rgba(192,38,211,.15)',
    title: 'Malware Analysis Lab',
    sub: 'Safely detonate and analyze malicious samples',
    tags: ['DFIR', 'Reverse Engineering'],
    difficulty: 'Advanced', time: '4–5 hours',
    steps: [
      { title: 'Set up FlareVM (Windows analysis VM)', desc: 'FlareVM by Mandiant/Google turns a Windows VM into a malware analysis workstation with a large set of reverse engineering tools (IDA Free, x64dbg, PE Studio, FLOSS, and more). Run it on a fresh Windows 10 or 11 VM, and turn off Windows Defender (including Tamper Protection) first or the installer will fail.', cmd: '# On a fresh Windows 10 VM, run PowerShell as Admin:\nSet-ExecutionPolicy Unrestricted -Force\n# Download installer:\n(New-Object Net.WebClient).DownloadFile("https://raw.githubusercontent.com/mandiant/flare-vm/main/install.ps1", "$env:TEMP\\install.ps1")\n.\\$env:TEMP\\install.ps1' },
      { title: 'Install REMnux (Linux malware toolkit)', desc: 'REMnux is a dedicated Ubuntu-based distro for analyzing malware on Linux — includes tools for PDF/Office macro analysis, memory forensics, network emulation, and more.', cmd: '# Easiest: download the pre-built REMnux VM (OVA) from remnux.org and import it\n# Or add REMnux to a compatible Ubuntu system — follow the install instructions linked on remnux.org' },
      { title: 'CRITICAL: Isolate networking completely', desc: 'Set BOTH VMs to Host-Only adapter with NO internet access. Real malware WILL try to call home. This step is non-negotiable. Verify internet access fails from the analysis VM before detonating anything.', cmd: '# In VMware/VirtualBox: set both VMs to Host-Only\n# Verify from FlareVM:\npython -c "import urllib.request; urllib.request.urlopen(\'http://google.com\')" \n# Should FAIL — if it succeeds, fix networking first' },
      { title: 'Configure dynamic analysis tools', desc: 'Before detonating a sample, set up your monitoring tools: Process Monitor (captures all system activity), Wireshark (network captures), and Regshot (takes before/after registry snapshots). Start them all BEFORE running the sample.', cmd: '# All included in FlareVM:\n# 1. Start Regshot → Take 1st shot\n# 2. Start Wireshark → Capture on all interfaces\n# 3. Start ProcMon with capture enabled\n# 4. THEN run the malware sample' },
      { title: 'Analyze a safe test sample', desc: 'Start with the EICAR test file (triggers AV but is completely harmless) or download known-malware samples from MalwareBazaar for educational analysis. Always verify the hash against the database first.', cmd: '# EICAR test string — saves as harmless .com file:\necho "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*" > eicar.com\n# MalwareBazaar (download samples safely):\n# bazaar.abuse.ch → search by tag or family' },
      { title: 'Write an incident report', desc: 'The final step is documentation — exactly what a DFIR analyst does. Capture: initial SHA256 hash, file type, behaviors observed (processes spawned, files created, registry keys modified, network connections attempted), IOCs, and your verdict.', cmd: '# Report template:\n# 1. File info (hash, type, size, first seen)\n# 2. Static analysis (strings, imports, PE headers)\n# 3. Dynamic behavior (processes, files, registry, network)\n# 4. IOCs (IPs, domains, file paths, hashes)\n# 5. Verdict (malware family, risk level)' },
    ],
    tools: ['FlareVM', 'REMnux', 'Process Monitor', 'Wireshark', 'MalwareBazaar', 'x64dbg'],
    resources: [
      { label: 'FlareVM (GitHub)', url: 'https://github.com/mandiant/flare-vm' },
      { label: 'REMnux', url: 'https://remnux.org/' },
      { label: 'MalwareBazaar', url: 'https://bazaar.abuse.ch/' },
    ],
  },
  'lab-webapp': {
    icon: '🌐', color: 'rgba(20,184,166,1)', colorMuted: 'rgba(20,184,166,.15)',
    title: 'Web App Pentesting Lab',
    sub: 'Practice OWASP Top 10 attacks in a safe environment',
    tags: ['AppSec', 'Burp Suite'],
    difficulty: 'Intermediate', time: '2–3 hours',
    steps: [
      { title: 'Deploy OWASP Juice Shop via Docker', desc: 'Juice Shop is the most modern vulnerable web app — it covers all OWASP Top 10 vulnerabilities plus more. Running it in Docker takes 30 seconds and requires no configuration.', cmd: 'docker pull bkimminich/juice-shop\ndocker run --rm -p 127.0.0.1:3000:3000 bkimminich/juice-shop\n# Open: http://localhost:3000 (binding to 127.0.0.1 keeps the vulnerable app off your network)\n# Hint system built-in: click the ? icon for clues' },
      { title: 'Configure Burp Suite Community as proxy', desc: 'Burp Suite sits between your browser and the server, intercepting and allowing modification of every request. Download the free Community edition and install the CA cert in Firefox.', cmd: '# Start Burp: open Burp Suite → Proxy → Options → port 8080\n# In Firefox: Preferences → Network → Manual Proxy → 127.0.0.1:8080\n# Install Burp CA: browse to http://burpsuite → download cacert.der\n# Firefox: Preferences → Certificates → Import' },
      { title: 'Intercept and modify HTTP requests', desc: 'Enable Intercept in Burp Proxy. Browse Juice Shop — every request is now captured. Practice modifying parameters, changing user IDs, and replaying requests with Burp Repeater.', cmd: '# In Burp Proxy tab: turn Intercept ON\n# Browse to Juice Shop → login page\n# Observe the POST request to /rest/user/login\n# Forward to Repeater (Ctrl+R) and modify manually' },
      { title: 'Find and exploit SQL injection', desc: 'SQL injection in the login form bypasses authentication entirely. This is the most common critical vulnerability in web apps — understanding it is essential for both attackers and defenders.', cmd: '# In the email field, enter:\n\' OR 1=1--\n# This terminates the SQL query early and bypasses authentication\n# In Burp Repeater, modify the JSON body:\n{"email":"admin@juice-sh.op\'--","password":"anything"}' },
      { title: 'Practice XSS and IDOR vulnerabilities', desc: 'Cross-Site Scripting (XSS) injects malicious scripts into web pages viewed by other users. IDOR (Insecure Direct Object Reference) lets you access other users\' data by changing an ID in the URL.', cmd: '# XSS in search bar:\n<iframe src="javascript:alert(`xss`)">\n# IDOR in API:\n# Login, then change user ID in:\nGET /rest/user/whoami\n# Change basket ID in:\nGET /api/BasketItems/1 → try /api/BasketItems/2' },
      { title: 'Progress to structured web security learning', desc: 'PortSwigger Web Security Academy offers free, hands-on labs covering every web vulnerability. It\'s the most comprehensive free web security training available — used by professionals.', cmd: '# PortSwigger Web Academy (free):\n# portswigger.net/web-security\n# After Juice Shop, try:\ndocker run -it -p 127.0.0.1:8081:8080 -p 127.0.0.1:9090:9090 webgoat/webgoat\n# Browse: http://localhost:8081/WebGoat (8081 avoids clashing with Burp\'s proxy on 8080)\n# WebGoat: http://localhost:8080/WebGoat' },
    ],
    tools: ['OWASP Juice Shop', 'Burp Suite Community', 'Docker', 'WebGoat', 'DVWA'],
    resources: [
      { label: 'PortSwigger Web Academy (free)', url: 'https://portswigger.net/web-security' },
      { label: 'Juice Shop (GitHub)', url: 'https://github.com/juice-shop/juice-shop' },
      { label: 'Burp Suite Community', url: 'https://portswigger.net/burp/communitydownload' },
    ],
  },
  'lab-container': {
    icon: '📦', color: 'rgba(14,165,233,1)', colorMuted: 'rgba(14,165,233,.15)',
    title: 'Container Security Lab',
    sub: 'Scan, monitor, and attack Docker and Kubernetes deployments',
    tags: ['Cloud / DevSecOps', 'Docker'],
    difficulty: 'Intermediate', time: '3–4 hours',
    steps: [
      { title: 'Install Docker Desktop', desc: 'Docker Desktop includes the Docker Engine, CLI, and Docker Compose. It\'s the fastest way to run containers locally on Mac/Windows. Enable it and verify with a test container.', cmd: '# Download: docker.com/products/docker-desktop\n# Verify install:\ndocker --version\ndocker run hello-world\n# Enable Kubernetes in Docker Desktop settings (for step 5)' },
      { title: 'Deploy a vulnerable container (DVWA)', desc: 'DVWA (Damn Vulnerable Web Application) runs in Docker and lets you practice web attacks in a controlled environment. It\'s your intentionally vulnerable target.', cmd: 'git clone https://github.com/digininja/DVWA.git && cd DVWA\ndocker compose up -d\n# Access: http://localhost:4280 (localhost only)\n# Login: admin / password\n# Click "Create / Reset Database" on first run\n# Set security level to "Low" to start' },
      { title: 'Scan images with Trivy', desc: 'Trivy is the industry-standard open-source container vulnerability scanner used by DevSecOps teams worldwide. It scans images for CVEs in OS packages and application libraries.', cmd: '# Install Trivy:\nbrew install trivy  # macOS\n# Linux: add Aqua\'s apt repo first (see trivy.dev docs)\n\n# Scan your DVWA container:\ntrivy image ghcr.io/digininja/dvwa:latest\n\n# Scan a common base image:\ntrivy image nginx:latest\ntrivy image python:3.9-alpine' },
      { title: 'Set up Falco for runtime threat detection', desc: 'Falco is the "container SIEM" — run it on a Linux VM (Docker Desktop\'s VM may not support its drivers). It monitors syscalls in real time and alerts on suspicious behavior (shell spawned in container, sensitive file read, privilege escalation, etc.).', cmd: 'docker run --rm -i -t --privileged \\\n  -v /var/run/docker.sock:/host/var/run/docker.sock \\\n  -v /proc:/host/proc:ro \\\n  falcosecurity/falco:latest falco\n# In another terminal, exec into DVWA container:\ndocker exec -it <container_id> /bin/bash\n# Falco will alert on the shell spawn' },
      { title: 'Set up Kubernetes with minikube', desc: 'minikube runs a local single-node Kubernetes cluster. Use it to practice RBAC policies, network policies, and pod security — the same controls used in production cloud environments.', cmd: '# Install minikube: minikube.sigs.k8s.io\nminikube start\nkubectl get nodes\n\n# Deploy a test workload:\nkubectl create deployment nginx --image=nginx\nkubectl expose deployment nginx --port=80 --type=NodePort\nminikube service nginx' },
      { title: 'Audit RBAC permissions and cluster security', desc: 'kubectl-who-can shows which subjects can perform a given action — great for finding over-permissive RBAC. kube-hunter actively scans your cluster for vulnerabilities from an attacker\'s perspective.', cmd: '# Install kubectl-who-can:\nkubectl krew install who-can\nkubectl who-can get pods --all-namespaces\nkubectl who-can create clusterrolebindings\n\n# Install and run kube-hunter:\npip3 install kube-hunter\nkube-hunter --pod  # runs from inside the cluster' },
    ],
    tools: ['Docker', 'Trivy', 'Falco', 'minikube', 'kubectl', 'kube-hunter'],
    resources: [
      { label: 'Trivy (GitHub)', url: 'https://github.com/aquasecurity/trivy' },
      { label: 'Falco', url: 'https://falco.org/' },
      { label: 'minikube Docs', url: 'https://minikube.sigs.k8s.io/docs/' },
    ],
  },
};

function showHomelabDetail(id) {
  var lab = HOMELAB_LABS[id];
  if (!lab) return;

  var stepsHtml = lab.steps.map(function(s, i) {
    return '<div class="hld-step">'
      + '<div class="hld-step-n" style="background:' + lab.colorMuted + ';color:' + lab.color + '">' + (i + 1) + '</div>'
      + '<div class="hld-step-body">'
      + '<div class="hld-step-title">' + s.title + '</div>'
      + '<div class="hld-step-desc">' + s.desc + '</div>'
      + (s.cmd ? '<pre class="lg-cmd">' + s.cmd + '</pre>' : '')
      + '</div></div>';
  }).join('');

  var toolsHtml = lab.tools.map(function(t) {
    return '<span class="lg-tool-tag">' + t + '</span>';
  }).join('');

  var resourcesHtml = (lab.resources || []).map(function(r) {
    return '<a class="hld-resource" href="' + r.url + '" target="_blank" rel="noopener">' + r.label + ' →</a>';
  }).join('');

  var labKeys = Object.keys(HOMELAB_LABS);
  var idx = labKeys.indexOf(id);
  var prevKey = idx > 0 ? labKeys[idx - 1] : null;
  var nextKey = idx < labKeys.length - 1 ? labKeys[idx + 1] : null;
  var prevHtml = prevKey ? '<button class="hld-nav-btn" onclick="showHomelabDetail(\'' + prevKey + '\')">← ' + HOMELAB_LABS[prevKey].title + '</button>' : '<span></span>';
  var nextHtml = nextKey ? '<button class="hld-nav-btn" onclick="showHomelabDetail(\'' + nextKey + '\')">' + HOMELAB_LABS[nextKey].title + ' →</button>' : '<span></span>';

  var html = '<div class="bbtn" onclick="showPage(\'homelab\')">← Back to Home Lab Guide</div>'
    + '<div class="hld-header">'
    + '<div class="hld-icon" style="color:' + lab.color + '">' + lab.icon + '</div>'
    + '<div class="hld-header-text">'
    + '<h1 class="hld-title">' + lab.title + '</h1>'
    + '<div class="hld-sub">' + lab.sub + '</div>'
    + '<div class="hld-pills">'
    + '<span class="hld-pill" style="background:' + lab.colorMuted + ';color:' + lab.color + '">⏱ ' + lab.time + '</span>'
    + '<span class="hld-pill hld-diff-' + lab.difficulty.toLowerCase() + '">' + lab.difficulty + '</span>'
    + lab.tags.map(function(t) { return '<span class="lab-tag">' + t + '</span>'; }).join('')
    + '</div></div></div>'
    + '<div class="hld-steps">' + stepsHtml + '</div>'
    + '<div class="hld-footer">'
    + '<div class="hld-section-label">Tools Used</div>'
    + '<div class="lg-tools" style="padding:0 0 16px;">' + toolsHtml + '</div>'
    + (resourcesHtml ? '<div class="hld-section-label">Resources</div><div class="hld-resources">' + resourcesHtml + '</div>' : '')
    + '</div>'
    + '<div class="hld-nav">' + prevHtml + nextHtml + '</div>';

  document.getElementById('homelab-detail-content').innerHTML = html;

  document.querySelectorAll('.page').forEach(function(x) { x.classList.remove('active'); x.style.display = ''; });
  document.querySelectorAll('.nl').forEach(function(x) { x.classList.remove('active'); });
  var pg = document.getElementById('page-homelab-detail');
  if (pg) { pg.classList.add('active'); pg.style.display = 'block'; }
  setActiveNav('homelab-detail');
  _applyPageMeta('homelab-detail', { u: _labPath(id), t: lab.title + ' \u2014 Home Lab Guide', d: String(lab.sub || '').replace(/<[^>]+>/g, '') || 'A step-by-step cybersecurity home lab.' });
  _focusPage(pg);

  var desired = _labPath(id);
  if (!_isdRestoring && (window.location.pathname !== desired || window.location.hash)) {
    history.pushState({ page: 'homelab-detail', labId: id }, '', desired);
  }
  window.scrollTo(0, 0);
}

// ══════════ GLOSSARY ══════════
var GLOSSARY = ISD_DATA.glossary;
GLOSSARY.sort(function(a,b){return a.t.toLowerCase().localeCompare(b.t.toLowerCase());});



function renderGlossary(terms) {
  var gf = document.getElementById('glossary-footer');
  if (gf) gf.textContent = 'InfoSecDeck · Glossary · ' + (Math.floor(GLOSSARY.length / 10) * 10) + '+ terms · Updated Dec 2026';
  var list = document.getElementById('glossary-list');
  if (!list) return;
  if (terms.length === 0) {
    list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--mt);font-family:var(--fm);font-size:.7rem;">No terms found. Try a different search.</div>';
    return;
  }
  // A–Z jump bar: one anchor per first letter (digits share "#"), shown only while the list is long enough to need it.
  var seenLetters = {};
  var letterOf = function(item) { var c = item.t.charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
  var azEl = document.getElementById('glossary-az');
  if (azEl) {
    var letters = [];
    terms.forEach(function(item) { var l = letterOf(item); if (letters.indexOf(l) < 0) letters.push(l); });
    azEl.innerHTML = terms.length > 40 ? letters.map(function(l) {
      return '<button type="button" class="gl-az-btn" onclick="glJump(\'' + l + '\')">' + l + '</button>';
    }).join('') : '';
  }
  list.innerHTML = terms.map(function(item) {
    var L = letterOf(item), anchor = '';
    if (!seenLetters[L]) { seenLetters[L] = 1; anchor = ' id="gl-' + (L === '#' ? 'num' : L) + '"'; }
    return '<div' + anchor + ' style="scroll-margin-top:90px;display:flex;gap:16px;padding:12px 16px;border-radius:8px;transition:background .15s;" onmouseover="this.style.background=\'rgba(255,255,255,.03)\'" onmouseout="this.style.background=\'transparent\'">'
      + '<div style="font-family:var(--fm);font-size:.65rem;font-weight:700;color:var(--lb);min-width:120px;padding-top:2px;letter-spacing:.05em;">' + item.t + '</div>'
      + '<div style="font-size:.82rem;color:#94a3b8;line-height:1.7;">' + item.d + '</div>'
      + '</div>';
  }).join('<div style="height:1px;background:var(--bd);margin:0 16px;"></div>');
}

function glJump(l) {
  var el = document.getElementById('gl-' + (l === '#' ? 'num' : l));
  if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
}

function filterGlossary() {
  var q = (document.getElementById('glossary-search') || {}).value || '';
  q = q.toLowerCase();
  var filtered = q ? GLOSSARY.filter(function(item) {
    return item.t.toLowerCase().includes(q) || item.d.toLowerCase().includes(q);
  }) : GLOSSARY;
  renderGlossary(filtered);
}

// ══════════ INTERVIEW PREP TABS ══════════
function showInterview(domain) {
  var domains = ['soc','iam','cloud','grc','offensive','dfir'];
  domains.forEach(function(d) {
    var el = document.getElementById('iprep-' + d);
    if (el) el.style.display = d === domain ? 'block' : 'none';
  });
  document.querySelectorAll('.iprep-tab').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('onclick') === 'showInterview(\'' + domain + '\')');
  });
}

document.addEventListener('DOMContentLoaded',function(){
  renderGlossary(GLOSSARY);
  filterSalary();
});

// ══════════ CAREER PIVOT ADVISOR ══════════
var PIVOT_TITLES = [
  // Tier 1
  'Help Desk Technician','IT Support Specialist','Desktop Support Analyst','Junior Systems Admin',
  // Tier 2
  'SOC Analyst I','Security Analyst I','Junior Penetration Tester','IT Risk Analyst',
  'Junior IAM Analyst','Cloud Support Engineer','Junior Security Engineer','GRC Analyst I',
  // Tier 3
  'SOC Analyst II','Security Engineer','IAM Engineer','Cloud Security Engineer',
  'Penetration Tester','AppSec Engineer','GRC Analyst II','Incident Responder',
  'Threat Intelligence Analyst','Digital Forensics Analyst','Identity Engineer',
  // Tier 4 IC
  'Senior SOC Analyst','Senior Security Engineer','Senior IAM Engineer',
  'Senior Cloud Security Engineer','Senior Penetration Tester','Senior AppSec Engineer',
  'Senior GRC Analyst','Senior DFIR Analyst','Security Architect','IAM Architect',
  'Cloud Security Architect','Red Team Lead','Threat Hunt Lead',
  // Tier 4 Mgmt
  'SOC Manager','Security Team Lead','IAM Team Lead','Security Engineering Manager',
  // Tier 5 IC
  'Principal Security Engineer','Staff Security Engineer','Distinguished Security Architect',
  'Principal IAM Architect','Principal Cloud Security Architect','Principal Red Team Operator',
  // Tier 5 Mgmt
  'Director of Security Engineering','Director of IAM','Director of Cloud Security',
  'Director of Red Team','Director of GRC','Director of SOC',
  // Tier 6
  'VP of Security','VP of Information Security','CISO','Chief Security Officer',
  'Deputy CISO','Fractional CISO',
  // Domain labels
  'IAM Engineer','SOC Analyst','Cloud Security Engineer','Penetration Tester',
  'AppSec Engineer','GRC Analyst','DFIR Analyst','Security Engineer',
  'Threat Hunter','Malware Analyst','Vulnerability Management Engineer'
];

var pivotExpSelected = '';
var pivotResumeBase64 = '';
var pivotResumeFilename = '';

function filterPivotDropdown(which) {
  var input = document.getElementById('pivot-' + which);
  var drop = document.getElementById('pivot-drop-' + which);
  var val = input.value.toLowerCase();
  var matches = val.length < 1 
    ? PIVOT_TITLES 
    : PIVOT_TITLES.filter(function(t){ return t.toLowerCase().includes(val); });
  renderPivotDrop(drop, matches, which);
  drop.classList.toggle('open', matches.length > 0);
}

function showPivotDrop(which) {
  var input = document.getElementById('pivot-' + which);
  var drop = document.getElementById('pivot-drop-' + which);
  var val = input.value.toLowerCase();
  var matches = val.length < 1 ? PIVOT_TITLES.slice(0,20) : PIVOT_TITLES.filter(function(t){ return t.toLowerCase().includes(val); });
  renderPivotDrop(drop, matches, which);
  drop.classList.toggle('open', matches.length > 0);
}

function renderPivotDrop(drop, items, which) {
  drop.innerHTML = items.slice(0,20).map(function(t) {
    return '<div class="pivot-drop-item" onmousedown="selectPivotTitle(\'' + which + '\',\'' + t.replace(/'/g,"\\'") + '\')">' + t + '</div>';
  }).join('');
}

function selectPivotTitle(which, title) {
  var input = document.getElementById('pivot-' + which);
  var drop = document.getElementById('pivot-drop-' + which);
  input.value = title;
  drop.classList.remove('open');
}

document.addEventListener('click', function(e) {
  if (!e.target.closest('.pivot-combo-wrap')) {
    document.querySelectorAll('.pivot-dropdown').forEach(function(d){ d.classList.remove('open'); });
  }
});

function selectExp(btn, val) {
  pivotExpSelected = val;
  document.querySelectorAll('.pivot-exp-btn').forEach(function(b){ b.classList.remove('active'); });
  btn.classList.add('active');
}

function handlePivotResume(input) {
  var file = input.files[0];
  if (!file) return;
  pivotResumeFilename = file.name;
  var reader = new FileReader();
  reader.onload = function(e) {
    pivotResumeBase64 = e.target.result.split(',')[1];
    var zone = document.getElementById('pivot-upload-zone');
    var label = document.getElementById('pivot-upload-label');
    zone.classList.add('has-file');
    label.innerHTML = '<div style="font-size:1.2rem;margin-bottom:6px;">✅</div><div style="font-size:.82rem;color:var(--lb);">' + file.name + ' uploaded</div><div style="font-size:.7rem;color:var(--mt);margin-top:4px;">Resume will be used to personalize your pivot plan</div>';
  };
  reader.readAsDataURL(file);
}

async function runPivotAdvisor() {
  if (!window._supabaseSession) { if (typeof _showSignInModal === 'function') _showSignInModal(); return; }
  var fromTitle = document.getElementById('pivot-from').value.trim();
  var toTitle = document.getElementById('pivot-to').value.trim();
  
  if (!fromTitle || !toTitle) {
    alert('Please fill in both your current role and target role.');
    return;
  }
  if (!pivotExpSelected) {
    alert('Please select your years of experience.');
    return;
  }

  document.getElementById('pivot-submit').disabled = true;
  document.getElementById('pivot-results').style.display = 'none';
  document.getElementById('pivot-loading').style.display = 'block';

  var expMap = {'0-2':'0–2 years','3-5':'3–5 years','6-9':'6–9 years','10+':'10+ years'};
  var expLabel = expMap[pivotExpSelected] || pivotExpSelected;

  var sessionRes = await _sb.auth.getSession();
  var token = (sessionRes.data && sessionRes.data.session) ? sessionRes.data.session.access_token : SUPA_KEY;
  try {
    var response = await fetch(EDGE_BASE + '/career-pivot', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token},
      body: JSON.stringify({
        fromTitle: fromTitle,
        toTitle: toTitle,
        expLabel: expLabel,
        resumeBase64: pivotResumeBase64 || null,
        mimeType: pivotResumeBase64 ? (pivotResumeFilename && pivotResumeFilename.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf') : null
      })
    });
    if (!response.ok) { var eb = await response.json().catch(function(){return{};}); if (response.status === 429) { document.getElementById('pivot-loading').style.display='none'; document.getElementById('pivot-submit').disabled=false; _showRateLimitMsg(eb,'Career Pivot Advisor'); return; } throw new Error(eb.error || eb.msg || eb.message || 'API error ' + response.status); }
    var result = await response.json();
    _updateUsageMeter('pivot', result._usageInfo);
    document.getElementById('pivot-loading').style.display = 'none';
    document.getElementById('pivot-submit').disabled = false;
    renderPivotResults(result, fromTitle, toTitle, !!pivotResumeBase64);
  } catch(err) {
    document.getElementById('pivot-loading').style.display = 'none';
    document.getElementById('pivot-submit').disabled = false;
    alert('Error: ' + (err.message || 'Please try again.'));
  }
}

function renderPivotResults(r, fromTitle, toTitle, hasResume) {
  var isPro = _isPro() || _hasOtpAccess('pivot');
  var el = document.getElementById('pivot-results');
  el.style.display = 'block';
  el.scrollIntoView({behavior:'smooth', block:'start'});

  // Ring
  var readiness = Math.max(0, Math.min(100, r.readiness || 0));
  var circ = 345;
  var col = readiness >= 70 ? 'var(--gn)' : readiness >= 50 ? 'var(--lb)' : readiness >= 35 ? 'var(--am)' : 'var(--or)';
  var fg = document.getElementById('pv-ring-fg');
  if (fg) { fg.style.stroke = col; fg.style.strokeDasharray = circ; fg.style.strokeDashoffset = circ; setTimeout(function(){ fg.style.strokeDashoffset = circ - (readiness/100)*circ; }, 100); }
  var pctEl = document.getElementById('pv-pct'); if (pctEl) { pctEl.textContent = readiness + '%'; pctEl.style.color = col; }
  var ftEl = document.getElementById('pv-from-to'); if (ftEl) ftEl.textContent = fromTitle + ' → ' + toTitle;
  var rlEl = document.getElementById('pv-readiness-label'); if (rlEl) { rlEl.textContent = r.readiness_label || ''; rlEl.style.color = col; }
  var sumEl = document.getElementById('pv-summary'); if (sumEl) sumEl.textContent = r.summary || '';
  var metaEl = document.getElementById('pv-meta-pills');
  if (metaEl) metaEl.innerHTML = (hasResume ? '<span class="pv-meta-pill pv-pill-resume">Personalized</span>' : '<span class="pv-meta-pill">General Plan</span>') + '<span class="pv-meta-pill">' + _e(r.timeline) + '</span>';

  // Remove any previous lock block
  var prevPivotLock = document.getElementById('pv-pro-locked-block');
  if (prevPivotLock) prevPivotLock.remove();

  var trCard    = document.getElementById('pv-transferable') ? document.getElementById('pv-transferable').closest('.pv-card') : null;
  var gapCard   = document.getElementById('pv-gaps')   ? document.getElementById('pv-gaps').closest('.pv-card')   : null;
  var certCard  = document.getElementById('pv-certs')  ? document.getElementById('pv-certs').closest('.pv-card')  : null;
  var phaseCard = document.getElementById('pv-phases') ? document.getElementById('pv-phases').closest('.pv-card') : null;
  var stepsCard = document.getElementById('pv-steps')  ? document.getElementById('pv-steps').closest('.pv-card')  : null;

  // Free: insert lock block before transferable skills, blur everything from there down
  if (!isPro) {
    localStorage.setItem('isd_pending_pivot', JSON.stringify({r:r,fromTitle:fromTitle,toTitle:toTitle,hasResume:hasResume}));
    [trCard, gapCard, certCard, phaseCard, stepsCard].forEach(function(c){ if(c){ c.style.display=''; c.classList.add('r-pro-blurred'); } });
    var pvLock = document.createElement('div');
    pvLock.id = 'pv-pro-locked-block';
    pvLock.className = 'r-pro-locked';
    pvLock.innerHTML = '<div class="rpl-icon">🔒</div>'
      + '<div class="rpl-heading">Unlock Your Full Pivot Plan</div>'
      + '<div class="rpl-desc">Pro reveals your <strong>skill gaps</strong>, a <strong>personalized cert path</strong>, '
      + 'a <strong>'+_e(r.timeline)+' transition timeline</strong>, and your <strong>first '+(r.steps||[]).length+' action steps</strong>.</div>'
      + '<div class="rpl-cta-row"><button class="rpl-btn" onclick="showPage(\'pricing\')">Upgrade to Pro &rarr;</button>'
      + '<span class="upsell-divider">or</span>'
      + '<button class="rpl-otp" onclick="startOtpCheckout(\'pivot\')">One-time plan &mdash; $9.99</button></div>';
    if (trCard) trCard.parentNode.insertBefore(pvLock, trCard);
  } else {
    localStorage.removeItem('isd_pending_pivot');
    [trCard, gapCard, certCard, phaseCard, stepsCard].forEach(function(c){ if(c){ c.style.display=''; c.classList.remove('r-pro-blurred'); } });
  }

  // Always render transferable skills
  var strMap = {strong:'var(--gn)', moderate:'var(--lb)', partial:'var(--am)'};
  var trEl = document.getElementById('pv-transferable');
  if (trEl) trEl.innerHTML = (r.transferable || []).map(function(t) {
    var c = strMap[t.strength] || 'var(--mt)';
    return '<div class="pv-skill-item"><div class="pv-skill-dot" style="background:'+c+'"></div><div><div class="pv-skill-name">'+_e(t.skill)+'</div><div class="pv-skill-note">'+_e(t.note)+'</div></div><div class="pv-skill-badge" style="color:'+c+'">'+_e(t.strength)+'</div></div>';
  }).join('');

  // Always render Pro sections (blurred for free via classes above)
  var priMap = {critical:'var(--rd)', important:'var(--or)', 'nice-to-have':'var(--lb)'};
  var gapEl = document.getElementById('pv-gaps');
  if (gapEl) gapEl.innerHTML = (r.gaps || []).map(function(g) {
    var c = priMap[g.priority] || 'var(--mt)';
    return '<div class="pv-gap-item"><div class="pv-skill-dot" style="background:'+c+'"></div><div><div class="pv-skill-name">'+_e(g.area)+'</div><div class="pv-skill-note">'+_e(g.note)+'</div></div><div class="pv-skill-badge" style="color:'+c+'">'+_e(g.priority)+'</div></div>';
  }).join('');

  var certEl = document.getElementById('pv-certs');
  if (certEl) certEl.innerHTML = (r.certifications || []).map(function(c) {
    return '<div class="pv-cert-item"><div class="pv-cert-order">'+_e(c.order)+'</div><div class="pv-cert-body"><div class="pv-cert-name">'+_e(c.name)+'</div><div class="pv-cert-why">'+_e(c.why)+'</div></div><div class="pv-cert-timeline">'+_e(c.timeline)+'</div></div>';
  }).join('');

  var tlEl = document.getElementById('pv-timeline-total'); if (tlEl) tlEl.textContent = r.timeline || '';
  var phEl = document.getElementById('pv-phases');
  if (phEl) phEl.innerHTML = (r.phases || []).map(function(p, i) {
    return '<div class="pv-phase"><div class="pv-phase-dot"></div><div class="pv-phase-body"><div class="pv-phase-name">'+_e(p.name)+'</div><div class="pv-phase-dur">'+_e(p.duration)+'</div><div class="pv-phase-focus">'+_e(p.focus)+'</div></div></div>';
  }).join('');

  var stpEl = document.getElementById('pv-steps');
  if (stpEl) stpEl.innerHTML = (r.steps || []).map(function(s, i) {
    var tw = s.timeframe === 'this week' ? 'var(--gn)' : 'var(--lb)';
    return '<div class="pv-step"><div class="pv-step-n">'+(i+1)+'</div><div class="pv-step-body"><div class="pv-step-action">'+_e(s.action)+'</div><div class="pv-step-detail">'+_e(s.detail)+'</div></div><div class="pv-step-when" style="color:'+tw+'">'+_e(s.timeframe)+'</div></div>';
  }).join('');
}

function pivotReset() {
  document.getElementById('pivot-results').style.display = 'none';
  document.getElementById('pivot-submit').disabled = false;
  window.scrollTo({top: document.getElementById('page-pivot').offsetTop, behavior: 'smooth'});
}

// ══════════ SALARY TABLE ══════════
var SAL_CSS_ADDED = false;
function addSalCSS(){
  if(SAL_CSS_ADDED) return; SAL_CSS_ADDED=true;
  var s=document.createElement('style');
  s.textContent='.sal-th{font-family:var(--fm);font-size:.55rem;text-transform:uppercase;letter-spacing:.1em;padding:11px 14px;color:var(--mt);white-space:nowrap;}.sal-td{padding:11px 14px;font-size:.8rem;border-bottom:1px solid var(--bd);white-space:nowrap;}.sal-row:hover{background:rgba(255,255,255,.025);}.sal-filter{width:100%;padding:8px 12px;background:var(--sf2);border:1px solid var(--bd2);border-radius:8px;color:var(--tx);font-family:var(--fd);font-size:.8rem;outline:none;}.sal-filter-label{display:block;font-family:var(--fm);font-size:.55rem;text-transform:uppercase;letter-spacing:.1em;color:var(--mt);margin-bottom:6px;}.sal-bar{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--bl),var(--pu));}';
  document.head.appendChild(s);
}

var SAL_DATA = ISD_DATA.salData;

function formatSal(n){return '$'+Math.round(n/1000)+'K';}
function tierColor(t){var m={'T1':'var(--mt)','T2':'var(--gn)','T3':'var(--lb)','T4':'var(--bl)','T5':'var(--db)','T6':'var(--rd)'};return m[t]||'var(--mt)';}

function resetSalaryFilters(){
  ['sal-domain','sal-track','sal-tier','sal-min','sal-sort'].forEach(function(id){
    var el=document.getElementById(id);
    if(el) el.selectedIndex=0;
  });
  filterSalary();
}

// Gated pages and pro-gates call this; auth.js owns the actual modal.
function _showSignInModal(){
  if(typeof openAuthModal==='function') openAuthModal('login');
}

function filterSalary(){
  addSalCSS();
  var domain=document.getElementById('sal-domain').value;
  var track=document.getElementById('sal-track').value;
  var tier=document.getElementById('sal-tier').value;
  var minSal=parseInt(document.getElementById('sal-min').value)||0;
  var sort=document.getElementById('sal-sort').value;
  var rows=SAL_DATA.filter(function(r){
    return (!domain||r.domain===domain)&&(!track||r.track===track)&&(!tier||r.tier===tier)&&(r.mid>=minSal);
  });
  if(sort==='mid-desc') rows.sort(function(a,b){return b.mid-a.mid;});
  else if(sort==='mid-asc') rows.sort(function(a,b){return a.mid-b.mid;});
  else if(sort==='title') rows.sort(function(a,b){return a.title.localeCompare(b.title);});
  else if(sort==='tier') rows.sort(function(a,b){return a.tier.localeCompare(b.tier)||b.mid-a.mid;});
  var globalMax=Math.max.apply(null,rows.map(function(r){return r.max;}));
  var tbody=document.getElementById('sal-tbody');
  var count=document.getElementById('sal-count');
  if(!tbody) return;
  count.textContent=rows.length+' positions shown';
  tbody.innerHTML=rows.map(function(r,ri){
    var pct=Math.round((r.max/globalMax)*100);
    var desc = r.desc ? '<div class=\"sal-desc\">'+r.desc+'</div>' : '';
    return '<tr class=\"sal-row\" data-idx=\"'+ri+'\" style=\"cursor:pointer;\">'+
      '<td class=\"sal-td\" style=\"font-weight:600;\">'+
        '<span class=\"sal-arr\">▶</span>'+r.title+desc+'</td>'+
      '<td class=\"sal-td\" style=\"color:var(--mt);\">'+r.domain+'</td>'+
      '<td class=\"sal-td\" style=\"color:var(--mt);\">'+r.track+'</td>'+
      '<td class=\"sal-td\"><span style=\"font-family:var(--fm);font-size:.55rem;color:'+tierColor(r.tier)+';\">'+r.tier+'</span></td>'+
      '<td class=\"sal-td\" style=\"font-family:var(--fm);font-size:.75rem;\">'+formatSal(r.min)+'</td>'+
      '<td class=\"sal-td\" style=\"font-family:var(--fm);font-size:.75rem;color:var(--lb);font-weight:700;\">'+formatSal(r.mid)+'</td>'+
      '<td class=\"sal-td\" style=\"font-family:var(--fm);font-size:.75rem;\">'+formatSal(r.max)+'</td>'+
      '<td class=\"sal-td\" style=\"min-width:80px;\"><div class=\"sal-bar\" style=\"width:'+pct+'%;\"></div></td>'+
    '</tr>';
  });
  // Add click delegation for row expand
  if(!tbody._salListener){
    tbody._salListener=true;
    tbody.addEventListener('click',function(e){
      var row=e.target.closest('tr.sal-row');
      if(row) row.classList.toggle('sal-expanded');
    });
  }
}

// ══════════ INTERVIEW QUESTIONS ══════════
var INTERVIEW_QA = {
  'soc1': {title:'SOC Analyst I', qs:[
    {q:'What is the difference between an IDS and an IPS?',a:'IDS (Intrusion Detection System) is passive — it monitors and alerts but does not block. IPS (Intrusion Prevention System) is inline and actively blocks malicious traffic. Use IDS where false positives would be disruptive; IPS where real-time blocking is worth the risk. Strong answer: mention specific placement (out-of-band vs inline) and vendor examples.'},
    {q:'Walk me through how you would triage a phishing alert.',a:'Check sender reputation and headers, analyze URLs (sandbox if needed), check if any users clicked, look for similar emails in the environment, check endpoint telemetry for follow-on activity, and escalate per your IR playbook. Always document actions taken. Mention tools you\'ve used (ProofPoint, Defender, Splunk).'},
    {q:'What is a SIEM and what do you use it for?',a:'Security Information and Event Management — aggregates log data from across the environment, provides real-time alerting, and supports compliance reporting. Used for threat detection, investigation, and incident response. Strong candidates name specific platforms (Splunk, Microsoft Sentinel, IBM QRadar) and describe a real use case.'},
    {q:'What are the phases of the incident response lifecycle?',a:'NIST framework: Preparation → Detection & Analysis → Containment, Eradication & Recovery → Post-Incident Activity. Know what happens in each phase — preparation means playbooks and tabletops; detection means alert triage; containment means isolate vs. investigate; post-incident means lessons learned report.'},
    {q:'What is the CIA triad?',a:'Confidentiality (data accessible only to authorized users), Integrity (data has not been tampered with), Availability (data is accessible when needed). This is foundational — be able to give a real-world example of a breach affecting each element.'},
    {q:'How would you handle a situation where you see unusual outbound traffic at 3 AM?',a:'Follow your IR playbook: identify source host and process generating traffic, check destination IP reputation (VirusTotal, Shodan), look at volume and duration, compare to baseline, check for C2 beacon patterns (regular intervals, small payloads). Escalate per severity. Document everything.'},
    {q:'What is the difference between a vulnerability, a threat, and a risk?',a:'Vulnerability: a weakness in a system. Threat: a potential cause of an incident. Risk: the likelihood and impact of a threat exploiting a vulnerability. Risk = Threat × Vulnerability × Impact. Being able to chain these together in a sentence demonstrates real understanding.'},
    {q:'What tools have you used for log analysis?',a:'Be specific and honest. Common tools: Splunk, Elastic (ELK Stack), Microsoft Sentinel, Sumo Logic, Graylog. If self-taught, mention your home lab setup. Describe what you did with the tool — wrote searches, built dashboards, investigated alerts — not just "I used it."'},
    {q:'What is a false positive and why does it matter?',a:'An alert that fires when there is no actual threat. Matters because too many false positives cause alert fatigue — analysts start ignoring alerts and miss real incidents. Shows maturity to discuss how you would tune rules to reduce false positives while maintaining detection coverage.'},
    {q:'Where do you go to stay current on cybersecurity threats?',a:'Hiring managers want to see genuine interest. Good sources: SANS ISC, Krebs on Security, CISA KEV catalog, Dark Reading, Bleeping Computer, MITRE ATT&CK updates. Bonus: mention a specific recent incident you tracked and what you learned from it.'},
  ]},
  'iam1': {title:'IAM Analyst / Identity Analyst', qs:[
    {q:'What is the difference between authentication and authorization?',a:'Authentication = verifying identity (who you are). Authorization = verifying permissions (what you can do). Real example: MFA is authentication. RBAC is authorization. OAuth handles authorization (access delegation). OIDC adds authentication on top of OAuth. Interviewers test this constantly because candidates frequently confuse the two.'},
    {q:'What is SSO and why do organizations use it?',a:'Single Sign-On allows users to authenticate once and access multiple applications. Benefits: reduced password fatigue, fewer credentials to manage, centralized access control, easier deprovisioning. Common platforms: Okta, Azure AD/Entra ID, Ping Identity. Mention trade-off: SSO is also a single point of failure.'},
    {q:'Explain MFA and the different factors available.',a:'Multi-Factor Authentication requires 2+ factors from: something you know (password, PIN), something you have (hardware token, phone app), something you are (biometrics). Modern MFA: TOTP apps (Authy, Google Authenticator), push notifications (Okta Verify, Duo), hardware keys (YubiKey). Phishing-resistant MFA = FIDO2/WebAuthn.'},
    {q:'What is the principle of least privilege?',a:'Users should have only the minimum access required to perform their job function. Reduces blast radius of compromised accounts. Implementation: role-based access control, periodic access reviews, just-in-time access for elevated privileges. The most common IAM security failure is privilege creep over time.'},
    {q:'What is RBAC and how does it differ from ABAC?',a:'Role-Based Access Control assigns permissions to roles, then roles to users. Simpler to manage at scale. ABAC (Attribute-Based Access Control) makes decisions based on attributes of the user, resource, and environment — more granular but more complex. Most orgs use RBAC with some ABAC elements for sensitive resources.'},
    {q:'Walk me through the user provisioning and deprovisioning process.',a:'Provisioning: triggered by HR event (new hire) → create account → assign to role/groups based on job function → grant application access → communicate credentials. Deprovisioning: triggered by termination → disable account immediately → revoke all sessions/tokens → remove from all groups → archive account for audit period. Mention IGA tools: SailPoint, Saviynt.'},
    {q:'What is privileged access management (PAM) and why is it important?',a:'PAM protects privileged accounts (admin, root, service accounts) through vaulting (store creds in an encrypted vault), session recording, just-in-time access (grant elevated privileges on demand, revoke after use), and privileged account discovery. Important because compromised admin accounts are the #1 tool for attackers moving laterally.'},
    {q:'What is directory services and what protocols are used?',a:'Directory services store and organize information about network resources and users. Active Directory is the most common enterprise directory. Key protocols: LDAP (Lightweight Directory Access Protocol) for querying, Kerberos for authentication in AD environments, SAML for federated SSO. Understanding LDAP structure (DN, OU, CN) is important for IAM roles.'},
    {q:'How would you investigate a report of unauthorized access to a system?',a:'Gather facts: who reported it, which system, what access. Pull logs from the directory (AD logon events, Event ID 4624/4625), check the identity provider for authentication events, look at source IP. Determine if credentials were shared, compromised (check HIBP), or if it was an insider. Notify relevant stakeholders per IR process.'},
    {q:'What is federation and how does SAML work?',a:'Federation allows identities from one domain to be trusted by another. SAML (Security Assertion Markup Language) works in 3 parties: user, Identity Provider (IdP — issues assertions), Service Provider (SP — consumes assertions). Flow: user requests access → SP redirects to IdP → user authenticates → IdP issues signed SAML assertion → SP validates and grants access.'},
  ]},
  'sec-eng1': {title:'Junior Security Engineer', qs:[
    {q:'What is defense in depth and why is it important?',a:'Layered security strategy where multiple independent security controls protect assets. If one layer fails, others remain. Layers: perimeter (firewall), network (segmentation, IDS/IPS), endpoint (EDR, AV), application (WAF, SAST), data (encryption, DLP), identity (MFA, PAM). Important because no single control is perfect.'},
    {q:'Explain the difference between symmetric and asymmetric encryption.',a:'Symmetric: same key for encryption and decryption (AES-256). Faster, better for large data. Problem: secure key exchange. Asymmetric: public key encrypts, private key decrypts (RSA, ECC). Solves key exchange but slower. In practice: asymmetric exchanges the symmetric key, then symmetric encrypts the data (TLS handshake).'},
    {q:'What is a firewall and what are the different types?',a:'Packet filtering (Layer 3/4, stateless), stateful inspection (tracks connection state), application-layer/proxy (Layer 7, understands protocols), NGFW (adds DPI, application ID, IPS, TLS inspection). Most enterprise environments use NGFWs. Know when to use each and the trade-offs between security and performance.'},
    {q:'What is network segmentation and why do you implement it?',a:'Dividing a network into isolated zones to limit lateral movement after a breach. Methods: VLANs, subnets, firewall rules, zero trust micro-segmentation. A compromised host in the guest network shouldn\'t reach the database subnet. Common segmentation: DMZ, corporate LAN, OT/ICS network, guest WiFi, PCI cardholder data environment.'},
    {q:'What is a VPN and what are its limitations from a security perspective?',a:'Encrypts traffic between endpoints. Limitations: creates implicit trust once connected (mitigated by ZTNA), performance overhead, doesn\'t protect against compromised endpoints, split tunneling risks, credential phishing for VPN still common. Modern trend is ZTNA (Zero Trust Network Access) replacing traditional VPN.'},
    {q:'Describe the OSI model and which layers are most relevant to security.',a:'7 layers: Physical, Data Link, Network, Transport, Session, Presentation, Application. Security relevance: Layer 3 (IP — firewalls, routing), Layer 4 (TCP/UDP — port-based filtering, DDoS), Layer 7 (Application — WAF, API security, DLP). Understanding which layer an attack or control operates at shows real technical depth.'},
    {q:'What is the difference between a vulnerability scan and a penetration test?',a:'Vulnerability scan: automated tool identifies known weaknesses (Nessus, Qualys). Fast, broad, but no exploitation. Penetration test: human-led, actually exploits vulnerabilities to prove impact. More expensive, slower, but shows real risk. VA = breadth, PT = depth. Both are needed; many organizations confuse them.'},
    {q:'How do you harden a Linux server?',a:'Remove unnecessary packages and services, change default ports where applicable, disable root SSH login (use key-based auth only), configure iptables/UFW firewall rules, enable auditd for logging, apply CIS Benchmark controls, implement AIDE for file integrity monitoring, configure SELinux or AppArmor, keep packages updated, and run Lynis for audit.'},
    {q:'What is certificate management and why does it matter?',a:'PKI certificates authenticate identity and encrypt communications. Management involves: tracking expiration dates (expired certs cause outages), ensuring proper chain of trust, revoking compromised certs (OCSP/CRL), using appropriate key lengths (RSA-2048 minimum, prefer ECC P-256), and automating renewal (Let\'s Encrypt, cert-manager). Cert sprawl is a major operational security problem.'},
    {q:'What scripting or programming languages do you know and how would you use them in security?',a:'Be honest about skill level. Python is most valuable for security: log parsing, API integrations, automation, tool development. Bash for system administration and pipeline automation. PowerShell for Windows environments. Mention a specific project: "I wrote a Python script to parse Splunk exports and flag anomalous logon patterns" is far better than a generic answer.'},
  ]},
  'grc1': {title:'GRC Analyst I / IT Risk Analyst', qs:[
    {q:'What is GRC and what does each component mean?',a:'Governance: the framework of policies, standards, and oversight structures that direct the organization\'s security strategy. Risk: identifying, assessing, and treating threats to information assets. Compliance: ensuring adherence to applicable laws, regulations, and contractual obligations. GRC professionals align all three to support business objectives while managing security risk.'},
    {q:'What is a risk assessment and how do you conduct one?',a:'Identify assets → identify threats → identify vulnerabilities → assess likelihood and impact → calculate risk score → prioritize → select treatment (accept, mitigate, transfer, avoid) → document in risk register → monitor. Frameworks: NIST RMF, ISO 31000, FAIR. Always tie risk to business impact, not just technical severity.'},
    {q:'What is the difference between a policy, a standard, a procedure, and a guideline?',a:'Policy: leadership-approved statement of intent ("all data must be encrypted"). Standard: specific measurable requirement implementing the policy ("AES-256 for data at rest"). Procedure: step-by-step instructions ("how to configure BitLocker"). Guideline: non-mandatory best practice recommendation. Hierarchy: Policy > Standard > Procedure > Guideline.'},
    {q:'What compliance frameworks are you familiar with?',a:'Common frameworks: SOC 2 (trust services for cloud/SaaS), ISO 27001 (ISMS), PCI DSS (payment card), HIPAA (healthcare), NIST CSF (voluntary US framework), CMMC (DoD contractors), FedRAMP (federal cloud). Key insight: most controls overlap. A unified control framework maps one control to multiple compliance requirements simultaneously.'},
    {q:'What is the difference between SOC 1 and SOC 2?',a:'SOC 1: financial reporting controls (SSAE 18). Used by companies whose operations affect customer financial statements. SOC 2: security, availability, processing integrity, confidentiality, and privacy controls. Used by technology and cloud service providers to demonstrate security posture to customers. Type I = point in time; Type II = 6–12 month operating effectiveness.'},
    {q:'What is a business impact analysis (BIA) and why is it important?',a:'A BIA identifies critical business functions, determines the impact of disruption, and establishes Recovery Time Objectives (RTO) and Recovery Point Objectives (RPO). Important because it prioritizes which systems to restore first in a disaster and informs BCM/DR planning. Without a BIA, DR plans are guesswork.'},
    {q:'How do you handle a situation where a business unit wants to do something that creates security risk?',a:'The business is a customer, not an adversary. Steps: document the risk clearly and quantify it if possible, present options (mitigate, transfer, accept with formal risk acceptance sign-off), escalate if the risk is material. A mature GRC analyst finds ways to enable the business while managing risk — not just saying no.'},
    {q:'What is a control and what is the difference between preventive, detective, and corrective controls?',a:'Control: a safeguard to reduce risk. Preventive: stops an incident from occurring (firewall, MFA). Detective: identifies that an incident has occurred (SIEM alerts, audit logs). Corrective: restores normal operations after an incident (backup restoration, patch deployment). Strong security programs use all three types in combination.'},
    {q:'What is vendor risk management?',a:'The process of assessing and managing security risks introduced by third-party vendors who have access to your data or systems. Process: inventory all vendors → categorize by data access and criticality → conduct risk assessments (questionnaires, SOC 2 reviews, on-site audits) → define contractual requirements → monitor continuously. Common frameworks: SIG questionnaire, CAIQ.'},
    {q:'How would you approach building a risk register from scratch?',a:'Define risk categories (operational, strategic, regulatory, third-party), identify risks through interviews with business units and technical teams, document each risk with: description, likelihood, impact, current controls, risk rating, owner, and treatment plan. Use a consistent scoring methodology (qualitative 1–5×5 matrix or quantitative FAIR). Review quarterly minimum.'},
  ]},
  'cloud1': {title:'Cloud Security Analyst', qs:[
    {q:'Explain the shared responsibility model.',a:'Cloud providers secure the infrastructure (physical, hypervisor, network fabric). Customers secure everything above: OS patching, IAM configuration, application security, data encryption, network security groups. The boundary shifts by service type: IaaS (you own most), PaaS (provider handles more), SaaS (provider handles almost everything). Most cloud breaches are customer-side misconfigurations, not provider failures.'},
    {q:'What is the difference between a security group and a network ACL in AWS?',a:'Security groups are stateful (return traffic automatically allowed), apply at the instance level, and support allow rules only. Network ACLs are stateless (must explicitly allow return traffic), apply at the subnet level, and support both allow and deny rules. Best practice: use security groups for most use cases; add NACLs for subnet-level deny rules (blocking IP ranges).'},
    {q:'What are some common cloud misconfigurations and how do you detect them?',a:'Most common: S3/blob storage left public, overly permissive IAM roles, security groups open to 0.0.0.0/0, unencrypted storage volumes, CloudTrail/logging disabled, default credentials not rotated. Detection: AWS Security Hub, AWS Config rules, CSPM tools (Wiz, Cortex Cloud, Orca Security), manual review of IAM policies.'},
    {q:'What is IAM in the context of AWS/Azure/GCP?',a:'Cloud IAM controls who can do what in your cloud environment. AWS: IAM users, roles, groups, policies (JSON). Azure: Entra ID + RBAC (role assignments at subscription/resource group/resource scope). GCP: IAM roles (primitive, predefined, custom). Key principle: use roles, not individual user policies. Grant least privilege. Use service accounts/managed identities for workloads instead of long-lived access keys.'},
    {q:'What is infrastructure as code (IaC) and why does it matter for security?',a:'IaC defines infrastructure in code files (Terraform, CloudFormation, Bicep). Security benefits: version control (audit trail), consistent deployment (no manual misconfigurations), security scanning in CI/CD pipeline (Checkov, tfsec, KICS), reproducibility, and easier compliance attestation. IaC security scanning catches misconfigurations before they reach production.'},
    {q:'What is a CSPM tool and when would you use one?',a:'Cloud Security Posture Management continuously monitors cloud environments for misconfigurations against security benchmarks (CIS, NIST). Tools: Wiz, Cortex Cloud, Orca, FortiCNAPP, Microsoft Defender for Cloud. Use when: managing multi-cloud or large cloud environments, needing continuous compliance monitoring, or when manual review is too slow. CSPM complements, not replaces, manual security review.'},
    {q:'What is encryption at rest vs. encryption in transit?',a:'At rest: data stored on disk is encrypted (S3 SSE, Azure Storage encryption, volume encryption). In transit: data moving across networks is encrypted (TLS 1.2+, HTTPS). Both are required for most compliance frameworks. Common mistake: enabling at-rest encryption but forgetting transit encryption between internal services.'},
    {q:'How would you investigate a suspected compromised cloud access key?',a:'Immediate containment: disable or delete the key. Investigation: check CloudTrail/Activity Log for actions taken with the key (what resources accessed, from what IPs, when), check for persistence mechanisms created (new IAM users, backdoor roles, Lambda functions), look for data exfiltration signs (S3 GetObject at high volume). Rotate all keys from that account as precaution.'},
    {q:'What is a service account / managed identity and why should you use them instead of long-lived credentials?',a:'Service accounts (GCP), managed identities (Azure), or IAM roles for EC2 (AWS) allow workloads to authenticate to cloud services without storing static access keys. Benefits: no credentials to rotate or accidentally expose in code, automatic rotation, scoped to least privilege, auditable. Long-lived static credentials are a major breach vector — GitHub scanning finds exposed AWS keys constantly.'},
    {q:'What cloud certifications are most valuable for a cloud security role?',a:'AWS: AWS Security Specialty (SCS-C03) is the gold standard. Azure: SC-500 for security (it replaced AZ-500 in 2026). Vendor-neutral: CCSP (ISC²) and CCSK (CSA). Foundational: AWS SAA-C03 or AZ-104 before going security-specific. Honest answer for an interview: name what you have, what you\'re studying for, and why — shows progression and initiative.'},
  ]},
  'appsec1': {title:'Junior AppSec Engineer', qs:[
    {q:'What is the OWASP Top 10 and name 3 items from it.',a:'The OWASP Top 10 is the most widely referenced list of critical web application security risks, updated periodically. Current top items include: Broken Access Control (#1), Cryptographic Failures (#2), Injection (#3, includes SQL injection and XSS), Insecure Design (#4), Security Misconfiguration (#5). Being able to explain and give examples of at least the top 5 is expected.'},
    {q:'Explain SQL injection and how to prevent it.',a:'SQL injection: attacker inserts malicious SQL into an input field that gets executed by the database. Example: login form with \' OR \'1\'=\'1 bypasses authentication. Prevention: parameterized queries / prepared statements (the only reliable fix), input validation, least privilege database accounts, WAF as defense in depth. Never concatenate user input directly into SQL strings.'},
    {q:'What is XSS and what are the different types?',a:'Cross-Site Scripting: injecting malicious scripts into content served to other users. Types: Reflected (non-persistent, payload in URL), Stored (persistent, payload saved in database and served to all users — most dangerous), DOM-based (client-side, manipulates the DOM without server involvement). Prevention: output encoding (OWASP guidelines), Content Security Policy (CSP), HttpOnly cookies, input validation.'},
    {q:'What is CSRF and how do you prevent it?',a:'Cross-Site Request Forgery: tricks an authenticated user\'s browser into sending a malicious request to a trusted site. Prevention: CSRF tokens (unique per-session random value required with state-changing requests), SameSite cookie attribute (Strict or Lax), checking Origin/Referer headers. Modern frameworks often include CSRF protection built in — know whether yours does.'},
    {q:'What is the difference between SAST and DAST?',a:'SAST (Static Application Security Testing): analyzes source code without running it. Finds issues early in SDLC. Tools: Semgrep, SonarQube, Checkmarx. DAST (Dynamic Application Security Testing): tests the running application from the outside, like an attacker. Tools: Burp Suite, OWASP ZAP, Nikto. SAST = white-box, DAST = black-box. Both are needed; they find different vulnerability classes.'},
    {q:'What is Burp Suite and how have you used it?',a:'The industry standard web application security testing tool. Key features: proxy (intercept/modify requests), Scanner (automated vulnerability detection), Repeater (manually test requests), Intruder (brute force/fuzzing), Decoder (encode/decode data). For an entry role: honest answer about your experience level — even basic proxy use for learning demonstrates initiative.'},
    {q:'What is threat modeling and why is it done early in development?',a:'Threat modeling identifies security threats to an application before it\'s built, enabling design-level mitigations that are cheaper than code fixes. Methodologies: STRIDE (Spoofing, Tampering, Repudiation, Info disclosure, Denial of service, Elevation of privilege), PASTA, Attack Trees. Done early because fixing design flaws costs 100x more than fixing them in design phase.'},
    {q:'What are HTTP security headers and which ones are most important?',a:'HTTP response headers that instruct browsers on security behavior. Most important: Content-Security-Policy (prevents XSS by controlling allowed content sources), Strict-Transport-Security (forces HTTPS), X-Frame-Options (prevents clickjacking), X-Content-Type-Options (prevents MIME sniffing), Permissions-Policy. Check with securityheaders.com. Easy wins for improving application security posture.'},
    {q:'What is an API security vulnerability and how is it different from web app vulnerabilities?',a:'APIs have unique risks: broken object-level authorization (BOLA/IDOR — accessing other users\' data by changing IDs), broken function-level authorization, excessive data exposure (returning more fields than needed), mass assignment (binding all user-supplied fields to objects). OWASP API Security Top 10 covers these. APIs are increasingly the attack surface — mobile apps, SPAs, and microservices all expose APIs.'},
    {q:'How would you approach a code review from a security perspective?',a:'Focus on: input validation (is all user input treated as untrusted?), output encoding, authentication/authorization logic, cryptography implementation (don\'t roll your own), secrets management (no hardcoded credentials), dependency vulnerabilities (check with npm audit, Dependabot, Snyk), error handling (are stack traces exposed?), logging (are sensitive fields redacted?). Use a checklist — OWASP Code Review Guide is the standard reference.'},
  ]},
  'pt1': {title:'Junior Penetration Tester', qs:[
    {q:'What is the difference between penetration testing and vulnerability assessment?',a:'Vulnerability assessment: automated scanning to identify known weaknesses. No exploitation, produces a list. Penetration test: human-led, actually exploits vulnerabilities to demonstrate real-world impact. More expensive, slower, but proves actual risk. Many clients confuse them. VA = breadth, PT = depth. A mature pentest also includes manual testing that automated tools miss.'},
    {q:'Walk me through the penetration testing methodology.',a:'Standard methodology: Reconnaissance (passive OSINT: Shodan, Censys, LinkedIn, DNS enum; active: port scans) → Scanning & Enumeration (Nmap, service identification, version fingerprinting) → Exploitation (known CVEs, misconfigurations, credential attacks) → Post-Exploitation (privilege escalation, lateral movement, persistence) → Reporting (executive summary + technical findings + remediation). Frameworks: PTES, OWASP Testing Guide, NIST SP 800-115.'},
    {q:'What tools do you use for reconnaissance?',a:'Passive OSINT: theHarvester (emails/subdomains), Shodan (internet-facing assets), Censys, WHOIS, LinkedIn/social, Google dorks, Wayback Machine, DNSdumpster. Active: Nmap (port/service discovery), Amass (subdomain enumeration), Masscan (large-scale port scanning). Always start passive — active recon may alert defenders or violate scope.'},
    {q:'What is Metasploit and how does it work?',a:'Open-source penetration testing framework. Core concepts: Modules (exploits, payloads, auxiliary, post), Listeners (handlers for reverse shells), Sessions (active connections to compromised hosts). Workflow: select exploit → set options (RHOSTS, LHOST, LPORT) → run → receive shell/meterpreter session. Important: know the difference between a bind shell and a reverse shell, and why reverse shells bypass firewalls.'},
    {q:'Explain the difference between a bind shell and a reverse shell.',a:'Bind shell: payload opens a listening port on the target — attacker connects to it. Problem: inbound connections are often blocked by firewalls. Reverse shell: payload connects back from the target to the attacker — attacker listens. Bypasses most egress-permissive firewalls. In practice: almost always use reverse shells. Common reverse shell ports: 443, 80 (blend with normal traffic).'},
    {q:'What is privilege escalation and what are common techniques?',a:'Gaining higher privileges after initial access. Linux: SUID/GUID binaries, sudo misconfigurations, cron job hijacking, writeable /etc/passwd, kernel exploits, PATH manipulation. Windows: unquoted service paths, weak service permissions, always install elevated MSI, DLL hijacking, token impersonation, SeImpersonatePrivilege (JuicyPotato, PrintSpoofer). GTFOBins and LOLBAS are essential references.'},
    {q:'What is the importance of a rules of engagement document?',a:'The RoE defines the legal and technical boundaries of the engagement: scope (which IPs/systems are in-scope), out-of-scope systems (never touch), testing windows (business hours only vs. 24/7), escalation contacts (who to call if you accidentally cause an outage), reporting format, and legal authorization. Without a signed RoE, you\'re committing crimes. Always get written authorization before starting.'},
    {q:'How do you document your findings for a client report?',a:'Executive Summary: non-technical, business impact focus, overall risk rating, key findings in plain language. Technical Findings: for each finding — vulnerability name, CVSS score, affected systems, evidence (screenshots, output), reproduction steps, remediation guidance. Good reports are actionable. Bad reports list vulnerabilities without context or fix guidance. Mention report frameworks: PTES, CVSS scoring.'},
    {q:'What is a CVE and how do you research vulnerabilities?',a:'Common Vulnerabilities and Exposures — a numbered identifier for publicly disclosed security vulnerabilities. Research: NVD (nvd.nist.gov) for details and CVSS scores, Exploit-DB for public exploits, vendor advisories, GitHub for PoC code, Shodan for exposed vulnerable systems. Workflow: identify version → search CVEs → check exploit availability → test in lab before production.'},
    {q:'What CTF platforms have you used for practice?',a:'Hiring managers love candidates who practice in their own time. Great platforms: HackTheBox (realistic machines, excellent for OSCP prep), TryHackMe (more guided, good for beginners), PicoCTF (beginner CTF), VulnHub (downloadable offline VMs), PortSwigger Web Security Academy (free, excellent for web). Mention specific machines or challenges you\'ve completed.'},
  ]},
  'dfir1': {title:'Junior DFIR Analyst', qs:[
    {q:'What is the difference between volatile and non-volatile evidence?',a:'Volatile: data lost when power is removed — RAM (running processes, network connections, encryption keys, logged-in users), routing tables, ARP cache. Non-volatile: persists after power off — disk storage, logs, registry, NVRAM. Collection order per RFC 3227: most volatile first. Start with RAM dump, then network state, then disk image. Never image disk before RAM if the system is on.'},
    {q:'What is chain of custody and why does it matter in forensics?',a:'Chain of custody documents every person who handled evidence, when, and what was done with it. Matters because: evidence admissibility in legal proceedings depends on demonstrating it was not tampered with, and it provides accountability. Practice: hash all evidence immediately (MD5 + SHA-256), document in writing, use write blockers, store securely. Even internal investigations benefit from proper chain of custody.'},
    {q:'What are Windows event log IDs you should know?',a:'Critical event IDs: 4624 (successful logon), 4625 (failed logon), 4648 (logon with explicit credentials), 4672 (admin privileges assigned), 4688 (process creation), 4698 (scheduled task created), 4768/4769 (Kerberos ticket requests), 4776 (NTLM authentication), 7045 (new service installed). 4688 with command line logging enabled is especially powerful for detecting malicious activity.'},
    {q:'What is memory forensics and what tools are used?',a:'Analyzing a memory dump to extract artifacts not available on disk: running processes, network connections, encryption keys, injected code, user credentials, clipboard contents. Primary tool: Volatility (open source, cross-platform). Workflow: identify OS profile → list processes (pslist, pstree) → find network connections (netscan) → dump suspicious process memory → scan for malware signatures (malfind). Rekall is an alternative.'},
    {q:'How would you approach investigating a suspected malware infection?',a:'Initial triage: identify affected systems and scope. Containment: isolate from network (preserve forensic state if possible). Collection: RAM dump, disk image, logs. Analysis: identify malware family (VirusTotal hash lookup, sandbox detonation), determine initial access vector (phishing email, exploit, RDP), trace execution (process tree, registry persistence, scheduled tasks), identify C2 communications (network connections, DNS queries). Timeline reconstruction is key.'},
    {q:'What is a write blocker and when do you use it?',a:'Hardware or software device that allows reading from a storage device while preventing any writes. Used whenever imaging evidence drives to prevent accidental modification. Hardware write blockers (Tableau, WiebeTech) are preferred in legal cases — they are more defensible in court than software blockers. Always image with a write blocker and verify hash before and after imaging.'},
    {q:'What is timeline analysis in DFIR?',a:'Creating a chronological record of events from multiple artifact sources to reconstruct what happened. Sources: file system timestamps (MACB — Modified, Accessed, Changed, Born), Windows event logs, registry timestamps, browser history, prefetch files, $MFT records. Tools: log2timeline/Plaso (creates timelines from multiple sources), Timesketch (visualization). Correlation across sources reveals the attack story.'},
    {q:'What are common persistence mechanisms on Windows?',a:'Registry Run keys (HKLM/HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run), scheduled tasks, services, startup folder, WMI subscriptions, DLL hijacking (dropping malicious DLL in app directory), COM object hijacking, BITS jobs, AppInit_DLLs, Winlogon helper entries. Key tool: Autoruns from Sysinternals — shows everything that runs at startup, color-coded for anomalies.'},
    {q:'What is Autopsy and how is it used?',a:'Open-source digital forensics platform with a GUI. Built on The Sleuth Kit. Used for: disk image analysis, file carving (recovering deleted files), timeline creation, keyword search, artifact extraction (browser history, email, registry), hash database lookups (known bad/known good). Good for junior analysts because the GUI reduces the command-line barrier. Commercial alternative: FTK, Magnet Axiom.'},
    {q:'How do you analyze a suspicious email for phishing or malware delivery?',a:'Never open attachments on a production system. Analysis steps: view raw headers (X-Originating-IP, SPF/DKIM/DMARC checks), check sender reputation, extract URLs and check in urlscan.io, VirusTotal, URLhaus. For attachments: check hash in VirusTotal, detonate in sandbox (Any.run, Hybrid Analysis, Joe Sandbox), use oletools for Office macro analysis, look for embedded URLs or payload droppers.'},
  ]},
  'soc2': {title:'SOC Analyst II / Tier 2 Analyst', qs:[
    {q:'How do you approach threat hunting and what distinguishes it from alert response?',a:'Alert response is reactive — you work known detections. Threat hunting is proactive — you hypothesize attacker behavior and search for evidence before alerts fire. Process: hypothesis (based on CTI or MITRE ATT&CK TTPs) → data collection plan → hunt using structured queries (Splunk, ELK) → document findings → create detection rules for any validated threat. Key: hunting produces new detections, not just validated alerts.'},
    {q:'Walk me through building a detection rule in your SIEM.',a:'Start with a specific threat or behavior to detect (e.g., lateral movement via PsExec). Identify data sources and log fields. Write the query (Splunk SPL or KQL). Test against historical data — check true positive rate. Set threshold to reduce noise. Define alert actions and severity. Document the rule with ATT&CK technique mapping. Schedule regular review. The best answers reference real rules you\'ve written.'},
    {q:'How do you reduce alert fatigue in your SOC?',a:'Risk-based alerting (weight alerts by asset criticality and user risk score), tune rules to eliminate known false positives, implement SOAR playbooks to auto-close low-fidelity alerts, tiered severity classification, and regular rule review cycles (monthly minimum). Measure MTTD and MTTR — if they\'re rising, alert fatigue is likely a contributing factor. Balance coverage with precision.'},
    {q:'Describe a complex incident you\'ve investigated and how you handled it.',a:'Behavioral question — have a story ready. Structure it: situation (what was the alert/tip), actions (what did you look at, what tools, what did you find), result (what was the outcome — contained, escalated, lessons learned). Quantify where possible: "found 3 additional compromised hosts," "reduced investigation time by 40% with a custom dashboard." Even lab/home lab investigations count.'},
    {q:'How do you use MITRE ATT&CK in your daily work?',a:'ATT&CK is a matrix of adversary TTPs organized by tactic (the why) and technique (the how). Daily uses: mapping detections to techniques (coverage analysis), pivot during investigations (what technique is this activity associated with? what comes next?), threat intel enrichment (which groups use this TTP?), purple team planning (which techniques have no coverage?). Knowing 10–20 specific technique IDs impresses interviewers.'},
    {q:'What is a detection engineering approach to building a security monitoring program?',a:'Detection as code: write detection rules in version-controlled code, test in staging before production, track coverage using ATT&CK Navigator, measure false positive rates, regularly review and retire stale rules. Sigma rules are the vendor-neutral standard. Good detection programs prioritize high-fidelity, specific detections over broad noisy ones. Balance: too few = missed detections, too many = alert fatigue.'},
    {q:'How do you investigate a suspected account compromise?',a:'Timeline construction: when did anomalous activity start? Authentication logs (successful and failed), source IPs and geolocation (impossible travel?), devices used (new device?), what was accessed and when, any privilege escalation? Reset credentials and all session tokens. Check for persistence (new email forwarding rules, authorized OAuth apps, added MFA devices). Notify the user and document.'},
    {q:'What is a SOAR platform and how does it improve SOC efficiency?',a:'Security Orchestration, Automation, and Response — automates repetitive analyst tasks through playbooks. Examples: auto-block IP in firewall when threat intel feed flags it, auto-pull endpoint data when alert fires, auto-send Slack notification with case details. Platforms: Cortex XSOAR, Splunk SOAR, Microsoft Sentinel playbooks. Reduces MTTR and allows L1 analysts to handle more volume. Best uses: high-volume, low-complexity alerts.'},
    {q:'Explain threat intelligence and how you use it operationally.',a:'TI provides context about adversaries, campaigns, and indicators. Types: strategic (trends, actor profiles — for CISOs), operational (campaigns, TTPs — for SOC leadership), tactical (IOCs: IPs, domains, hashes — for analysts). Operational use: enrich alerts with TI (is this IP a known C2?), block known bad indicators in firewalls/email gateways, update detection rules for new TTPs. Platforms: MISP, OpenCTI, ThreatConnect.'},
    {q:'How do you document and communicate incident findings to stakeholders?',a:'Two audiences: technical (IR report with full timeline, IOCs, TTPs, containment/eradication steps) and executive (one-page summary with business impact, what happened in plain language, what was done, what was found, and what the remediation plan is). Good communication accelerates response — decision-makers need to understand enough to approve containment actions quickly. Avoid jargon in executive communication.'},
  ]},
  'iam2': {title:'IAM Engineer', qs:[
    {q:'How would you design an enterprise IAM architecture from scratch?',a:'Start with the identity store (Active Directory or cloud IdP like Entra ID/Okta). Add SSO via SAML/OIDC for all applications. Implement MFA (phishing-resistant FIDO2 preferred). Layer in IGA (SailPoint, Saviynt) for provisioning/deprovisioning and access certification. Add PAM (CyberArk, BeyondTrust) for privileged accounts. Implement RBAC with least privilege. Build automated joiner-mover-leaver processes. Define monitoring and alerting for identity anomalies.'},
    {q:'What is the joiner-mover-leaver (JML) process and how do you automate it?',a:'JML covers the full identity lifecycle. Joiner: triggered by HR new hire event → create account → assign baseline role → grant application access → communicate credentials. Mover: role change → update group memberships → remove old access → grant new access (critical: don\'t accumulate). Leaver: termination → immediate disable → session revocation → access removal → archive period → deletion. Automation: IGA tool integrating with HRIS (Workday, SAP) as system of record.'},
    {q:'What is OAuth 2.0 and how does it differ from OIDC?',a:'OAuth 2.0 is an authorization framework — it grants applications access to resources on behalf of a user without sharing credentials. It issues access tokens. OIDC (OpenID Connect) adds authentication on top of OAuth — it issues identity tokens (ID tokens in JWT format) that tell the application who the user is. OAuth = authorization (what can this app do?). OIDC = authentication (who is this user?). Most modern SSO implementations use both together.'},
    {q:'How do you implement an access certification (recertification) campaign?',a:'Access certifications ensure users only retain access they still need. Process: extract all user entitlements from IGA → generate review campaigns by application owner or manager → reviewers approve or revoke each entitlement → automated enforcement of revocations in downstream systems → report on completion and exceptions. Cadence: quarterly for sensitive applications, annually for low risk. IGA tools: SailPoint, Saviynt, Omada.'},
    {q:'What is SCIM and how does it relate to IAM?',a:'System for Cross-domain Identity Management — a standard protocol for automating user provisioning between identity providers and applications. How it works: IdP (Okta, Entra ID) sends SCIM API calls to the application to create, update, or deactivate users. Benefit: eliminates manual provisioning, ensures timely deprovisioning, consistent attributes. Most modern SaaS applications support SCIM. Without it, you rely on slower JIT provisioning or manual CSV imports.'},
    {q:'Explain zero trust and how IAM is central to implementing it.',a:'Zero trust: never trust, always verify. IAM is the enforcement plane. Every access request requires: strong authentication (MFA, risk-based), device health verification (MDM compliance), least-privilege authorization (RBAC + just-in-time access), continuous monitoring (UEBA, CASB). Contrast with traditional perimeter model where anything inside the network was implicitly trusted. ZTA implementation: Conditional Access policies (Entra ID), ZTNA (Zscaler, Prisma Access).'},
    {q:'How do you manage service accounts securely?',a:'Service accounts are frequently over-privileged and never rotated — a major attack target. Best practices: use managed identities (Azure) or IAM roles (AWS) instead of static credentials where possible. For traditional service accounts: unique account per service (never shared), least privilege (specifically scoped, not Domain Admin), password vaulting in PAM tool (CyberArk), regular rotation (automated), monitor for anomalous logons, no interactive logon permissions.'},
    {q:'What is a federated identity and how does it work across organizations?',a:'Federation extends trust across organizational boundaries — a user in Org A can access resources in Org B using their Org A credentials. Mechanisms: SAML federation (classic enterprise B2B), Azure AD B2B (guest users in Entra ID), AWS cross-account IAM roles. Real use case: a contractor using their employer\'s credentials to access your systems. Key considerations: trust establishment, attribute mapping, access governance, and offboarding when the relationship ends.'},
    {q:'How do you detect and respond to a compromised privileged account?',a:'Detection signals: logons at unusual hours, from new locations, to unusual systems, privilege use that deviates from baseline, large data access volumes. Response: immediately disable the account and force session termination (do not just reset the password — attacker may have persistence). Identify what was accessed during compromise window. Check for persistence (new accounts created, service modifications). PAM tools: CyberArk, BeyondTrust — session recordings are invaluable here.'},
    {q:'What is FIDO2/WebAuthn and why is it considered phishing-resistant MFA?',a:'FIDO2 is a passwordless authentication standard using public-key cryptography. The private key never leaves the device. During authentication: the server sends a challenge → the device signs it with the private key → server verifies with stored public key. Phishing-resistant because: the signing is origin-bound (won\'t work on a fake domain), there\'s no shared secret to steal via phishing, and no OTP codes that can be intercepted. Methods: hardware security keys (YubiKey), passkeys (on device biometrics).'},
  ]},
  'cloud2': {title:'Cloud Security Engineer', qs:[
    {q:'How would you design a secure multi-account AWS architecture?',a:'AWS Organizations with SCPs (Service Control Policies) as guardrails. Account structure: management account (billing, SCPs only), security account (GuardDuty, Security Hub, CloudTrail aggregation), logging account (centralized S3 bucket for all logs), and workload accounts (dev, staging, prod separated). Networking: Transit Gateway with central inspection VPC. All accounts must enable GuardDuty, Config, CloudTrail. No root account usage.'},
    {q:'What is infrastructure drift and how do you prevent it?',a:'Drift occurs when deployed infrastructure differs from the IaC definition — usually from manual console changes. Prevention: enforce IaC-only changes through CI/CD pipeline, deny console access for production (IAM policies), use AWS Config to detect drift, enable CloudTrail to audit all manual changes, implement AWS Service Control Policies blocking console resource creation in prod accounts. Remediation: drift detection tools (Terraform Cloud, CloudFormation drift detection).'},
    {q:'Explain how you would implement least privilege IAM in AWS at scale.',a:'Organization-wide: SCPs at the OU level (preventive controls). Account-level: permission boundaries on IAM roles. Application-level: task roles with only required permissions. Human access: use IAM Identity Center (SSO) with permission sets, not individual IAM users. Audit: IAM Access Analyzer to identify unused permissions, IAM Credential Report for key age. Automation: run aws iam generate-service-last-accessed-details to trim unused permissions.'},
    {q:'How do you secure containers and Kubernetes in a cloud environment?',a:'Image security: scan with Trivy/Snyk in CI pipeline, use minimal base images, never run as root. Kubernetes: enable RBAC (no cluster-admin for workloads), use Network Policies to restrict pod-to-pod communication, enable Pod Security Standards, use service mesh (Istio) for mTLS between services. Runtime: Falco for anomaly detection, enable audit logging, restrict API server access. Secrets: use cloud secret manager (AWS Secrets Manager, Vault), not environment variables.'},
    {q:'What is CSPM vs CNAPP and how do they relate?',a:'CSPM (Cloud Security Posture Management): identifies misconfigurations in cloud infrastructure. CNAPP (Cloud Native Application Protection Platform): a broader platform combining CSPM + CWPP (workload protection) + container security + IaC scanning + runtime protection. CNAPP vendors: Wiz, Cortex Cloud, FortiCNAPP, Orca. The industry has moved from point tools toward unified CNAPP platforms because attackers cross boundaries between infrastructure, runtime, and application layers.'},
    {q:'How do you handle secrets management in a cloud-native environment?',a:'Never store secrets in: code, environment variables (visible in ECS/K8s task definitions), SSM Parameter Store without encryption, or unencrypted S3. Do use: AWS Secrets Manager or Azure Key Vault for application secrets (with automatic rotation), Hashicorp Vault for complex scenarios, cloud provider managed identities to eliminate static credentials entirely. In CI/CD: OIDC federation instead of long-lived service account keys.'},
    {q:'What is a cloud security incident and how do you respond to one?',a:'Common cloud incidents: exposed S3 bucket, compromised access key, cryptomining via overprivileged Lambda, compromised ECR container image. Response: containment first (disable access key, block IP in security group, isolate instance), preserve evidence (CloudTrail logs, VPC flow logs, GuardDuty findings — don\'t delete), investigate blast radius (what did the attacker access?), remediate and rotate credentials, conduct post-mortem, implement controls to prevent recurrence.'},
    {q:'What is eBPF and how is it used in cloud security?',a:'Extended Berkeley Packet Filter: allows running sandboxed programs in the Linux kernel without changing kernel source. Used in security for: real-time syscall monitoring without agent overhead, network traffic analysis, runtime container security (Falco uses eBPF), detecting privilege escalation and container escape attempts. Tools: Cilium (network security), Tetragon (runtime threat detection), Falco. Growing importance as containers and microservices reduce visibility.'},
    {q:'How would you implement a cloud security posture review for a new cloud environment?',a:'Initial assessment: enable core logging (CloudTrail, Config, VPC Flow Logs, GuardDuty). Run CIS Benchmark assessment (AWS Trusted Advisor, Security Hub CIS standard). Review IAM: root account usage, users without MFA, unused credentials, overly permissive roles. Check network: security groups open to 0.0.0.0/0, public S3 buckets, unencrypted data stores. Review: account contacts, billing alerts, and support plan. Prioritize findings by blast radius and exploitability.'},
    {q:'What is shift-left security and how do you implement it?',a:'Moving security earlier in the development lifecycle — from post-deployment testing to the developer\'s IDE and CI/CD pipeline. Implementation: pre-commit hooks (secrets scanning with git-secrets, Trufflehog), PR checks (SAST with Semgrep, IaC scanning with Checkov), pipeline gates (DAST, container scanning, dependency audits), developer security training and secure coding guidelines. Goal: find and fix issues when they\'re cheapest — before they reach production.'},
  ]},
  'senior-soc': {title:'Senior SOC Analyst / Threat Hunter', qs:[
    {q:'How do you build and mature a threat hunting program?',a:'Maturity model: Level 0 (no hunting, rely on automated alerts) → Level 1 (hypothesis-based, manual) → Level 2 (data-informed, moderate automation) → Level 3 (leading indicators, fully procedure-driven, generates new detections). Build process: secure data access (SIEM, EDR, network), define hypothesis methodology (ATT&CK-based), run initial hunts → document → convert successful hunts to automated detections. Measure: number of new detections created, threats found before alerting, MTTD reduction.'},
    {q:'Walk me through a complex threat hunt from hypothesis to detection.',a:'Example: hypothesis "adversary is using WMI for persistence based on recent threat intel about Cozy Bear TTPs." Data: Windows event logs (WMI activity — 5858, 5859, 5861), Sysmon (Event ID 20 WMI consumer). Hunt: query for WMI subscriptions created in the last 30 days → filter out known legitimate baseline → investigate anomalous ones → validate or dismiss. If validated: create permanent detection rule, write ATT&CK-mapped detection signature, update threat intel.'},
    {q:'How do you measure the effectiveness of your detection program?',a:'Key metrics: MTTD (Mean Time to Detect) — how long from initial compromise to detection, MTTR (Mean Time to Respond), detection coverage percentage against ATT&CK matrix, false positive rate per rule (tune anything >30%), detections created per quarter, percentage of incidents detected by humans vs. automated. Track trends over time — a rising MTTD indicates coverage gaps. Use ATT&CK Navigator to visualize coverage gaps.'},
    {q:'Describe your approach to adversary emulation and purple teaming.',a:'Purple team exercises run Red Team TTPs against real defensive controls with Blue Team observing and improving detections in real-time. Process: select target techniques (based on threat intel for your industry), Red Team executes one technique at a time, Blue Team checks whether detection fired and within what time, gaps become new detection engineering tasks. More efficient than traditional Red vs. Blue because failures immediately improve defenses.'},
    {q:'How do you stay current on emerging threats and translate that to detection?',a:'Sources: CISA KEV catalog (vulnerabilities being actively exploited), CTI platforms (MISP, OpenCTI), vendor threat reports (CrowdStrike, Mandiant, SentinelOne OverWatch), ISAC feeds for your sector, Twitter/X security community, security conferences (DEF CON, Black Hat, BSides). Workflow: see new TTP reported → check ATT&CK mapping → check if we have detection coverage → if not, create hunt hypothesis → build detection → deploy.'},
    {q:'How do you handle an incident where a nation-state actor is suspected?',a:'Escalation and communication first: notify CISO immediately, engage legal counsel, consider FBI/CISA notification (for critical infrastructure, mandatory). Do not tip off the adversary. Forensics: collect evidence carefully, preserve for legal proceedings (chain of custody). Beware of counter-forensics — sophisticated actors often clean up. Consider engaging a specialized DFIR firm with nation-state experience. Attribution is hard — focus on containment and eradication over attribution.'},
    {q:'What experience do you have with EDR platforms and how do you use them for detection?',a:'Know your platform deeply (CrowdStrike Falcon, SentinelOne, Carbon Black, Microsoft Defender). Advanced use: process injection detection (looking for anomalous parent-child process relationships), LSASS memory access patterns (credential dumping), hollow process detection, network connections from unusual processes. Custom IOAs/detection rules: CrowdStrike Fusion SOAR and custom indicators of attack. The best answers describe specific detections you\'ve written or tuned.'},
    {q:'How do you manage and tune a large-scale SIEM deployment?',a:'Content management: version control all detection rules (Sigma format → convert to vendor SPL/KQL), regular tuning cycles (monthly), retire stale rules, document every rule\'s purpose and ATT&CK mapping. Data management: tiered storage (hot/warm/cold), compression, selective collection (not everything needs to go to SIEM), normalization. Performance: separate search heads from indexers (Splunk), use accelerations/summaries for common searches. Cost management: filter noisy, low-value logs at collection time.'},
    {q:'What is your approach to onboarding a new data source into your SIEM?',a:'Process: identify what security value the source provides → determine log format and normalization requirements → write or adapt parser → test in dev environment → onboard with volume estimates → create initial detection use cases → document the source in the data dictionary → establish log health monitoring (alert if source stops sending). Common new sources: cloud provider logs, identity platform logs, WAF/CDN logs, OT/ICS logs.'},
    {q:'How do you mentor junior analysts while maintaining your own productivity?',a:'Structure: pair junior analysts with senior for case reviews (not just assignment dumps), create runbooks for common investigation types so they\'re empowered to investigate independently, hold regular 1:1s to discuss skill development, involve them in detection engineering and threat hunting (not just tier-1 queue work). Your productivity: block focused time, batch mentorship touchpoints, invest upfront in documentation that scales.'},
  ]},
  'sec-arch': {title:'Security Architect', qs:[
    {q:'How do you approach security architecture for a new enterprise application?',a:'Use a threat model first: identify assets, trust boundaries, data flows, and threats (STRIDE methodology). Design security controls at each layer: network (segmentation, TLS everywhere), identity (strong AuthN, least-privilege AuthZ, federation), application (input validation, secure coding, WAF), data (encryption at rest and in transit, DLP, classification), operations (logging, monitoring, patch management). Security architecture should be an enabler, not a blocker — work with development teams early.'},
    {q:'What frameworks do you use for security architecture?',a:'SABSA (Sherwood Applied Business Security Architecture): the most rigorous, business-aligned framework. TOGAF: enterprise architecture framework that security architecture plugs into. NIST CSF: Identify/Protect/Detect/Respond/Recover — good for program-level architecture. ZTA (NIST SP 800-207): zero trust architecture reference. NIST SP 800-53: control catalog for federal/FedRAMP environments. Real architects use multiple frameworks mapped to each other, not a single dogmatic approach.'},
    {q:'Explain zero trust architecture and how you would implement it in an enterprise.',a:'ZTA principles: verify explicitly (every request authenticated, authorized, encrypted), use least privilege access (JIT, JEA), assume breach (segment, monitor everything). Implementation path: identity (strong MFA + Conditional Access) → endpoints (MDM compliance + device health) → applications (ZTNA replacing VPN) → data (classification + DLP) → network (micro-segmentation). Tools: Microsoft Entra ID Conditional Access, Zscaler/Prisma Access for ZTNA, CrowdStrike + Intune for endpoint. It\'s a journey of 2–5 years, not a product you buy.'},
    {q:'How do you balance security requirements with business agility?',a:'Security architecture must enable business outcomes, not just restrict them. Techniques: secure by default patterns that developers can use without thinking (approved libraries, pre-built auth modules, IaC templates), self-service security tooling (developers run their own DAST scans), risk-tiered control frameworks (not every application needs the same controls), paved road approach (make the secure path the easy path). Friction that isn\'t justified by risk will be bypassed.'},
    {q:'What is a security reference architecture and why is it important?',a:'A security reference architecture (SRA) is a reusable, opinionated design for how security should be implemented across the organization. Components: network architecture patterns, identity architecture standards, cloud architecture blueprints, data protection standards. Importance: ensures consistency, reduces reinvention, accelerates secure design, provides a baseline for threat modeling. Best practice: publish SRA internally with implementation guides, review annually.'},
    {q:'How do you approach third-party and supply chain security architecture?',a:'Supply chain risk is a major architectural concern (SolarWinds, Log4j, XZ Utils). Architecture controls: software composition analysis (SCA) in CI/CD pipeline (Snyk, Dependabot), SBOM (Software Bill of Materials) generation, vendor security assessments before integration, network segmentation for third-party integrations (don\'t give vendors broad internal access), code signing and artifact integrity verification, monitor for third-party component vulnerabilities.'},
    {q:'Explain the architectural differences between monolithic and microservices security.',a:'Monolith: single perimeter, simpler AuthN/AuthZ, one attack surface, easier to audit. Microservices: distributed trust, service-to-service auth required (mTLS, service mesh like Istio), API gateway for external traffic, each service has its own attack surface, harder to audit. Additional microservices concerns: container security, secret management at scale, distributed logging and tracing, service-to-service authZ (SPIFFE/SPIRE for workload identity). Microservices security requires architectural discipline that monoliths don\'t.'},
    {q:'How do you document security architecture decisions?',a:'Architecture Decision Records (ADRs): document each significant decision with context (why we needed to decide), options considered, decision made, and consequences (trade-offs). Store in version control alongside the architecture. Also: threat model documents (updated when architecture changes), data flow diagrams (with trust boundaries), network architecture diagrams, and a security architecture runbook for operations. Documentation that isn\'t maintained is worse than none because it creates false confidence.'},
    {q:'How do you measure the effectiveness of your security architecture?',a:'Architecture-level metrics: percentage of applications covered by threat modeling, control coverage gaps identified in architecture review, time from architecture approval to implementation, number of security exceptions granted. Outcome metrics: incidents attributable to architectural weakness, mean time to contain (architectural segmentation effectiveness), patch time for critical vulnerabilities (architecture enabling or impeding patching). Board-level: cybersecurity program maturity score against framework (NIST CSF maturity levels).'},
    {q:'What is your experience with cloud security architecture across multiple providers?',a:'Key differences: AWS (IAM Roles/SCPs/Organizations, GuardDuty, Security Hub), Azure (Entra ID Conditional Access, Defender for Cloud, Sentinel), GCP (IAM, Security Command Center, Google SecOps). Common architecture: unified identity plane (federated from corporate IdP), centralized logging (cloud SIEM or SIEM connector), consistent policy enforcement (Terraform/IaC with security guardrails), CNAPP for posture management across all clouds. Avoid cloud-specific lock-in in security tooling where possible.'},
  ]},
  'soc-mgr': {title:'SOC Manager', qs:[
    {q:'How do you build and structure a SOC from scratch?',a:'Define mission and scope first (what are we protecting and what SLAs do we commit to?). Structure: Tier 1 (alert triage), Tier 2 (investigation), Tier 3 (hunting/engineering). Staffing: 5-7:1 T1 to T2 ratio is common. Tooling: SIEM, SOAR, EDR, TI platform, case management (TheHive, ServiceNow). Metrics framework from day 1. Key decisions: follow-the-sun vs. shifts, insource vs. MSSP for T1, specialization vs. generalist model.'},
    {q:'How do you handle analyst burnout and high turnover in a SOC?',a:'Root causes: alert fatigue (too many low-quality alerts), repetitive work without growth opportunities, lack of recognition, poor tooling. Interventions: ruthless alert tuning (reduce false positives), rotation through interesting work (threat hunting, detection engineering, not just queue work), clear career progression path, regular 1:1 development conversations, after-action reviews that are blameless. Turnover in security is expensive — replacement costs 1.5-2x salary. Prevention ROI is high.'},
    {q:'What metrics do you use to measure SOC performance?',a:'Operational: MTTD (Mean Time to Detect), MTTR (Mean Time to Respond/Resolve), alert volume, false positive rate, SLA compliance. Quality: escalation accuracy rate (T1 escalating the right things), incident closure quality score, cases requiring rework. Strategic: threats detected before business impact, coverage across ATT&CK techniques, security program maturity trend. Report differently to different audiences: CISO wants strategic metrics, shift leads want operational.'},
    {q:'How do you develop an incident response plan?',a:'IRP components: scope and purpose, roles and responsibilities (who declares an incident, who leads response, who communicates), classification framework (severity levels with response SLAs), response procedures by incident type (playbooks), communication plan (internal escalation, external notification, regulatory reporting requirements), evidence handling guidelines, and post-incident review requirements. Test the plan: tabletop exercises quarterly, full simulation annually. Plans not tested are plans that fail.'},
    {q:'How do you manage the relationship between the SOC and other IT/security teams?',a:'SOC should be a service provider with clear SLAs and feedback loops. Critical relationships: IR team (handoff process for major incidents), threat intel (consuming and producing intel), detection engineering (rule quality), IT operations (asset inventory, change management coordination to reduce false positives). Regular touchpoints: weekly operational sync, monthly metrics review, quarterly strategic alignment. Common failure: SOC operates as a silo, missing context from IT changes.'},
    {q:'How do you evaluate and select SIEM and SOAR technologies?',a:'Requirements first: data volume, log sources needed, use cases (compliance vs. detection vs. hunting). Evaluation criteria: detection content library, integration ecosystem, query language capability, scalability and cost model, vendor support quality. POC with your actual data — vendor demos use clean data. SOAR evaluation: playbook flexibility, integration catalog, low-code vs. code-heavy approach, maintenance burden. TCO matters more than license price — implementation and tuning costs are often 3-5x license.'},
    {q:'Describe your approach to tabletop exercises.',a:'Tabletop exercises simulate incident scenarios to test your plan, communication, and decision-making without real impact. Process: select realistic scenario (ransomware, insider threat, supply chain breach — relevant to your threat landscape), brief participants (no "correct" answers, goal is to find gaps), run the scenario with injects (time pressure, new information), debrief (what worked, what failed, action items with owners). Document and track action items to closure. Do this quarterly — different scenarios each time.'},
    {q:'How do you manage an MSSP relationship effectively?',a:'Define and enforce SLAs from day 1: MTTD, MTTR, escalation quality. Regular cadence: weekly operational review, monthly QBR. Common failure modes: MSSP escalates everything (high false positive rate, no learning), slow escalation (breach already contained before you know), knowledge gaps on your specific environment. Mitigations: knowledge transfer sessions, maintain threat model documentation for MSSP, dedicated MSSP account team that knows your environment, escalation quality scoring. Never outsource the thinking — MSSP handles volume, your team handles complexity.'},
    {q:'What is your philosophy on hiring and developing SOC analysts?',a:'Hire for curiosity and learning ability over current technical skill — cybersecurity knowledge can be taught, intellectual curiosity cannot. Diverse backgrounds are an asset (IT ops, networking, sysadmin, even non-technical backgrounds with aptitude). Development: structured onboarding with mentorship, clear competency framework for promotion, rotation through different SOC functions, conference attendance and training budget, support for certification pursuit. The best SOC managers produce analysts that get recruited away and take pride in it.'},
    {q:'How do you communicate the value of the SOC to executive leadership?',a:'Executives care about business risk, not security technology. Translate: "We detected and contained a ransomware intrusion before encryption began — estimated loss avoided: $2M based on industry averages" is better than "Splunk fired an alert on Event ID 4688." Use business metrics: incidents prevented, SLA performance, regulatory compliance status, comparison to industry benchmarks (e.g., industry average MTTD is 197 days; we\'re at 4 hours). The goal is budget and support — speak their language.'},
  ]},
  'ciso': {title:'CISO / VP of Security', qs:[
    {q:'How do you build a cybersecurity strategy that aligns with business objectives?',a:'Start with the business strategy, not security controls. Understand: what are the organization\'s top 3–5 strategic objectives this year? What are the top threats to those objectives (cyber, regulatory, operational)? Build a security program that protects what matters most. Map program investments to business risk reduction. Present to the board as risk-adjusted business outcomes, not technology initiatives. Review and update annually with business strategy cycle.'},
    {q:'How do you present cybersecurity risk to a board of directors?',a:'Board members are not technical — they are fiduciaries. What they need: current threat landscape (relevant to your industry), where we are relative to peer organizations and compliance requirements, top 3 risks and what we\'re doing about them, significant incidents (past and emerging), resource requests with ROI framing ("$500K investment reduces probability of a $10M ransomware event by 70%"). Use frameworks boards understand: NIST CSF maturity levels, insurance actuarial data. No acronyms without explanation.'},
    {q:'How do you measure the ROI of a security program?',a:'ROI in security is largely risk reduction, not revenue generation. Methods: risk quantification (FAIR methodology: probability × magnitude = annual loss expectancy; show how controls reduce ALE), incident cost avoidance (cost of incidents we prevented vs. program cost), cyber insurance premium reduction, regulatory fine avoidance, M&A due diligence readiness. Benchmarking: Gartner/Forrester peer data, industry ISAC benchmarks. Be honest that perfect ROI calculation is impossible — frame as risk management investment.'},
    {q:'How do you manage the CISO relationship with the CEO and CFO?',a:'CEO: build trust by being a business partner, not just a "no" function. Connect security investment to business outcomes. Brief regularly, not just after incidents. CFO: speak in financial risk language. Total Cost of Ownership vs. total risk. Cyber insurance as a data point. Budget requests with expected risk reduction. Key principle: the CISO who only shows up when things go wrong will always struggle for budget. Be part of business strategy conversations proactively.'},
    {q:'How do you structure a security organization as the company scales?',a:'Early stage (startup): CISO as player-coach, small team. Mid-market: functional specialization (SOC, GRC, AppSec, IAM). Enterprise: centers of excellence, dedicated security architecture, Red Team, dedicated compliance. MSSP for operational functions (T1 SOC) vs. insource for strategic functions (detection engineering, architecture). Reporting structure matters: CISO reporting to CTO has more technical influence but potential conflict of interest; reporting to CEO/CFO/CRO has more independence but requires more translation.'},
    {q:'What is your philosophy on security culture and how do you build it?',a:'Security culture is not awareness training — it\'s changing behaviors at scale. Real culture change requires: leadership visibly modeling secure behaviors, making secure behavior easy (remove friction from the right path), consequences (positive and negative) that are consistent and immediate, security embedded in processes (not bolted on). Metrics: phishing simulation click rates over time (trends matter, not absolute numbers), security behavior surveys, incident reports from employees (culture of reporting vs. hiding). Takes 2–3 years minimum — don\'t expect overnight results.'},
    {q:'How have you handled a major security incident as a senior leader?',a:'Leadership response: immediately stand up an incident command structure (clear roles, single commander, documented decisions), establish communication cadences (hourly during active incident, daily during recovery), manage external communications (legal counsel involved from first minute, PR team on standby), manage regulatory notification obligations (timelines vary: SEC 4 days for material incidents, GDPR 72 hours). Personally: maintain calm under pressure, make decisions with incomplete information, protect your team from pressure while driving resolution.'},
    {q:'How do you approach cyber insurance and what role does it play in your risk program?',a:'Cyber insurance transfers residual risk that can\'t be economically mitigated. Role: not a substitute for controls (insurers now require strong MFA, EDR, backup testing as conditions), complements the program by capping catastrophic loss. How to get better terms: strong security posture documentation, prior incident history, mature detection and response capabilities, regular policy review as threat landscape changes. Know what\'s covered: first-party (your costs) vs. third-party (liability to others), exclusions (war/nation-state carve-outs becoming common).'},
    {q:'What is your approach to managing the CISO\'s own career and executive presence?',a:'The CISO role has the shortest tenure of any C-suite position (~2.5 years average). Why: blamed for incidents they inherited, budget constrained and then blamed for outcomes, board relationship not established before incident. Mitigation: negotiate scope and resources before accepting, establish board relationship immediately, document inherited risks in writing, build cross-functional relationships. Executive presence: communicate in business language, build credibility outside your own team, be visible at industry events, and contribute to the broader security community.'},
    {q:'How do you handle the tension between security and developer velocity?',a:'False tension if approached correctly. Bad approach: security as gate at the end of development (causes delays and resentment). Good approach: shift-left security embedded in development (faster overall because finding issues early is 10-100x cheaper). Tactics: security champions in dev teams, pre-approved secure architecture patterns, security guardrails in CI/CD that are informative before being blocking, AppSec engineers embedded in product teams vs. central security reviews. Goal: developers think of security as a feature they ship, not a tax they pay.'},
  ]},

  'appsec2': {title:'AppSec Engineer (Mid)', qs:[
    {q:'How do you perform a threat model for a new feature?',a:"Use STRIDE or PASTA — identify assets, trust boundaries, data flows, then enumerate threats per component. Output: a threat model doc with mitigations assigned to engineering tickets."},
    {q:'What is the OWASP Top 10 and which is most commonly exploited?',a:"The OWASP Top 10 lists the most critical web application risks. Injection (SQLi, command injection) and Broken Access Control are historically most exploited. A01 Broken Access Control has been #1 since 2021."},
    {q:'Explain the difference between SAST, DAST, and IAST.',a:"SAST (Static Application Security Testing) analyzes source code without running the app. DAST (Dynamic) tests the running app from outside. IAST (Interactive) combines both by instrumenting the app at runtime. Each catches different vulnerability classes."},
    {q:'What is a secure SDLC and how do you embed security into it?',a:"A Secure SDLC integrates security gates at each phase: requirements (threat modeling), design (architecture review), development (SAST/code review), testing (DAST/pentest), deployment (IaC scanning), and maintenance (patch management, monitoring)."},
    {q:'How do you handle a developer who pushes code with a critical vulnerability to production?',a:"Immediate: assess exploitability and business impact, coordinate with engineering to patch or revert. Follow-up: blameless post-mortem, improve pipeline gate that missed the vulnerability, add detection rule. Goal is systemic improvement not punishment."},
    {q:'What are common API security vulnerabilities?',a:"OWASP API Security Top 10 covers: Broken Object Level Auth (BOLA/IDOR), Broken Authentication, Excessive Data Exposure, Lack of Rate Limiting, Broken Function Level Auth, Mass Assignment, Security Misconfiguration, Injection, Improper Asset Management, Insufficient Logging."},
    {q:'How would you build a security champions program?',a:"Identify volunteer engineers per team, provide quarterly training on AppSec topics, give them tools and access to AppSec team, recognize contributions. Champions act as the security conscience of their squad and reduce bottlenecks to the central AppSec team."},
    {q:'What is content security policy (CSP) and why does it matter?',a:"CSP is an HTTP response header that tells browsers which sources are trusted for scripts, styles, and other resources. It mitigates XSS by preventing inline script execution and unauthorized external scripts. Implemented via Content-Security-Policy header."},
    {q:'Walk me through a code review for SQL injection.',a:"Identify all database query construction points. Look for string concatenation with user input instead of parameterized queries or prepared statements. Check ORM usage for raw query methods. Verify stored procedures do not concatenate inputs. Flag any dynamic ORDER BY clauses."},
    {q:'How do you measure the effectiveness of your AppSec program?',a:"Key metrics: mean time to remediate critical vulns (MTTR), vulnerability density per KLOC, % of releases with completed security reviews, developer training completion, false positive rate in SAST/DAST tooling, number of vulns found in production vs pre-production."}
  ]},
  'pt2': {title:'Penetration Tester (Mid)', qs:[
    {q:'Walk me through a full external penetration test methodology.',a:"Phases: Reconnaissance (OSINT, subdomain enum, port scanning), Scanning/Enumeration (service fingerprinting, vulnerability scanning), Exploitation (CVE exploitation, misconfiguration abuse), Post-Exploitation (privilege escalation, lateral movement, data access), Reporting (executive summary + technical findings with PoC and CVSS scores)."},
    {q:'How do you perform privilege escalation on Linux?',a:"Check sudo rights (sudo -l), SUID/SGID binaries (find / -perm -4000), cron jobs writable by user, world-writable scripts run by root, kernel exploits, exposed credentials in config files, misconfigured services (NFS no_root_squash), PATH hijacking, and capabilities (getcap -r /)."},
    {q:'Explain how you would bypass an antivirus.',a:"Common techniques: custom payload obfuscation, encoding/encryption, process injection (hollowing, injection into legitimate processes), living off the land (LOLBins), staged payloads, custom C2 protocols to avoid signature detection. In an engagement, always disclose AV evasion to client and stay within RoE."},
    {q:'What is the difference between a vulnerability assessment and a penetration test?',a:"A vulnerability assessment identifies and ranks known vulnerabilities using automated scanning — it does not exploit them. A penetration test goes further: it chains vulnerabilities together to demonstrate real-world impact. VA is broader in scope; pentest is deeper and targeted."},
    {q:'How do you perform Active Directory reconnaissance?',a:"Use BloodHound/SharpHound for attack path mapping, PowerView/ldapdomaindump for domain enumeration, Kerbrute for user enumeration, check for AS-REP roastable accounts (no preauth required), enumerate GPOs, find misconfigured ACLs and delegation settings."},
    {q:'Explain Pass-the-Hash and how to defend against it.',a:"PtH abuses NTLM authentication by using a captured password hash directly without needing the plaintext. An attacker with SYSTEM access extracts hashes via Mimikatz and authenticates to other systems. Defenses: Credential Guard, disabling NTLM where possible, network segmentation, tiered admin model, Protected Users security group."},
    {q:'What is Kerberoasting and how is it detected?',a:"Kerberoasting requests service tickets (TGS) for service accounts with SPNs, then cracks them offline. No special privileges needed — any domain user can request TGS tickets. Detection: monitor for unusual volume of TGS-REQ for service accounts (Event ID 4769) especially from non-service account users."},
    {q:'How do you approach web application testing for a client?',a:"Start with passive recon (crawl, spider, JavaScript analysis), map all authentication and authorization flows, test OWASP Top 10 systematically, focus on business logic flaws unique to the application, test API endpoints separately. Use Burp Suite for intercepting/modifying requests. Document every finding with PoC steps."},
    {q:'What do you include in a pentest report?',a:"Executive Summary (non-technical business impact), Scope and methodology, Risk ratings (CVSS + business context), Finding details (description, evidence/screenshots, reproduction steps, remediation recommendation), Remediation roadmap prioritized by risk, Appendices (tool outputs, full scan results). Tailor executive summary for C-suite, technical details for engineering."},
    {q:'How do you stay current on offensive techniques?',a:"Follow exploit developers and researchers on Twitter/X and GitHub, read CVE advisories and PoC releases, practice on HackTheBox, TryHackMe, and VulnHub, participate in CTFs, read offensive security blogs (SpecterOps, harmj0y, s3cur3th1ssh1t), attend DEF CON and Black Hat talks."}
  ]},
  'grc2': {title:'GRC Analyst II (Mid)', qs:[
    {q:'How do you build an enterprise risk register?',a:"Identify risks through interviews, asset inventory, and threat intelligence. For each risk: document description, likelihood (1-5), impact (1-5), inherent risk score, existing controls, residual risk score, risk owner, and treatment plan. Prioritize top risks for executive reporting and quarterly review."},
    {q:'Walk me through a SOC 2 Type II audit.',a:"SOC 2 evaluates controls against Trust Services Criteria (Security, Availability, Processing Integrity, Confidentiality, Privacy). Type II covers a period (usually 12 months) vs. Type I (point in time). Process: scope definition, control implementation, readiness assessment, auditor observation period, auditor testing, and report issuance."},
    {q:'What is the NIST Cybersecurity Framework and how do you implement it?',a:"NIST CSF provides a risk-based approach across 5 functions: Identify (assets, risks), Protect (controls), Detect (monitoring), Respond (IR), Recover (BCP). Implementation: assess current state vs. target profile, identify gaps, prioritize remediation by business criticality and risk, build roadmap."},
    {q:'How do you conduct a third-party risk assessment?',a:"Tier vendors by data access and criticality. Use standardized questionnaires (VSA, SIG, CAIQ). Request evidence: SOC 2 reports, pen test summaries, security policies. Assess their controls against your requirements. Document risk acceptance or remediation requirements. Track reassessment dates."},
    {q:'Explain the difference between a policy, standard, procedure, and guideline.',a:"Policy: high-level mandate from leadership (what must be done). Standard: specific measurable requirements supporting policy (how it must be done). Procedure: step-by-step instructions for a specific task. Guideline: non-mandatory recommendations and best practices. Hierarchy: Policy > Standard > Procedure."},
    {q:'How would you approach getting ISO 27001 certified?',a:"Scope definition → gap assessment vs. Annex A controls → risk assessment and treatment plan → implement controls → develop required documentation (ISMS, Statement of Applicability, risk register) → internal audit → management review → Stage 1 audit (document review) → Stage 2 audit (controls testing) → certification → annual surveillance audits."},
    {q:'What is the difference between risk appetite and risk tolerance?',a:"Risk appetite is the overall level of risk an organization is willing to accept in pursuit of its strategy — a broad qualitative statement. Risk tolerance is the acceptable deviation from the risk appetite for a specific risk or metric — more quantitative (e.g., we tolerate up to 4 hours of system downtime per quarter)."},
    {q:'How do you manage a control gap identified in an audit?',a:"Document the gap formally, assign an owner, assess the risk exposure, define a remediation plan with timeline, implement compensating controls if remediation takes time, track progress in the risk register, report status to management, verify closure with evidence, update the audit findings log."},
    {q:'How do you present security risk to a non-technical executive?',a:"Translate technical findings to business impact: financial exposure, regulatory penalties, reputational damage, operational disruption. Use risk scoring in dollar terms where possible. Show heat maps and trend lines rather than technical details. Frame recommendations as business decisions with cost-benefit analysis."},
    {q:'What regulations most commonly affect U.S. enterprise security programs?',a:"PCI DSS (payment card data), HIPAA (healthcare), SOX (public company financial controls), GDPR/CCPA (privacy), CMMC (defense contractors), FedRAMP (federal cloud), SEC cybersecurity rules (public company disclosure), NYDFS 500 (NY financial services), state breach notification laws in all 50 states."}
  ]},
  'threat-intel': {title:'Threat Intelligence Analyst', qs:[
    {q:'What are the different types of threat intelligence?',a:"Strategic: high-level trends for executives (nation-state activity, industry targeting). Operational: campaign details for security managers (TTPs of active threat groups). Tactical: IOCs for analysts and automation (IPs, hashes, domains, YARA rules). Technical: detailed artifact analysis for incident responders."},
    {q:'How do you pivot on an indicator of compromise?',a:"Start with one IOC (e.g., a malicious IP). Pivot using VirusTotal, Shodan, RiskIQ/PassiveTotal, WHOIS, passive DNS, certificate transparency logs, and malware sandboxes. Look for shared infrastructure — same ASN, certificate, registrar, hosting provider. Build out the threat actor's infrastructure map."},
    {q:'Explain the Diamond Model of intrusion analysis.',a:"The Diamond Model frames intrusions around 4 features: Adversary (who), Capability (malware/tools), Infrastructure (C2 servers/domains), Victim (who was targeted). Edges show relationships. It helps analysts understand how changing one feature affects the others — adversaries can swap infrastructure but often reuse capabilities."},
    {q:'How do you map threat actor behavior to MITRE ATT&CK?',a:"Analyze incident reports, sandbox outputs, and malware samples to identify behaviors. Map each behavior to the most specific ATT&CK technique. Use ATT&CK Navigator to visualize coverage. Cross-reference with CTI reports from vendors (CrowdStrike, Mandiant, Recorded Future) to confirm mappings."},
    {q:'What is threat intelligence sharing and what platforms support it?',a:"Sharing threat data (IOCs, TTPs) across organizations improves collective defense. Standards: STIX 2.x (structured threat data format) and TAXII 2.x (transport protocol). Platforms: MISP (open source), OpenCTI, ThreatConnect, Anomali. Communities: ISACs (industry-specific), CISA AIS, FS-ISAC for financial."},
    {q:'How do you assess the reliability of a threat intelligence source?',a:"Use the Admiralty Scale: Source reliability (A-F: completely reliable to unreliable) and Information credibility (1-6: confirmed to cannot be judged). Evaluate: track record, corroboration by other sources, timeliness, specificity, and whether the source has a bias or commercial interest in the intelligence."},
    {q:'Walk me through analyzing a phishing email for threat intelligence.',a:"Extract headers (sender IP, relay path), analyze URLs (expand redirects, check domain age, passive DNS), detonate attachments in sandbox (CAPE, Any.run, Hatching Triage), extract malware IOCs (C2 URLs, mutexes, registry keys), identify credential harvesting kit, search for campaign reuse across VirusTotal/URLscan, attribute to known threat actor if possible."},
    {q:'What is the Cyber Kill Chain and how is it used in intelligence?',a:"Lockheed Martin's model maps attacker stages: Recon, Weaponization, Delivery, Exploitation, Installation, C2, Actions on Objectives. Intelligence value: earlier disruption is cheaper. Defenders try to detect at Delivery/Exploitation rather than Actions. Intelligence helps identify what stage attackers are at and what comes next."},
    {q:'How do you produce a finished intelligence product?',a:"Collection (gather raw data) → Processing (normalize, translate) → Analysis (assess credibility, patterns, attribution) → Production (write-up tailored to audience: executive brief vs. analyst report) → Dissemination (share via TIP, email, or briefing) → Feedback (did consumers find it actionable?). The intelligence cycle."},
    {q:'What are the signs that a threat actor is targeting your organization specifically?',a:"Spear phishing using org-specific content (employee names, org chart references, current events), reconnaissance activity in logs (unusual scanning patterns, credential stuffing on login pages), typosquatted domains registered near your domain, mentions in dark web forums or paste sites, C2 infrastructure with your org-specific beaconing strings."}
  ]},
  'dfir2': {title:'DFIR Analyst (Mid)', qs:[
    {q:'Walk me through your process for responding to a suspected ransomware incident.',a:"Contain immediately (isolate affected hosts from network without powering off), verify the incident (confirm ransomware vs. other encryption), identify patient zero and initial access vector, preserve volatile evidence (memory dump if possible before isolation), assess blast radius (what systems/data are impacted), notify leadership and legal, begin eradication and recovery from clean backups, produce post-incident report."},
    {q:'How do you perform memory forensics and what can you find?',a:"Use Volatility 3 or Rekall on a memory image. Key artifacts: running processes and parent-child relationships (detect process injection, hollow processes), network connections (spot C2 beaconing), loaded DLLs and modules (find injected code), registry hives loaded in memory, plaintext credentials (in some cases), encryption keys, and evidence of fileless malware."},
    {q:'What Windows event IDs are most useful in incident response?',a:"4624/4625 (logon success/failure), 4648 (explicit credential logon), 4688 (process creation — enable command line logging), 4698/4702 (scheduled task created/modified), 4720/4726 (user account created/deleted), 7045 (new service installed), 4776 (credential validation), 4768/4769 (Kerberos TGT/TGS requests), 1102 (audit log cleared)."},
    {q:'How do you investigate lateral movement in an environment?',a:"Review authentication logs for Pass-the-Hash patterns (NTLM auth from unusual sources), check for PsExec, WMI, or RDP usage, analyze scheduled task creation across multiple hosts, review service installation logs (Event 7045), correlate login timestamps across systems with Splunk/ELK, use EDR timeline views to trace process execution chains."},
    {q:'What is timeline analysis and how do you build one?',a:"Timeline analysis correlates artifacts from multiple sources (filesystem $MFT, Windows registry LastWrite times, Event Logs, prefetch, browser history, LNK files) into a chronological view of attacker activity. Tools: log2timeline/Plaso for automated super-timelines, Timesketch for visualization, manually using Excel pivot tables for simpler cases."},
    {q:'How do you handle a situation where you suspect an insider threat?',a:"Involve HR and Legal immediately — insider threats have legal and HR implications distinct from external breaches. Collect evidence quietly without alerting the suspect (use read-only forensic copies). Document everything with chain of custody. Avoid using the suspect's systems or accounts for investigation. Follow the org's insider threat policy and legal counsel guidance."},
    {q:'Explain how you would investigate a compromised AWS account.',a:"Disable compromised IAM keys immediately, review CloudTrail for all API calls from the compromised credentials (last 90 days), check for new IAM users/roles created, review S3 bucket policy changes, look for new EC2 instances (especially crypto miners), check for Lambda functions or Route53 changes, review GuardDuty findings, and determine initial access vector (exposed key in code, phishing, etc.)."},
    {q:'What is anti-forensics and how do you detect it?',a:"Anti-forensics techniques: timestomping ($STANDARD_INFORMATION vs $FILE_NAME timestamp discrepancies), log clearing (Event 1102, gaps in log sequences), secure file deletion (overwriting), use of encrypted channels (TLS 1.3 C2), living off the land to avoid malware artifacts. Detection: timestamp anomalies in MFT, event log gaps, presence of anti-forensic tools in prefetch, EDR telemetry that persists beyond disk clearing."},
    {q:'How do you preserve digital evidence to maintain chain of custody?',a:"Use write blockers (hardware or software like FTK Imager) for disk acquisition, document hash values (MD5/SHA-256) of all evidence immediately after collection, record who handled each piece of evidence and when, store originals in a secure location, work only on forensic copies, document all actions in a case notes log with timestamps."},
    {q:'What is the difference between incident response and digital forensics?',a:"Incident Response focuses on minimizing business impact through rapid containment, eradication, and recovery — speed is prioritized. Digital Forensics focuses on thorough evidence preservation and analysis to reconstruct what happened — integrity and defensibility in legal proceedings is prioritized. In most incidents you need both, but the balance depends on whether litigation or attribution is a goal."}
  ]},
  'senior-eng': {title:'Senior Security Engineer', qs:[
    {q:'How do you design a zero trust network architecture?',a:"Eliminate implicit trust based on network location. Key pillars: strong identity verification for every access request (MFA, device health), microsegmentation (limit lateral movement), least privilege access, continuous monitoring and validation. Implementation: replace VPN with ZTNA (Zscaler, Prisma Access), enforce device posture checks, implement identity-aware proxies, log all access for anomaly detection."},
    {q:'Walk me through selecting and deploying an EDR platform.',a:"Requirements: platform coverage (Windows/Mac/Linux/cloud), detection quality (MITRE ATT&CK evaluations), alert fidelity (false positive rate), response capabilities (isolation, remediation), integration with SIEM/SOAR, scalability, and cost. Pilot with 500 endpoints across different OS types, evaluate detection coverage vs. ATT&CK framework, measure analyst workflow efficiency before enterprise rollout."},
    {q:'How do you build a security metrics program?',a:"Identify stakeholder audiences (CISO needs strategic metrics, SOC manager needs operational). CISO-level: risk reduction trend, MTTD/MTTR, compliance posture, vulnerability age by severity. Operational: alert volume, false positive rate, patch coverage, mean time to patch critical vulns. Avoid vanity metrics. Use a dashboard (Splunk, Grafana) for real-time visibility."},
    {q:'Explain how TLS works and common misconfiguration issues.',a:"TLS provides authentication (server certificate), confidentiality (encryption), and integrity (HMAC). Handshake: client hello (cipher suites) → server hello + cert → key exchange → session keys derived. Common misconfigs: expired or self-signed certs, weak cipher suites (RC4, 3DES), TLS 1.0/1.1 enabled, missing HSTS headers, certificate pinning bypasses."},
    {q:'How do you approach securing a hybrid cloud environment?',a:"Inventory all assets across on-prem and cloud. Extend identity governance (SSO, PAM) to cloud. Implement CSPM for cloud misconfiguration monitoring. Ensure logging from both environments flows into a single SIEM. Apply consistent network segmentation principles. Use infrastructure as code scanning to prevent misconfigs at deployment. Monitor for cloud-specific attack patterns (SSRF, metadata service abuse)."},
    {q:'What is your approach to vulnerability management at scale?',a:"Prioritize by exploitability (EPSS score) and business criticality rather than CVSS alone. Integrate scanner APIs with CMDB for asset context. Define SLAs: Critical = 24-72h, High = 7-14 days, Medium = 30 days. Automate patch deployment where possible (WSUS, Ansible, AWS SSM). Track KPIs: mean age of open vulns by severity, patch coverage %, compliance rate."},
    {q:'How do you handle a zero-day vulnerability affecting your environment?',a:"Assess exploitability and exposure (is it internet-facing?). Apply emergency mitigations immediately (WAF rules, network segmentation, disable affected service if viable). Monitor for exploitation attempts in logs and EDR. Coordinate with vendor for emergency patch. If a patch is unavailable, implement compensating controls and increase monitoring. Communicate timeline to leadership."},
    {q:'What are common PKI failures and how do you prevent them?',a:"Weak CA key protection (HSMs required for root CA), certificate sprawl (no inventory → expired certs cause outages), weak signing algorithms (MD5/SHA-1 deprecated), no certificate transparency logging, overly broad SAN fields, mismanaged certificate revocation (CRL/OCSP). Prevention: certificate lifecycle management platform (Venafi, HashiCorp Vault PKI), automated renewal (Let's Encrypt + ACME), regular CA audits."},
    {q:'Describe a complex security architecture decision you made and the trade-offs.',a:"Strong answer structure: context (what problem you were solving, scale, constraints), options considered with pros/cons, decision criteria used, what you chose and why, how you measured success, and what you learned. Interviewers want to see systems thinking, ability to balance security with usability/performance, and communication skills."},
    {q:'How do you stay current with the threat landscape as a security engineer?',a:"Daily: CISA KEV alerts, vendor security advisories, CVE feeds for technologies in use. Weekly: SANS Internet Storm Center, security newsletters (tl;dr sec, Risky Biz). Quarterly: review MITRE ATT&CK updates. Annually: Verizon DBIR, SANS Top 25, CrowdStrike/Mandiant threat reports. Participate in CTFs and internal red/purple team exercises."}
  ]},
  'senior-iam': {title:'Senior IAM Engineer', qs:[
    {q:'How do you design an enterprise identity governance program?',a:"Start with authoritative source of truth (HR system as master). Map all applications and their access models. Implement joiner-mover-leaver automation via IGA platform (SailPoint, Saviynt). Define role model (RBAC or ABAC), implement access certifications (quarterly for privileged, annual for standard). Build separation of duties ruleset. Report compliance metrics to audit committee."},
    {q:'Explain the difference between SAML, OAuth 2.0, and OIDC.',a:"SAML: XML-based, purpose-built for enterprise SSO/federation, uses assertions. OAuth 2.0: authorization framework for delegated resource access, issues access tokens, not designed for authentication. OIDC (OpenID Connect): authentication layer built on OAuth 2.0, adds ID tokens (JWTs) with user identity claims. Enterprise SSO: SAML. Modern web/mobile apps: OIDC/OAuth. All three enable federated identity but serve different use cases."},
    {q:'How do you implement a PAM program from scratch?',a:"Phase 1: Discovery (find all privileged accounts across all systems — AD, servers, databases, network devices, cloud). Phase 2: Vault everything (onboard to PAM platform, rotate all passwords). Phase 3: Session recording (enable for all privileged sessions). Phase 4: JIT access (eliminate standing privilege, require approval workflow). Phase 5: Governance (review access quarterly, generate reports for auditors)."},
    {q:'What is SCIM and how does it improve IAM?',a:"System for Cross-domain Identity Management — an open standard REST API for automated user provisioning/deprovisioning between IdP and applications. SCIM eliminates manual CSV uploads and manual deprovisioning. Benefits: real-time sync (user disabled in IdP → deprovisioned in all apps within seconds), reduces orphaned accounts, standardizes user data schema across apps."},
    {q:'How do you approach securing service accounts and non-human identities?',a:"Inventory all service accounts (often 3-5x more than human accounts). Eliminate shared service accounts. Apply least privilege — no Domain Admin for service accounts. Vault passwords in PAM. Use managed identities in cloud (Azure MSI, AWS IAM roles for EC2) instead of long-lived static keys. Monitor for anomalous behavior from service accounts. Enforce password rotation."},
    {q:'Explain passwordless authentication and your recommendation for enterprise adoption.',a:"Passwordless uses something you have (hardware key, device) + something you are (biometric) instead of passwords. Options: FIDO2 hardware keys (YubiKey — strongest, phishing-resistant), platform passkeys (Windows Hello, Face ID — convenient, phishing-resistant), push MFA (Duo/Okta Verify — better than TOTP but still phishable). Recommendation: pilot hardware keys for privileged users and high-risk roles first, roll out passkeys broadly."},
    {q:'How do you manage the IAM aspects of a cloud migration?',a:"Map on-prem identities to cloud IAM (federate existing IdP to cloud via SAML/OIDC), implement cloud-native IAM controls (AWS IAM roles, Azure RBAC), enable just-enough-access (use permission boundaries, SCPs in AWS), migrate service accounts to managed identities, deploy CIEM (Cloud Infrastructure Entitlement Management) to find overprivileged cloud IAM, continuously monitor with CloudTrail/Entra audit logs."},
    {q:'What is the JML lifecycle and how do you automate it?',a:"Joiner: new employee → HR system triggers provisioning workflow → create accounts + assign role-based entitlements + provision equipment → notify user. Mover: transfer → trigger access review → remove old role entitlements + add new + audit for orphaned access. Leaver: termination → immediate disable (same day) → access revocation across all systems → archive accounts for defined retention → remove after retention period."},
    {q:'How do you handle an investigation into a compromised privileged account?',a:"Immediately disable the account (do not just reset password — attacker may have persistence). Collect audit logs from PAM (session recordings, command logs). Check for new accounts created, permission changes, data accessed. Rotate all credentials the account had access to. Review for lateral movement from that identity. Determine root cause (phishing, credential exposure, insider). Implement additional MFA/controls before reactivating."},
    {q:'What IAM metrics do you report to leadership?',a:"Orphaned accounts (accounts with no active employee) — should be near zero. Access certifications completion rate and findings. Mean time to provision/deprovision (benchmark: deprovisioning should be same-day). PAM coverage — % of privileged accounts vaulted. MFA adoption rate. Privileged account count trend. Failed login attempts (credential stuffing indicator). Time since last privileged account review."}
  ]},
  'senior-cloud': {title:'Senior Cloud Security Engineer', qs:[
    {q:'How do you design a multi-account AWS security architecture?',a:"Use AWS Organizations with SCPs to enforce security guardrails centrally. Dedicated accounts for: security tooling (GuardDuty master, Security Hub, CloudTrail), logging (centralized S3 log bucket with object lock), shared services, and workload accounts. Implement AWS Control Tower for account vending. Centralize security findings in Security Hub with custom aggregation rules."},
    {q:'What is the shared responsibility model and where do customers most often fail?',a:"AWS/Azure/GCP own security OF the cloud (physical, hypervisor, network infrastructure). Customer owns security IN the cloud (IAM, data encryption, network config, OS patching). Most failures: over-permissive IAM (wildcard actions), public S3 buckets, unencrypted data at rest, missing logging (CloudTrail off), unpatched EC2 instances, exposed metadata service (SSRF to IMDSv1)."},
    {q:'How do you implement least privilege at cloud scale?',a:"Start with Permission Analyzer/IAM Access Analyzer to find unused permissions. Use AWS IAM Access Analyzer for resource-based policy analysis. Implement permission boundaries on all developer roles. Enforce SCPs blocking dangerous actions (disable public S3, require MFA for root). Use CIEM tools (Wiz, Orca) to continuously detect and rightsize overprivileged identities. Quarterly entitlement reviews."},
    {q:'What is CNAPP and how does it differ from CSPM?',a:"CSPM (Cloud Security Posture Management) focuses on misconfiguration detection and compliance across cloud resources. CNAPP (Cloud Native Application Protection Platform) is broader — combines CSPM, CWPP (workload protection), CIEM (entitlement management), container security, and IaC scanning in a unified platform. Market leaders: Wiz, Palo Alto Cortex Cloud, Orca, FortiCNAPP."},
    {q:'How do you secure Kubernetes workloads?',a:"Namespace-based isolation, RBAC with minimal permissions, Pod Security Standards (enforce restricted profile), network policies (deny all by default, allow explicitly), image scanning in CI pipeline (Trivy, Snyk), runtime protection (Falco, Aqua), secrets management (Vault, external-secrets-operator — never mount secrets as env vars), audit logging, admission controllers (OPA/Gatekeeper for policy enforcement)."},
    {q:'Explain how you approach secrets management in cloud-native environments.',a:"Never hardcode secrets or commit to source control. Use cloud-native secret stores (AWS Secrets Manager, Azure Key Vault, GCP Secret Manager) or HashiCorp Vault. Rotate secrets automatically. Use service accounts/managed identities for app-to-service auth instead of static keys. Implement IRSA (IAM roles for service accounts) in EKS. Monitor for secret exposure in logs and environment variables."},
    {q:'What is an SSRF attack in cloud environments and how is it mitigated?',a:"SSRF (Server-Side Request Forgery) tricks a server into making requests to internal resources. In cloud, the critical target is the Instance Metadata Service (IMDS) — attackers can retrieve IAM credentials via http://169.254.169.254. Mitigations: require IMDSv2 (uses token-based session, not susceptible to simple SSRF), block IMDS access for containers that don't need it, use VPC endpoint policies, WAF rules blocking metadata IP in responses."},
    {q:'How do you respond to a compromised cloud workload?',a:"Isolate the instance (quarantine security group — no inbound/outbound except to forensics host), capture volatile state (memory dump if possible, system logs, network connections), preserve disk snapshot before termination, terminate and replace (infrastructure is immutable — don't forensic in production), analyze snapshot in isolated environment, review CloudTrail for blast radius, rotate all credentials accessible from that workload."},
    {q:'What is infrastructure drift and how do you prevent it?',a:"Drift is when live cloud infrastructure diverges from its IaC definition — manual console changes, hotfixes, or unauthorized modifications. Prevention: enforce IaC-only changes (block console access via SCPs where feasible), implement drift detection (Terraform Cloud/Atlantis drift detection, AWS Config rules), require all changes through PR-reviewed IaC pipelines, use immutable infrastructure patterns."},
    {q:'How do you implement cloud security monitoring and alerting?',a:"Enable CloudTrail (all regions, all services), VPC Flow Logs, and S3 access logging. Send all logs to centralized SIEM (Splunk, Sentinel, Elastic). Enable GuardDuty (threat detection), Security Hub (aggregated findings), Macie (data classification). Build custom detection rules for: IAM key creation, public resource exposure, anomalous API calls, root account usage, cross-account role assumptions to unknown accounts."}
  ]},
  'senior-pt': {title:'Senior Penetration Tester', qs:[
    {q:'How do you scope and manage a complex penetration testing engagement?',a:"Define scope precisely in RoE: target systems/IPs, out-of-scope systems, testing windows, escalation contacts, emergency stop procedures. Kick-off meeting with client to align on objectives (compliance vs. risk discovery). Maintain a testing log. Daily check-ins for extended engagements. Immediately notify client of critical findings before final report — do not let a P1 sit for 2 weeks."},
    {q:'Walk me through a red team engagement methodology.',a:"Phases: Planning (objectives, TTP selection based on threat model), Reconnaissance (OSINT, infrastructure mapping), Initial Access (phishing, external vulns, physical — if in scope), Post-Exploitation (privilege escalation, credential harvest, lateral movement), Objective Achievement (data exfiltration, C2 persistence, domain dominance), Deconfliction, and Reporting (executive brief + technical report + improvement roadmap)."},
    {q:'What is adversary emulation and how does it differ from pentesting?',a:"Adversary emulation specifically replicates the behaviors of a known threat actor (e.g., APT29) using their documented TTPs from ATT&CK. Standard pentesting tests for all exploitable vulnerabilities. Emulation tests whether your defenses can detect and respond to a specific realistic adversary. It requires a threat intelligence feed and ATT&CK mapping. Outputs include detection gap analysis by TTP, not just vuln list."},
    {q:'How do you bypass multi-factor authentication in a red team engagement?',a:"Common techniques (authorized engagements only): MFA fatigue/bombing (flood Authenticator push notifications until user accepts), adversary-in-the-middle phishing (Evilginx2, Modlishka to capture session tokens in real time), SIM swapping social engineering, OTP interception via phishing. Phishing-resistant MFA (FIDO2/passkeys) defeats most of these. Findings should drive client toward phishing-resistant MFA adoption."},
    {q:'Explain your process for developing custom malware for a red team operation.',a:"Write implant in a language that avoids common signatures (Go, Nim, or C++). Implement custom C2 protocol over HTTPS/DNS. Use payload staging to minimize on-disk signature. Implement sleep jitter and environmental keying (only execute in target domain). Test against target's specific EDR in a lab. Obfuscate strings and API calls. All development must be within engagement contract scope with written authorization."},
    {q:'How do you approach social engineering in an authorized engagement?',a:"Define specific pretexts and approval from client before execution. Common scenarios: IT helpdesk impersonation (password reset), vendor impersonation, executive impersonation (BEC simulation). For phishing: clone legitimate landing pages, use typosquatted or look-alike domains registered well in advance, track click/credential submission rates. Vishing: script out the call flow, record with consent. Debrief employees post-engagement."},
    {q:'How do you find and chain vulnerabilities for maximum impact?',a:"Look for vulnerability chains rather than isolated findings: combine a low-severity info disclosure with an IDOR to reach a critical outcome. Classic chains: SSRF + IMDS → cloud credential theft, XXE → internal file read + credential leak → RCE, stored XSS + CSRF bypass → account takeover. Business logic flaws are often the highest value — they require deep application understanding, not just automated scanning."},
    {q:'What tools make up your red team toolkit?',a:"Reconnaissance: Shodan, Amass, OSINT Framework, Maltego. Initial Access: GoPhish (phishing), Evilginx2 (AITM), Metasploit, custom implants. Post-Exploitation: Cobalt Strike/Sliver/Havoc C2, BloodHound (AD paths), Mimikatz, Rubeus, SharpHound. Lateral Movement: PsExec, WMI, RDP, CrackMapExec. Evasion: custom packers, process injection techniques. Web Testing: Burp Suite Pro."},
    {q:'How do you write an executive-level penetration test report?',a:"Executive Summary (1-2 pages max): overall risk rating, top 3 findings in business language, remediation priority roadmap. Avoid technical jargon in exec section. Technical sections: finding detail (title, CVSS score, description, evidence with screenshots, reproduction steps, remediation steps). Include an attack path narrative showing how findings chain together. Appendices: methodology, scope, tools used."},
    {q:'What is your process for responsible disclosure when you find critical vulnerabilities?',a:"For authorized engagements: notify client immediately for critical findings — do not wait for final report. Include reproduction steps and suggested remediation. For bug bounties: follow program's disclosure policy, report through designated channel, give reasonable remediation timeline (90 days is standard) before public disclosure. CVE assignment if it's a vendor product vulnerability. Never publish PoC before patch is available if lives or critical infrastructure at risk."}
  ]},
  'senior-appsec': {title:'Senior AppSec Engineer', qs:[
    {q:'How do you design and run a security champions program at scale?',a:"Recruit 1 champion per engineering squad (voluntary but incentivized). Training: quarterly AppSec workshops, access to OWASP resources and internal AppSec team. Responsibilities: triage SAST findings for their repo, conduct peer security code reviews, represent security in sprint planning. Recognition: security champion certification, public acknowledgment. Champions scale AppSec coverage 10-20x vs. a small central team alone."},
    {q:'How do you prioritize which vulnerabilities to fix when you have limited engineering capacity?',a:"Risk-based prioritization: CVSS + exploitability (EPSS score) + business criticality of the affected asset + presence of existing compensating controls. Use a risk scoring matrix. Critical/High with public exploits on production internet-facing systems = immediate. Automate low-severity fixes where possible (dependency updates, header additions). Involve engineering leads in prioritization to build alignment."},
    {q:'Explain supply chain security risks in software development.',a:"Attack vectors: compromised open-source dependencies (SolarWinds-style, xz utils backdoor), typosquatted packages (malicious npm/PyPI packages with similar names), compromised build environments (CI/CD pipeline attacks), malicious code in legitimate package updates. Mitigations: SCA tools (Snyk, Dependabot), pin dependency versions + verify hashes (SLSA framework), sign artifacts (Sigstore), scan CI/CD configurations, review supply chain for critical dependencies."},
    {q:'How do you integrate security into a CI/CD pipeline?',a:"Pre-commit hooks: SAST scan, secret detection (Gitleaks, detect-secrets). PR stage: SAST, SCA (dependency vulnerabilities), IaC scanning (Checkov, tfsec). Build stage: container image scanning (Trivy, Grype), SBOM generation. Deploy stage: DAST against staging environment, compliance checks. Post-deploy: runtime monitoring, DAST scheduled scans. Fail builds on critical/high findings with clear developer feedback."},
    {q:'What is your approach to API security testing?',a:"Authentication: test for auth bypass, token prediction, JWT weaknesses (algorithm confusion, none algorithm). Authorization: test every endpoint for IDOR/BOLA, horizontal and vertical privilege escalation, broken function-level auth. Input validation: injection in all parameters (SQL, command, SSTI, GraphQL introspection), excessive data exposure (API returns more data than needed). Rate limiting: test for brute force on auth endpoints. Use Burp Suite + custom scripts."},
    {q:'How do you build a threat model for a complex microservices architecture?',a:"Use STRIDE per service and per inter-service communication channel. Map all trust boundaries — external API, service-to-service calls (mTLS? Auth token?), database access, third-party integrations. Data flow diagrams for each sensitive data path. Focus on: authentication between services, secrets management, network exposure, blast radius if a service is compromised. Output: risk-ranked findings mapped to architecture components."},
    {q:'What secure coding standards do you enforce and how?',a:"OWASP Secure Coding Practices as baseline. Language-specific: CERT C/C++, Google Java Style for Java, PEP 8 + Bandit for Python. Enforcement: mandatory SAST in CI pipeline, peer code review checklist with security items, linting rules configured in IDE (SonarLint), training developers on language-specific pitfalls. Work with engineering leads to embed in team standards rather than imposing externally."},
    {q:'How do you measure AppSec program ROI to justify budget?',a:"Metrics that resonate with leadership: cost avoided (average breach cost in industry $4.4M vs. AppSec program cost), vulnerability trend over time (are we finding more in SDLC vs. production?), mean time to remediate critical vulns, % of releases with completed security review, reduction in pen test findings year over year. Show progress toward security maturity model targets."},
    {q:'Walk me through handling a critical vulnerability disclosure from a security researcher.',a:"Acknowledge within 24 hours (builds researcher trust and goodwill). Validate the report (reproduce in test environment). Assess severity (CVSS + business impact). Assign fix to engineering with priority SLA. Communicate remediation timeline to researcher. Deploy fix. Verify remediation. Issue CVE if applicable. Public disclosure after patch (coordinate timing with researcher). Consider bug bounty if not already in program. Recognize researcher credit if they consent."},
    {q:'What do you look for in a security code review for authentication logic?',a:"Password storage (bcrypt/Argon2 vs. MD5/SHA-1 or plaintext), session token entropy and rotation on login/logout/privilege change, account lockout logic (brute force protection), MFA implementation (TOTP correctly validated? Time window appropriate?), password reset flows (token entropy, expiration, single-use enforcement), remember-me functionality (secure cookie attributes), OAuth flow security (state parameter, redirect URI validation)."}
  ]},
  'senior-grc': {title:'Senior GRC Analyst', qs:[
    {q:'How do you build and manage an enterprise risk management (ERM) program?',a:"Establish risk governance structure (CISO owns, board audit committee oversees). Develop risk taxonomy and scoring methodology (likelihood × impact matrix). Conduct annual risk assessment using interviews, threat intel, and control testing. Maintain risk register with quarterly updates. Report top risks to board via heat map. Track remediation plans and residual risk acceptance by risk owners. Integrate with business strategy planning cycle."},
    {q:'How do you manage multiple compliance frameworks simultaneously without duplicating effort?',a:"Use a common controls framework (UCF or NIST CSF as backbone). Map all framework requirements to a master control library — each control has evidence artifacts that satisfy multiple frameworks simultaneously. Tools: Archer, ServiceNow GRC, Tugboat Logic. This approach reduces audit evidence collection by 60-70% compared to treating each framework separately. Key: maintain a single evidence repository."},
    {q:'Explain how you would prepare an organization for its first ISO 27001 certification.',a:"Gap assessment vs. Annex A controls → risk assessment (ISO 27005 methodology) → define risk treatment plan → develop ISMS documentation (scope, policy, SoA, risk register) → implement controls → conduct internal audit → management review → Stage 1 (document review audit) → Stage 2 (controls testing) → certification. Timeline: 12-18 months for mature orgs; 18-24 months for first-time. Ongoing: annual surveillance audits, 3-year recertification."},
    {q:'How do you run an effective tabletop exercise?',a:"Select scenario based on top organizational risks (ransomware, insider threat, supply chain attack). Define objectives: test IR plan, communications, decision-making under pressure. Invite: CISO, CTO, Legal, Communications, Business continuity, key technical leads. Facilitator injects new information periodically to increase stress. Debrief: document gaps identified, assign owners and timelines. Update IR plan with lessons learned within 30 days."},
    {q:'What is the role of GRC in mergers and acquisitions?',a:"Pre-acquisition due diligence: assess target's security posture, compliance obligations, known breaches, pending litigation, regulatory exposure, data privacy practices. Risk quantification: identify material security risks that affect deal valuation. Post-acquisition integration: harmonize policies, rationalize security tooling, extend compliance frameworks, assess workforce IAM integration, address legacy technical debt. Report to deal team and board on material security risks discovered."},
    {q:'How do you measure the effectiveness of security controls?',a:"Control testing: design effectiveness (does the control address the risk?), operating effectiveness (is it working as designed?). Methods: automated continuous control monitoring (CCM), periodic manual testing, internal audit sampling, pen test findings. Metrics: control coverage rate, control failure rate, time to remediate failed controls, percentage of key controls tested annually. Report control health via dashboard to CISO and audit committee."},
    {q:'How do you handle a regulatory audit or examination?',a:"Preparation: maintain always-audit-ready posture (living documentation, pre-collected evidence packages). Day-of: single point of contact manages auditor requests, legal counsel on standby, no undocumented off-the-record conversations. Respond to requests within SLA, provide context with evidence (don't just dump documents). If you discover a gap during audit: disclose proactively with remediation timeline rather than having auditor find it — regulators value transparency."},
    {q:'What is cyber risk quantification and how do you use FAIR?',a:"FAIR (Factor Analysis of Information Risk) provides a financial model for cyber risk: Loss Event Frequency × Loss Magnitude = Risk in dollar terms. Inputs: threat event frequency, vulnerability (probability control fails), primary loss (direct costs) and secondary loss (regulatory, reputational). Output: risk range in annualized dollar terms. Value: enables comparison of security investment ROI against residual risk in language CFO/board understands."},
    {q:'How do you build a vendor risk management program?',a:"Tier vendors by data access and criticality (Tier 1: critical data/systems, annual assessment; Tier 2: moderate, biennial; Tier 3: low, questionnaire only). Assessment toolkit: SIG Lite questionnaire, request SOC 2 Type II / ISO 27001 certs, review pentest summaries. Track fourth-party risk (your vendors' critical vendors). Contractual controls: security addendum, right-to-audit clause, breach notification requirements. Monitor via BitSight or SecurityScorecard."},
    {q:'How do you communicate security risk to the board?',a:"Frame in business terms: potential financial impact, regulatory exposure, reputational damage, operational disruption. Use risk heat maps — visual, intuitive. Show trend (is risk increasing or decreasing?). Benchmark against peers. Limit to top 5 risks — boards are not technical audiences. Present risk treatment options with cost-benefit, not just the problem. Come with a recommended action, not just data. CISO should present directly, not through proxy."}
  ]},
  'sec-mgr': {title:'Security Manager', qs:[
    {q:'How do you build and develop a high-performing security team?',a:"Hire for potential and culture fit as much as current skill. Define clear career ladders so analysts know growth paths. Balance senior/junior mix — seniors mentor and prevent burnout spreading. Provide learning budget (certs, training, conferences). Regular 1:1s focused on development. Rotate analysts through different areas to prevent siloing. Recognize and reward publicly. Address performance issues early."},
    {q:'How do you manage SOC analyst burnout?',a:"Burnout drivers: alert fatigue, repetitive tasks, night shifts, lack of impact visibility. Mitigations: reduce false positives through detection tuning (give analysts less noise), automate repetitive tasks with SOAR, rotate shifts fairly, provide clear incident impact reporting (show analysts the breaches they prevented), set realistic on-call expectations, enforce PTO, create a culture where asking for help is normal."},
    {q:'Walk me through how you would handle a major security incident as the manager.',a:"Activate IR plan immediately. Assign incident commander role (often yourself). Establish a bridge call with key stakeholders. Delegate technical containment/investigation to senior analysts. Own executive communication — provide brief, frequent updates. Coordinate with Legal (breach notification obligations), Communications (if public disclosure needed), and HR (if insider involved). Document decisions in real time. Run post-incident review within 2 weeks."},
    {q:'How do you justify security investments to leadership?',a:"Translate risk to business impact: breach cost (IBM Cost of Breach = avg $4.4M), regulatory fines, downtime cost, reputational impact. Show ROI: if a $200K tool prevents a $4M breach even once in 5 years, the ROI is strong. Use peer benchmarking — are we spending less than industry average? Use recent industry incidents as proxies (e.g., &quot;a company our size was hit with this attack last month&quot;). Quantify residual risk without the investment."},
    {q:'How do you measure and report SOC performance?',a:"Key metrics: Mean Time to Detect (MTTD), Mean Time to Respond (MTTR), alert volume and trend, true positive rate, analyst utilization rate, SLA compliance (what % of P1/P2 incidents met response SLA). Operational metrics: tickets closed per analyst per day, SOAR automation rate, false positive rate by detection source. Report monthly to CISO, quarterly trend to leadership. Avoid vanity metrics (raw alert count means nothing without context)."},
    {q:'How do you build the security team\'s relationship with other IT and engineering teams?',a:'Security is a blocker if it only says no. Be a consultant, not a checkpoint. Embed security engineers in development teams where possible. Conduct lunch-and-learns to educate without lecturing. Solve engineering problems with security solutions (not vice versa). Create a security champions program. Acknowledge engineering team security wins publicly. Build relationships before you need them in an incident.'},
    {q:'What is your approach to vendor and tooling selection?',a:"Start with requirements from the team who will use the tool. Define evaluation criteria: detection coverage, integration capability, ease of use, scalability, total cost of ownership (including staff time to maintain), vendor support quality. Run a structured PoC (proof of concept) with realistic data and realistic attack scenarios. Involve the analysts who will use it daily — their buy-in determines adoption. Check references from similar-size organizations."},
    {q:'How do you handle a situation where a senior analyst disagrees with your technical decision?',a:"Acknowledge their perspective — senior analysts often have critical context. If it's purely technical and they have more direct expertise, consider changing your decision and crediting them. If it's a management decision with broader context (risk appetite, budget, regulatory), explain the full picture. Create a culture where disagreement is raised through proper channels (1:1, team discussion) not passive resistance. Document decisions with reasoning."},
    {q:'Describe how you would build a SOC from scratch.',a:"Start with the mission (what threats are you defending against?). Define scope (on-prem, cloud, endpoints). Select a SIEM (Splunk, Sentinel, Elastic) and EDR platform. Onboard log sources in priority order: AD/identity, endpoints, firewalls, cloud. Write first detection rules (focus on high-confidence, high-impact — PtH, admin tool abuse, cloud IAM changes). Build runbooks for top 10 incident types. Hire analysts. Measure MTTD/MTTR from day one and track improvement."},
    {q:'How do you approach developing analysts toward senior and specialist roles?',a:"Identify each analyst's strengths and interests early. Create development plans: certifications (GIAC for technical growth), projects that stretch current skills, opportunities to lead smaller incidents. Pair junior analysts with seniors during complex investigations. Rotate through threat hunting, detection engineering, and IR — different skills needed for each. Set clear promotion criteria. Give public credit when analysts make good calls."}
  ]},
  'dir-sec': {title:'Director of Security', qs:[
    {q:'How do you build a multi-year security program roadmap?',a:"Start with a current-state assessment (NIST CSF or CIS Controls maturity model). Define target state based on risk appetite, business objectives, and regulatory requirements. Identify gaps and prioritize by risk reduction impact and feasibility. Build a 3-year roadmap with annual milestones. Tie each initiative to a business outcome. Budget annually within a 3-year envelope. Review and adjust quarterly. Present to CISO and board annually."},
    {q:'How do you manage budget and headcount for a large security organization?',a:"Budget planning: bottoms-up (team leads submit needs + justification) + top-down (CISO allocates envelope). Categorize spend: run (keeping lights on), grow (incremental improvements), transform (strategic initiatives). Benchmark against peers (Gartner, Forrester spend benchmarks). Headcount planning: model on risk exposure, not just org size. Prioritize roles that fill highest-risk gaps. Use managed services to flex capacity without full-time headcount."},
    {q:'How do you build a security culture across a large organization?',a:"Culture comes from top: board and CEO must visibly prioritize security. Programs: phishing simulations (not blame-focused), security awareness training (behavioral, not compliance checkbox), security champions in engineering teams, security incident post-mortems that are blameless, executive communication that frames security as business enablement. Measure: phishing click rates, training completion, security incident self-reporting rates."},
    {q:'How do you evaluate and manage MSSPs (Managed Security Service Providers)?',a:"Define SLAs contractually: MTTD, MTTR, escalation timelines, reporting cadence. Monthly service review meetings (operational metrics). Quarterly business reviews (strategic alignment). Test MSSP effectiveness: conduct purple team exercises and measure detection rates, run tabletops that include MSSP in IR workflows. Ensure proper data classification — what data leaves your environment to the MSSP? Maintain in-house capability to validate MSSP work and to function if contract ends."},
    {q:'How do you align the security program with business objectives?',a:"Attend business strategy sessions — understand where the business is going (new markets, M&A, new products) and what that means for security risk. Map top business initiatives to security implications. Frame security investments in terms of enabling business: &quot;this enables us to meet FedRAMP requirements and open the federal market.&quot; Risk appetite discussions must involve the business, not be dictated by security. Report security health metrics that correlate to business outcomes."},
    {q:'How do you handle a situation where you inherit a broken security program?',a:"First 90 days: listen and assess (don't announce changes immediately). Understand current state: review last audit findings, recent incidents, team structure, tooling, budget, key stakeholder relationships. Identify quick wins that build credibility (fix an obvious gap fast). Prioritize: what are the 3 highest risks that need immediate attention? Build a roadmap and communicate it. Bring the team along — they know the environment, you need their trust."},
    {q:'What is your approach to board-level security reporting?',a:"Board wants: are we materially at risk? Are we trending better or worse? What are we spending and is it justified? How do we compare to peers? Format: one-page dashboard (risk heat map, key metrics vs. last period, top 3 concerns, ask if any). Avoid technical jargon entirely. Prepare a 10-minute verbal brief backed by 2-3 slides. Anticipate questions: &quot;What would it cost if we were breached?&quot; Answer with quantification."},
    {q:'How do you build and maintain relationships with law enforcement and regulators?',a:"Proactive relationship building before you need them. FBI Cyber Division has regional outreach; attend their cybersecurity briefings. CISA offers free resources and coordination for critical infrastructure. Regulators (OCC, SEC, FTC): understand their frameworks and reporting requirements. Breach notification: having an existing relationship with regulators before a breach significantly improves the response experience. Coordinate with Legal before any law enforcement engagement."},
    {q:'Describe how you would handle a public security breach disclosure.',a:"Legal counsel leads disclosure decisions. Notifications: regulatory (breach notification laws — 72 hours for GDPR, state laws vary), law enforcement (FBI, CISA for critical infrastructure), customers/partners (per contractual and legal obligations). Communications team drafts external messaging. Key principles: disclose what you know accurately, avoid speculating about what you don't know, don't minimize impact, communicate what you've done to stop it. Timing: coordinate regulatory, customer, and public disclosure simultaneously where possible."},
    {q:'How do you approach security for a global organization with different regulatory requirements?',a:"Map all applicable regulations by jurisdiction: GDPR (EU), PIPL (China), LGPD (Brazil), state laws (CCPA), industry-specific (PCI, HIPAA, CMMC). Build a privacy/security control framework that satisfies the strictest requirements — often GDPR is the baseline. Data residency requirements may require separate infrastructure in some regions. Hire regional GRC expertise. Build a global policy framework with local addenda where regulations differ."}
  ]}
};

function loadInterviewQ(jobKey) {
  var content = document.getElementById('interview-content');
  if (!jobKey || !INTERVIEW_QA[jobKey]) {
    content.innerHTML = '<div style="text-align:center;padding:60px 0;color:var(--mt);"><div style="font-size:2rem;margin-bottom:12px;">🎯</div><div style="font-family:var(--fm);font-size:.65rem;text-transform:uppercase;letter-spacing:.14em;">Select a job title above to load interview questions</div></div>';
    return;
  }
  var data = INTERVIEW_QA[jobKey];
  content.innerHTML = '<div style="margin-bottom:20px;"><div style="font-weight:800;font-size:1.1rem;margin-bottom:4px;">' + data.title + '</div><div style="font-family:var(--fm);font-size:.58rem;text-transform:uppercase;letter-spacing:.14em;color:var(--mt);">' + data.qs.length + ' interview questions</div></div>' +
    '<div style="display:flex;flex-direction:column;gap:10px;">' +
    data.qs.map(function(item, i) {
      var safeQ = item.q.replace(/'/g, "&#39;");
      var safeA = item.a.replace(/'/g, "&#39;");
      return '<details class="iprep-q"><summary>' + (i+1) + '. ' + item.q + '</summary><div class="iprep-a"><p><strong style="color:var(--lb);">What to cover:</strong></p><p>' + item.a + '</p></div></details>';
    }).join('') +
    '</div>';
}

// ══════════ REAL JOB BOARD ══════════
var _jobFilter = 'all';
var _jobDomainFilter = 'all';
var _jobSearchQuery = '';
var _jobsCache = [];
var _jobsById = {};
var _jobLocFilter = 'all';
var _jdCurrentJob = null;
var _jdPendingJobId = null;

var DOMAIN_SKILL_MAP = {
  'SOC':     ['SIEM', 'Splunk', 'SOC', 'DFIR', 'Incident Response', 'Threat Intelligence', 'CrowdStrike', 'Wireshark'],
  'Cloud':   ['AWS', 'Azure', 'GCP', 'Kubernetes', 'Terraform', 'Docker', 'DevSecOps'],
  'GRC':     ['CISSP', 'CISM', 'ISO 27001', 'NIST', 'SOC 2', 'HIPAA', 'PCI DSS', 'GDPR', 'CRISC', 'CISA'],
  'IAM':     ['IAM', 'Okta', 'Zero Trust'],
  'Pentest': ['OSCP', 'Penetration Testing', 'Burp Suite', 'Metasploit', 'Nessus', 'CEH'],
  'AppSec':  ['DevSecOps', 'OWASP'],
};

// The title is a far stronger signal than a keyword that appears somewhere in the description,
// so it wins; detected skills are the fallback.
var DOMAIN_TITLE_PATTERNS = [
  ['Pentest', /pentest|penetration|red team|offensive|ethical hack|exploit/i],
  ['AppSec',  /application security|appsec|product security|devsecops|software security|secure (software|code)/i],
  ['Cloud',   /cloud/i],
  ['IAM',     /\biam\b|identity|access management|\bpam\b/i],
  ['GRC',     /\bgrc\b|compliance|governance|risk|audit|privacy|policy/i],
  ['SOC',     /\bsoc\b|security operations|incident|threat|detection|\bdfir\b|forensic|malware|analyst/i],
];

function _detectJobDomain(skills, title) {
  for (var p = 0; p < DOMAIN_TITLE_PATTERNS.length; p++) {
    if (DOMAIN_TITLE_PATTERNS[p][1].test(title || '')) return DOMAIN_TITLE_PATTERNS[p][0];
  }
  if (!skills || !skills.length) return 'General';
  for (var domain in DOMAIN_SKILL_MAP) {
    var domSkills = DOMAIN_SKILL_MAP[domain];
    for (var i = 0; i < domSkills.length; i++) {
      if (skills.indexOf(domSkills[i]) !== -1) return domain;
    }
  }
  return 'General';
}

function _jobLevelLabel(title) {
  var t = (title || '').toLowerCase();
  if (/senior|sr\.|lead|principal|staff|architect|director|manager/.test(t)) return 'Senior';
  if (/junior|entry|associate|tier 1|analyst i\b/.test(t)) return 'Entry';
  if (/mid|intermediate|analyst ii|specialist/.test(t)) return 'Mid';
  return '';
}

function filterJobs(f, btn) {
  _jobFilter = f;
  window._jobFilter = f;
  document.querySelectorAll('.job-filter-btn').forEach(function(b){ b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  renderJobListings(_jobsCache);
}

function filterJobsDomain(d, btn) {
  _jobDomainFilter = d;
  document.querySelectorAll('.jf-domain-btn').forEach(function(b){ b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  renderJobListings(_jobsCache);
}

function _filterJobsSearch(q) {
  _jobSearchQuery = (q || '').trim().toLowerCase();
  renderJobListings(_jobsCache);
}

async function loadJobs() {
  var list = document.getElementById('job-listings-list');
  var loading = document.getElementById('job-listings-loading');
  var empty = document.getElementById('job-listings-empty');
  if (!list) return;
  if (loading) loading.style.display = 'flex';
  if (empty) empty.style.display = 'none';
  list.innerHTML = '';

  try {
    if (!window._sb) throw new Error('Supabase not ready');
    var res = await window._sb.from('jobs_preview').select('*').order('created_at', {ascending: false}).limit(100);
    if (res.error) throw res.error;
    // Hide listings older than 45 days so a stalled ingest never shows dead jobs as current.
    var _cutoff = Date.now() - 45 * 24 * 3600 * 1000;
    _jobsCache = (res.data || []).filter(function(j){ var t = Date.parse(j.created_at); return !t || t >= _cutoff; });
    _jobsById = {};
    _jobsCache.forEach(function(j){ _jobsById[j.id] = j; });
    if (_jobsCache.length === 0) {
      if (empty) { empty.textContent = 'The job feed is being refreshed. New listings will appear here soon.'; empty.style.display = 'flex'; }
    } else {
      renderJobListings(_jobsCache);
    }
  } catch(e) {
    console.error('loadJobs error:', e);
    if (empty) { empty.textContent = 'Could not load jobs. Please try again.'; empty.style.display = 'flex'; }
  } finally {
    if (loading) loading.style.display = 'none';
  }
}

function _jobMatchesFilter(job) {
  var title = (job.title || '').toLowerCase();
  var skills = (job.skills_detected || []).join(' ').toLowerCase();
  var text = title + ' ' + skills;
  // Level filter
  if (_jobFilter === 'entry' && !/analyst i\b|junior|entry|associate|tier 1/.test(text)) return false;
  if (_jobFilter === 'mid' && !/analyst ii|mid|intermediate|engineer(?! manager)|specialist/.test(text)) return false;
  if (_jobFilter === 'senior' && !/senior|sr\.|lead|principal|staff|architect|manager|director/.test(text)) return false;
  // Location filter
  if (_jobLocFilter === 'remote' && !job.is_remote && job.location_type !== 'remote') return false;
  // Domain filter
  if (_jobDomainFilter !== 'all') {
    var jobDomain = _detectJobDomain(job.skills_detected || [], job.title);
    if (jobDomain !== _jobDomainFilter) return false;
  }
  // Search filter
  if (_jobSearchQuery) {
    var company = (job.company_name || '').toLowerCase();
    if (title.indexOf(_jobSearchQuery) === -1 && company.indexOf(_jobSearchQuery) === -1) return false;
  }
  return true;
}

function renderJobListings(jobs) {
  var list = document.getElementById('job-listings-list');
  var empty = document.getElementById('job-listings-empty');
  if (!list) return;
  var filtered = jobs.filter(function(j){ return _jobMatchesFilter(j); });
  if (filtered.length === 0) {
    list.innerHTML = '';
    if (empty) { empty.textContent = 'No jobs match your filters. Try broadening your search.'; empty.style.display = 'flex'; }
    return;
  }
  if (empty) empty.style.display = 'none';
  list.innerHTML = filtered.map(function(job) {
    var domain = _detectJobDomain(job.skills_detected || [], job.title);
    var levelLabel = _jobLevelLabel(job.title);
    var sal = _jobSalaryLabel(job);
    var loc = _jobLocLabel(job);
    var skillTags = (job.skills_detected || []).slice(0, 3).map(function(s){
      return '<span class="jr-skill">' + escHtml(String(s)) + '</span>';
    }).join('');
    // Listing text comes from a third-party API, so it is escaped. The job itself is looked up by id
    // (_jobsById) rather than serialised into the DOM.
    return '<div class="job-row" onclick="openJobDetail(this)" data-job-id="' + escHtml(String(job.id)) + '">' +
      '<span class="jr-domain jr-domain--' + domain.toLowerCase() + '">' + domain + '</span>' +
      '<span class="jr-title">' + escHtml(String(job.title || '')) + '</span>' +
      '<span class="jr-company">' + escHtml(String(job.company_name || '')) + '</span>' +
      '<span class="jr-loc jr-loc--' + loc.cls + '">' + loc.label + '</span>' +
      (levelLabel ? '<span class="jr-level jr-level--' + levelLabel.toLowerCase() + '">' + levelLabel + '</span>' : '') +
      (sal ? '<span class="jr-salary">' + sal + '</span>' : '') +
      (skillTags ? '<span class="jr-skills">' + skillTags + '</span>' : '') +
      '<button class="jr-view-btn" onclick="event.stopPropagation();openJobDetail(this.parentElement)">View &rarr;</button>' +
    '</div>';
  }).join('');
}

// Pay is sometimes hourly (e.g. 53-57); anything under 1000 is treated as $/hr instead of printing "$0k".
function _jobSalaryLabel(job) {
  var lo = job.salary_min, hi = job.salary_max;
  if (!lo && !hi) return '';
  var hourly = (lo || hi) < 1000;
  var f = function(n){ return hourly ? '$' + Math.round(n) : '$' + Math.round(n / 1000) + 'k'; };
  var unit = hourly ? '/hr' : '';
  if (lo && hi) return f(lo) + '–' + f(hi) + unit;
  return lo ? f(lo) + '+' + unit : 'Up to ' + f(hi) + unit;
}

function _jobLocLabel(job) {
  var t = job.location_type;
  if (job.is_remote || t === 'remote') return { label: 'Remote', cls: 'remote' };
  if (t === 'hybrid') return { label: 'Hybrid', cls: 'hybrid' };
  return { label: 'On-site', cls: 'onsite' };
}

function filterJobsLoc(v, btn) {
  _jobLocFilter = v;
  document.querySelectorAll('.jf-loc-btn').forEach(function(b){ b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  renderJobListings(_jobsCache);
}

function openJobDetail(el) {
  var job = _jobsById[el.getAttribute('data-job-id')];
  if (!job) return;
  _jdCurrentJob = job;

  document.getElementById('jd-title').textContent = job.title || '';
  document.getElementById('jd-company-name').textContent = job.company_name || '';

  var logoWrap = document.getElementById('jd-company-logo-wrap');
  if (logoWrap) {
    var logoOk = /^https:\/\//.test(job.company_logo_url || '');
    logoWrap.innerHTML = logoOk
      ? '<img src="' + escHtml(job.company_logo_url).replace(/"/g, '&quot;') + '" class="jd-logo" alt="" onerror="this.style.display=\'none\'">'
      : '<div class="jd-logo-placeholder">' + escHtml((job.company_name || '?').charAt(0)) + '</div>';
  }

  var sal = _jobSalaryLabel(job);
  document.getElementById('jd-meta').textContent = _jobLocLabel(job).label + (sal ? ' · ' + sal : '');

  var skillsEl = document.getElementById('jd-skills');
  if (skillsEl) {
    skillsEl.innerHTML = (job.skills_detected || []).map(function(s){
      return '<span class="job-skill-tag">' + escHtml(String(s)) + '</span>';
    }).join('');
  }

  var descEl = document.getElementById('jd-description');
  if (descEl) {
    var desc = (job.description || 'No description available.').substring(0, 2000);
    descEl.innerHTML = escHtml(desc).replace(/\n/g,'<br>');
    if ((job.description||'').length > 2000) descEl.innerHTML += '<p class="jd-desc-fade">…</p>';
  }

  _jdRefreshActionPanel();

  var modal = document.getElementById('job-detail-modal');
  if (modal) { modal.style.display = 'flex'; document.body.style.overflow = 'hidden'; }
}

function _jdRefreshActionPanel() {
  var anon = document.getElementById('jd-action-anon');
  var noResume = document.getElementById('jd-action-no-resume');
  var ready = document.getElementById('jd-action-ready');
  var loading = document.getElementById('jd-action-loading');
  var jfaSection = document.getElementById('jd-jfa-section');
  [anon, noResume, ready, loading].forEach(function(el){ if(el) el.style.display='none'; });

  var loggedIn = !!(window._currentUser || window._supabaseSession);
  var hasResume = !!(window._userHasResume);

  if (!loggedIn) {
    if (anon) anon.style.display = 'block';
    if (jfaSection) jfaSection.style.display = 'none';
  } else if (!hasResume) {
    if (noResume) noResume.style.display = 'block';
    if (jfaSection) jfaSection.style.display = 'none';
    // Async check: user may have existing roast analyses not yet reflected in has_resume
    if (window._currentUser && window._sb) {
      window._sb.from('saved_analyses')
        .select('score, meta')
        .eq('user_id', window._currentUser.id)
        .eq('type', 'roast')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(function(res) {
          if (res.data) {
            var scoreEl = document.getElementById('jd-roast-score');
            var domainEl = document.getElementById('jd-roast-domain');
            var existingDiv = document.getElementById('jd-existing-roast');
            var noRoastDiv = document.getElementById('jd-no-roast');
            if (scoreEl) scoreEl.textContent = res.data.score;
            if (domainEl) domainEl.textContent = (res.data.meta && res.data.meta.domain) ? res.data.meta.domain : 'Cybersecurity';
            if (existingDiv) existingDiv.style.display = 'flex';
            if (noRoastDiv) noRoastDiv.style.display = 'none';
            // Heal has_resume flag
            window._userHasResume = true;
            window._sb.from('profiles').update({ has_resume: true }).eq('id', window._currentUser.id).then(function() {});
          }
        });
    }
  } else {
    if (ready) {
      ready.style.display = 'block';
      var nameBtn = document.getElementById('jd-company-name-btn');
      if (nameBtn && _jdCurrentJob) nameBtn.textContent = _jdCurrentJob.company_name || 'Company';
    }
    if (jfaSection) jfaSection.style.display = 'block';
  }
}

function _useExistingResume() {
  window._userHasResume = true;
  _jdRefreshActionPanel();
}

function closeJobDetail() {
  var modal = document.getElementById('job-detail-modal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
  _jdCurrentJob = null;
}

async function applyToJob() {
  if (!_jdCurrentJob) return;
  var applyBtn = document.getElementById('jd-apply-btn');
  var loading = document.getElementById('jd-action-loading');
  var ready = document.getElementById('jd-action-ready');
  if (ready) ready.style.display = 'none';
  if (loading) loading.style.display = 'block';

  try {
    var session = window._supabaseSession;
    if (!session) throw new Error('Not logged in');
    var res = await fetch(EDGE_BASE + '/get-job-apply-url?job_id=' + _jdCurrentJob.id, {
      headers: { 'Authorization': 'Bearer ' + session.access_token }
    });
    var data = await res.json();
    if (!res.ok) {
      if (data.error === 'resume_required') { goToRoasterOnboarding(); return; }
      throw new Error(data.error || 'Failed to get apply URL');
    }
    window.open(data.apply_url, '_blank', 'noopener');
  } catch(e) {
    console.error('applyToJob error:', e);
    showToast('Could not load application link. Please try again.');
    if (ready) ready.style.display = 'block';
  } finally {
    if (loading) loading.style.display = 'none';
  }
}

function _jdTriggerAuth() {
  if (_jdCurrentJob) _jdPendingJobId = _jdCurrentJob.id;
  if (typeof openAuthModal === 'function') openAuthModal('signup');
}

function goToRoasterOnboarding() {
  closeJobDetail();
  showPage('roaster');
  var bar = document.getElementById('roaster-onboarding-bar');
  if (bar) {
    bar.style.display = 'block';
    // If user already has a resume on file, mark all steps as done
    if (window._userHasResume) {
      var steps = bar.querySelectorAll('.ob-step');
      steps.forEach(function(s) { s.classList.add('ob-done'); s.classList.remove('ob-active'); });
    }
  }
  window._roasterOnboarding = true;
}

// After successful roast while in onboarding mode — show "Unlock Job Board" CTA
// Called from the roaster's renderRoastResult or equivalent
var _origRenderRoastResult = window.renderRoastResult;
window._onRoastComplete = function() {
  if (!window._roasterOnboarding) return;
  window._userHasResume = true;
  setTimeout(function() {
    var scorecard = document.querySelector('#r-results, .roast-scorecard, #roast-results, .roast-output');
    if (!scorecard) return;
    var existing = document.getElementById('roast-unlock-cta');
    if (existing) return;
    var cta = document.createElement('div');
    cta.id = 'roast-unlock-cta';
    cta.className = 'roast-unlock-cta';
    cta.innerHTML = '<div class="ruc-icon">&#127381;</div>' +
      '<div class="ruc-title">You\'re Unlocked!</div>' +
      '<p class="ruc-desc">Your resume analysis is complete. Browse live cybersecurity jobs now.</p>' +
      '<button class="ruc-btn" onclick="showPage(\'jobs\'); window._roasterOnboarding=false; document.getElementById(\'roaster-onboarding-bar\').style.display=\'none\';">Browse Jobs &#8594;</button>';
    scorecard.appendChild(cta);
    scorecard.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, 400);
};

function showSalaryFilter(domain) {
  showPage('salary');
  // Set domain filter and rerun
  var sel = document.getElementById('sal-domain');
  if (sel) {
    sel.value = domain;
    filterSalary();
    setTimeout(function(){ document.getElementById('sal-table').scrollIntoView({behavior:'smooth',block:'start'}); }, 100);
  }
}

function showSalaryTierFilter(tier, track) {
  showPage('salary');
  var tierSel = document.getElementById('sal-tier');
  var trackSel = document.getElementById('sal-track');
  if (tierSel) tierSel.value = tier;
  if (trackSel && track) trackSel.value = track;
  filterSalary();
  setTimeout(function(){ document.getElementById('sal-table').scrollIntoView({behavior:'smooth',block:'start'}); }, 100);
}

// ── Fixed tooltip positioning for career ladder job cards (click-based handler below handles this) ──

function toggleSalDesc(id) {
  var el = document.getElementById(id);
  if (!el) return;
  el.style.display = el.style.display === 'none' ? 'table-row' : 'none';
}

// ── Interview Prep search filter ──
function filterIprepOptions() {
  var query = (document.getElementById('iprep-search').value || '').toLowerCase();
  var sel = document.getElementById('interview-select');
  if (!sel) return;
  var groups = sel.querySelectorAll('optgroup');
  groups.forEach(function(grp) {
    var opts = grp.querySelectorAll('option');
    var anyVisible = false;
    opts.forEach(function(opt) {
      var match = !query || opt.text.toLowerCase().indexOf(query) >= 0;
      opt.style.display = match ? '' : 'none';
      if (match) anyVisible = true;
    });
    grp.style.display = anyVisible ? '' : 'none';
  });
  // Auto-select if exactly one match
  if (query) {
    var visible = Array.from(sel.querySelectorAll('option')).filter(function(o){ return o.style.display !== 'none' && o.value; });
    if (visible.length === 1) {
      sel.value = visible[0].value;
      loadInterviewQ(visible[0].value);
    }
  }
}

function selectIprepTile(tile, jobKey) {
  document.querySelectorAll('.iprep-tile').forEach(function(t){ t.classList.remove('active'); });
  tile.classList.add('active');
  openIprepModal(jobKey);
}
function openIprepModal(jobKey) {
  var data = INTERVIEW_QA[jobKey];
  if (!data) return;
  var modal = document.getElementById('iprep-modal');
  var roleEl = document.getElementById('iprep-modal-role');
  var tierEl = document.getElementById('iprep-modal-tier');
  var bodyEl = document.getElementById('iprep-modal-body');
  roleEl.textContent = data.title || jobKey;
  // Get tier info from the clicked tile
  var tile = document.querySelector('.iprep-tile.active');
  tierEl.textContent = tile ? tile.querySelector('.iprep-tile-tier').textContent : '';
  // Build Q&A content — first 3 free, rest blurred for non-Pro
  var qs = data.qs || [];
  var FREE_QS = 3;
  var html = '';
  var freeQs = qs.slice(0, FREE_QS);
  var lockedQs = qs.slice(FREE_QS);

  var roleTitle = data.title || jobKey;
  function escAttr(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;'); }
  function buildQA(item, num) {
    var aiBtn = _isPro()
      ? '<button class="iprep-ai-btn" onclick="askIprepFollowUp(this)" data-title="'+escAttr(roleTitle)+'" data-q="'+escAttr(item.q)+'" data-a="'+escAttr(item.a)+'">&#9670; AI Follow-up</button>'
      : '';
    return '<div class="iprep-qa">'
      + '<div class="iprep-q-num">Q' + num + '</div>'
      + '<div class="iprep-q-text">' + item.q + '</div>'
      + '<div class="iprep-a-text">' + item.a + '</div>'
      + aiBtn
      + '<div class="iprep-followup-area"></div>'
      + '</div>';
  }

  freeQs.forEach(function(item, i) { html += buildQA(item, i + 1); });

  if (lockedQs.length > 0 && !_isPro()) {
    // Render blurred questions behind an overlay
    var blurredHtml = '';
    lockedQs.forEach(function(item, i) {
      blurredHtml += '<div class="iprep-qa iprep-qa-blurred">'
        + '<div class="iprep-q-num">Q' + (FREE_QS + i + 1) + '</div>'
        + '<div class="iprep-q-text">' + item.q + '</div>'
        + '<div class="iprep-a-text">' + item.a + '</div>'
        + '</div>';
    });
    html += '<div class="iprep-blur-wrap">'
      + blurredHtml
      + '<div class="iprep-blur-overlay">'
      + '<div class="ibo-lock">&#128274;</div>'
      + '<div class="ibo-title">Interview Prep Pro — ' + lockedQs.length + ' more questions</div>'
      + '<div class="ibo-sub">Go deeper with a Pro subscription and get everything you need to walk in confident.</div>'
      + '<ul class="ibo-perks">'
      + '<li><span class="ibo-diamond">&#9670;</span>Full Q&amp;A set for your target role</li>'
      + '<li><span class="ibo-diamond">&#9670;</span>AI follow-up questions that push deeper</li>'
      + '<li><span class="ibo-diamond">&#9670;</span>Sample answers from hiring managers</li>'
      + '<li><span class="ibo-diamond">&#9670;</span>Role-specific insights and red flags to avoid</li>'
      + '</ul>'
      + '<button class="ibo-btn" onclick="closeIprepModal();showPage(\'pricing\')">Upgrade for full access &rarr;</button>'
      + '</div>'
      + '</div>';
  } else if (lockedQs.length > 0 && _isPro()) {
    lockedQs.forEach(function(item, i) { html += buildQA(item, FREE_QS + i + 1); });
  }

  bodyEl.innerHTML = html || '<p style="color:var(--mt);padding:20px;">No questions found for this role.</p>';
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeIprepModal() {
  document.getElementById('iprep-modal').classList.remove('open');
  document.body.style.overflow = '';
}

async function askIprepFollowUp(btn) {
  var jobTitle = btn.getAttribute('data-title');
  var question = btn.getAttribute('data-q');
  var answer = btn.getAttribute('data-a');
  var card = btn.closest('.iprep-qa');
  var area = card.querySelector('.iprep-followup-area');
  if (!area) return;

  // If already shown, toggle off
  if (area.children.length > 0) { area.innerHTML = ''; btn.textContent = '◆ AI Follow-up'; return; }

  btn.disabled = true;
  btn.textContent = 'Generating…';
  area.innerHTML = '<div class="iprep-fu-loading"><div class="iprep-fu-spinner"></div><span>Thinking like an interviewer…</span></div>';

  var sessionRes = await _sb.auth.getSession();
  var token = (sessionRes.data && sessionRes.data.session) ? sessionRes.data.session.access_token : SUPA_KEY;

  try {
    var resp = await fetch(EDGE_BASE + '/interview-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ jobTitle: jobTitle, question: question, answer: answer })
    });
    if (!resp.ok) { var eb = await resp.json(); throw new Error(eb.error || 'Error ' + resp.status); }
    var r = await resp.json();
    area.innerHTML = '<div class="iprep-fu-card">'
      + '<div class="iprep-fu-label">&#9670; Interviewer Follow-up</div>'
      + '<div class="iprep-fu-q">'+_e(r.followUp)+'</div>'
      + '<div class="iprep-fu-hint"><span class="iprep-fu-hint-lbl">Strong answer covers:</span> '+_e(r.hint)+'</div>'
      + '<div class="iprep-fu-redflag"><span class="iprep-fu-rf-lbl">&#9888; Avoid:</span> '+_e(r.redFlag)+'</div>'
      + '</div>';
    btn.textContent = '◆ Hide Follow-up';
    btn.disabled = false;
  } catch(err) {
    area.innerHTML = '<div class="iprep-fu-error">Failed: ' + _e(err.message || 'Please try again.') + '</div>';
    btn.textContent = '◆ AI Follow-up';
    btn.disabled = false;
  }
}


function filterHpTab(cat, btn) {
  // Update active tab
  document.querySelectorAll('.hp-tab').forEach(function(t){ t.classList.remove('active'); });
  btn.classList.add('active');
  // Show/hide items
  document.querySelectorAll('.hpi').forEach(function(item) {
    if (cat === 'all' || item.dataset.cat === cat) {
      item.classList.remove('hidden');
    } else {
      item.classList.add('hidden');
    }
  });
}

function filterLpTab(cat, btn) {
  document.querySelectorAll('.lp-tab').forEach(function(t){ t.classList.remove('active'); });
  btn.classList.add('active');
  document.querySelectorAll('.lpi').forEach(function(item) {
    if (cat === 'all' || item.dataset.cat === cat) {
      item.classList.remove('lp-hidden');
    } else {
      item.classList.add('lp-hidden');
    }
  });
}

// ── HOME PAGE SCROLL REVEAL + TAB FILTER ──
function hp2InitReveal() {
  if (!window.IntersectionObserver) {
    // Fallback: just show everything
    document.querySelectorAll('.hp2-reveal').forEach(function(el){ el.classList.add('hp2-visible'); });
    return;
  }
  var obs = new IntersectionObserver(function(entries) {
    entries.forEach(function(e) {
      if (e.isIntersecting) {
        e.target.classList.add('hp2-visible');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.hp2-reveal').forEach(function(el) {
    el.classList.remove('hp2-visible');
    obs.observe(el);
  });
}

function hp2FilterTab(cat, btn) {
  document.querySelectorAll('.hp2-tab').forEach(function(t){ t.classList.remove('active'); });
  btn.classList.add('active');
  document.querySelectorAll('#hp2-items .hp2-item').forEach(function(item) {
    var hide = cat !== 'all' && item.dataset.cat !== cat;
    item.classList.toggle('hp2-tk-hidden', hide);
  });
}

// ══════════════════════════════════════════
// HERO — PARTICLE CANVAS + TYPEWRITER
// ══════════════════════════════════════════

(function() {
  var _animFrame = null;

  // ── Network graph canvas ─────────────────
  function initHeroCanvas() {
    var canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');

    var NODES = [
      { label: 'SOC',          cx: 0.14, cy: 0.38, links: [1, 4, 7] },
      { label: 'IAM',          cx: 0.30, cy: 0.20, links: [0, 2, 3] },
      { label: 'Cloud',        cx: 0.55, cy: 0.14, links: [1, 3, 5] },
      { label: 'GRC',          cx: 0.76, cy: 0.28, links: [1, 2, 6] },
      { label: 'AppSec',       cx: 0.20, cy: 0.68, links: [0, 5, 6] },
      { label: 'DFIR',         cx: 0.46, cy: 0.76, links: [2, 4, 7] },
      { label: 'Pentest',      cx: 0.70, cy: 0.72, links: [3, 4, 7] },
      { label: 'Threat Intel', cx: 0.86, cy: 0.52, links: [0, 5, 6] }
    ];

    var W, H, t = 0, paused = false;

    function resize() {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // Pause when hero scrolls out of view
    var heroSection = canvas.closest('section') || canvas.parentElement;
    if (window.IntersectionObserver) {
      new IntersectionObserver(function(entries) {
        paused = !entries[0].isIntersecting;
      }, { threshold: 0 }).observe(heroSection);
    }

    function draw() {
      if (!paused) {
        ctx.clearRect(0, 0, W, H);
        t += 0.007;

        // Lines
        for (var i = 0; i < NODES.length; i++) {
          var n = NODES[i];
          for (var k = 0; k < n.links.length; k++) {
            var j = n.links[k];
            if (j > i) {
              var ax = n.cx * W, ay = n.cy * H + Math.sin(t + i * 0.9) * 7;
              var bx = NODES[j].cx * W, by = NODES[j].cy * H + Math.sin(t + j * 0.9) * 7;
              var pulse = 0.10 + Math.sin(t * 1.4 + i + j) * 0.07;
              ctx.strokeStyle = 'rgba(0,212,200,' + pulse.toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
            }
          }
        }

        // Nodes + labels
        for (var i = 0; i < NODES.length; i++) {
          var n = NODES[i];
          var x = n.cx * W, y = n.cy * H + Math.sin(t + i * 0.9) * 7;
          var glow = 0.45 + Math.sin(t * 1.8 + i) * 0.22;
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,212,200,' + glow.toFixed(3) + ')';
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.font = '10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(n.label, x, y - 11);
        }
      }
      _animFrame = requestAnimationFrame(draw);
    }
    if (_animFrame) cancelAnimationFrame(_animFrame);
    draw();
  }

  // Boot on DOM ready
  document.addEventListener('DOMContentLoaded', function() {
    initHeroCanvas();
  });
})();

// Init reveal on page load and whenever home becomes active
document.addEventListener('DOMContentLoaded', function() {
  hp2InitReveal();
});
// Re-init when navigating back to home (MutationObserver on page-home class)
(function() {
  var homeEl = document.getElementById('page-home');
  if (homeEl && window.MutationObserver) {
    var mo = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        if (m.attributeName === 'class' && homeEl.classList.contains('active')) {
          setTimeout(hp2InitReveal, 80);
        }
      });
    });
    mo.observe(homeEl, { attributes: true });
  }
})();

// ══════════════════════════════════════════
// TOOLKIT CARDS — Scroll-reveal via IntersectionObserver
// ══════════════════════════════════════════
(function() {
  function initScrollReveal() {
    var cards = document.querySelectorAll('.tk-card');
    if (!cards.length) return;

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          var card = entry.target;
          // Stagger by column position (0, 1, 2)
          var col = parseInt(card.dataset.tkCol || 0);
          card.style.transitionDelay = (col * 0.1) + 's';
          card.classList.add('tk-visible');
          // After reveal, reset delay so hover transition is instant
          card.addEventListener('transitionend', function onEnd() {
            card.style.transitionDelay = '0s';
            card.removeEventListener('transitionend', onEnd);
          }, { once: true });
          observer.unobserve(card);
        }
      });
    }, { threshold: 0.1 });

    cards.forEach(function(card, i) {
      card.dataset.tkCol = i % 3;
      observer.observe(card);
    });
  }

  document.addEventListener('DOMContentLoaded', initScrollReveal);
})();


// ══════════════════════ FEATURES v10 ══════════════════════
// ─── F1: WHAT'S NEW ───────────────────────────────────────
var WHATS_NEW=[
  {date:'Mar 2026',icon:'🗺️',text:'Career Roadmap — visual path explorer',page:'career-ladder'},
  {date:'Mar 2026',icon:'🛠️',text:'Tool Encyclopedia — 130+ security tools catalogued',page:'tools'},
  {date:'Mar 2026',icon:'📅',text:'CTF & Conference Calendar — upcoming events',page:'calendar'},
  {date:'Mar 2026',icon:'📄',text:'Resume Templates — role-specific templates & tips',page:'resume'},
  {date:'Feb 2026',icon:'🧪',text:'Cert Comparison Tool — compare any two certs side by side',page:'certs'},
  {date:'Feb 2026',icon:'💰',text:'Salary Calculator — personalized salary estimates',page:'salary'},
];
function renderWhatsNew(){
  var c=document.getElementById('wn-items');
  if(!c)return;
  c.innerHTML=WHATS_NEW.map(function(n){
    return '<div class="wn-item" onclick="showPage(\''+n.page+'\')">'
      +'<span class="wn-icon">'+n.icon+'</span>'
      +'<div class="wn-body"><span class="wn-text">'+n.text+'</span></div>'
      +'<span class="wn-date">'+n.date+'</span>'
      +'</div>';
  }).join('');
}

// ─── F2: DAILY CHALLENGE ─────────────────────────────────
var DC_BANK=[
  {q:'What does the CIA triad stand for?',opts:['Confidentiality, Integrity, Availability','Control, Identity, Access','Cyber, Information, Architecture','Compliance, Infrastructure, Access'],correct:0,explain:'CIA triad: Confidentiality (authorized access only), Integrity (data accurate/unaltered), Availability (systems accessible when needed). The foundation of all information security.',cat:'Fundamentals',diff:'Easy'},
  {q:'Which port does HTTPS use by default?',opts:['Port 80','Port 8080','Port 443','Port 8443'],correct:2,explain:'HTTPS uses TCP port 443. HTTP uses port 80. 8080 and 8443 are common dev/alternate ports. The S in HTTPS is provided by TLS running on port 443.',cat:'Networking',diff:'Easy'},
  {q:'What is a zero-day vulnerability?',opts:['A flaw unknown to the vendor, actively exploited before a patch exists','A bug discovered and patched the same day','A flaw only affecting unpatched systems','A DoS attack crashing systems instantly'],correct:0,explain:'A zero-day is unknown to the vendor (zero days to fix it) and actively exploited before any patch exists. Highly valued on criminal markets and by nation-states.',cat:'Fundamentals',diff:'Easy'},
  {q:'Which symmetric encryption algorithm is the current U.S. government standard?',opts:['DES','3DES','AES-256','RC4'],correct:2,explain:'AES-256 is the NIST-approved standard for symmetric encryption. DES and 3DES are legacy. RC4 is deprecated and broken.',cat:'Cryptography',diff:'Easy'},
  {q:'Which attack secretly relays and alters communications between two parties?',opts:['Replay attack','Man-in-the-Middle (MITM)','SQL injection','Rainbow table attack'],correct:1,explain:'MITM attackers position themselves between two parties, intercepting and potentially modifying traffic. Mitigated by certificate pinning, HSTS, and mutual TLS.',cat:'Attacks',diff:'Easy'},
  {q:'What does SIEM stand for?',opts:['Security Information and Event Management','Secure Infrastructure and Endpoint Monitoring','System Integrity Evaluation Matrix','Security Incident and Error Management'],correct:0,explain:'SIEM aggregates and correlates security logs to detect threats. Examples: Splunk, Microsoft Sentinel, IBM QRadar.',cat:'Tools',diff:'Easy'},
  {q:'Which protocol does DNS primarily use for standard queries?',opts:['TCP port 53','UDP port 53','TCP port 443','UDP port 8080'],correct:1,explain:'DNS primarily uses UDP port 53 for standard queries. TCP port 53 handles zone transfers and large responses. DNS = UDP 53.',cat:'Networking',diff:'Easy'},
  {q:'What is the MITRE ATT&CK framework?',opts:['A certification exam for ethical hackers','A knowledge base of adversary TTPs based on real-world observations','A healthcare compliance framework','An open-source SIEM platform'],correct:1,explain:'MITRE ATT&CK documents adversary Tactics, Techniques, and Procedures observed in real attacks. Used for detection engineering, red team planning, and security gap analysis.',cat:'Frameworks',diff:'Easy'},
  {q:'What does phishing specifically refer to?',opts:['Any social engineering attack','Deceptive emails tricking users into revealing credentials or installing malware','Scanning for open ports','Brute force password cracking'],correct:1,explain:'Phishing uses fake emails mimicking legitimate sources. Spear phishing targets specific people. Whaling targets executives. Vishing uses voice calls. Smishing uses SMS.',cat:'Attacks',diff:'Easy'},
  {q:'What is lateral movement in a cyberattack?',opts:['Moving stolen data to external servers','Port scanning the internet for targets','After initial access, moving to other systems within the same network','Escalating from user to admin permissions'],correct:2,explain:'Lateral movement expands attacker presence post-compromise. Techniques: pass-the-hash, Kerberoasting, RDP, WMI. Detected via UEBA and network segmentation.',cat:'Attacks',diff:'Medium'},
  {q:'Which of these is NOT a type of malware?',opts:['Ransomware','Rootkit','Firewall','Trojan'],correct:2,explain:'Firewalls are defensive tools. Ransomware encrypts files for ransom, rootkits provide hidden persistent access, Trojans disguise as legitimate software.',cat:'Fundamentals',diff:'Easy'},
  {q:'What is the purpose of penetration testing?',opts:['Install security software on endpoints','Simulate attacks to find vulnerabilities before real attackers do','Monitor employee internet usage','Automate patch management'],correct:1,explain:'Pen testing is authorized simulated attacks discovering security weaknesses. Scopes: network, web app, social engineering, red team. Required by PCI DSS, HIPAA, SOC 2.',cat:'Offensive',diff:'Easy'},
  {q:'What does XSS stand for in web security?',opts:['Extended Security Shell','Cross-Site Scripting','External System Scanning','Cross-Service Synchronization'],correct:1,explain:'XSS injects malicious scripts into trusted web pages. Stored XSS persists in the DB. Reflected XSS is URL-based. Mitigated by output encoding and CSP headers.',cat:'Attacks',diff:'Easy'},
  {q:'What does the principle of least privilege state?',opts:['Users should have maximum access for efficiency','Users/systems should have only the minimum access needed for their function','Privileged accounts should never be audited','Only admins should have network access'],correct:1,explain:'Least privilege limits blast radius: a compromised account with minimal access causes minimal damage. Applied to users, service accounts, APIs, and cloud IAM roles.',cat:'Fundamentals',diff:'Easy'},
  {q:'What is a honeypot in cybersecurity?',opts:['A database of stolen passwords','A secure vault for encryption keys','A decoy system designed to attract and trap attackers','A tool for monitoring encrypted traffic'],correct:2,explain:'Honeypots mimic real systems to attract attackers. When engaged, defenders gain intelligence on attack tools and techniques without risking real systems.',cat:'Defense',diff:'Medium'},
  {q:'Which hashing algorithm should be avoided due to collision vulnerabilities?',opts:['SHA-256','SHA-3','MD5','BLAKE2'],correct:2,explain:'MD5 is cryptographically broken — collisions are feasible in seconds. Never use MD5 for security. SHA-256 and SHA-3 are current standards.',cat:'Cryptography',diff:'Medium'},
  {q:'What does the cloud shared responsibility model mean?',opts:['All security is the cloud provider\'s responsibility','Security is split: provider (infrastructure), customer (data/config)','Customers are fully responsible for all cloud security','Security is shared equally with third-party auditors'],correct:1,explain:'AWS/Azure/GCP secure the infrastructure ("security OF the cloud"). Customers secure data, config, IAM, and apps ("security IN the cloud"). Split varies: IaaS, PaaS, SaaS.',cat:'Cloud',diff:'Medium'},
  {q:'What is multi-factor authentication (MFA)?',opts:['Multiple passwords for the same account','Biometrics as the only auth factor','Requiring 2+ different verification factor types to authenticate','Enforcing password rotation every 30 days'],correct:2,explain:'MFA factors: something you know (password), something you have (TOTP/token), something you are (biometric). Requiring 2+ factor TYPES dramatically reduces account takeover.',cat:'Identity',diff:'Easy'},
  {q:'What is a buffer overflow attack?',opts:['Filling server storage with junk files','Sending more data to a buffer than it can hold, overwriting adjacent memory','Intercepting traffic to fill network buffers','Overloading a web server with HTTP requests'],correct:1,explain:'Buffer overflows overflow allocated memory, potentially overwriting return addresses to execute attacker code. Mitigated by ASLR, stack canaries, and DEP/NX.',cat:'Attacks',diff:'Medium'},
  {q:'What does "defense in depth" mean?',opts:['Using only the strongest possible firewall','Focusing security exclusively on the perimeter','Layering multiple security controls so no single failure exposes the system','Having deep cybersecurity knowledge'],correct:2,explain:'Defense in depth applies controls at perimeter, network, endpoint, application, and data layers. If one layer fails, others contain the damage. Also called the Swiss cheese model.',cat:'Fundamentals',diff:'Easy'},
  {q:'What is the primary difference between authentication and authorization?',opts:['They are the same thing','Authentication verifies identity; authorization determines what you can access','Authorization verifies identity; authentication determines access','Authentication is for humans; authorization is for systems'],correct:1,explain:'Authentication: "Who are you?" (verify identity). Authorization: "What can you do?" (permission check post-auth). Often called AuthN and AuthZ.',cat:'Identity',diff:'Easy'},
  {q:'What does a WAF primarily protect against?',opts:['DDoS attacks at the network layer','Physical server theft','Application-layer attacks like SQLi, XSS, and CSRF','Ransomware via email'],correct:2,explain:'WAFs operate at Layer 7 (HTTP) to inspect web traffic and block OWASP Top 10 attacks. Examples: AWS WAF, Cloudflare WAF. They complement secure coding, not replace it.',cat:'Defense',diff:'Medium'},
  {q:'What does EDR stand for?',opts:['Endpoint Detection and Response','Enterprise Data Repository','Encrypted Data Routing','Event-Driven Response'],correct:0,explain:'EDR continuously monitors endpoints, detects threats via behavioral analytics, and enables response. Key vendors: CrowdStrike, SentinelOne, Microsoft Defender.',cat:'Tools',diff:'Easy'},
  {q:'What is a supply chain attack?',opts:['Attacking physical supply trucks carrying hardware','Compromising a trusted vendor/software to attack downstream targets','Stealing credentials from supply chain employees','Intercepting packages to install hardware implants'],correct:1,explain:'Supply chain attacks compromise trusted software (e.g., SolarWinds SUNBURST, XZ Utils). High ROI for attackers — compromise one trusted source, reach thousands of organizations.',cat:'Attacks',diff:'Medium'},
  {q:'What is the purpose of a DMZ in network architecture?',opts:['A physical isolation room for servers','A network zone between internet and internal network for public-facing services','A zone where all traffic is decrypted','A backup network for incidents'],correct:1,explain:'The DMZ hosts public-facing servers (web, email, DNS) between external and internal networks. Even if a DMZ server is compromised, the internal network requires crossing another boundary.',cat:'Networking',diff:'Medium'},
  {q:'Which compliance framework applies to credit card payment processing?',opts:['HIPAA','SOX','PCI DSS','GDPR'],correct:2,explain:'PCI DSS is mandatory for any entity processing cardholder data. 12 requirements cover network security, encryption, access control, monitoring, and VM.',cat:'Compliance',diff:'Easy'},
  {q:'What does incident response involve?',opts:['Developing new security products after a breach','The structured process of identifying, containing, eradicating, and recovering from a security incident','Only technical malware analysis','Notifying all users about policy changes'],correct:1,explain:'IR lifecycle (NIST SP 800-61): Preparation, Detection/Analysis, Containment, Eradication, Recovery, Post-Incident Activity. Preparation is the most valuable phase.',cat:'IR',diff:'Easy'},
  {q:'What does social engineering exploit?',opts:['Weak network perimeters','Human psychology rather than technical vulnerabilities','Social media app vulnerabilities','Cryptographic algorithm weaknesses'],correct:1,explain:'Social engineering manipulates people: phishing (email), vishing (voice), smishing (SMS), pretexting, baiting, tailgating. "The human is the weakest link."',cat:'Attacks',diff:'Easy'},
  {q:'What does CVE stand for?',opts:['Common Vulnerability Exposure','Critical Vulnerability Event','Common Vulnerabilities and Exposures','Cybersecurity Vulnerability Entry'],correct:2,explain:'CVE is a MITRE-maintained list of publicly known vulnerabilities. Each CVE (e.g., CVE-2021-44228 = Log4Shell) has a unique ID used across security tools and advisories.',cat:'Fundamentals',diff:'Easy'},
  {q:'What is privilege escalation?',opts:['Requesting IT to increase your clearance','An attacker gaining higher permissions than initially granted','Adding users to an AD admin group','Encrypting admin credentials'],correct:1,explain:'Privilege escalation: local (user → admin) or domain-level. Techniques: misconfigured sudo, SUID binaries, unquoted service paths, Kerberoasting.',cat:'Attacks',diff:'Medium'},
  {q:'What is OSINT?',opts:['Open Source Intelligence — collecting from publicly available sources','Offensive Security Intelligence Network','Organizational Security Information Technology','Open System Internet Tools'],correct:0,explain:'OSINT collects from public sources: social media, WHOIS, Shodan, LinkedIn, GitHub. Used by attackers for recon and by defenders for threat intelligence.',cat:'Fundamentals',diff:'Easy'},
  {q:'What is threat hunting?',opts:['Waiting for automated alerts','Searching LinkedIn for security talent','Proactively searching for threats that evade automated detection','Developing public threat reports'],correct:2,explain:'Threat hunting hypothesizes adversaries may already be present and proactively searches for IOCs and TTPs that automated tools miss. Driven by threat intel hypotheses.',cat:'Defense',diff:'Medium'},
  {q:'What is data exfiltration?',opts:['Permanently deleting sensitive data','Unauthorized transfer of data out of the organization\'s control','Encrypting data before it leaves the network','Moving data between internal departments'],correct:1,explain:'Exfiltration is the end goal of many attacks. Methods: HTTPS to cloud, DNS tunneling, ICMP covert channels. DLP tools and network monitoring detect unusual outbound flows.',cat:'Attacks',diff:'Medium'},
  {q:'What is a false positive in security monitoring?',opts:['An alert identifying a real threat','Benign activity incorrectly flagged as malicious','A vulnerability not affecting the current version','A blocked attack that was harmless'],correct:1,explain:'False positives cause analyst fatigue, leading to real threats being missed. SOC teams tune rules to optimize the false positive/negative balance.',cat:'SOC',diff:'Medium'},
  {q:'What does PKI enable?',opts:['Password management across the org','Secure issuance/management of digital certificates for encryption and auth','Monitoring of public internet traffic','Physical key management'],correct:1,explain:'PKI uses asymmetric key pairs and digital certificates issued by CAs. Powers TLS/HTTPS, code signing, email encryption (S/MIME), and certificate-based authentication.',cat:'Cryptography',diff:'Medium'},
  {q:'What is a botnet?',opts:['Security bots for automated patching','A legitimate high-speed connection type','A collection of infected devices controlled remotely for malicious purposes','A network monitoring tool'],correct:2,explain:'Botnets are compromised devices controlled via C2 infrastructure. Used for DDoS, spam, credential stuffing, and crypto mining. Takedowns require law enforcement coordination.',cat:'Attacks',diff:'Medium'},
  {q:'What is the purpose of network segmentation?',opts:['Dividing the internet geographically','Physically separating servers','Dividing a network into subnetworks to limit lateral movement','Assigning bandwidth limits to users'],correct:2,explain:'Network segmentation contains breaches by preventing free lateral movement. Zero Trust extends this: "never trust, always verify" even within the network.',cat:'Defense',diff:'Medium'},
  {q:'What does DLP stand for?',opts:['Deep Learning Protocol','Dynamic Link Prevention','Data Loss Prevention','Distributed Logging Platform'],correct:2,explain:'DLP monitors and controls data transfers to prevent sensitive data from leaving the organization — protecting against exfiltration and accidental leakage.',cat:'Defense',diff:'Easy'},
  {q:'What does TLS provide?',opts:['Firewall functionality for web apps','Encryption, authentication, and integrity for data in transit','Endpoint detection and response','Network traffic monitoring'],correct:1,explain:'TLS (successor to SSL) encrypts data in transit, authenticates server identity via certificates, and ensures data integrity. TLS 1.3 is the current recommended version.',cat:'Cryptography',diff:'Medium'},
  {q:'What is an insider threat?',opts:['A threat from within the internal network','An attack using internet-facing vulnerabilities','A threat from employees, contractors, or trusted parties with authorized access','A threat exploiting unpatched internal vulnerabilities'],correct:2,explain:'Insiders are dangerous because they already have legitimate access, bypassing perimeter controls. Types: malicious, negligent, and compromised (credentials stolen).',cat:'Fundamentals',diff:'Easy'},
  {q:'What does system hardening mean?',opts:['Making hardware physically harder to break','Encrypting all data on a system','Reducing attack surface by disabling unnecessary features and applying secure configs','Increasing server CPU performance'],correct:2,explain:'Hardening: disable unused services/ports, remove default accounts, enforce least privilege, apply CIS Benchmarks or DISA STIGs, enable logging. Reduces exploitable attack surface.',cat:'Defense',diff:'Easy'},
  {q:'What does CSPM stand for in cloud security?',opts:['Cloud Security Posture Management — monitors for misconfigurations','Customer Service Protection Module','Certified Security Professional Manager','Cloud Service Provider Monitoring'],correct:0,explain:'CSPM tools (Wiz, Cortex Cloud, AWS Security Hub) continuously assess cloud infrastructure for misconfigurations and compliance violations. Misconfiguration is the #1 cause of cloud breaches.',cat:'Cloud',diff:'Hard'},
  {q:'What are the 5 functions of the NIST Cybersecurity Framework?',opts:['Plan, Do, Check, Act','Identify, Protect, Detect, Respond, Recover','Prevent, Detect, Correct, Compensate','Classify, Control, Monitor, Report'],correct:1,explain:'NIST CSF 5 functions: Identify (assets/risks), Protect (safeguards), Detect (threats), Respond (incidents), Recover (restoration). CSF 2.0 added Govern as a 6th function.',cat:'Frameworks',diff:'Medium'},
  {q:'What is credential stuffing?',opts:['Testing all possible password combinations (brute force)','Using stolen credentials from other breaches to attempt logins at multiple services','Adding fake credentials to detect unauthorized access','Storing credentials in multiple encrypted locations'],correct:1,explain:'Credential stuffing exploits password reuse. Attackers use leaked credential pairs across many sites. Mitigated by MFA, breach monitoring (HaveIBeenPwned), and unique passwords.',cat:'Attacks',diff:'Medium'},
  {q:'What is the difference between IDS and IPS?',opts:['They are identical technology','IDS detects passively; IPS detects AND actively blocks threats','IDS blocks traffic; IPS only logs it','IDS works at network layer; IPS at application layer'],correct:1,explain:'IDS monitors and alerts but takes no action. IPS sits inline and actively blocks detected threats. IPS adds latency; IDS provides visibility without interference.',cat:'Defense',diff:'Medium'},
  {q:'What is threat intelligence?',opts:['AI predictions about future attacks','Evidence-based knowledge about existing/emerging threats used to inform security decisions','Security clearance classification','Monitoring competitors for cyber threats'],correct:1,explain:'TI = actionable info about threat actors, TTPs, and IOCs. Strategic TI informs long-term decisions; operational TI informs campaigns; tactical TI provides IOCs for blocking rules.',cat:'Defense',diff:'Medium'},
  {q:'What is a rootkit?',opts:['A collection of admin tools','Malware hiding itself and other malicious code deep in the OS, often at kernel level','A legitimate root-level backup utility','A penetration testing framework'],correct:1,explain:'Rootkits hide processes, files, and connections — often at kernel or firmware level. Detection requires offline scanning, integrity checking, or memory forensics. Very difficult to remove.',cat:'Malware',diff:'Hard'},
  {q:'What is Kerberoasting?',opts:['A firewall evasion technique','An attack targeting Kerberos service accounts to crack their password hashes offline','A method to bypass MFA','A cloud IAM privilege escalation technique'],correct:1,explain:'Kerberoasting: in AD, any authenticated user can request Kerberos service tickets for SPNs. The ticket is encrypted with the service account password hash — attackers take it offline for cracking.',cat:'Attacks',diff:'Hard'},
  {q:'What does SOC 2 attest to?',opts:['Physical security of data centers','A vendor\'s security, availability, processing integrity, confidentiality, and privacy controls','Developer secure coding practices','Network perimeter security configurations'],correct:1,explain:'SOC 2 audits a service provider\'s controls around the Trust Service Criteria. Commonly required in B2B contracts for SaaS vendors to prove security posture.',cat:'Compliance',diff:'Medium'},
  {q:'What is DMARC and what does it protect against?',opts:['A database encryption standard','An email authentication protocol protecting against domain spoofing and phishing','A network scanning protocol','A cloud security configuration tool'],correct:1,explain:'DMARC builds on SPF and DKIM. It tells receiving mail servers what to do with email that fails authentication — reject, quarantine, or report. Prevents domain spoofing.',cat:'Networking',diff:'Hard'},
  {q:'What is a Golden Ticket attack in Active Directory?',opts:['Using a stolen SSL cert to impersonate a trusted website','Forging a Kerberos TGT using the KRBTGT hash for unlimited AD access','Purchasing domain credentials on the dark web','An attack targeting financial sector organizations'],correct:1,explain:'Golden Ticket: attackers who obtain the KRBTGT hash (via DCSync from a compromised DC) can forge TGTs for ANY account with any privileges. A devastating persistence mechanism.',cat:'Attacks',diff:'Hard'},
];
var _dcState=null;
function getDailyIdx(){return Math.floor(Date.now()/86400000)%DC_BANK.length;}
function loadDCState(){try{var s=localStorage.getItem('isd_dc');return s?JSON.parse(s):null;}catch(e){return null;}}
function saveDCState(obj){try{localStorage.setItem('isd_dc',JSON.stringify(obj));}catch(e){}}
function loadStreak(){try{var s=localStorage.getItem('isd_streak');return s?JSON.parse(s):{count:0,last:null};}catch(e){return{count:0,last:null};}}
function saveStreak(obj){try{localStorage.setItem('isd_streak',JSON.stringify(obj));}catch(e){}}
function updateStreak(won){
  var sk=loadStreak();
  var today=new Date().toDateString();
  var yesterday=new Date(Date.now()-86400000).toDateString();
  if(sk.last===today){return sk;}
  if(sk.last===yesterday){sk.count+=1;}else{sk.count=won?1:0;}
  sk.last=today;
  saveStreak(sk);
  return sk;
}
function renderDailyChallenge(){
  var body=document.getElementById('dc-body');
  if(!body)return;
  var idx=getDailyIdx();
  var q=DC_BANK[idx];
  var state=loadDCState();
  var today=new Date().toDateString();
  var sk=loadStreak();
  var streakEl=document.getElementById('dc-streak');
  if(streakEl)streakEl.textContent=(sk.count>0?'🔥 '+sk.count+' day streak':'Start your streak today!');
  if(state&&state.date===today){
    var correct=state.correct;
    body.innerHTML='<div class="dc-result dc-result-'+(correct?'win':'loss')+'">'
      +'<div class="dc-result-icon">'+(correct?'✅':'❌')+'</div>'
      +'<div class="dc-result-hd">'+(correct?'Correct!':'Not quite...')+'</div>'
      +'<div class="dc-result-ans">Answer: <strong>'+q.opts[q.correct]+'</strong></div>'
      +'<div class="dc-explanation">'+q.explain+'</div>'
      +'<div class="dc-next-label">Come back tomorrow for the next challenge!</div>'
      +'</div>';
    return;
  }
  body.innerHTML='<div class="dc-q-wrap">'
    +'<div class="dc-category"><span class="dc-cat-tag">'+q.cat+'</span><span class="dc-diff diff-'+q.diff.toLowerCase()+'">'+q.diff+'</span></div>'
    +'<div class="dc-question">'+q.q+'</div>'
    +'<div class="dc-opts">'
    +q.opts.map(function(o,i){return '<div class="dc-opt" onclick="submitDailyAnswer('+i+')"><span class="dc-opt-letter">'+['A','B','C','D'][i]+'</span><span class="dc-opt-text">'+o+'</span></div>';}).join('')
    +'</div></div>';
}
function submitDailyAnswer(i){
  var idx=getDailyIdx();
  var q=DC_BANK[idx];
  var correct=(i===q.correct);
  var today=new Date().toDateString();
  saveDCState({date:today,answered:true,correct:correct,chosen:i});
  updateStreak(correct);
  var opts=document.querySelectorAll('#dc-body .dc-opt');
  opts.forEach(function(el,j){
    el.classList.add(j===q.correct?'dc-opt-correct':(j===i&&!correct?'dc-opt-wrong':'dc-opt-neutral'));
    el.style.pointerEvents='none';
  });
  setTimeout(function(){renderDailyChallenge();},900);
}

// ─── F3: GLOBAL SEARCH ───────────────────────────────────
var _searchIndex=null;
function buildSearchIndex(){
  if(_searchIndex)return;
  _searchIndex=[];
  var pages=[
    {label:'Home',sub:'Main page',page:'home'},{label:'Career Ladder',sub:'Six tiers from Help Desk to CISO',page:'ladder'},
    {label:'Security Domains',sub:'SOC, IAM, Cloud, GRC & more',page:'domains'},{label:'Salary Guide',sub:'Compensation data by role & tier',page:'salary'},
    {label:'Interview Prep',sub:'Domain-specific Q&A guides',page:'interview'},{label:'Career Pivot Advisor',sub:'AI-powered domain switching guide',page:'pivot'},
    {label:'Certifications',sub:'Roadmap grid by domain & tier',page:'certs'},{label:'Training',sub:'Certificates, degrees & bootcamps',page:'training'},
    {label:'Home Lab Guide',sub:'Build your own practice environment',page:'homelab'},{label:'Glossary',sub:'Cybersecurity terms & acronyms',page:'glossary'},
    {label:'Resume Roaster',sub:'AI-powered resume analysis',page:'roaster'},{label:'Security Challenges',sub:'CTF, packet detective & more',page:'games'},
    {label:'Threat Landscape',sub:'Curated news & advisories',page:'threats'},{label:'Job Board',sub:'Curated listings by domain',page:'jobs'},
    {label:'Blog',sub:'Career insights & site updates',page:'blog'},{label:'Feature Requests',sub:'Vote & report issues',page:'feedback'},
    {label:'About',sub:'Who built this & why',page:'about'},{label:'Career Quiz',sub:'Find your cybersecurity role',page:'home'},{label:'Cipher, AI career guide',sub:'An 8-minute conversation that recommends your path',page:'cipher'},
    {label:'Cert Rankings',sub:'Demand, pay potential, value & beginner picks',page:'certranks'},{label:'Tool Encyclopedia',sub:'130+ security tools catalogued',page:'tools'},
    {label:'CTF & Conference Calendar',sub:'Upcoming security events',page:'calendar'},{label:'Resume Templates',sub:'Role-specific resume guides',page:'resume'},
  ];
  pages.forEach(function(p){_searchIndex.push({type:'page',label:p.label,sub:p.sub,_page:p.page});});
  if(typeof JT!=='undefined'){Object.keys(JT).forEach(function(k){var j=JT[k];_searchIndex.push({type:'role',label:j.title,sub:j.domain+' · '+j.salary,_page:'ladder'});});}
  if(typeof D!=='undefined'){Object.keys(D).forEach(function(k){var d=D[k];_searchIndex.push({type:'domain',label:d.name,sub:'Domain: '+d.tag,_page:'domains'});});}
  if(typeof CERTS!=='undefined'){var seen={};Object.keys(CERTS).forEach(function(k){var c=CERTS[k];if(!c||seen[c.name])return;seen[c.name]=1;_searchIndex.push({type:'cert',label:c.name,sub:(c.vendor||'')+(c.tier?' · '+c.tier:''),_page:'certs'});});}
  if(typeof SAL_DATA!=='undefined'){var seenS={};SAL_DATA.forEach(function(s){if(seenS[s.title])return;seenS[s.title]=1;_searchIndex.push({type:'salary',label:s.title,sub:'$'+s.min+'K–$'+s.max+'K · '+s.domain,_page:'salary'});});}
  if(typeof TOOLS!=='undefined'){TOOLS.forEach(function(t){_searchIndex.push({type:'tool',label:t.name,sub:t.vendor+' · '+t.cat,_page:'tools'});});}
}
function openSearch(){
  buildSearchIndex();
  var o=document.getElementById('search-overlay');
  if(!o)return;
  o.classList.add('search-open');
  var inp=document.getElementById('search-input');
  if(inp){inp.value='';inp.focus();}
  document.getElementById('search-results').innerHTML='<div class="sr-hint">Type to search roles, certs, tools, pages...</div>';
  document.body.style.overflow='hidden';
}
function closeSearchDirect(){
  var o=document.getElementById('search-overlay');
  if(o){o.classList.remove('search-open');document.body.style.overflow='';}
}
function runSearch(q){
  q=(q||'').trim().toLowerCase();
  var res=document.getElementById('search-results');
  if(!res)return;
  if(!q){res.innerHTML='<div class="sr-hint">Type to search roles, certs, tools, pages...</div>';return;}
  buildSearchIndex();
  var matches=_searchIndex.filter(function(it){
    return (it.label.toLowerCase().indexOf(q)>-1)||(it.sub&&it.sub.toLowerCase().indexOf(q)>-1);
  }).slice(0,24);
  if(!matches.length){res.innerHTML='<div class="sr-no-results">No results for "'+_e(q)+'"</div>';return;}
  var groups={page:[],role:[],domain:[],cert:[],salary:[],tool:[]};
  matches.forEach(function(m){if(groups[m.type])groups[m.type].push(m);});
  var typeLabels={page:'Pages',role:'Roles',domain:'Domains',cert:'Certifications',salary:'Salary Data',tool:'Tools'};
  var html='';
  Object.keys(groups).forEach(function(t){
    if(!groups[t].length)return;
    html+='<div class="sr-group"><div class="sr-group-label">'+typeLabels[t]+'</div>';
    groups[t].forEach(function(m){
      var esc=m.label.replace(/'/g,'&#39;');
      html+='<div class="sr-item" onclick="searchGo(\''+esc+'\',\''+m.type+'\')">'
        +'<span class="sr-dot sr-dot-'+m.type+'"></span>'
        +'<div class="sr-item-body"><span class="sr-label">'+m.label+'</span><span class="sr-sub">'+m.sub+'</span></div></div>';
    });
    html+='</div>';
  });
  res.innerHTML=html;
}
function searchGo(label,type){
  buildSearchIndex();
  var match=_searchIndex.find(function(it){return it.label===label&&it.type===type;});
  if(match)showPage(match._page);
  closeSearchDirect();
}
document.addEventListener('keydown',function(e){
  if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();openSearch();return;}
  if(e.key==='Escape'){closeSearchDirect();}
});

// ─── F4: CERT PROGRESS TRACKER ───────────────────────────
function getCertProgress(){try{var s=localStorage.getItem('isd_cert_prog');return s?JSON.parse(s):{};}catch(e){return{};}}
function saveCertProgress(obj){try{localStorage.setItem('isd_cert_prog',JSON.stringify(obj));}catch(e){}}
function cycleStatus(key){
  var prog=getCertProgress();
  var cur=prog[key]||'none';
  var next={none:'planned',planned:'inprog',inprog:'done',done:'none'};
  if(next[cur]==='none'){delete prog[key];}else{prog[key]=next[cur];}
  saveCertProgress(prog);
  var newStatus=next[cur]==='none'?null:next[cur];
  if(typeof syncCertProgressToDB==='function')syncCertProgressToDB(key,newStatus);
  document.querySelectorAll('.cb[data-cert-key="'+key+'"]').forEach(function(b){
    b.classList.remove('cb-planned','cb-inprog','cb-done');
    if(newStatus)b.classList.add('cb-'+newStatus);
  });
  updateCPTSummary();
}
function initCertTracker(){
  var prog=getCertProgress();
  document.querySelectorAll('.cb').forEach(function(b){
    var key=b.getAttribute('data-cert-key');
    if(!key){var m=(b.getAttribute('onclick')||'').match(/openCert\(['"]([^'"]+)['"]\)/);if(m)b.setAttribute('data-cert-key',m[1]);}
  });
  document.querySelectorAll('.cb[data-cert-key]').forEach(function(b){
    var key=b.getAttribute('data-cert-key');
    b.classList.remove('cb-planned','cb-inprog','cb-done');
    if(prog[key])b.classList.add('cb-'+prog[key]);
    if(!b.dataset.cptBound){
      b.dataset.cptBound='1';
      b.addEventListener('contextmenu',function(e){e.preventDefault();cycleStatus(key);});
    }
  });
  updateCPTSummary();
}
function updateCPTSummary(){
  var prog=getCertProgress();
  var counts={done:0,inprog:0,planned:0};
  Object.values(prog).forEach(function(v){if(counts[v]!==undefined)counts[v]++;});
  var d=document.getElementById('cpt-done');var i=document.getElementById('cpt-inprog');var p=document.getElementById('cpt-planned');
  if(d)d.textContent='✅ '+counts.done+' earned';
  if(i)i.textContent='⏳ '+counts.inprog+' in progress';
  if(p)p.textContent='📌 '+counts.planned+' planned';
  if(typeof certFilterApply==='function')certFilterApply(); // "My certs" filter follows progress changes
}
function resetCertProgress(){
  if(!confirm('Reset all cert progress? This cannot be undone.'))return;
  localStorage.removeItem('isd_cert_prog');
  document.querySelectorAll('.cb').forEach(function(b){b.classList.remove('cb-planned','cb-inprog','cb-done');});
  updateCPTSummary();
}

// ─── F5: CERT COMPARISON TOOL ────────────────────────────
function openCertCompare(){
  var m=document.getElementById('cert-compare-modal');
  if(!m)return;
  m.classList.add('ccm-open');
  document.body.style.overflow='hidden';
  renderCertCompareSelectors();
}
function closeCertCompare(){
  var m=document.getElementById('cert-compare-modal');
  if(m){m.classList.remove('ccm-open');document.body.style.overflow='';}
}
function renderCertCompareSelectors(){
  var sel=document.getElementById('ccm-selectors');
  if(!sel||typeof CERTS==='undefined')return;
  var seen={};var list=[];
  Object.keys(CERTS).forEach(function(k){var c=CERTS[k];if(!c||!c.name||seen[c.name])return;seen[c.name]=1;list.push({key:k,name:c.name});});
  list.sort(function(a,b){return a.name.localeCompare(b.name);});
  var opts=list.map(function(l){return '<option value="'+l.key+'">'+l.name+'</option>';}).join('');
  sel.innerHTML='<div class="ccm-sel-row"><div class="ccm-sel-label">Cert A</div>'
    +'<select id="ccm-a" onchange="renderCertComparison()" class="ccm-select">'+opts+'</select></div>'
    +'<div class="ccm-vs">VS</div>'
    +'<div class="ccm-sel-row"><div class="ccm-sel-label">Cert B</div>'
    +'<select id="ccm-b" onchange="renderCertComparison()" class="ccm-select">'+opts+'</select></div>';
  var keys=list.map(function(l){return l.key;});
  var sa=document.getElementById('ccm-a'),sb=document.getElementById('ccm-b');
  if(sa&&keys[0])sa.value=keys[0];
  if(sb&&keys[1])sb.value=keys[1];
  renderCertComparison();
}
function renderCertComparison(){
  var sa=document.getElementById('ccm-a'),sb=document.getElementById('ccm-b');
  var t=document.getElementById('ccm-table');
  if(!sa||!sb||!t||typeof CERTS==='undefined')return;
  var ca=CERTS[sa.value],cb=CERTS[sb.value];
  if(!ca||!cb){t.innerHTML='<div class="ccm-msg">Select two certifications above.</div>';return;}
  var rows=[
    {label:'Vendor',a:ca.vendor||'—',b:cb.vendor||'—'},
    {label:'Domain',a:ca.domain||'—',b:cb.domain||'—'},
    {label:'Tier',a:ca.tier||'—',b:cb.tier||'—'},
    {label:'Difficulty',a:ca.diff||'—',b:cb.diff||'—'},
    {label:'Salary Range',a:ca.sal||'—',b:cb.sal||'—'},
    {label:'Tags',a:(ca.tags||[]).join(', ')||'—',b:(cb.tags||[]).join(', ')||'—'},
  ];
  var html='<div class="ccm-row ccm-row-hd"><div class="ccm-row-label"></div>'
    +'<div class="ccm-col ccm-col-hd">'+ca.name+'</div><div class="ccm-col ccm-col-hd">'+cb.name+'</div></div>';
  rows.forEach(function(r){
    var diff=r.a!==r.b&&r.a!=='—'&&r.b!=='—';
    html+='<div class="ccm-row'+(diff?' ccm-diff':'')+'"><div class="ccm-row-label">'+r.label+'</div>'
      +'<div class="ccm-col">'+r.a+'</div><div class="ccm-col">'+r.b+'</div></div>';
  });
  t.innerHTML=html;
}

// ─── F6: SALARY CALCULATOR ───────────────────────────────
// Tables shared by the calculator (calcSalary / initSalaryCalc below). Pay figures live in data/salaries.js.
var LOC_MULT={remote:1.0,sf:1.28,nyc:1.22,dc:1.16,boston:1.14,seattle:1.18,austin:1.09,chicago:1.05,midwest:0.90,southeast:0.87,southwest:0.92};
var CERT_BONUSES = ISD_DATA.certBonuses;
var EXP_MULT={entry:0.78,mid:1.0,senior:1.22,lead:1.45};
// Certs don't add up: each extra cert counts for half as much as the one before it, and the combined bump is capped.
var CERT_STACK_DECAY=0.5, CERT_STACK_CAP=0.25;
function _stackCertBonus(list){
  var sorted=list.filter(function(b){return b>0;}).sort(function(a,b){return b-a;});
  var total=0;
  sorted.forEach(function(b,i){total+=b*Math.pow(CERT_STACK_DECAY,i);});
  return {total:Math.min(total,CERT_STACK_CAP),capped:total>CERT_STACK_CAP,count:sorted.length};
}

// ─── F7: CAREER ROADMAP ──────────────────────────────────
var ROADMAP_NODES=[
  {id:'itsupp',title:'IT Support / Help Desk',domain:'entry',tier:1,icon:'🖥️',jtKey:null,x:48,y:88},
  {id:'soc1',title:'SOC Analyst I',domain:'soc',tier:2,icon:'🛡️',jtKey:'soc',x:18,y:74},
  {id:'grcana',title:'GRC Analyst',domain:'grc',tier:2,icon:'📋',jtKey:'grc',x:72,y:74},
  {id:'iamadm',title:'IAM Administrator',domain:'iam',tier:2,icon:'🔑',jtKey:'iam',x:90,y:74},
  {id:'ir',title:'Incident Responder',domain:'forensics',tier:3,icon:'🚨',jtKey:'ir',x:22,y:60},
  {id:'vm',title:'Vuln Management Analyst',domain:'soc',tier:3,icon:'🔍',jtKey:'vm',x:37,y:60},
  {id:'ti',title:'Threat Intel Analyst',domain:'forensics',tier:3,icon:'🕵️',jtKey:'ti',x:8,y:60},
  {id:'pt',title:'Penetration Tester',domain:'red',tier:3,icon:'⚔️',jtKey:'pt',x:56,y:60},
  {id:'as',title:'AppSec / DevSecOps',domain:'appsec',tier:3,icon:'🛡',jtKey:'as',x:68,y:60},
  {id:'iameng',title:'IAM Engineer',domain:'iam',tier:3,icon:'🔐',jtKey:'iam',x:84,y:60},
  {id:'ma',title:'Malware Analyst',domain:'forensics',tier:4,icon:'🦠',jtKey:'ma',x:10,y:46},
  {id:'de',title:'Detection Engineer',domain:'soc',tier:4,icon:'⚡',jtKey:'de',x:25,y:46},
  {id:'rt',title:'Red Team Operator',domain:'red',tier:4,icon:'🎯',jtKey:'rt',x:52,y:46},
  {id:'cs',title:'Cloud Security Engineer',domain:'cloud',tier:4,icon:'☁️',jtKey:'cs',x:65,y:46},
  {id:'grcmgr',title:'GRC Manager',domain:'grc',tier:4,icon:'📊',jtKey:'grc',x:80,y:46},
  {id:'se',title:'Security Engineer',domain:'eng',tier:4,icon:'⚙️',jtKey:'se',x:38,y:32},
  {id:'sa',title:'Security Architect',domain:'eng',tier:5,icon:'🏗️',jtKey:'sa',x:35,y:18},
  {id:'cloudarch',title:'Cloud Security Architect',domain:'cloud',tier:5,icon:'🌩️',jtKey:'cs',x:62,y:18},
  {id:'iamarch',title:'IAM Architect',domain:'iam',tier:5,icon:'🗝️',jtKey:'iam',x:82,y:18},
  {id:'ciso',title:'Security Manager / CISO',domain:'leadership',tier:6,icon:'👔',jtKey:'ciso',x:50,y:5},
];
var ROADMAP_EDGES=[
  {from:'itsupp',to:'soc1'},{from:'itsupp',to:'grcana'},{from:'itsupp',to:'iamadm'},
  {from:'soc1',to:'ir'},{from:'soc1',to:'vm'},{from:'soc1',to:'ti'},
  {from:'ir',to:'ma'},{from:'ma',to:'ti'},{from:'vm',to:'de'},{from:'soc1',to:'de'},
  {from:'ti',to:'de'},{from:'de',to:'se'},{from:'pt',to:'rt'},{from:'rt',to:'se'},
  {from:'as',to:'se'},{from:'cs',to:'cloudarch'},{from:'iamadm',to:'iameng'},
  {from:'iameng',to:'iamarch'},{from:'grcana',to:'grcmgr'},{from:'grcmgr',to:'ciso'},
  {from:'se',to:'sa'},{from:'sa',to:'ciso'},{from:'cloudarch',to:'ciso'},
  {from:'iamarch',to:'sa'},{from:'vm',to:'cs'},
];
var DOMAIN_COLORS={soc:'#00d4c8',forensics:'#c084fc',red:'#f05d78',cloud:'#4d9eff',eng:'#10e87e',appsec:'#f5c842',iam:'#ff8c42',grc:'#818cf8',leadership:'#e2e8f0',entry:'#475569'};
var _rmFilter='all';
function renderRoadmap(){
  var canvas=document.getElementById('rm-canvas');
  if(!canvas)return;
  var filters=document.getElementById('rm-filters');
  if(filters&&!filters.dataset.init){
    filters.dataset.init='1';
    var cats=[['all','All Paths'],['soc','Security Ops'],['forensics','Forensics & TI'],['red','Offensive'],['cloud','Cloud'],['eng','Security Eng'],['appsec','AppSec'],['iam','IAM'],['grc','GRC']];
    filters.innerHTML=cats.map(function(c){return '<button class="rm-filter-chip'+(c[0]==='all'?' rm-chip-active':'')+'" data-domain="'+c[0]+'" onclick="filterRoadmap(\''+c[0]+'\')">'+c[1]+'</button>';}).join('');
  }
  var w=canvas.offsetWidth||800;
  var h=Math.max(560,Math.round(w*0.68));
  canvas.style.height=h+'px';
  canvas.innerHTML='';
  var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('width','100%');svg.setAttribute('height','100%');
  svg.style.cssText='position:absolute;top:0;left:0;pointer-events:none;overflow:visible;';
  canvas.appendChild(svg);
  var nodeMap={};
  ROADMAP_NODES.forEach(function(n){nodeMap[n.id]={x:(n.x/100)*w,y:(n.y/100)*h};});
  ROADMAP_EDGES.forEach(function(e){
    var a=nodeMap[e.from],b=nodeMap[e.to];
    if(!a||!b)return;
    if(_rmFilter!=='all'){
      var fn=ROADMAP_NODES.find(function(n){return n.id===e.from;});
      var tn=ROADMAP_NODES.find(function(n){return n.id===e.to;});
      if(fn&&fn.domain!==_rmFilter&&tn&&tn.domain!==_rmFilter&&fn.domain!=='entry')return;
    }
    var line=document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);
    line.setAttribute('x2',b.x);line.setAttribute('y2',b.y);
    line.setAttribute('stroke','rgba(255,255,255,0.1)');line.setAttribute('stroke-width','1.5');
    svg.appendChild(line);
  });
  ROADMAP_NODES.forEach(function(n){
    if(_rmFilter!=='all'&&n.domain!==_rmFilter&&n.domain!=='entry')return;
    var pos=nodeMap[n.id];
    var col=DOMAIN_COLORS[n.domain]||'#64748b';
    var el=document.createElement('div');
    el.className='rm-node';
    el.style.cssText='left:'+Math.round(pos.x)+'px;top:'+Math.round(pos.y)+'px;border-color:'+col+';';
    el.setAttribute('data-node-id',n.id);
    el.innerHTML='<span class="rm-node-icon">'+n.icon+'</span><span class="rm-node-title" style="color:'+col+'">'+n.title+'</span>';
    el.onclick=function(){clickRoadmapNode(n.id);};
    canvas.appendChild(el);
  });
}
function clickRoadmapNode(id){
  var n=ROADMAP_NODES.find(function(x){return x.id===id;});
  if(!n)return;
  var panel=document.getElementById('rm-info-panel');
  if(!panel)return;
  var jt=n.jtKey&&typeof JT!=='undefined'?JT[n.jtKey]:null;
  var col=DOMAIN_COLORS[n.domain]||'#64748b';
  panel.style.borderColor=col;
  panel.innerHTML='<div class="rm-info-header"><span class="rm-info-icon">'+n.icon+'</span>'
    +'<div><div class="rm-info-title" style="color:'+col+'">'+n.title+'</div></div>'
    +'<button class="rm-info-close" onclick="document.getElementById(\'rm-info-panel\').style.display=\'none\'">✕</button></div>'
    +(jt?'<div class="rm-info-meta">'+jt.domain+' · '+jt.level+'</div>'
    +'<div class="rm-info-salary">💰 '+jt.salary+'</div>'
    +'<p class="rm-info-desc">'+jt.desc+'</p>'
    +'<div class="rm-info-daily"><strong>Daily:</strong> '+jt.daily+'</div>'
    +'<div class="rm-info-actions"><button class="rm-info-btn" onclick="showPage(\'salary\')">Salary Data</button><button class="rm-info-btn" onclick="showPage(\'certs\')">Cert Roadmap</button></div>'
    :'<p class="rm-info-desc">Entry-level IT role — strong pipeline into SOC, GRC, and IAM positions.</p>');
  panel.style.display='block';
  document.querySelectorAll('.rm-node').forEach(function(el){el.classList.remove('rm-node-active');});
  var sel=document.querySelector('.rm-node[data-node-id="'+id+'"]');
  if(sel)sel.classList.add('rm-node-active');
}
function filterRoadmap(domain){
  _rmFilter=domain;
  document.querySelectorAll('.rm-filter-chip').forEach(function(el){el.classList.toggle('rm-chip-active',el.dataset.domain===domain);});
  renderRoadmap();
}

// ─── F8: TOOL ENCYCLOPEDIA ───────────────────────────────
var TOOLS = ISD_DATA.tools;
var _toolFilter='';var _toolCat='All';var _toolBadge='';
function initTools(){
  var catSel=document.getElementById('tf-cat');
  if(catSel&&!catSel.dataset.init){
    catSel.dataset.init='1';
    var cats=['All','SIEM','EDR','Vulnerability Scanner','Pentest','AI SOC','AI Security','Forensics','Threat Intel','Cloud Security','IAM','Network Analysis','AppSec','GRC','Malware Analysis','SOAR','Deception','DLP'];
    cats.forEach(function(c){var o=document.createElement('option');o.value=c;o.textContent=c;catSel.appendChild(o);});
  }
  renderTools('',_toolCat,_toolBadge);
}
function filterTools(){
  var q=(document.getElementById('tf-search')&&document.getElementById('tf-search').value)||'';
  var cat=(document.getElementById('tf-cat')&&document.getElementById('tf-cat').value)||'All';
  _toolFilter=q;_toolCat=cat;
  renderTools(q,cat,_toolBadge);
}
function setToolBadge(badge){
  _toolBadge=badge;
  document.querySelectorAll('.tbf-chip').forEach(function(c){
    c.classList.toggle('active',c.getAttribute('onclick').indexOf("'"+badge+"'")>-1);
  });
  renderTools(_toolFilter,_toolCat,_toolBadge);
}
function renderTools(q,cat){
  var grid=document.getElementById('tools-grid');
  if(!grid)return;
  q=(q||'').toLowerCase();cat=cat||'All';
  var filtered=TOOLS.filter(function(t){
    var matchCat=(cat==='All'||t.cat===cat);
    var matchQ=!q||(t.name.toLowerCase().indexOf(q)>-1)||(t.desc.toLowerCase().indexOf(q)>-1)||(t.vendor.toLowerCase().indexOf(q)>-1)||((t.tags||[]).some(function(tg){return tg.indexOf(q)>-1;}));
    return matchCat&&matchQ;
  });
  var tierColors={paid:'#f05d78',freemium:'#f5c842',free:'#10e87e','open-source':'#4d9eff'};
  grid.innerHTML=filtered.length?filtered.map(function(t){
    return '<div class="tool-card">'
      +'<div class="tc-head"><span class="tc-name">'+t.name+'</span><span class="tc-tier-badge" style="background:'+tierColors[t.tier]+'22;color:'+tierColors[t.tier]+'">'+t.tier+'</span></div>'
      +'<div class="tc-vendor">'+t.vendor+' &middot; <span class="tc-cat-tag">'+t.cat+'</span></div>'
      +'<div class="tc-desc">'+t.desc+'</div>'
      +'<div class="tc-tags">'+(t.tags||[]).slice(0,4).map(function(tg){return '<span class="tc-tag">'+tg+'</span>';}).join('')+'</div>'
      +'</div>';
  }).join(''):'<div class="tools-no-results">No tools match your search.</div>';
  var cnt=document.getElementById('tools-count');
  if(cnt)cnt.textContent=filtered.length+' tool'+(filtered.length!==1?'s':'');
}

// ─── F9: CTF & CONFERENCE CALENDAR ──────────────────────
var _calFilter='all';var _calFreeOnly=false;
function initCalendar(){
  var filters=document.getElementById('cal-filters');
  if(filters&&!filters.dataset.init){
    filters.dataset.init='1';
    var types=[['all','All Events'],['conference','Conferences'],['ctf','CTFs'],['webinar','Webinars']];
    filters.innerHTML=types.map(function(t){return '<button class="cal-filter-chip'+(t[0]==='all'?' cal-chip-active':'')+'" data-type="'+t[0]+'" onclick="setCalFilter(\''+t[0]+'\')">'+t[1]+'</button>';}).join('')
      +'<button class="cal-filter-chip" id="cal-free-btn" onclick="toggleCalFree()">Free Only</button>';
  }
  renderCalendar(_calFilter,_calFreeOnly);
}
function setCalFilter(type){
  _calFilter=type;
  document.querySelectorAll('.cal-filter-chip').forEach(function(el){if(el.id!=='cal-free-btn')el.classList.toggle('cal-chip-active',el.dataset.type===type);});
  renderCalendar(_calFilter,_calFreeOnly);
}
function toggleCalFree(){
  _calFreeOnly=!_calFreeOnly;
  var btn=document.getElementById('cal-free-btn');
  if(btn)btn.classList.toggle('cal-chip-active',_calFreeOnly);
  renderCalendar(_calFilter,_calFreeOnly);
}

// ─── F10: RESUME TEMPLATES ───────────────────────────────
var RESUME_TEMPLATES=[
  {id:'soc',role:'SOC Analyst',level:'Entry – Mid',icon:'🛡️',color:'#00d4c8',
    tips:['Lead with monitoring/detection skills: Splunk, SIEM platforms, alert triage','Include threat intelligence tools: VirusTotal, MISP, OTX','Quantify: "Triaged 150+ alerts/day," "Reduced MTTR by 30%"','Highlight shift flexibility and on-call experience','Relevant certs: CompTIA Security+, CySA+, Splunk Core Certified, BTL1'],googleDocUrl:'https://docs.google.com/'},
  {id:'pentest',role:'Penetration Tester',level:'Mid – Senior',icon:'⚔️',color:'#f05d78',
    tips:['List tools by name: Metasploit, Burp Suite, Nmap, BloodHound, Impacket','Include bug bounty rankings and CTF results (HackTheBox, TryHackMe)','Highlight any CVEs found or responsible disclosures','Emphasize report writing — clients pay for clear risk communication','OSCP is the gold standard cert; also add CEH, eJPT, PNPT, GPEN'],googleDocUrl:'https://docs.google.com/'},
  {id:'cloud-sec',role:'Cloud Security Engineer',level:'Mid – Senior',icon:'☁️',color:'#4d9eff',
    tips:['Specify platforms: AWS, Azure, GCP — avoid generic "cloud security"','List IaC tools: Terraform, CloudFormation, Pulumi — engineers must code','Include CSPM tools: Wiz, Cortex Cloud, Prowler, ScoutSuite','Quantify: "Secured 200+ cloud accounts," "Reduced critical findings 40%"','Certs: AWS Security Specialty, AZ-500, CCSP, GCSA'],googleDocUrl:'https://docs.google.com/'},
  {id:'security-eng',role:'Security Engineer',level:'Mid – Senior',icon:'⚙️',color:'#10e87e',
    tips:['Show Python/Go/Bash coding ability — security engineers must code','Highlight tool builds: SIEM detection rules, automated IR playbooks','Reference frameworks used: MITRE ATT&CK, NIST, CIS Benchmarks','Include scale: "Protected 10,000-seat enterprise," "Managed 50TB/day log pipeline"','Certs: CISSP, Security+, GCED, GCIH — breadth matters here'],googleDocUrl:'https://docs.google.com/'},
  {id:'grc',role:'GRC Analyst',level:'Entry – Senior',icon:'📋',color:'#818cf8',
    tips:['Lead with frameworks: NIST CSF, ISO 27001, SOC 2, PCI DSS, HIPAA — be specific','Highlight audit outcomes: "Managed SOC 2 Type II audit, zero exceptions"','Include risk register management and risk scoring methodology','Show business fluency — GRC requires translating risk for executives','Certs: CISA, CISM, CRISC, CompTIA Security+ are highly valued'],googleDocUrl:'https://docs.google.com/'},
  {id:'iam',role:'IAM Engineer',level:'Mid – Senior',icon:'🔑',color:'#ff8c42',
    tips:['Specify platforms: CyberArk, SailPoint, Okta, Ping, Azure AD/Entra ID','Include PAM, SSO, MFA, and directory service experience','Show lifecycle management scale: "Provisioned 5,000+ accounts across 15 systems"','Highlight compliance support: SOX, SOC 2 AC controls, certifications','Differentiator certs: CIMP, SailPoint, CyberArk, CIAM'],googleDocUrl:'https://docs.google.com/'},
  {id:'sa',role:'Security Architect',level:'Senior – Principal',icon:'🏗️',color:'#c084fc',
    tips:['Show breadth across multiple security domains','Include enterprise architecture: SABSA, TOGAF, NIST frameworks','Quantify impact: "Designed zero trust architecture for 15,000-seat org"','Highlight cross-team leadership and executive communication','Certs: CISSP-ISSAP, SABSA, TOGAF alongside technical certs'],googleDocUrl:'https://docs.google.com/'},
  {id:'ciso',role:'CISO / Security Manager',level:'Director – Executive',icon:'👔',color:'#f5c842',
    tips:['Lead with business outcomes — use board-level language, not technical jargon','Include budget ownership: "Managed $3.2M security budget"','Show compliance outcomes: "Led SOC 2 Type II, ISO 27001 certifications"','Highlight team building, vendor management, and M&A security work','Certs: CISM, CISSP, CCISO, executive education programs'],googleDocUrl:'https://docs.google.com/'},
  {id:'appsec',role:'Application Security Engineer',level:'Mid – Senior',icon:'🔍',color:'#f59e0b',
    tips:['Lead with OWASP Top 10 and SDLC integration — AppSec is about scale, not just finding bugs','Quantify your impact: "Reduced critical vulns in CI/CD pipeline by 68% in 6 months"','List SAST/DAST/SCA tools you\'ve deployed (Snyk, Semgrep, Veracode, Checkmarx) — interviewers scan for these','Show security champion program experience — it demonstrates cross-team influence at scale','Include bug bounty findings or CVEs if you have them — they prove real-world research ability'],googleDocUrl:'https://docs.google.com/'},
  {id:'dfir',role:'DFIR Analyst',level:'Mid – Senior',icon:'🔬',color:'#ef4444',
    tips:['Lead with major incidents you\'ve worked — type, severity, containment time, and outcome','Quantify MTTD and MTTR improvements — hiring managers love metrics that show operational impact','List forensic tools explicitly: Volatility, Autopsy, FTK, Magnet AXIOM, Velociraptor, EDR platforms','GCFE, GCFA, or EnCE are highly valued — list them prominently if you have them','Mention legal/chain-of-custody experience if you\'ve supported legal or law enforcement handoffs'],googleDocUrl:'https://docs.google.com/'},
  {id:'threat-intel',role:'Threat Intelligence Analyst',level:'Mid – Senior',icon:'🕵️',color:'#8b5cf6',
    tips:['Show your analytical process — not just what intel you gathered, but how you turned it into decisions','List intelligence platforms and feeds: Recorded Future, Mandiant Advantage, MISP, OpenCTI, VirusTotal','MITRE ATT&CK proficiency is essential — mention TTP mapping, campaign tracking, and actor profiling','Include any formal reports or threat advisories you\'ve authored — writing skills matter hugely in intel','CTI Summit talks, blog posts, or open-source IOC contributions signal passion for the community'],googleDocUrl:'https://docs.google.com/'},
];
function renderResumeTemplates(){
  var grid=document.getElementById('resume-grid');
  if(!grid)return;
  grid.innerHTML=RESUME_TEMPLATES.map(function(t){
    return '<div class="rt-card" onclick="openResumeTemplate(\''+t.id+'\')" style="--rt-color:'+t.color+'">'
      +'<div class="rt-icon">'+t.icon+'</div>'
      +'<div class="rt-role">'+t.role+'</div>'
      +'<div class="rt-level">'+t.level+'</div>'
      +'<div class="rt-footer"><span class="rt-btn">View Tips &rarr;</span></div>'
      +'</div>';
  }).join('');
}
function showToast(msg){
  var t=document.getElementById('isd-toast');
  if(!t){t=document.createElement('div');t.id='isd-toast';t.className='isd-toast';document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('toast-show');
  setTimeout(function(){t.classList.remove('toast-show');},3500);
}

// ─── PAGE INIT HOOKS ─────────────────────────────────────
var _pageInits={
  certs:function(){initCertTracker();},
  salary:function(){initSalaryCalc();},
  tools:function(){initTools();},
  calendar:function(){initCalendar();},
  resume:function(){var g=document.getElementById('resume-grid');var d=document.getElementById('resume-detail');if(d)d.style.display='none';if(g){g.style.display='';renderResumeTemplates();}},
  profile:function(){initProfile();},
  'homelab-detail':function(){},
  blog:function(){
    if (!window._sb) { _renderBlogGrid(); return; }
    _sb.from('blog_posts').select('*').eq('published',true).order('created_at',{ascending:false}).then(function(res) {
      if (!res.error && res.data) _dbPosts = res.data;
      _renderBlogGrid();
    });
  },
};

// Trigger DC float on first load
document.addEventListener('DOMContentLoaded', function(){
  if(typeof initDCFloat==='function')initDCFloat();
});

// ══════════════════════ v11 UPDATES ══════════════════════

// ─── DAILY CHALLENGE MODAL ───────────────────────────────
function initDCFloat(){
  // Legacy stub — DC float button replaced by nav logo badge in v13
  initNavDCBadge();
}
function openDCModal(){
  var m=document.getElementById('dc-modal');
  if(!m)return;
  m.classList.add('dc-modal-open');
  document.body.style.overflow='hidden';
  renderDCModal();
}
function closeDCModal(){
  var m=document.getElementById('dc-modal');
  if(m){m.classList.remove('dc-modal-open');document.body.style.overflow='';}
}
function renderDCModal(){
  var body=document.getElementById('dc-modal-body');
  var streakEl=document.getElementById('dc-modal-streak');
  var signupEl=document.getElementById('dc-modal-signup');
  if(!body)return;
  var idx=getDailyIdx();
  var q=DC_BANK[idx];
  var state=loadDCState();
  var today=new Date().toDateString();
  var sk=loadStreak();
  if(streakEl)streakEl.textContent=(sk.count>0?'🔥 '+sk.count+' day streak':'Start your streak today!');
  var diffColors={Easy:'#10e87e',Medium:'#f5c842',Hard:'#f05d78'};
  if(state&&state.date===today){
    // Already answered today
    if(signupEl)signupEl.style.display='flex';
    var chosen=state.chosen;
    body.innerHTML='<div class="dcm-q">'+q.q+'</div>'
      +'<div class="dcm-opts">'+q.opts.map(function(o,i){
        var cls='dcm-opt';
        if(i===q.correct)cls+=' dcm-opt-correct';
        else if(i===chosen&&chosen!==q.correct)cls+=' dcm-opt-wrong';
        else cls+=' dcm-opt-neutral';
        return '<div class="'+cls+'">'+o+'</div>';
      }).join('')+'</div>'
      +'<div class="dcm-result '+(state.won?'dcm-result-win':'dcm-result-lose')+'">'+(state.won?'✅ Correct!':'❌ Not quite.')+'</div>'
      +'<div class="dcm-explain">'+q.explain+'</div>'
      +'<div class="dcm-meta"><span class="dcm-cat">'+q.cat+'</span>'
      +'<span class="dcm-diff" style="color:'+(diffColors[q.diff]||'#94a3b8')+'">'+q.diff+'</span></div>'
      +'<div class="dcm-done-msg">Come back tomorrow for a new challenge!</div>';
    return;
  }
  if(signupEl)signupEl.style.display='none';
  body.innerHTML='<div class="dcm-q">'+q.q+'</div>'
    +'<div class="dcm-opts">'+q.opts.map(function(o,i){
      return '<div class="dcm-opt" onclick="submitDCModalAnswer('+i+')">'+o+'</div>';
    }).join('')+'</div>'
    +'<div class="dcm-meta"><span class="dcm-cat">'+q.cat+'</span>'
    +'<span class="dcm-diff" style="color:'+(diffColors[q.diff]||'#94a3b8')+'">'+q.diff+'</span></div>';
}
function submitDCModalAnswer(chosen){
  var idx=getDailyIdx();
  var q=DC_BANK[idx];
  var won=(chosen===q.correct);
  var today=new Date().toDateString();
  saveDCState({date:today,chosen:chosen,won:won});
  var sk=updateStreak(won);
  var streakEl=document.getElementById('dc-modal-streak');
  if(streakEl)streakEl.textContent=(sk.count>0?'🔥 '+sk.count+' day streak':'Keep going!');
  renderDCModal();
}

// ─── PROFILE PAGE ────────────────────────────────────────
var _PROFILE_KEY='isd_profile';
function loadProfile(){try{var s=localStorage.getItem(_PROFILE_KEY);return s?JSON.parse(s):{};}catch(e){return {};}}
function saveProfile(){
  var p={
    name:(document.getElementById('pf-name')&&document.getElementById('pf-name').value)||'',
    email:(document.getElementById('pf-email')&&document.getElementById('pf-email').value)||'',
    currentRole:(document.getElementById('pf-current-role')&&document.getElementById('pf-current-role').value)||'',
    targetRole:(document.getElementById('pf-target-role')&&document.getElementById('pf-target-role').value)||'',
    exp:(document.getElementById('pf-exp')&&document.getElementById('pf-exp').value)||'',
    location:(document.getElementById('pf-location')&&document.getElementById('pf-location').value)||'',
    bio:(document.getElementById('pf-bio')&&document.getElementById('pf-bio').value)||''
  };
  try{localStorage.setItem(_PROFILE_KEY,JSON.stringify(p));}catch(e){}
  updateProfileDisplay(p);
  showToast('Profile saved! ✅');
}
function updateProfileDisplay(p){
  if(!p)p=loadProfile();
  var nameEl=document.getElementById('ph-name-display');
  var roleEl=document.getElementById('ph-role-display');
  if(nameEl)nameEl.textContent=p.name||'Guest User';
  if(roleEl)roleEl.textContent=p.currentRole||(p.targetRole?'Targeting: '+p.targetRole:'Not signed in');
}
function initProfile(){
  var p=loadProfile();
  if(p.name){var el=document.getElementById('pf-name');if(el)el.value=p.name;}
  if(p.email){var el=document.getElementById('pf-email');if(el)el.value=p.email;}
  if(p.currentRole){var el=document.getElementById('pf-current-role');if(el)el.value=p.currentRole;}
  if(p.targetRole){var el=document.getElementById('pf-target-role');if(el)el.value=p.targetRole;}
  if(p.exp){var el=document.getElementById('pf-exp');if(el)el.value=p.exp;}
  if(p.location){var el=document.getElementById('pf-location');if(el)el.value=p.location;}
  if(p.bio){var el=document.getElementById('pf-bio');if(el)el.value=p.bio;}
  updateProfileDisplay(p);
  // Load streak
  var sk=loadStreak();
  var streakEl=document.getElementById('ps-streak');if(streakEl)streakEl.textContent=sk.count;
  // Load cert progress
  var cp=getCertProgress();
  var done=Object.values(cp).filter(function(v){return v==='done';}).length;
  var inprog=Object.values(cp).filter(function(v){return v==='inprog';}).length;
  var pdone=document.getElementById('ps-certs-done');if(pdone)pdone.textContent=done;
  var pprog=document.getElementById('ps-certs-prog');if(pprog)pprog.textContent=inprog;
  // Cert summary
  var csEl=document.getElementById('profile-cert-summary');
  if(csEl&&(done>0||inprog>0)){
    csEl.innerHTML='<div class="pcs-row"><span class="pcs-item pcs-done">✅ '+done+' earned</span><span class="pcs-item pcs-prog">⏳ '+inprog+' in progress</span></div>'
      +'<p style="margin:8px 0 0;font-size:.8rem;color:var(--mt);">Right-click any cert badge on the Certifications page to update status.</p>';
  }
}

// ─── SALARY CALC (commas, accurate market data) ──────────
var CALC_BASE_SAL = ISD_DATA.calcBaseSal;
function fmtSal(n){
  return '$'+Math.round(n).toLocaleString('en-US');
}
// Base range for a role: the salary-table row it is mapped to (data/salaries.js calcRoleRows), so the
// calculator and the salary table can't drift apart; roles with no table row fall back to calcBaseSal.
function _calcBase(roleKey){
  var title=(ISD_DATA.calcRoleRows||{})[roleKey];
  var row=title&&SAL_DATA.filter(function(r){return r.title===title;})[0];
  if(row)return {min:row.min,mid:row.mid,max:row.max};
  var b=CALC_BASE_SAL[roleKey]||{min:80000,max:120000};
  return {min:b.min,mid:Math.round((b.min+b.max)/2),max:b.max};
}
function calcSalary(){
  var roleKey=document.getElementById('sc-role')&&document.getElementById('sc-role').value;
  var expKey=(document.getElementById('sc-exp')&&document.getElementById('sc-exp').value)||'mid';
  var locKey=(document.getElementById('sc-loc')&&document.getElementById('sc-loc').value)||'remote';
  var res=document.getElementById('sc-result');
  if(!res||!roleKey||typeof JT==='undefined')return;
  var jt=JT[roleKey];if(!jt)return;
  var base=_calcBase(roleKey);
  var expM=EXP_MULT[expKey]||1.0;
  var locM=LOC_MULT[locKey]||1.0;
  var bonuses=[];
  document.querySelectorAll('#sc-cert-bonuses input:checked,#sc-cert-added input:checked').forEach(function(cb){
    bonuses.push(parseFloat(cb.dataset.bonus||'0'));
  });
  var stack=_stackCertBonus(bonuses);
  var certBonus=stack.total;
  var totalM=expM*locM*(1+certBonus);
  var adjMin=Math.round(base.min*totalM/1000)*1000;
  var adjMax=Math.round(base.max*totalM/1000)*1000;
  var adjMid=Math.round(base.mid*totalM/1000)*1000;
  var certNote=certBonus>0?'Cert bonus: +'+Math.round(certBonus*100)+'%'+(stack.count>1?' combined (each extra cert counts for less'+(stack.capped?', capped at +'+Math.round(CERT_STACK_CAP*100)+'%':'')+')':'')+'. ':'';
  res.innerHTML='<div class="sc-result-role">'+jt.icon+' '+jt.title+'</div>'
    +'<div class="sc-range-wrap">'
    +'<div class="sc-range-labels"><span>'+fmtSal(adjMin)+'</span><span class="sc-mid-label">~'+fmtSal(adjMid)+' median</span><span>'+fmtSal(adjMax)+'</span></div>'
    +'<div class="sc-range-bar"><div class="sc-range-fill"></div></div></div>'
    +'<div class="sc-tip">'+jt.domain+' · '+certNote+
    (locKey!=='remote'?'Adjusted for local market. ':'National remote average. ')+'Base salary estimate for the private sector, not an offer or a survey result.</div>';
}

// Rebuild the cert bonus checkboxes with new list
function initSalaryCalc(){
  var roleEl=document.getElementById('sc-role');
  if(!roleEl||roleEl.dataset.init)return;
  roleEl.dataset.init='1';
  if(typeof JT!=='undefined'){
    Object.keys(JT).sort(function(a,b){return JT[a].title.localeCompare(JT[b].title);}).forEach(function(k){
      var o=document.createElement('option');o.value=k;o.textContent=JT[k].title;roleEl.appendChild(o);
    });
  }
  var locEl=document.getElementById('sc-loc');
  if(locEl){
    var locs=[['remote','Remote / National Avg'],['sf','San Francisco Bay Area (+28%)'],['nyc','New York City (+22%)'],['seattle','Seattle (+18%)'],['dc','Washington D.C. (+16%)'],['boston','Boston (+14%)'],['austin','Austin (+9%)'],['chicago','Chicago (+5%)'],['southwest','Southwest (-8%)'],['midwest','Midwest (-10%)'],['southeast','Southeast (-13%)']];
    locs.forEach(function(l){var o=document.createElement('option');o.value=l[0];o.textContent=l[1];locEl.appendChild(o);});
  }
  // Build initial cert list (no role selected yet — default weights)
  _buildCertList('');
  calcSalary();
}
// ─── CERT COMPARISON FIX ─────────────────────────────────
function renderCertComparison(){
  var sa=document.getElementById('ccm-a'),sb=document.getElementById('ccm-b');
  var t=document.getElementById('ccm-table');
  if(!sa||!sb||!t||typeof CERTS==='undefined')return;
  var ca=CERTS[sa.value],cb=CERTS[sb.value];
  if(!ca||!cb){t.innerHTML='<div class="ccm-msg">Select two certifications above.</div>';return;}
  function parsePrice(s){var m=(s||'').match(/\$([\d,]+)/);return m?'$'+m[1]:'N/A';}
  function parseExpiry(s){if(!s)return'N/A';if(s.toLowerCase().indexOf('3 yr')>-1||s.toLowerCase().indexOf('3-yr')>-1)return'3 years';if(s.toLowerCase().indexOf('2 yr')>-1)return'2 years';if(s.toLowerCase().indexOf('5 yr')>-1)return'5 years';if(s.toLowerCase().indexOf('no exp')>-1||s.toLowerCase().indexOf('does not exp')>-1)return'Does not expire';return'See issuer';}
  function getDomains(c){return (c.domains||[]).join(', ')||'—';}
  function getTags(c){return (c.tags||[]).slice(0,4).join(', ')||'—';}
  var rows=[
    {label:'Tier / Level',a:ca.tier||'—',b:cb.tier||'—'},
    {label:'Issuing Body',a:(ca.issuer||'—').split('·')[0].trim(),b:(cb.issuer||'—').split('·')[0].trim()},
    {label:'Exam Cost',a:parsePrice(ca.issuer),b:parsePrice(cb.issuer)},
    {label:'Security Domains',a:getDomains(ca),b:getDomains(cb)},
    {label:'Key Tags / Focus',a:getTags(ca),b:getTags(cb)},
    {label:'Validity',a:parseExpiry(ca.issuer+' '+(ca.desc||'')),b:parseExpiry(cb.issuer+' '+(cb.desc||''))},
    {label:'Best For',a:(ca.desc||'—').substring(0,90)+'…',b:(cb.desc||'—').substring(0,90)+'…'},
  ];
  var html='<div class="ccm-row ccm-row-hd"><div class="ccm-row-label"></div>'
    +'<div class="ccm-col ccm-col-hd">'+ca.name+'</div><div class="ccm-col ccm-col-hd">'+cb.name+'</div></div>';
  rows.forEach(function(r){
    var diff=r.a!==r.b&&r.a!=='—'&&r.b!=='—'&&r.a!=='N/A'&&r.b!=='N/A';
    html+='<div class="ccm-row'+(diff?' ccm-diff':'')+'"><div class="ccm-row-label">'+r.label+'</div>'
      +'<div class="ccm-col">'+r.a+'</div><div class="ccm-col">'+r.b+'</div></div>';
  });
  // Learning resources
  var aLinks=(ca.links||[]).slice(0,2).map(function(l){return '<a href="'+l.l+'" target="_blank" class="ccm-link">'+l.tx.replace(/^[^ ]+ /,'')+'</a>';}).join(' ');
  var bLinks=(cb.links||[]).slice(0,2).map(function(l){return '<a href="'+l.l+'" target="_blank" class="ccm-link">'+l.tx.replace(/^[^ ]+ /,'')+'</a>';}).join(' ');
  html+='<div class="ccm-row"><div class="ccm-row-label">Study Resources</div><div class="ccm-col">'+aLinks+'</div><div class="ccm-col">'+bLinks+'</div></div>';
  t.innerHTML=html;
}

// ─── CALENDAR: FILTER PAST EVENTS + 2026 EVENTS ──────────
// Event data. `date` is the start date (YYYY-MM-DD).
//   ongoing:true -> always shown, no date.   tba:true -> annual event, next date not yet confirmed.
// 2027 dates for RSAC, Gartner SRM, Black Hat, DEF CON and Billington come from Cybersecurity Dive's
// 2027 conference list (checked 2026-12-19). Re-verify on each organizer's site before relying on them.
var EVENTS = ISD_DATA.events;
// "Apr 5–8" within a month, "Jul 31 – Aug 5" across months, "Mar 3" for one-day events.
function _calDateLabel(e){
  var opt={month:'short',day:'numeric'};
  var s=new Date(e.date+'T12:00:00');
  var out=s.toLocaleDateString('en-US',opt);
  if(!e.end||e.end===e.date)return out;
  var f=new Date(e.end+'T12:00:00');
  if(s.getMonth()===f.getMonth()&&s.getFullYear()===f.getFullYear())return out+'–'+f.getDate();
  return out+' – '+f.toLocaleDateString('en-US',opt);
}
// Ongoing and TBA events always show; dated events show until they pass, up to 18 months out.
function renderCalendar(typeFilter,freeOnly){
  var list=document.getElementById('cal-list');
  if(!list)return;
  // Compare plain YYYY-MM-DD strings in the viewer's local time, so a multi-day event stays listed through its
  // last day (`end`, or `date` for one-day events) instead of vanishing once it starts.
  var pad=function(n){return String(n).padStart(2,'0');};
  var ymd=function(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
  var now=new Date();
  var today=ymd(now);
  var horizon=ymd(new Date(now.getTime()+548*24*3600*1000));
  var filtered=EVENTS.filter(function(e){
    var matchType=(typeFilter==='all'||e.type===typeFilter);
    var matchFree=!freeOnly||(e.cost==='free');
    if(!matchType||!matchFree)return false;
    if(e.ongoing||e.tba)return true;
    return (e.end||e.date)>=today&&e.date<=horizon;
  }).sort(function(a,b){return (a.date||'').localeCompare(b.date||'');});
  if(!filtered.length){list.innerHTML='<div class="cal-empty">No upcoming events match your filters.</div>';return;}
  var groups={};
  filtered.forEach(function(e){
    var key,label;
    if(e.ongoing){key='0-ongoing';label='Always on';}
    else if(e.tba){key='9-tba';label='Annual events — next dates to be announced';}
    else{
      var d=new Date(e.date+'T12:00:00');
      key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      label=d.toLocaleDateString('en-US',{month:'long',year:'numeric'});
    }
    if(!groups[key])groups[key]={label:label,events:[]};
    groups[key].events.push(e);
  });
  var typeColors={conference:'#4d9eff',ctf:'#f05d78',webinar:'#10e87e',training:'#f5c842'};
  var html='';
  Object.keys(groups).sort().forEach(function(k){
    var g=groups[k];
    html+='<div class="cal-month-group"><div class="cal-month-label">'+g.label+'</div>';
    g.events.forEach(function(e){
      var day=e.ongoing?'Ongoing':e.tba?'TBA':_calDateLabel(e);
      var live=!e.ongoing&&!e.tba&&e.date<=today;
      html+='<div class="cal-event">'
        +'<div class="ce-date">'+day+'</div>'
        +'<div class="ce-body">'
        +'<div class="ce-title-row"><span class="ce-title">'+e.name+'</span>'
        +'<span class="ce-type-badge" style="background:'+typeColors[e.type]+'22;color:'+typeColors[e.type]+'">'+e.type+'</span>'
        +(live?'<span class="ce-live-tag">HAPPENING NOW</span>':'')
        +(e.cost==='free'?'<span class="ce-free-tag">FREE</span>':'')
        +(e.virtual?'<span class="ce-virtual-tag">VIRTUAL</span>':'')
        +'</div>'
        +'<div class="ce-desc">'+e.desc+'</div>'
        +(e.diff?'<div class="ce-diff">Difficulty: <strong>'+e.diff+'</strong></div>':'')
        +'</div>'
        +'<a class="ce-link" href="'+e.url+'" target="_blank" rel="noopener">Visit &rarr;</a>'
        +'</div>';
    });
    html+='</div>';
  });
  list.innerHTML=html;
}

// ─── TOOL URLS (add url field to existing TOOLS) ─────────
(function(){

})();

// v48: renderTools with badge support
function renderTools(q,cat,badge){
  var grid=document.getElementById('tools-grid');
  if(!grid)return;
  q=(q||'').toLowerCase();cat=cat||'All';badge=badge||'';
  var filtered=TOOLS.filter(function(t){
    var matchCat=(cat==='All'||t.cat===cat);
    var matchQ=!q||(t.name.toLowerCase().indexOf(q)>-1)||(t.desc.toLowerCase().indexOf(q)>-1)||(t.vendor.toLowerCase().indexOf(q)>-1)||((t.tags||[]).some(function(tg){return tg.toLowerCase().indexOf(q)>-1;}));
    var matchBadge=!badge||t.badge===badge;
    return matchCat&&matchQ&&matchBadge;
  });
  var tierColors={paid:'#f05d78',freemium:'#f5c842',free:'#10e87e','open-source':'#4d9eff'};
  var badgeMeta={'industry-standard':{label:'Industry Standard',icon:'🏆',color:'#f5c842'},'top-pick':{label:'Top Pick',icon:'⭐',color:'#4d9eff'},'trending':{label:'Trending',icon:'🔥',color:'#fb923c'}};
  grid.innerHTML=filtered.length?filtered.map(function(t){
    var clickHandler=t.url?'onclick="window.open(\''+t.url+'\',\'_blank\',\'noopener\')"':'';
    var linkInd=t.url?'<span class="tc-ext-link">↗</span>':'';
    var bm=t.badge&&badgeMeta[t.badge];
    var badgeHtml=bm?'<span class="tc-badge" style="background:'+bm.color+'18;color:'+bm.color+'">'+bm.icon+' '+bm.label+'</span>':'';
    return '<div class="tool-card tool-card-link" '+clickHandler+' '+(t.url?'title="Visit '+t.name+' website"':'')+' style="'+(t.url?'cursor:pointer;':'')+'">'
      +'<div class="tc-head"><span class="tc-name">'+t.name+linkInd+'</span><span class="tc-tier-badge" style="background:'+tierColors[t.tier]+'22;color:'+tierColors[t.tier]+'">'+t.tier+'</span></div>'
      +'<div class="tc-vendor">'+t.vendor+' &middot; <span class="tc-cat-tag">'+t.cat+'</span></div>'
      +'<div class="tc-desc">'+t.desc+'</div>'
      +(badgeHtml?'<div>'+badgeHtml+'</div>':'')
      +'<div class="tc-tags">'+(t.tags||[]).slice(0,4).map(function(tg){return '<span class="tc-tag">'+tg+'</span>';}).join('')+'</div>'
      +'</div>';
  }).join(''):'<div class="tools-no-results">No tools match your search.</div>';
  var cnt=document.getElementById('tools-count');
  if(cnt)cnt.textContent=filtered.length+' tool'+(filtered.length!==1?'s':'');
}

// ─── RESUME TEMPLATE FIX (generate text template) ────────
function openResumeTemplate(id){
  var t=RESUME_TEMPLATES.find(function(x){return x.id===id;});
  if(!t)return;
  var panel=document.getElementById('resume-detail');
  if(!panel)return;
  var templateText=generateResumeText(t);
  panel.innerHTML='<button class="rd-close" onclick="var d=document.getElementById(\'resume-detail\');var g=document.getElementById(\'resume-grid\');if(d)d.style.display=\'none\';if(g)g.style.display=\'\';">&larr; Back to Templates</button>'
    +'<div class="rd-header" style="border-color:'+t.color+'">'
    +'<span class="rd-icon">'+t.icon+'</span>'
    +'<div><div class="rd-role" style="color:'+t.color+'">'+t.role+'</div><div class="rd-level">'+t.level+'</div></div>'
    +'</div>'
    +'<h3 class="rd-tips-hd">Resume Tips for '+t.role+'</h3>'
    +'<ul class="rd-tips-list">'+t.tips.map(function(tip){return '<li>'+tip+'</li>';}).join('')+'</ul>'
    +'<h3 class="rd-tips-hd" style="margin-top:32px;">Resume Template</h3>'
    +'<p style="font-size:.82rem;color:var(--mt);margin-bottom:12px;">Copy the template below, paste into Google Docs or Word, then customize with your details.</p>'
    +'<div class="rd-template-box">'
    +'<button class="rd-copy-btn" onclick="copyResumeTemplate(\''+id+'\')">📋 Copy Template</button>'
    +'<pre id="rt-text-'+id+'" class="rd-template-text">'+templateText+'</pre>'
    +'</div>'
    +'<a href="https://docs.google.com/document/create" target="_blank" class="rd-template-btn" style="margin-top:16px;display:inline-block;">Open Blank Google Doc ↗</a>';
  panel.style.display='block';
  document.getElementById('resume-grid').style.display='none';
}
function copyResumeTemplate(id){
  var el=document.getElementById('rt-text-'+id);
  if(!el)return;
  try{navigator.clipboard.writeText(el.textContent).then(function(){showToast('Template copied! Paste into Google Docs or Word.');});}
  catch(e){el.select&&el.select();showToast('Select all text in the box and copy manually.');}
}
function generateResumeText(t){
  var templates={
    soc:'[YOUR NAME]\n[City, State | Phone | Email | LinkedIn | GitHub]\n\nSUMMARY\nDetail-oriented Security Operations professional with hands-on experience in threat detection, SIEM analysis, and incident triage. Proficient in Splunk, Microsoft Sentinel, and threat intelligence platforms.\n\nTECHNICAL SKILLS\n• SIEM Platforms: Splunk, Microsoft Sentinel, IBM QRadar\n• Tools: Wireshark, VirusTotal, MISP, CrowdStrike Falcon\n• Languages: Python (basic scripting), KQL, SPL\n• Frameworks: MITRE ATT&CK, NIST CSF\n\nEXPERIENCE\n[Job Title] | [Company Name] | [City, ST] | [Month Year – Present]\n• Triaged [X]+ security alerts daily using [SIEM Platform]\n• Investigated [X] phishing incidents, reducing MTTD by [X]%\n• [Quantified achievement with tool/metric]\n\nCERTIFICATIONS\n• CompTIA Security+\n• [CompTIA CySA+ | Splunk Core Certified | BTL1]\n\nEDUCATION\n[Degree, if applicable] — [Institution] — [Year]',
    pentest:'[YOUR NAME]\n[City, State | Phone | Email | LinkedIn | HackTheBox Profile]\n\nSUMMARY\nResults-driven penetration tester with expertise in network, web application, and Active Directory security assessments. OSCP certified. Strong report writing and clear risk communication skills.\n\nTECHNICAL SKILLS\n• Pentest Tools: Metasploit, Burp Suite, Nmap, BloodHound, Impacket, Cobalt Strike\n• Web: OWASP Top 10, SQLi, XSS, SSRF, XXE, IDOR\n• AD Attacks: Kerberoasting, Pass-the-Hash, DCSync, LDAP enumeration\n• Languages: Python, Bash, PowerShell\n\nEXPERIENCE\n[Penetration Tester | Company] | [Month Year – Present]\n• Conducted [X] external/internal pentests per quarter for clients across [industries]\n• Discovered and responsibly disclosed [X] critical vulnerabilities\n• Wrote executive and technical reports for C-suite and engineering audiences\n\nBUG BOUNTY & CTF\n• HackTheBox: [Rank / Points] | TryHackMe: Top [X]%\n• Responsible disclosures: [CVE-XXXX-XXXXX if applicable]\n\nCERTIFICATIONS\n• OSCP (Offensive Security Certified Professional)\n• [PNPT | eJPT | CEH | GPEN]',
    'cloud-sec':'[YOUR NAME]\n[City, State | Phone | Email | LinkedIn | AWS/Azure Badge URL]\n\nSUMMARY\nCloud Security Engineer with [X] years securing AWS/Azure/GCP environments at scale. Expertise in CSPM, IaC security, container security, and cloud-native incident response.\n\nTECHNICAL SKILLS\n• Platforms: AWS, Microsoft Azure, Google Cloud Platform\n• CSPM/CNAPP: Wiz, Cortex Cloud, AWS Security Hub, Prowler\n• IaC: Terraform, CloudFormation, Pulumi\n• Containers: Docker, Kubernetes, EKS, AKS\n• Languages: Python, Go, Bash\n\nEXPERIENCE\n[Cloud Security Engineer | Company] | [Month Year – Present]\n• Secured [X]+ cloud accounts across AWS/Azure using CSPM tooling\n• Reduced critical cloud security findings by [X]% through automated remediation\n• Built IaC security scanning pipeline using Trivy + OPA/Rego in CI/CD\n\nCERTIFICATIONS\n• AWS Security Specialty (SCS-C03)\n• [AZ-500 | CCSP | GCSA | GCP Professional Security Engineer]',
    'security-eng':'[YOUR NAME] | Security Engineer\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nSecurity Engineer with [X] years of experience designing and implementing security controls across cloud and on-premise infrastructure. Expertise in threat modeling, vulnerability management, and security automation. Proven ability to partner with engineering teams to embed security throughout the SDLC.\n\nTECHNICAL SKILLS\n• Languages & Tools: Python, Bash, Terraform, AWS CDK, GitHub Actions\n• Platforms: AWS (GuardDuty, Security Hub, WAF), Azure Defender, GCP SCC\n• Security Tools: Burp Suite, Nessus, Qualys, Snyk, Semgrep, OWASP ZAP\n• Frameworks: NIST CSF, CIS Benchmarks, OWASP Top 10, SOC 2 Type II\n• Certifications: [AWS Security Specialty / CISSP / Security+ / etc.]\n\nEXPERIENCE\nSecurity Engineer | [Company Name] | [City, ST] | [Month Year – Present]\n• Designed and deployed cloud security architecture on AWS, reducing critical findings in Security Hub by 62%\n• Built automated vulnerability scanning pipeline with Snyk + GitHub Actions; reduced mean time to remediate (MTTR) by 40%\n• Led threat modeling sessions for 6 product teams, identifying and remediating 18 high-severity design flaws pre-production\n• Created and maintained security runbooks and IR playbooks adopted across 4 engineering squads\n• Partnered with DevOps to implement secrets management via HashiCorp Vault; eliminated hardcoded credentials across 12 repos\n\nJunior Security Engineer / Security Analyst | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Performed vulnerability assessments and penetration tests on internal applications and cloud environments\n• Monitored SIEM alerts and triaged incidents; reduced false positive rate by 35% through rule tuning\n• Assisted with SOC 2 Type II audit preparation; documented 40+ security controls\n• Wrote Python scripts to automate security reporting, saving 6 hours/week of manual effort\n\nCERTIFICATIONS\n• [AWS Certified Security – Specialty] | [Year]\n• [CompTIA Security+ or CISSP] | [Year]\n• [Optional: CEH, CCSP, or Google Professional Cloud Security Engineer]\n\nEDUCATION\nBachelor of Science in Computer Science / Cybersecurity | [University] | [Year]',
    grc:'[YOUR NAME] | GRC Analyst\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nGovernance, Risk, and Compliance (GRC) Analyst with [X] years of experience managing enterprise risk programs, conducting compliance assessments, and driving audit readiness. Skilled in translating regulatory requirements into actionable controls across NIST, ISO 27001, SOC 2, HIPAA, and PCI-DSS frameworks.\n\nTECHNICAL SKILLS\n• Frameworks: NIST CSF, NIST 800-53, ISO 27001, SOC 2 Type II, PCI-DSS, HIPAA, GDPR\n• GRC Tools: ServiceNow GRC, Archer, OneTrust, Vanta, Drata, Tugboat Logic\n• Productivity: Excel/Google Sheets (pivot tables, VLOOKUPs), Confluence, Jira, SharePoint\n• Risk Tools: Qualitative risk matrices, FAIR model, risk registers\n• Certifications: [CISA / CRISC / CISSP / CompTIA Security+]\n\nEXPERIENCE\nGRC Analyst | [Company Name] | [City, ST] | [Month Year – Present]\n• Managed enterprise risk register with 120+ identified risks; facilitated quarterly risk committee reviews with CISO and executive stakeholders\n• Led SOC 2 Type II readiness assessment; coordinated with 8 internal teams to close 34 control gaps; company achieved certification in 9 months\n• Performed third-party vendor risk assessments for 45+ vendors, including critical SaaS providers and cloud infrastructure partners\n• Developed and maintained information security policies, standards, and procedures aligned with NIST CSF and ISO 27001\n• Tracked and reported on audit findings and remediation status; reduced overdue findings by 55% in 12 months\n\nCompliance Analyst | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Assisted with PCI-DSS and HIPAA compliance assessments; documented evidence for 80+ controls\n• Conducted employee security awareness training; improved phishing simulation click-through rates from 28% to 9%\n• Maintained exception and risk acceptance logs; coordinated annual policy review cycle\n• Supported internal audit team with ITGC testing and walkthroughs\n\nCERTIFICATIONS\n• [CISA – Certified Information Systems Auditor] | [Year]\n• [CRISC – Certified in Risk and Information Systems Control] | [Year]\n• [CompTIA Security+] | [Year]\n\nEDUCATION\nBachelor of Science in Information Systems / Cybersecurity / Business | [University] | [Year]',
    iam:'[YOUR NAME] | IAM Engineer\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nIdentity and Access Management (IAM) Engineer with [X] years of experience designing and operating enterprise identity platforms. Deep expertise in SSO, MFA, PAM, and Zero Trust architecture. Proven track record reducing unauthorized access incidents and streamlining access lifecycle management at scale.\n\nTECHNICAL SKILLS\n• IAM Platforms: Okta (Workforce + Customer Identity), Azure AD / Entra ID, Ping Identity, CyberArk\n• Protocols: SAML 2.0, OAuth 2.0, OpenID Connect, LDAP, SCIM, Kerberos\n• PAM Tools: CyberArk, BeyondTrust, HashiCorp Vault\n• Directory Services: Active Directory, Azure AD, LDAP\n• Scripting: PowerShell, Python, Bash; experience with Okta API and Microsoft Graph API\n• Certifications: [Okta Certified Administrator / CISSP / CompTIA Security+]\n\nEXPERIENCE\nIAM Engineer | [Company Name] | [City, ST] | [Month Year – Present]\n• Architected and deployed Okta SSO for 3,200+ employees, integrating 60+ SaaS applications; reduced password reset tickets by 70%\n• Implemented Okta Adaptive MFA and device trust policies; phishing-related account takeovers reduced to zero in 18 months\n• Designed Zero Trust network access (ZTNA) framework with conditional access policies based on user risk score, device posture, and geo-location\n• Led CyberArk PAM deployment for 500+ privileged accounts; enforced just-in-time (JIT) access for all domain admin accounts\n• Built automated user provisioning and deprovisioning workflows via SCIM + HRIS integration; cut access provisioning time from 3 days to 2 hours\n\nIAM / Systems Administrator | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Managed Active Directory environment with 1,800+ user accounts; enforced least-privilege and role-based access control (RBAC)\n• Administered Azure AD Connect hybrid identity environment; resolved synchronization issues for 200+ accounts\n• Conducted quarterly access certification reviews; identified and remediated 150+ orphaned accounts\n• Wrote PowerShell scripts to automate account lifecycle events (create, modify, disable, delete)\n\nCERTIFICATIONS\n• [Okta Certified Professional / Administrator] | [Year]\n• [Microsoft Certified: Identity and Access Administrator] | [Year]\n• [CompTIA Security+] | [Year]\n\nEDUCATION\nBachelor of Science in Information Technology / Computer Science | [University] | [Year]',
    sa:'[YOUR NAME] | Security Architect\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nSenior Security Architect with [X] years of experience designing enterprise-grade security architectures across cloud, hybrid, and on-premises environments. Strategic advisor to executive leadership on cyber risk, emerging threats, and security investment. Expert in Zero Trust, SASE, and DevSecOps transformation initiatives.\n\nTECHNICAL SKILLS\n• Architecture Frameworks: SABSA, TOGAF, NIST CSF, Zero Trust (NIST SP 800-207), SASE\n• Cloud Platforms: AWS, Azure, GCP — security architecture, landing zones, guardrails\n• Security Domains: IAM, network security, data protection, application security, threat modeling\n• Tools: Lucidchart, Visio, AWS Well-Architected Tool, Microsoft Secure Score\n• Threat Modeling: STRIDE, PASTA, Attack Trees, MITRE ATT&CK\n• Certifications: [CISSP / SABSA SCF / AWS Solutions Architect / CCSP]\n\nEXPERIENCE\nSenior Security Architect | [Company Name] | [City, ST] | [Month Year – Present]\n• Defined and owned the enterprise security architecture strategy for a 6,000-employee organization across 4 cloud environments and 3 data centers\n• Led Zero Trust transformation program; designed identity-centric access model eliminating implicit trust across all network segments; reduced lateral movement risk by 80%\n• Conducted security architecture reviews for 25+ major projects annually; integrated STRIDE threat modeling into the SDLC, identifying critical design flaws pre-production\n• Advised CISO and board on security investment priorities; authored annual cybersecurity roadmap with $4.2M capital plan\n• Designed SASE architecture consolidating 6 legacy network security tools into unified cloud-delivered platform; reduced annual spend by $1.1M\n\nSecurity Engineer / Senior Security Engineer | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Designed and implemented cloud security reference architectures for AWS and Azure environments\n• Led migration from perimeter-based security to micro-segmentation using AWS Security Groups and NSGs\n• Developed secure-by-default IaC templates (Terraform modules) adopted by 12 engineering teams\n• Performed architecture risk assessments for M&A targets; identified critical findings in 3 of 5 acquisitions\n\nCERTIFICATIONS\n• [CISSP – Certified Information Systems Security Professional] | [Year]\n• [CCSP – Certified Cloud Security Professional] | [Year]\n• [AWS Certified Solutions Architect – Professional] | [Year]\n\nEDUCATION\nMaster of Science in Cybersecurity / Computer Science | [University] | [Year]\nBachelor of Science in Computer Science / Engineering | [University] | [Year]',
    ciso:'[YOUR NAME] | Chief Information Security Officer (CISO)\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nEXECUTIVE SUMMARY\nResults-driven CISO with [X] years of experience building and leading enterprise cybersecurity programs at Fortune 500 and high-growth technology companies. Trusted C-suite advisor who translates complex cyber risk into business impact and drives security culture across organizations. Proven track record scaling security programs, achieving regulatory compliance, and managing high-severity incident response.\n\nCORE COMPETENCIES\n• Cybersecurity Strategy & Roadmap Development       • Board & Executive Risk Reporting\n• Enterprise Risk Management (ERM)                   • Security Program Maturity (CMMI, NIST CSF)\n• Cloud Security Governance (AWS, Azure, GCP)        • M&A Security Due Diligence\n• Regulatory Compliance (SOC 2, HIPAA, PCI-DSS, ISO 27001, GDPR)\n• Incident Response & Crisis Management              • Security Culture & Awareness Programs\n• Budget Management ($5M–$25M+ security budgets)     • Vendor & Contract Negotiation\n\nEXPERIENCE\nChief Information Security Officer | [Company Name] | [City, ST] | [Month Year – Present]\n• Built cybersecurity program from ground up at [X,000]-employee organization; grew team from 3 to 22 professionals in 3 years\n• Achieved SOC 2 Type II and ISO 27001 certifications; enabled $40M+ in enterprise contracts requiring compliance evidence\n• Presented quarterly cyber risk report to board of directors and audit committee; developed risk tolerance framework adopted by executive leadership\n• Led response to [type] ransomware incident; contained breach within 6 hours, restored operations within 48 hours, zero data exfiltration confirmed\n• Negotiated and managed $12M annual security budget; achieved 22% cost reduction through vendor consolidation without reducing coverage\n\nVP of Information Security / Director of Security | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Scaled security engineering team from 4 to 14; established security champions program with 40+ embedded advocates across engineering\n• Led M&A security due diligence for 3 acquisitions totaling $800M; identified critical security liabilities in 2 targets, influencing deal terms\n• Achieved PCI-DSS Level 1 and HIPAA compliance; successfully passed 4 consecutive annual audits with zero significant findings\n• Established security operations center (SOC) with 24/7 coverage; reduced mean time to detect (MTTD) from 18 days to 4 hours\n\nCERTIFICATIONS\n• [CISSP – Certified Information Systems Security Professional] | [Year]\n• [CISM – Certified Information Security Manager] | [Year]\n• [Optional: CRISC / CCSP / board-level credential]\n\nEDUCATION\nMaster of Business Administration (MBA) / Master of Science in Cybersecurity | [University] | [Year]\nBachelor of Science in Computer Science / Information Systems | [University] | [Year]',
    appsec:'[YOUR NAME] | Application Security Engineer\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nApplication Security Engineer with [X] years of experience embedding security throughout the software development lifecycle (SDLC). Expert in SAST, DAST, and SCA tooling, threat modeling, and security code review. Track record of scaling AppSec programs across large engineering organizations through automation, developer enablement, and security champions programs.\n\nTECHNICAL SKILLS\n• AppSec Tools: Snyk, Semgrep, Checkmarx, Veracode, Burp Suite Pro, OWASP ZAP, SonarQube\n• Languages: Python, JavaScript/TypeScript, Java, Go (read/review level)\n• CI/CD Integration: GitHub Actions, GitLab CI, Jenkins, CircleCI\n• Standards: OWASP Top 10, OWASP ASVS, CWE/SANS Top 25, NIST SSDF\n• Cloud: AWS (Inspector, WAF, Shield), Azure (Defender for DevOps), GCP SCC\n• Certifications: [GWEB / GWAPT / OSCP / CEH / CompTIA Security+]\n\nEXPERIENCE\nApplication Security Engineer | [Company Name] | [City, ST] | [Month Year – Present]\n• Built and scaled AppSec program for 200+ engineer organization; integrated Snyk and Semgrep into CI/CD pipeline, blocking critical vulnerabilities from reaching production\n• Reduced critical/high SAST findings by 68% in 6 months through automated scanning + developer training\n• Launched security champions program with 35 embedded advocates across 12 product teams; increased security coverage without growing AppSec headcount\n• Performed security code reviews and threat modeling for 20+ product features quarterly using STRIDE methodology\n• Discovered and responsibly disclosed 3 high-severity vulnerabilities in third-party SaaS vendors; coordinated patch timelines\n\nSecurity Engineer (AppSec Focus) | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Performed DAST assessments using Burp Suite on 15+ internal web applications; identified OWASP Top 10 vulnerabilities including SQLi, XSS, and IDOR\n• Developed secure coding guidelines and internal AppSec wiki adopted by 80+ developers\n• Reviewed pull requests for security-sensitive changes (auth, crypto, input validation); blocked 12 high-severity issues from merging\n• Conducted third-party API and dependency risk reviews using SCA tooling; managed remediation backlog\n\nCERTIFICATIONS\n• [GWAPT – GIAC Web Application Penetration Tester] | [Year]\n• [CompTIA Security+] | [Year]\n• [Optional: OSCP / GWEB / CEH]\n\nEDUCATION\nBachelor of Science in Computer Science / Software Engineering | [University] | [Year]',
    dfir:'[YOUR NAME] | DFIR Analyst\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nDigital Forensics and Incident Response (DFIR) Analyst with [X] years of experience leading investigations into ransomware, BEC, insider threat, and nation-state intrusions. Skilled in memory forensics, disk forensics, network analysis, and malware triage. Proven ability to contain incidents rapidly and deliver clear, legally defensible findings.\n\nTECHNICAL SKILLS\n• Forensic Tools: Autopsy, FTK Imager, Magnet AXIOM, Volatility 3, Velociraptor, KAPE\n• EDR Platforms: CrowdStrike Falcon, SentinelOne, Microsoft Defender for Endpoint\n• SIEM / Log Analysis: Splunk, Microsoft Sentinel, Elastic SIEM\n• Network Analysis: Wireshark, NetworkMiner, Zeek, Suricata\n• Malware Analysis: IDA Pro (basic), Ghidra, FLOSS, PE Studio, ANY.RUN\n• Frameworks: MITRE ATT&CK, NIST SP 800-61, PICERL, chain of custody procedures\n• Certifications: [GCFE / GCFA / EnCE / GCIH / CompTIA Security+]\n\nEXPERIENCE\nDFIR Analyst | [Company Name] | [City, ST] | [Month Year – Present]\n• Led end-to-end incident response for 30+ incidents annually, including ransomware, BEC fraud ($2.4M attempt blocked), and credential theft campaigns\n• Reduced mean time to contain (MTTC) from 72 hours to 18 hours through improved runbooks and EDR integration with SOAR automation\n• Performed memory and disk forensics on Windows, Linux, and macOS endpoints using Volatility and Autopsy; recovered evidence from 15+ encrypted devices\n• Authored post-incident reports and executive summaries for CISO and legal counsel; supported 2 law enforcement referrals\n• Built Velociraptor deployment for enterprise-wide remote forensic collection; enabled sub-60-minute artifact collection from any endpoint globally\n\nIncident Response Analyst | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Triaged and investigated 200+ security alerts monthly in Splunk; escalated and managed 18 confirmed incidents\n• Conducted network forensics using Wireshark and Zeek logs to reconstruct attacker lateral movement\n• Performed malware triage using static and dynamic analysis tools; identified C2 infrastructure and IOCs for blocking\n• Maintained chain of custody for digital evidence in support of HR investigations and legal proceedings\n\nCERTIFICATIONS\n• [GCFA – GIAC Certified Forensic Analyst] | [Year]\n• [GCFE – GIAC Certified Forensic Examiner] | [Year]\n• [GCIH – GIAC Certified Incident Handler] | [Year]\n\nEDUCATION\nBachelor of Science in Digital Forensics / Cybersecurity / Computer Science | [University] | [Year]',
    'threat-intel':'[YOUR NAME] | Threat Intelligence Analyst\nEmail: you@email.com | LinkedIn: linkedin.com/in/yourname | Location: City, ST\n\nPROFESSIONAL SUMMARY\nThreat Intelligence Analyst with [X] years of experience producing strategic, operational, and tactical intelligence to support executive decision-making and security operations. Expert in actor profiling, campaign tracking, MITRE ATT&CK mapping, and intelligence collection management. Skilled communicator who translates complex threat data into clear, actionable reports for technical and non-technical audiences.\n\nTECHNICAL SKILLS\n• Intel Platforms: Recorded Future, Mandiant Advantage, ThreatConnect, MISP, OpenCTI, Anomali ThreatStream\n• OSINT Tools: Maltego, Shodan, Censys, VirusTotal, URLScan, PassiveDNS, DomainTools\n• SIEM / Hunting: Splunk, Microsoft Sentinel, Elastic; KQL and SPL query writing\n• Frameworks: MITRE ATT&CK, Diamond Model, Kill Chain, STIX/TAXII\n• Malware Analysis: Basic static analysis (PE Studio, FLOSS, VirusTotal)\n• Languages: Python (scripting for intel automation), YARA rules\n• Certifications: [GREM / GCTI / CompTIA Security+ / eCTHP]\n\nEXPERIENCE\nThreat Intelligence Analyst | [Company Name] | [City, ST] | [Month Year – Present]\n• Produced weekly threat intelligence reports for CISO, SOC, and executive leadership; tracked 12 active threat actor groups targeting the financial services sector\n• Mapped adversary TTPs to MITRE ATT&CK; provided detection engineering team with 40+ TTP-aligned detection rules, increasing SOC true positive rate by 28%\n• Built MISP instance for IOC sharing and internal intel management; integrated feeds from FS-ISAC, DHS AIS, and 5 commercial providers\n• Authored 6 strategic threat assessments informing board-level risk decisions on geopolitical cyber threats\n• Tracked ransomware campaigns targeting the sector; provided pre-attack warnings in 2 cases that enabled proactive defensive action\n\nThreat Intelligence / SOC Analyst | [Previous Company] | [City, ST] | [Month Year – Month Year]\n• Collected, analyzed, and reported on threat intelligence from open-source, commercial, and government feeds\n• Performed OSINT investigations to profile threat actors and identify infrastructure associated with phishing campaigns\n• Supported threat hunting team with ATT&CK-based hypotheses; contributed to detection of 3 dormant implants\n• Created YARA rules and Snort signatures from analyzed malware samples; deployed to defensive tooling\n\nCERTIFICATIONS\n• [GCTI – GIAC Cyber Threat Intelligence] | [Year]\n• [CompTIA Security+] | [Year]\n• [Optional: GREM / eCTHP / Recorded Future Certified Analyst]\n\nEDUCATION\nBachelor of Science in Cybersecurity / Political Science / Computer Science | [University] | [Year]'
  };
  if(templates[t.id])return templates[t.id];
  return '[YOUR NAME]\n[City, State | Phone | Email | LinkedIn]\n\nSUMMARY\n['+t.role+'] with expertise in [key skills]. Focused on [core responsibility].\n\nTECHNICAL SKILLS\n• [Skill category 1]: [Tool 1], [Tool 2], [Tool 3]\n• [Skill category 2]: [Tool 4], [Tool 5]\n• Frameworks: [Framework 1], [Framework 2]\n\nEXPERIENCE\n['+t.role+'] | [Company Name] | [City, ST] | [Dates]\n• [Quantified achievement 1]\n• [Quantified achievement 2]\n• [Quantified achievement 3]\n\nCERTIFICATIONS\n• '+t.tips[t.tips.length-1]+'\n\nEDUCATION\n[Degree] — [Institution] — [Year]';
}

// ─── v12: SUPABASE SYNC PATCHES ──────────────────────────────
// Patch saveProfile to sync to DB when signed in
var _origSaveProfile=saveProfile;
saveProfile=function(){
  _origSaveProfile();
  var p=loadProfile();
  if(typeof syncProfileToDB==='function')syncProfileToDB(p);
};

// Patch updateStreak to sync to DB when signed in
var _origUpdateStreak=updateStreak;
updateStreak=function(won){
  var sk=_origUpdateStreak(won);
  if(typeof syncStreakToDB==='function')syncStreakToDB(sk);
  return sk;
};

// Patch cycleStatus to sync cert progress to DB when signed in
var _origCycleStatus=cycleStatus;
cycleStatus=function(key){
  _origCycleStatus(key);
  var prog=getCertProgress();
  var newStatus=prog[key]||null;
  if(typeof syncCertProgressToDB==='function')syncCertProgressToDB(key,newStatus);
};

// Full saveProfile override: adds username, removes email field, syncs to DB
saveProfile=function(){
  var usernameEl=document.getElementById('pf-username');
  var username=(usernameEl&&usernameEl.value.trim())||'';
  if(!username){showToast('Please enter a username.');if(usernameEl)usernameEl.focus();return;}
  var p={
    name:(document.getElementById('pf-name')&&document.getElementById('pf-name').value)||'',
    username:username,
    currentRole:(document.getElementById('pf-current-role')&&document.getElementById('pf-current-role').value)||'',
    targetRole:(document.getElementById('pf-target-role')&&document.getElementById('pf-target-role').value)||'',
    exp:(document.getElementById('pf-exp')&&document.getElementById('pf-exp').value)||'',
    location:(document.getElementById('pf-location')&&document.getElementById('pf-location').value)||'',
    bio:(document.getElementById('pf-bio')&&document.getElementById('pf-bio').value)||'',
    pitch:(document.getElementById('pf-pitch')&&document.getElementById('pf-pitch').value)||''
  };
  var existing={};try{existing=JSON.parse(localStorage.getItem(_PROFILE_KEY)||'{}');}catch(e){}
  // Keep everything the form doesn't edit (myCerts, careerLadder, saved-salary metadata, ...)
  p=Object.assign({},existing,p);
  p.savedSalary=existing.savedSalary||'';
  try{localStorage.setItem(_PROFILE_KEY,JSON.stringify(p));}catch(e){}
  updateProfileDisplay(p);
  showToast('Profile saved! \u2705');
  if(typeof syncProfileToDB==='function')syncProfileToDB(p);
};

// Full initProfile override: loads username, saved salary, updates email static display
initProfile=function(){
  var p=loadProfile();
  if(p.username){var el=document.getElementById('pf-username');if(el)el.value=p.username;}
  if(p.name){var el=document.getElementById('pf-name');if(el)el.value=p.name;}
  if(p.currentRole){var el=document.getElementById('pf-current-role');if(el)el.value=p.currentRole;}
  if(p.targetRole){var el=document.getElementById('pf-target-role');if(el)el.value=p.targetRole;}
  if(p.exp){var el=document.getElementById('pf-exp');if(el)el.value=p.exp;}
  if(p.location){var el=document.getElementById('pf-location');if(el)el.value=p.location;}
  if(p.bio){var el=document.getElementById('pf-bio');if(el)el.value=p.bio;}
  if(p.pitch){var el=document.getElementById('pf-pitch');if(el)el.value=p.pitch;}
  updateProfileDisplay(p);
  // Streak + challenges done
  var sk=loadStreak();
  var streakEl=document.getElementById('ps-streak');if(streakEl)streakEl.textContent=sk.count;
  var challEl=document.getElementById('ps-challenges');if(challEl)challEl.textContent=sk.total||0;
  // Cert progress
  var cp=getCertProgress();
  var done=Object.values(cp).filter(function(v){return v==='done';}).length;
  var inprog=Object.values(cp).filter(function(v){return v==='inprog';}).length;
  var pdone=document.getElementById('ps-certs-done');if(pdone)pdone.textContent=done;
  var pprog=document.getElementById('ps-certs-prog');if(pprog)pprog.textContent=inprog;
  var csEl=document.getElementById('profile-cert-summary');
  if(csEl&&(done>0||inprog>0)){
    csEl.innerHTML='<div class="pcs-row"><span class="pcs-item pcs-done">\u2705 '+done+' earned</span><span class="pcs-item pcs-prog">\u23F3 '+inprog+' in progress</span></div>'
      +'<p style="margin:8px 0 0;font-size:.8rem;color:var(--mt);">Click any cert badge on the Certifications page to update status.</p>';
  }
  // Saved salary
  var salEl=document.getElementById('profile-salary-save');
  if(salEl&&p.savedSalary){
    salEl.innerHTML='<div class="pss-saved-sal">'+p.savedSalary+'</div>';
  }
};

// Save current salary estimate to profile
function saveSalaryToProfile(){
  var res=document.getElementById('sc-result');
  if(!res||res.querySelector('.sc-placeholder')){showToast('Calculate your salary first.');return;}
  var p=loadProfile();
  p.savedSalary=res.innerText||res.textContent;
  try{localStorage.setItem(_PROFILE_KEY,JSON.stringify(p));}catch(e){}
  showToast('Salary estimate saved to profile! \u2705');
  if(typeof syncProfileToDB==='function')syncProfileToDB(p);
}

// Re-sync from DB every time Profile page is opened (fixes stale localStorage on new devices)
_pageInits.profile=function(){
  initProfile();
  if(typeof _syncFromDB==='function'&&typeof _currentUser!=='undefined'&&_currentUser){
    _syncFromDB();
  }
};

// Show salary save button after calcSalary runs
var _origCalcSalary=calcSalary;
calcSalary=function(){
  _origCalcSalary();
  var btn=document.getElementById('sc-save-btn');
  if(btn&&typeof _currentUser!=='undefined'&&_currentUser){
    var res=document.getElementById('sc-result');
    if(res&&!res.querySelector('.sc-placeholder'))btn.style.display='inline-flex';
  }
};

// Track total challenges answered (for ps-challenges stat)
var _origSubmitDCModalAnswer=submitDCModalAnswer;
submitDCModalAnswer=function(chosen){
  var dcState=loadDCState();
  var today=new Date().toDateString();
  var isNew=!dcState||dcState.date!==today;
  _origSubmitDCModalAnswer(chosen);
  if(isNew){
    var sk=loadStreak();
    sk.total=(sk.total||0)+1;
    saveStreak(sk);
    if(typeof syncStreakToDB==='function')syncStreakToDB(sk);
  }
  // After answering, hide DC badge on logo
  initNavDCBadge();
};

// ══════════════════════ v13 UPDATES ══════════════════════

// ─── NAV LOGO DAILY CHALLENGE BADGE ──────────────────────
function initNavDCBadge(){
  var badge=document.getElementById('nlogo-dc-badge');
  if(!badge)return;
  var state=loadDCState();
  var today=new Date().toDateString();
  var hasNew=!state||state.date!==today;
  badge.style.display=hasNew?'flex':'none';
}

// ─── QUIZ FLOAT BUTTON ───────────────────────────────────
function openQuizFloat(){
  var btn=document.getElementById('quiz-float-btn');
  if(btn){btn.classList.remove('qfb-glow');try{localStorage.setItem('isd_quiz_float_seen','1');}catch(e){}}
  // Close any open daily challenge modal first
  if(typeof closeDCModal==='function')closeDCModal();
  openPathChooser();
}

// Patch showPage to manage quiz float visibility + DC badge
var _origShowPageV13=showPage;
showPage=function(p){
  _origShowPageV13(p);
  var qfb=document.getElementById('quiz-float-btn');
  if(qfb)qfb.style.display=(p==='home')?'flex':'none';
  initNavDCBadge();
};

// ─── SALARY VISUALIZATION ON PROFILE ─────────────────────
function renderSavedSalaryViz(p){
  var salEl=document.getElementById('profile-salary-save');
  if(!salEl)return;
  if(!p)p=loadProfile();
  if(!p||!p.savedSalary){return;}
  var nums=(p.savedSalaryNums||(p.savedSalary.match(/\$[\d,]+/g)||[]));
  var parsed=nums.map(function(n){return parseInt(n.replace(/[$,]/g,''))||0;}).filter(Boolean);
  if(parsed.length<2){
    salEl.innerHTML='<div class="sal-viz-card"><div class="sal-viz-role">Saved Estimate</div><div class="pss-saved-sal">'+(p.savedSalary||'')+'</div></div>';
    return;
  }
  var minV=Math.min.apply(null,parsed);
  var maxV=Math.max.apply(null,parsed);
  var midV=parsed.length>=3?parsed[Math.floor(parsed.length/2)]:Math.round((minV+maxV)/2);
  var markerPct=maxV>minV?Math.round(((midV-minV)/(maxV-minV))*100):50;
  var role=p.savedSalaryRole||'';
  var meta=[p.savedSalaryExp,p.savedSalaryLoc].filter(Boolean).join(' \u00b7 ');
  var fmtK=function(n){return'$'+Math.round(n/1000)+'K';};
  salEl.innerHTML='<div class="sal-viz-card">'
    +(role?'<div class="sal-viz-role">'+role+'</div>':'')
    +(meta?'<div class="sal-viz-meta">'+meta+'</div>':'')
    +'<div class="sal-viz-range">'
      +'<div class="sal-viz-min">'+fmtK(minV)+'<br><small>low</small></div>'
      +'<div class="sal-viz-mid">'+fmtK(midV)+'<br><small>mid-range</small></div>'
      +'<div class="sal-viz-max">'+fmtK(maxV)+'<br><small>high</small></div>'
    +'</div>'
    +'<div class="sal-viz-bar">'
      +'<div class="sal-viz-fill" style="width:100%"></div>'
      +'<div class="sal-viz-marker" style="left:'+markerPct+'%"></div>'
    +'</div>'
    +'<span class="sal-viz-cta" onclick="showPage(\'salary\')">Recalculate \u2192</span>'
    +'</div>';
}

// Override saveSalaryToProfile to capture extra metadata for viz
var _origSaveSalaryToProfile=saveSalaryToProfile;
saveSalaryToProfile=function(){
  var res=document.getElementById('sc-result');
  if(!res||res.querySelector('.sc-placeholder')){showToast('Calculate your salary first.');return;}
  var p=loadProfile();
  p.savedSalary=res.innerText||res.textContent;
  p.savedSalaryNums=(p.savedSalary.match(/\$[\d,]+/g)||[]);
  var roleEl=document.getElementById('sc-role');
  var expEl=document.getElementById('sc-exp');
  var locEl=document.getElementById('sc-loc');
  p.savedSalaryRole=roleEl&&roleEl.selectedIndex>=0?roleEl.options[roleEl.selectedIndex].text:'';
  p.savedSalaryExp=expEl&&expEl.selectedIndex>=0?expEl.options[expEl.selectedIndex].text:'';
  p.savedSalaryLoc=locEl&&locEl.selectedIndex>=0?locEl.options[locEl.selectedIndex].text:'';
  try{localStorage.setItem(_PROFILE_KEY,JSON.stringify(p));}catch(e){}
  renderSavedSalaryViz(p);
  showToast('Salary estimate saved! \u2705');
  if(typeof syncProfileToDB==='function')syncProfileToDB(p);
};

// Patch initProfile to render salary viz and drop streak/challenge elements
var _origInitProfileV13=initProfile;
initProfile=function(){
  _origInitProfileV13();
  var p=loadProfile();
  if(p&&p.savedSalary)renderSavedSalaryViz(p);
};

// ─── SCROLL REVEAL (editorial section) ───────────────────
function initScrollReveal(){
  var targets=document.querySelectorAll(
    '.ed-inline-card,.ed-feature-row,.ed-pullquote,.ed-full-break,.ed-closing,.ed-three-cards,.ed-article-header'
  );
  targets.forEach(function(el,i){
    el.classList.add('sr-hidden');
    if(i%3===1)el.classList.add('sr-delay-1');
    else if(i%3===2)el.classList.add('sr-delay-2');
  });
  if(!window.IntersectionObserver){
    targets.forEach(function(el){el.classList.remove('sr-hidden');el.classList.add('sr-visible');});
    return;
  }
  var obs=new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){e.target.classList.add('sr-visible');}
      else{e.target.classList.remove('sr-visible');}
    });
  },{threshold:0.08,rootMargin:'0px 0px -30px 0px'});
  targets.forEach(function(el){obs.observe(el);});
}

// ─── INIT ON LOAD ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded',function(){
  // DC badge
  initNavDCBadge();
  // Quiz float — visible on home, glow if never seen
  var qfb=document.getElementById('quiz-float-btn');
  if(qfb){
    qfb.style.display='flex';
    var seen=localStorage.getItem('isd_quiz_float_seen');
    if(!seen)qfb.classList.add('qfb-glow');
  }
  // Scroll reveal
  initScrollReveal();
});

// ══════════════════════ v14 UPDATES ══════════════════════

// ─── CERT TRACKER: remove right-click, keep comparison ───
var _origInitCertTrackerV14 = initCertTracker;
initCertTracker = function() {
  _origInitCertTrackerV14();
  // Strip contextmenu (right-click) bindings — replaced by My Certifications field
  document.querySelectorAll('.cb[data-cert-key]').forEach(function(b) {
    var fresh = b.cloneNode(true);
    b.parentNode.replaceChild(fresh, b);
  });
};

// ─── MY CERTIFICATIONS TAG INPUT ─────────────────────────
function getMyCerts() {
  var p = loadProfile();
  return Array.isArray(p.myCerts) ? p.myCerts : [];
}
function saveMyCerts(arr) {
  var p = loadProfile();
  p.myCerts = arr;
  try { localStorage.setItem(_PROFILE_KEY, JSON.stringify(p)); } catch(e) {}
  if (typeof syncProfileToDB === 'function') syncProfileToDB(p);
  if (typeof _renderMemberBanner === 'function') _renderMemberBanner();
}
function renderMyCerts() {
  var tags = document.getElementById('mc-tags');
  if (!tags) return;
  var arr = getMyCerts();
  if (!arr.length) { tags.innerHTML = '<span class="mc-empty">No certifications added yet.</span>'; return; }
  tags.innerHTML = arr.map(function(c, i) {
    return '<span class="mc-tag">' + c + '<button class="mc-tag-rm" onclick="removeMyCert(' + i + ')" aria-label="Remove">&times;</button></span>';
  }).join('');
}
function removeMyCert(idx) {
  var arr = getMyCerts();
  arr.splice(idx, 1);
  saveMyCerts(arr);
  renderMyCerts();
}
function addMyCert(name) {
  if (!name || !name.trim()) return;
  var arr = getMyCerts();
  if (arr.indexOf(name.trim()) !== -1) return; // no dupes
  arr.push(name.trim());
  saveMyCerts(arr);
  renderMyCerts();
  var inp = document.getElementById('mc-search-input');
  if (inp) { inp.value = ''; }
  mcHideDropdown();
}

// Build cert autocomplete list from CERTS object
function getMCCertList() {
  if (!window.CERTS) return [];
  return Object.values(CERTS).map(function(c) { return c.name; }).sort();
}

function mcSearchUpdate(val) {
  var hint = document.getElementById('mc-hint');
  if (!val || val.length < 2) { mcHideDropdown(); if (hint) hint.style.display = 'none'; return; }
  if (hint) hint.style.display = '';
  var list = getMCCertList();
  var q = val.toLowerCase();
  var matches = list.filter(function(n) { return n.toLowerCase().indexOf(q) !== -1; }).slice(0, 8);
  var dd = document.getElementById('mc-dropdown');
  if (!dd) return;
  if (!matches.length) { mcHideDropdown(); return; }
  dd.style.display = 'block';
  dd.innerHTML = matches.map(function(n) {
    return '<div class="mc-dd-item" onmousedown="addMyCert(\'' + n.replace(/'/g, "\\'") + '\')">' + n + '</div>';
  }).join('');
}
function mcSearchKeydown(e) {
  if (e.key === 'Enter') {
    var inp = document.getElementById('mc-search-input');
    var val = inp ? inp.value.trim() : '';
    if (val) addMyCert(val);
    e.preventDefault();
  }
  if (e.key === 'Escape') mcHideDropdown();
}
function mcHideDropdown() {
  var dd = document.getElementById('mc-dropdown');
  if (dd) dd.style.display = 'none';
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('.mc-input-wrap')) mcHideDropdown();
});

// Init cert field on profile page open
var _origInitProfileV14 = initProfile;
initProfile = function() {
  _origInitProfileV14();
  renderMyCerts();
};

function goToMyJobBoard() {
  showPage('jobs');
}

// ─── MY SALARY GUIDE NAVIGATION ──────────────────────────
function goToMySalary() {
  showPage('salary');
  var p = loadProfile();
  if (!p.savedSalaryRole) return;
  setTimeout(function() {
    // Pre-select role dropdown
    var roleEl = document.getElementById('sc-role');
    if (roleEl) {
      for (var i = 0; i < roleEl.options.length; i++) {
        if (roleEl.options[i].text === p.savedSalaryRole) { roleEl.selectedIndex = i; break; }
      }
    }
    // Pre-select exp + loc
    var expEl = document.getElementById('sc-exp');
    if (expEl && p.savedSalaryExp) {
      for (var j = 0; j < expEl.options.length; j++) {
        if (expEl.options[j].text === p.savedSalaryExp) { expEl.selectedIndex = j; break; }
      }
    }
    var locEl = document.getElementById('sc-loc');
    if (locEl && p.savedSalaryLoc) {
      for (var k = 0; k < locEl.options.length; k++) {
        if (locEl.options[k].text === p.savedSalaryLoc) { locEl.selectedIndex = k; break; }
      }
    }
    if (typeof calcSalary === 'function') calcSalary();
    var res = document.getElementById('sc-result');
    if (res) res.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 150);
}

// ─── CAREER ROADMAP — AI WIZARD ───────────────────────────
var NRM_CACHE_KEY = 'isd_roadmap';

function importProfileToRoadmap() {
  var p = loadProfile() || {};
  var roleEl = document.getElementById('crw-current-role');
  if (roleEl && p.currentRole) roleEl.value = p.currentRole;
  var expEl = document.getElementById('crw-years-exp');
  var expVal = p.yearsExp != null ? p.yearsExp : (p.exp ? parseInt(p.exp, 10) || null : null);
  if (expEl && expVal != null) expEl.value = expVal;
  var prog = {};
  try { prog = JSON.parse(localStorage.getItem('isd_cert_prog') || '{}'); } catch(e) {}
  var trackerDone = Object.keys(prog).filter(function(k) { return prog[k] === 'done'; });
  var profCerts = p.myCerts || [];
  var seenI = {};
  var done = trackerDone.concat(profCerts).filter(function(k) { return seenI[k] ? false : (seenI[k] = true); });
  var pillsEl = document.getElementById('crw-cert-pills');
  var labelEl = document.getElementById('crw-cert-label');
  if (pillsEl) {
    if (done.length > 0) {
      pillsEl.innerHTML = done.slice(0, 10).map(function(k) {
        var c = (typeof CERTS !== 'undefined' && CERTS[k]) ? CERTS[k].name : k;
        var short = c.replace(/CompTIA\s*/i,'').replace(/^(ISC.2\s*|ISACA\s*|EC-Council\s*)/i,'').split(' ').slice(0,3).join(' ');
        return '<span class="crw-cert-pill">' + short + '</span>';
      }).join('') + (done.length > 10 ? '<span class="crw-cert-pill crw-cert-more">+' + (done.length-10) + '</span>' : '');
      pillsEl.style.display = 'flex';
      if (labelEl) labelEl.style.display = 'block';
    } else {
      pillsEl.innerHTML = '<span style="color:var(--mt);font-size:.8rem;">No certs found \u2014 add them in Cert Tracker or Profile</span>';
      pillsEl.style.display = 'flex';
      if (labelEl) labelEl.style.display = 'block';
    }
  }
  showToast('Profile imported! \u2705');
}

function _crwSaveGoals() {
  var p = loadProfile();
  var nextEl = document.getElementById('crw-next-goal');
  var ultEl = document.getElementById('crw-ultimate-goal');
  var expEl = document.getElementById('crw-years-exp');
  p.crwNextGoal = nextEl ? nextEl.value : '';
  p.crwUltimateGoal = ultEl ? ultEl.value : '';
  if (expEl && expEl.value !== '') p.yearsExp = parseInt(expEl.value, 10) || 0;
  try { localStorage.setItem(_PROFILE_KEY, JSON.stringify(p)); } catch(e) {}
}

function _nrmReset() {
  var genBtn = document.getElementById('crw-gen-btn');
  var loadEl = document.getElementById('crw-loading');
  if (genBtn) { genBtn.disabled = false; genBtn.textContent = '\u2728 Generate My Roadmap'; }
  if (loadEl) loadEl.style.display = 'none';
}

function generateRoadmap() {
  var currentRole = (document.getElementById('crw-current-role') || {value:''}).value || '';
  var nextGoal = (document.getElementById('crw-next-goal') || {value:''}).value || '';
  var ultimateGoal = (document.getElementById('crw-ultimate-goal') || {value:''}).value || '';
  var yearsExp = parseInt((document.getElementById('crw-years-exp') || {value:''}).value, 10) || null;
  var errEl = document.getElementById('crw-error');
  if (!currentRole || !nextGoal) {
    if (errEl) { errEl.textContent = 'Please enter your current role and next goal first.'; errEl.style.display = 'block'; }
    return;
  }
  if (errEl) errEl.style.display = 'none';
  var genBtn = document.getElementById('crw-gen-btn');
  var loadEl = document.getElementById('crw-loading');
  var resultEl = document.getElementById('crw-result');
  if (genBtn) { genBtn.disabled = true; genBtn.textContent = 'Generating\u2026'; }
  if (loadEl) loadEl.style.display = 'flex';
  if (resultEl) resultEl.style.display = 'none';
  var certs = [];
  try {
    var cp = JSON.parse(localStorage.getItem('isd_cert_prog') || '{}');
    certs = Object.keys(cp).filter(function(k) { return cp[k] === 'done'; });
  } catch(e) {}
  try {
    var pfG = JSON.parse(localStorage.getItem('isd_profile') || '{}');
    var profCertsG = pfG.myCerts || [];
    var seenG = {};
    certs = certs.concat(profCertsG).filter(function(k) { return seenG[k] ? false : (seenG[k] = true); });
  } catch(e) {}
  certs = certs.slice(0, 8);
  _sb.auth.getSession().then(function(sessionRes) {
    var session = sessionRes.data && sessionRes.data.session;
    if (!session) return _sb.auth.refreshSession().then(function(r) { return r.data && r.data.session; });
    var exp = session.expires_at;
    if (exp && (exp - Math.floor(Date.now()/1000)) < 60) {
      return _sb.auth.refreshSession().then(function(r) { return r.data && r.data.session || session; });
    }
    return session;
  }).then(function(session) {
    if (!session || !session.access_token) {
      _nrmReset();
      if (errEl) { errEl.textContent = 'Please sign in to generate your roadmap.'; errEl.style.display = 'block'; }
      return;
    }
    fetch(EDGE_BASE + '/career-roadmap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
      body: JSON.stringify({ currentRole: currentRole, nextGoal: nextGoal, ultimateGoal: ultimateGoal, certs: certs, yearsExp: yearsExp }),
    })
    .then(function(r) {
      var status = r.status;
      return r.json().then(function(data) { return { ok: r.ok, status: status, data: data }; });
    })
    .then(function(res) {
      _nrmReset();
      if (!res.ok || (res.data && res.data.error)) {
        var msg = (res.data && res.data.error) ? res.data.error : ('Server error ' + res.status);
        if (res.status === 429) msg = 'Monthly limit reached (' + (res.data.used||'?') + '/' + (res.data.limit||'?') + ' uses). Upgrade to Pro for more roadmaps.';
        if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
        return;
      }
      try { localStorage.setItem(NRM_CACHE_KEY, JSON.stringify(res.data)); } catch(e) {}
      var usageEl = document.getElementById('crw-usage-meter');
      if (usageEl && res.data._usageInfo) {
        var ui = res.data._usageInfo;
        usageEl.textContent = ui.remaining + ' roadmap' + (ui.remaining !== 1 ? 's' : '') + ' remaining this month' + (res.data.is_pro ? ' (Pro)' : ' \u2014 Pro has a higher monthly limit');
        usageEl.style.display = 'block';
      }
      renderRoadmap(res.data);
    })
    .catch(function() {
      _nrmReset();
      if (errEl) { errEl.textContent = 'Connection error. Please try again.'; errEl.style.display = 'block'; }
    });
  }).catch(function() {
    _nrmReset();
    if (errEl) { errEl.textContent = 'Session error. Please sign out and sign back in.'; errEl.style.display = 'block'; }
  });
}

function renderRoadmap(data) {
  var resultEl = document.getElementById('crw-result');
  if (!resultEl) return;
  var summaryEl = document.getElementById('crw-summary');
  if (summaryEl) {
    summaryEl.innerHTML = (data.summary ? '<div class="crw-summary-text">'+_e(data.summary)+'</div>' : '')
      + (data.estimated_timeline ? '<div class="crw-timeline-est">\u23f1 '+_e(data.estimated_timeline)+'</div>' : '');
  }
  var typeIcons = { cert: '\ud83d\udcdc', role: '\ud83d\udcbc', training: '\ud83c\udf93', project: '\u26a1' };
  var priorityColors = { must: '#10e87e', should: '#4d9eff', nice: '#a78bfa' };
  var priorityLabels = { must: 'Must Do', should: 'Recommended', nice: 'Nice to Have' };
  var timelineEl = document.getElementById('crw-timeline');
  if (timelineEl && data.phases) {
    timelineEl.innerHTML = data.phases.map(function(phase, i) {
      var milestones = (phase.milestones || []).map(function(ms) {
        var icon = typeIcons[ms.type] || '\ud83d\udd35';
        var pColor = priorityColors[ms.priority] || '#4d9eff';
        var pLabel = priorityLabels[ms.priority] || _e(ms.priority);
        return '<div class="crw-milestone crw-ms-' + (typeIcons[ms.type] ? ms.type : 'role') + '">'
          + '<div class="crw-ms-icon">' + icon + '</div>'
          + '<div class="crw-ms-content"><div class="crw-ms-title">'+_e(ms.title)+'</div>'
          + (ms.desc ? '<div class="crw-ms-desc">'+_e(ms.desc)+'</div>' : '')
          + '</div>'
          + '<span class="crw-ms-priority" style="color:' + pColor + ';">' + pLabel + '</span>'
          + '</div>';
      }).join('');
      return '<div class="crw-phase a' + Math.min(i+1,4) + '">'
        + '<div class="crw-phase-hd">'
        + '<div class="crw-phase-label">'+_e(phase.label)+'</div>'
        + (phase.theme ? '<div class="crw-phase-theme">'+_e(phase.theme)+'</div>' : '')
        + '</div>'
        + '<div class="crw-phase-milestones">' + milestones + '</div>'
        + '</div>';
    }).join('');
  }
  resultEl.style.display = 'block';
  resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function saveRoadmap() {
  var data = null;
  try { data = JSON.parse(localStorage.getItem(NRM_CACHE_KEY) || 'null'); } catch(e) {}
  if (!data) { showToast('Generate a roadmap first.'); return; }
  var p = loadProfile();
  p.savedRoadmap = { generated_at: data.generated_at, summary: data.summary, estimated_timeline: data.estimated_timeline, phaseCount: (data.phases||[]).length };
  try { localStorage.setItem(_PROFILE_KEY, JSON.stringify(p)); } catch(e) {}
  if (typeof syncProfileToDB === 'function') syncProfileToDB(p);
  showToast('Roadmap saved! \u2705');
}

function initCareerLadder() {
  var gateEl = document.getElementById('clp-auth-gate');
  var builderEl = document.getElementById('clp-builder');
  var isLoggedIn = typeof _currentUser !== 'undefined' && _currentUser;
  if (gateEl) gateEl.style.display = isLoggedIn ? 'none' : 'flex';
  if (builderEl) builderEl.style.display = isLoggedIn ? 'block' : 'none';
  if (!isLoggedIn) return;
  var p = loadProfile() || {};
  var roleEl = document.getElementById('crw-current-role');
  var nextEl = document.getElementById('crw-next-goal');
  var ultEl = document.getElementById('crw-ultimate-goal');
  var expEl = document.getElementById('crw-years-exp');
  if (roleEl && p.currentRole && !roleEl.value) roleEl.value = p.currentRole;
  if (nextEl && p.crwNextGoal && !nextEl.value) nextEl.value = p.crwNextGoal;
  if (ultEl && p.crwUltimateGoal && !ultEl.value) ultEl.value = p.crwUltimateGoal;
  var expInitVal = p.yearsExp != null ? p.yearsExp : (p.exp ? parseInt(p.exp, 10) || null : null);
  if (expEl && expInitVal != null && !expEl.value) expEl.value = expInitVal;
  // Auto-populate cert pills from both cert tracker + profile my certs
  (function() {
    var cp2 = {}; try { cp2 = JSON.parse(localStorage.getItem('isd_cert_prog') || '{}'); } catch(e) {}
    var td2 = Object.keys(cp2).filter(function(k) { return cp2[k] === 'done'; });
    var pf2 = p.myCerts || [];
    var s2 = {};
    var all2 = td2.concat(pf2).filter(function(k) { return s2[k] ? false : (s2[k] = true); });
    var pillsEl2 = document.getElementById('crw-cert-pills');
    var labelEl2 = document.getElementById('crw-cert-label');
    if (pillsEl2 && all2.length > 0 && !pillsEl2.children.length) {
      pillsEl2.innerHTML = all2.slice(0, 10).map(function(k) {
        var c = (typeof CERTS !== 'undefined' && CERTS[k]) ? CERTS[k].name : k;
        var short = c.replace(/CompTIA\s*/i,'').replace(/^(ISC.2\s*|ISACA\s*|EC-Council\s*)/i,'').split(' ').slice(0,3).join(' ');
        return '<span class="crw-cert-pill">' + short + '</span>';
      }).join('') + (all2.length > 10 ? '<span class="crw-cert-pill crw-cert-more">+' + (all2.length-10) + '</span>' : '');
      pillsEl2.style.display = 'flex';
      if (labelEl2) labelEl2.style.display = 'block';
    }
  })();
  try {
    var cached = JSON.parse(localStorage.getItem(NRM_CACHE_KEY) || 'null');
    if (cached && cached.phases) renderRoadmap(cached);
  } catch(e) {}
}

_pageInits['career-ladder'] = function() { initCareerLadder(); };

// ── Legacy stubs (kept for safety; old career ladder code removed in v78) ──
function loadCareerLadder() { /* removed */ }
function saveCareerLadder() { /* removed */ }
function resetCareerLadder() { /* removed */ }
function renderCLCanvas() { /* removed */ }
function renderCLCanvasV15() { /* removed */ }
function addCLMilestone() { /* removed */ }
function saveFinalRole() { /* removed */ }
function generateCLRecommendations() { /* removed */ }
function generateCLRecommendationsV15() { /* removed */ }
// (old career ladder code removed in v78)

// ══════════════════════ v19: QUIZ MODAL + SAVE ══════════════

// Open/close quiz as a fixed overlay modal
function openQuizModal() {
  var m = document.getElementById('quiz-modal');
  if (!m) return;
  m.classList.add('open');
  document.body.style.overflow = 'hidden';
  quizInit();
}

function closeQuizModal() {
  var m = document.getElementById('quiz-modal');
  if (!m) return;
  m.classList.remove('open');
  document.body.style.overflow = '';
}

// Redirect all existing openHomeQuiz() calls to the modal
var _origOpenHomeQuizV19 = openHomeQuiz;
openHomeQuiz = function() { openQuizModal(); };

// Patch quizShowResults to save results and show confirmation
var _origQuizShowResultsV19 = quizShowResults;
quizShowResults = function() {
  _origQuizShowResultsV19();
  // Recompute scores (same logic as original) to build saveable summary
  var sc = {soc:0,de:0,ir:0,ti:0,pt:0,rt:0,cs:0,se:0,sa:0,as:0,iam:0,grc:0,ciso:0,ma:0,vm:0};
  for (var i = 0; i < 15; i++) {
    if (qz.ans[i] === undefined) continue;
    var s = QUIZ_SCORES[i][qz.ans[i]];
    for (var k in s) sc[k] = (sc[k] || 0) + s[k];
  }
  var sorted = Object.keys(sc).sort(function(a,b){return sc[b]-sc[a];});
  var top5 = sorted.slice(0, 5);
  var max = sc[sorted[0]] || 1;
  var results = top5.map(function(id) {
    return {id:id, title:(JT[id]||{}).title||id, pct:Math.round((sc[id]/max)*100)};
  });
  _saveQuizResultsV19(results);
  // Append save/sign-in message to results area
  var res = document.getElementById('quiz-results');
  if (res) {
    var msg = document.createElement('div');
    msg.className = 'qr-save-msg';
    if (typeof _currentUser !== 'undefined' && _currentUser) {
      msg.innerHTML = '\u2705 Results saved to your profile \u2014 '
        + '<span class="qr-profile-link" onclick="closeQuizModal();showPage(\'profile\')">View Profile \u2192</span>';
    } else {
      msg.innerHTML = '\uD83D\uDCBE <span class="qr-profile-link" onclick="closeQuizModal();openAuthModal(\'signin\')">'
        + 'Sign in</span> to save your results permanently.';
    }
    res.appendChild(msg);
  }
  _updateQuizFloatVisibility();
};

function _saveQuizResultsV19(results) {
  // Save to localStorage
  try {
    var p = {};
    try { p = JSON.parse(localStorage.getItem('isd_profile') || '{}'); } catch(e) {}
    p.quizResults = results;
    localStorage.setItem('isd_profile', JSON.stringify(p));
    localStorage.setItem('isd_quiz_done', '1');
  } catch(e) {}
  // Sync to Supabase if signed in
  if (typeof _currentUser !== 'undefined' && _currentUser && typeof _sb !== 'undefined' && _sb) {
    _sb.from('profiles').upsert({id: _currentUser.id, quiz_results: JSON.stringify(results)});
  }
}

// Hide float button after quiz is completed
function _updateQuizFloatVisibility() {
  var done = localStorage.getItem('isd_quiz_done') === '1';
  var qfb = document.getElementById('quiz-float-btn');
  if (qfb && done) qfb.style.display = 'none';
}

// Render saved quiz results on profile page
function renderQuizProfileSection() {
  var body = document.getElementById('pqs-body');
  if (!body) return;
  var p = {};
  try { p = JSON.parse(localStorage.getItem('isd_profile') || '{}'); } catch(e) {}
  var results = p.quizResults || [];
  if (!results.length) {
    body.innerHTML = '<p style="font-size:.78rem;color:var(--mt);line-height:1.6;">Take the '
      + '<strong style="color:var(--tx);cursor:pointer;" onclick="openQuizModal()">Career Quiz</strong>'
      + ' to discover your top cybersecurity role matches.</p>';
    return;
  }
  var medalColors = ['rgba(251,191,36,.15)','rgba(148,163,184,.1)','rgba(180,120,60,.1)','rgba(255,255,255,.04)','rgba(255,255,255,.03)'];
  var accentColors = ['#fbbf24','#94a3b8','#b4783c','#6b7280','#6b7280'];
  var medals = ['\uD83E\uDD47','\uD83E\uDD48','\uD83E\uDD49','4th','5th'];
  body.innerHTML = '<div class="pqs-results">'
    + results.map(function(r, i) {
      return '<div class="pqs-result-row" style="background:' + medalColors[i] + '">'
        + '<span class="pqs-medal" style="color:' + accentColors[i] + '">' + medals[i] + '</span>'
        + '<span class="pqs-title">' + r.title + '</span>'
        + '<span class="pqs-pct" style="color:' + accentColors[i] + '">' + r.pct + '% match</span>'
        + '</div>';
    }).join('')
    + '</div>';
}

// Patch profile page init to render quiz results
var _origProfileInitV19 = _pageInits['profile'];
_pageInits['profile'] = function() {
  if (_origProfileInitV19) _origProfileInitV19();
  renderQuizProfileSection();
};

// Patch showPage to hide float btn when quiz done
var _origShowPageV19 = showPage;
showPage = function(p) {
  _origShowPageV19(p);
  _updateQuizFloatVisibility();
};

// On load, apply float button state
_updateQuizFloatVisibility();

// ══════════════════════ v20 — PRICING + STRIPE ══════════════════════

var STRIPE_PRICES = {
  monthly_early_bird: 'price_1T8U9kHcMBLR0w0VTwKkpUf7',
  monthly_standard:   'price_1T8U9kHcMBLR0w0VTwKkpUf7', // update when standard pricing tier is created
  yearly:             'price_1UpH0hHcMBLR0w0Vj642YjTz', // billed every year (the original T8UAK price billed monthly)
  lifetime:           'price_1T8UAgHcMBLR0w0VjT843Qf3',
  otp_roaster:        'price_1T8UB2HcMBLR0w0V6zEq40cr',
  otp_pivot:          'price_1T8UBKHcMBLR0w0Vf3DPKW0D'
};

var EDGE_BASE = 'https://eaynqvgeqdnaswwuwbha.supabase.co/functions/v1';

// Current billing tab
var _pricingTab = 'monthly';

function startCheckout(planKey) {
  if (typeof _currentUser === 'undefined' || !_currentUser) {
    window._authIntent = 'signup';
    _authPagePlan = 'pro';
    showPage('auth');
    return;
  }
  var priceId = STRIPE_PRICES[planKey] || STRIPE_PRICES.monthly_early_bird;
  _callCheckout(priceId);
}

// ── AUTH PAGE ──────────────────────────────────────────────────────────────
var _authPagePlan = 'free';

function _selectAuthPlan(plan) {
  _authPagePlan = plan;
  var fp = document.getElementById('pauth-plan-free');
  var pp = document.getElementById('pauth-plan-pro');
  if (fp) fp.classList.toggle('pauth-plan--selected', plan === 'free');
  if (pp) pp.classList.toggle('pauth-plan--selected', plan === 'pro');
}

function _switchPageAuthIntent(intent) {
  var title   = document.getElementById('pauth-title');
  var sub     = document.getElementById('pauth-sub');
  var plans   = document.getElementById('pauth-plans');
  var formTtl = document.getElementById('pauth-form-title');
  var sw      = document.getElementById('pauth-switch-row');
  if (intent === 'signin') {
    if (title)   title.textContent    = 'Welcome Back';
    if (sub)     sub.textContent      = 'Sign in to your account.';
    if (plans)   plans.style.display  = 'none';
    if (formTtl) formTtl.textContent  = 'Sign in';
    if (sw) sw.innerHTML = 'New here? <span class="hsc-signin-link" onclick="_switchPageAuthIntent(\'signup\')">Create an account &rarr;</span>';
  } else {
    if (title)   title.textContent    = 'Start for Free';
    if (sub)     sub.textContent      = 'No credit card required.';
    if (plans)   plans.style.display  = '';
    if (formTtl) formTtl.textContent  = 'Create your account';
    if (sw) sw.innerHTML = 'Already have an account? <span class="hsc-signin-link" onclick="_switchPageAuthIntent(\'signin\')">Sign in &rarr;</span>';
  }
}

_pageInits['auth'] = function() {
  if (typeof _currentUser !== 'undefined' && _currentUser) { showPage('home'); return; }
  var intent = window._authIntent || 'signup';
  window._authIntent = null;
  _switchPageAuthIntent(intent);
  _selectAuthPlan(_authPagePlan || 'free');
  // Reset form state
  var errEl = document.getElementById('pauth-error');
  if (errEl) { errEl.textContent = ''; errEl.style.color = ''; }
  var emailIn = document.getElementById('pauth-magic-email');
  if (emailIn) emailIn.value = '';
  var btn = document.getElementById('pauth-submit-magic');
  if (btn) { btn.disabled = false; btn.textContent = 'Send Magic Link \u2192'; }
};

function _doPageMagicLink() {
  var email = ((document.getElementById('pauth-magic-email') || {}).value || '').trim();
  var errEl = document.getElementById('pauth-error');
  if (!email) { if (errEl) { errEl.style.color = ''; errEl.textContent = 'Please enter your email address.'; } return; }
  if (!_requireTerms('pauth-terms', 'pauth-error')) return;
  var btn = document.getElementById('pauth-submit-magic');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
  _sb.auth.signInWithOtp({
    email: email,
    options: { emailRedirectTo: window.location.origin + '/' }
  }).then(function(res) {
    if (btn) { btn.disabled = false; btn.textContent = 'Send Magic Link \u2192'; }
    if (res.error) { if (errEl) { errEl.style.color = ''; errEl.textContent = res.error.message; } return; }
    if (errEl) { errEl.style.color = '#00d4c8'; errEl.textContent = 'Check your email \u2014 magic link sent! \u2705'; }
  });
}

function _doPageSignIn() {
  var email = ((document.getElementById('pauth-email-in') || {}).value || '').trim();
  var pass  = (document.getElementById('pauth-pass-in') || {}).value || '';
  var errEl = document.getElementById('pauth-error-in');
  if (!email || !pass) { if (errEl) errEl.textContent = 'Please fill in all fields.'; return; }
  _sb.auth.signInWithPassword({ email: email, password: pass }).then(function(res) {
    if (res.error) { if (errEl) errEl.textContent = res.error.message; return; }
    showPage(_authPagePlan === 'pro' ? 'pricing' : 'home');
  });
}

function _doPageSignUp() {
  var email   = ((document.getElementById('pauth-email-up') || {}).value || '').trim();
  var pass    = (document.getElementById('pauth-pass-up') || {}).value || '';
  var confirm = (document.getElementById('pauth-pass-confirm') || {}).value || '';
  var errEl   = document.getElementById('pauth-error-up');
  if (!email || !pass) { if (errEl) errEl.textContent = 'Please fill in all fields.'; return; }
  if (pass !== confirm) { if (errEl) errEl.textContent = 'Passwords do not match.'; return; }
  if (pass.length < 6) { if (errEl) errEl.textContent = 'Password must be at least 6 characters.'; return; }
  if (!_requireTerms('pauth-terms', 'pauth-error-up')) return;
  _sb.auth.signUp({ email: email, password: pass, options: { data: _termsMeta() } }).then(function(res) {
    if (res.error) { if (errEl) errEl.textContent = res.error.message; return; }
    showPage(_authPagePlan === 'pro' ? 'pricing' : 'home');
    if (typeof showToast === 'function') showToast('Account created! Check your email to confirm. \u2705');
  });
}

function _switchPageAuthTab(tab) {
  var si = document.getElementById('pauth-signin-panel');
  var su = document.getElementById('pauth-signup-panel');
  var ti = document.getElementById('pauth-tab-signin');
  var tu = document.getElementById('pauth-tab-signup');
  if (si) si.style.display = tab === 'signin' ? 'block' : 'none';
  if (su) su.style.display = tab === 'signup' ? 'block' : 'none';
  if (ti) ti.classList.toggle('active', tab === 'signin');
  if (tu) tu.classList.toggle('active', tab === 'signup');
}

function startOtpCheckout(product) {
  if (typeof _currentUser === 'undefined' || !_currentUser) {
    if (typeof openAuthModal === 'function') openAuthModal('signup');
    return;
  }
  var priceId = STRIPE_PRICES['otp_' + product];
  _callCheckout(priceId);
}

function _callCheckout(priceId) {
  var btn = document.getElementById('pc-checkout-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Loading\u2026'; }

  if (priceId.indexOf('REPLACE') !== -1) {
    alert('Stripe price IDs not yet configured. Replace the STRIPE_PRICES values in app.js with your actual Stripe Price IDs.');
    if (btn) { btn.disabled = false; }
    return;
  }

  var userId = _currentUser.id;
  var userEmail = _currentUser.email;

  _sb.auth.getSession().then(function(res) {
    var token = (res.data && res.data.session) ? res.data.session.access_token : SUPA_KEY;

    fetch(EDGE_BASE + '/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ priceId: priceId, userId: userId, email: userEmail })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert('Checkout error: ' + (data.error || data.message || 'Unknown error'));
        if (btn) { btn.disabled = false; btn.textContent = 'Start Pro \u2192'; }
      }
    })
    .catch(function(err) {
      alert('Network error. Please try again.');
      if (btn) { btn.disabled = false; btn.textContent = 'Start Pro \u2192'; }
    });
  });
}

// Show "Sign Up" (logged out), "Go Pro" (free user), or hide (pro user)
function _updateUpgradeNavBtn() {
  var btn = document.getElementById('nav-upgrade-btn');
  if (!btn) return;
  var isLoggedIn = (typeof _currentUser !== 'undefined' && _currentUser);
  var isPro = (typeof window._userPlan !== 'undefined' && window._userPlan === 'pro');

  if (!isLoggedIn) {
    btn.style.display = '';
    btn.textContent = 'Sign Up';
    btn.title = 'Sign Up';
    btn.onclick = function() { if (typeof openAuthModal === 'function') openAuthModal('signup'); if (typeof closeAllDrops === 'function') closeAllDrops(); };
    btn.classList.remove('nav-upgrade-btn--pro');
  } else if (!isPro) {
    btn.style.display = '';
    btn.textContent = 'Go Pro';
    btn.title = 'Go Pro';
    btn.onclick = function() { showPage('pricing'); if (typeof closeAllDrops === 'function') closeAllDrops(); };
    btn.classList.add('nav-upgrade-btn--pro');
  } else {
    btn.style.display = 'none';
  }
}

// Called from auth.js after profile sync
window._onPlanLoaded = function(plan) {
  window._userPlan = plan;
  _updateUpgradeNavBtn();
  _updateProBadge();
  _updatePricingState();
  _updateAccountDrop();
  _updateManageSubSection();
};

// Check if user is Pro
function _isPro() {
  // Check live window var first, fall back to localStorage
  if (typeof window._userPlan !== 'undefined') return window._userPlan === 'pro';
  try {
    var p = JSON.parse(localStorage.getItem('isd_profile') || '{}');
    return p.plan === 'pro';
  } catch(e) { return false; }
}

// Check if user has purchased a specific one-time product
function _hasOtpAccess(product) {
  try {
    var p = JSON.parse(localStorage.getItem('isd_profile') || '{}');
    return !!(p.purchases && p.purchases['otp_' + product]);
  } catch(e) { return false; }
}

// Gate a feature — returns true if Pro, otherwise shows upgrade prompt and returns false
function _requirePro(featureName) {
  if (_isPro()) return true;
  _showUpgradePrompt(featureName);
  return false;
}

function _showUpgradePrompt(featureName) {
  var msg = featureName
    ? featureName + ' is a Pro feature.'
    : 'This is a Pro feature.';
  // Show a non-blocking toast-style prompt
  var existing = document.getElementById('pro-gate-toast');
  if (existing) existing.remove();
  var el = document.createElement('div');
  el.id = 'pro-gate-toast';
  el.className = 'pro-gate-toast';
  el.innerHTML = '<span class="pgt-lock">&#128274;</span><span class="pgt-msg">' + msg + '</span>'
    + '<button class="pgt-btn" onclick="showPage(\'pricing\');this.parentNode.remove()">Go Pro &rarr;</button>'
    + '<button class="pgt-close" onclick="this.parentNode.remove()">&#10005;</button>';
  document.body.appendChild(el);
  setTimeout(function() { if (el.parentNode) el.remove(); }, 6000);
}

// Show Pro badge on profile page
function _updateProBadge() {
  var badges = document.getElementById('ph-badges');
  if (!badges) return;
  if (_isPro()) {
    if (!badges.querySelector('.pro-badge')) {
      var b = document.createElement('span');
      b.className = 'pro-badge';
      b.textContent = 'Pro';
      badges.appendChild(b);
    }
  } else {
    var existing = badges.querySelector('.pro-badge');
    if (existing) existing.remove();
  }
}

// Handle ?post=slug deep link — navigate to blog page and open post
(function() {
  var search = window.location.search;
  var postMatch = search.match(/[?&]post=([^&]+)/);
  if (postMatch && search.indexOf('checkout=') === -1) {
    var _deepSlug = decodeURIComponent(postMatch[1]);
    setTimeout(function() {
      showPage('blog');
      // Static post: open immediately. DB post: retry until loaded.
      if (POSTS[_deepSlug]) {
        openPost(_deepSlug, true);
      } else {
        var _attempts = 0;
        var _t = setInterval(function() {
          _attempts++;
          var found = _dbPosts.find(function(p){return p.slug===_deepSlug;});
          if (found) { clearInterval(_t); openPost(_deepSlug, true); }
          else if (_attempts >= 10) clearInterval(_t);
        }, 400);
      }
    }, 200);
  }
})();

// Handle Stripe redirect back to site after checkout
(function() {
  var search = window.location.search;
  if (search.indexOf('checkout=success') !== -1) {
    window._fromCheckout = true;
    var _pRoaster = localStorage.getItem('isd_pending_roaster');
    var _pPivot   = localStorage.getItem('isd_pending_pivot');
    if (_pRoaster || _pPivot) {
      var _pendingPage = _pRoaster ? 'roaster' : 'pivot';
      history.replaceState({}, '', window.location.pathname + '#' + _pendingPage);
      setTimeout(function(){ showPage(_pendingPage); }, 300);
    } else {
      history.replaceState({}, '', window.location.pathname + '#pro-welcome');
      setTimeout(function(){ showPage('pro-welcome'); }, 1200);
    }
  } else if (search.indexOf('checkout=canceled') !== -1) {
    history.replaceState({}, '', window.location.pathname + '#pricing');
    setTimeout(function() {
      showPage('pricing');
    }, 300);
  }
})();

// Update pricing page CTA buttons based on auth/plan state
function _updatePricingState() {
  var isPro = _isPro();
  var isLoggedIn = !!(typeof _currentUser !== 'undefined' && _currentUser);

  // Free column CTA
  var freeBtn = document.querySelector('#page-pricing .pg-btn-free');
  if (freeBtn) {
    if (isPro) {
      freeBtn.textContent = 'Pro Member \u2713';
      freeBtn.disabled = true;
      freeBtn.classList.add('pg-btn-state');
    } else if (isLoggedIn) {
      freeBtn.textContent = 'Current Plan';
      freeBtn.disabled = true;
      freeBtn.classList.add('pg-btn-state');
    } else {
      freeBtn.textContent = 'Get Started Free';
      freeBtn.disabled = false;
      freeBtn.classList.remove('pg-btn-state');
    }
  }

  // Pro billing option buttons (monthly=0, yearly=1, lifetime=2)
  var proBtns = document.querySelectorAll('#page-pricing .pg-btn-pro');
  if (isPro) {
    if (proBtns[0]) { proBtns[0].textContent = 'Subscribed \u2713'; proBtns[0].disabled = true; proBtns[0].classList.add('pg-btn-subscribed'); }
    if (proBtns[1]) { proBtns[1].textContent = 'Go Annual \u2192'; proBtns[1].disabled = false; proBtns[1].classList.remove('pg-btn-subscribed'); }
    if (proBtns[2]) { proBtns[2].textContent = 'Go Lifetime \u2192'; proBtns[2].disabled = false; proBtns[2].classList.remove('pg-btn-subscribed'); }
  }

  // OTP buttons — "Included with Pro" or "Purchased" if already owned
  var otpMap = { roaster: 'otp-btn-roaster', pivot: 'otp-btn-pivot', templates: 'otp-btn-templates' };
  Object.keys(otpMap).forEach(function(product) {
    var btn = document.getElementById(otpMap[product]);
    if (!btn) return;
    if (isPro) {
      btn.textContent = 'Included with Pro \u2713';
      btn.className = 'otp-btn pg-btn-subscribed';
      btn.disabled = true;
    } else if (_hasOtpAccess(product)) {
      btn.textContent = 'Purchased \u2713';
      btn.className = 'otp-btn pg-btn-subscribed';
      btn.disabled = true;
    } else {
      btn.textContent = 'Buy Now';
      btn.className = 'otp-btn';
      btn.disabled = false;
    }
  });
}

_pageInits.pricing = function() {
  _updatePricingState();
  _updateManageSubSection();
};

function _updateManageSubSection() {
  var section = document.getElementById('manage-sub-section');
  if (!section) return;

  var isPro = _isPro();
  section.style.display = isPro ? 'block' : 'none';
  if (!isPro) return;

  var p = (typeof loadProfile === 'function') ? loadProfile() : {};
  var statusTxt = document.getElementById('manage-sub-status-txt');
  var subNote = section.querySelector('.manage-sub-note');
  var dot = section.querySelector('.manage-sub-dot');

  if (p.cancelAtPeriodEnd) {
    var formatted = p.subscriptionPeriodEnd
      ? new Date(p.subscriptionPeriodEnd).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
      : null;
    if (statusTxt) statusTxt.textContent = formatted ? 'Pro \u2014 Cancels ' + formatted : 'Pro \u2014 Canceling';
    if (dot) dot.style.background = 'var(--am)';
    if (subNote) subNote.textContent = formatted
      ? 'Your subscription is scheduled to cancel. You keep Pro access until ' + formatted + '. Resubscribe anytime to continue.'
      : 'Your subscription is scheduled to cancel at the end of the billing period.';
  } else {
    if (statusTxt) statusTxt.textContent = 'Pro \u2014 Active';
    if (dot) dot.style.background = 'var(--gn)';
    if (subNote) subNote.textContent = 'Update payment, download invoices, or cancel at any time. Your current rate is locked in.';
  }
}

// ── Account nav dropdown ──────────────────────────────────────
function toggleAccountDrop() {
  var cat = document.getElementById('ncat-account');
  if (!cat) return;
  var isOpen = cat.classList.contains('open');
  closeAllDrops();
  if (!isOpen) {
    _updateAccountDrop();
    cat.classList.add('open');
  }
}

function _updateAccountDrop() {
  var authDiv  = document.getElementById('account-drop-auth');
  var guestDiv = document.getElementById('account-drop-guest');
  if (!authDiv || !guestDiv) return;

  if (typeof _currentUser !== 'undefined' && _currentUser) {
    authDiv.style.display  = 'block';
    guestDiv.style.display = 'none';

    // Header initial + name
    var p = (typeof loadProfile === 'function') ? loadProfile() : {};
    var displayName = p.username || p.name || _currentUser.email.split('@')[0];
    var initial = displayName[0].toUpperCase();
    var initEl = document.getElementById('adh-initial');
    var nameEl = document.getElementById('adh-name');
    var planEl = document.getElementById('adh-plan');
    var subDesc = document.getElementById('adrop-sub-desc');
    if (initEl) initEl.textContent = initial;
    if (nameEl) nameEl.textContent = displayName;
    if (planEl) {
      var planLabel = 'Free Plan';
      if (_isPro()) {
        planLabel = p.cancelAtPeriodEnd
          ? (p.subscriptionPeriodEnd ? 'Pro \u2014 Cancels ' + new Date(p.subscriptionPeriodEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Pro \u2014 Canceling')
          : 'Pro Member';
      }
      planEl.textContent = planLabel;
      planEl.className = 'adh-plan' + (_isPro() ? ' adh-plan-pro' : '');
    }
    if (subDesc) subDesc.textContent = _isPro() ? 'Manage or cancel plan' : 'Upgrade to Pro';
  } else {
    authDiv.style.display  = 'none';
    guestDiv.style.display = 'block';
  }
}

// ── Stripe Customer Portal ────────────────────────────────────
function openCustomerPortal() {
  if (!_currentUser) { openAuthModal('login'); return; }
  var btn = document.querySelector('.manage-sub-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Loading\u2026'; }

  _sb.auth.getSession().then(function(res) {
    var token = (res.data && res.data.session) ? res.data.session.access_token : SUPA_KEY;
    fetch(EDGE_BASE + '/create-portal-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ userId: _currentUser.id })
    })
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert('Portal error: ' + (data.error || 'Unknown error'));
        if (btn) { btn.disabled = false; btn.textContent = 'Manage Subscription \u2192'; }
      }
    })
    .catch(function() {
      alert('Network error. Please try again.');
      if (btn) { btn.disabled = false; btn.textContent = 'Manage Subscription \u2192'; }
    });
  });
}

// ── Pro Page Gate ─────────────────────────────────────────────
var PRO_GATE_FEATURES = {
  roaster: {
    title: 'Resume Roaster Pro',
    desc: 'Deep AI-powered resume analysis with ATS scoring, 6-dimension breakdown, and role-specific feedback — powered by Claude.'
  },
  pivot: {
    title: 'Career Pivot Advisor Pro',
    desc: 'Full AI-generated roadmap from your current role to your target domain, personalized to your experience and resume.'
  },
  interview: {
    title: 'Interview Prep Pro',
    desc: 'Full Q&A sets with AI follow-up questions, sample answers, and hiring manager insights for your target role.'
  }
};

function _renderProGate(pageId) {
  var page = document.getElementById('page-' + pageId);
  if (!page) return;
  var feat = PRO_GATE_FEATURES[pageId];
  if (!feat) return;

  var existing = page.querySelector('.pro-page-gate');
  var isPro = _isPro();

  if (isPro) {
    if (existing) existing.style.display = 'none';
    // Remove lock styling from interview tiles
    if (pageId === 'interview') {
      page.querySelectorAll('.iprep-tile').forEach(function(t){ t.classList.remove('ppg-locked'); });
    }
    return;
  }

  // Not Pro — show gate
  if (!existing) {
    existing = document.createElement('div');
    existing.className = 'pro-page-gate';
    page.insertBefore(existing, page.firstChild);
  }
  existing.style.display = '';

  var isLoggedIn = !!(typeof _currentUser !== 'undefined' && _currentUser);
  var actionsHtml = isLoggedIn
    ? '<button class="ppg-btn" onclick="showPage(\'pricing\')">Upgrade to Pro &rarr;</button>'
    : '<button class="ppg-btn" onclick="showPage(\'pricing\')">Upgrade to Pro &rarr;</button>'
      + '<span class="ppg-signin" onclick="if(typeof openAuthModal===\'function\')openAuthModal()">Sign in</span>';

  existing.innerHTML = '<div class="ppg-lock">&#128274;</div>'
    + '<div class="ppg-body">'
    +   '<div class="ppg-tag">Pro Feature</div>'
    +   '<div class="ppg-title">' + feat.title + '</div>'
    +   '<div class="ppg-desc">' + feat.desc + '</div>'
    + '</div>'
    + '<div class="ppg-actions">' + actionsHtml + '</div>';

  // Lock interview tiles visually
  if (pageId === 'interview') {
    page.querySelectorAll('.iprep-tile').forEach(function(t){ t.classList.add('ppg-locked'); });
  }
}

function _updateInlineUpsells() {
  var isPro = _isPro();
  // Roaster upsell — hide when Pro OR has OTP roaster access
  var ru = document.getElementById('roaster-pro-upsell');
  if (ru) ru.style.display = (isPro || _hasOtpAccess('roaster')) ? 'none' : '';
  // Pivot upsell — hide when Pro OR has OTP pivot access
  var pu = document.getElementById('pivot-pro-upsell');
  if (pu) pu.style.display = (isPro || _hasOtpAccess('pivot')) ? 'none' : '';
}

_pageInits.roaster   = function() { _updateInlineUpsells(); };
_pageInits.pivot     = function() { _updateInlineUpsells(); };
_pageInits.interview = function() { _updateInlineUpsells(); };

// Re-render upsells when plan loads (e.g. after sign-in)
var _origOnPlanLoaded = window._onPlanLoaded;
window._onPlanLoaded = function(plan) {
  if (_origOnPlanLoaded) _origOnPlanLoaded(plan);
  _updateInlineUpsells();
  if (!window._fromCheckout) return;
  var _pr = localStorage.getItem('isd_pending_roaster');
  var _pp = localStorage.getItem('isd_pending_pivot');
  if (_pr && (plan === 'pro' || _hasOtpAccess('roaster'))) {
    try {
      var _pd = JSON.parse(_pr);
      localStorage.removeItem('isd_pending_roaster');
      window._fromCheckout = false;
      rRenderResults(_pd.r, _pd.domain, _pd.tier);
      showToast('Your full roast is now unlocked!');
    } catch(e) {}
  } else if (_pp && (plan === 'pro' || _hasOtpAccess('pivot'))) {
    try {
      var _pd2 = JSON.parse(_pp);
      localStorage.removeItem('isd_pending_pivot');
      window._fromCheckout = false;
      renderPivotResults(_pd2.r, _pd2.fromTitle, _pd2.toTitle, _pd2.hasResume);
      showToast('Your full pivot plan is now unlocked!');
    } catch(e) {}
  }
};

_updateUpgradeNavBtn();

// ═══════════════════════════════════════════════════════════════
// SPRINT 3 — ATS SCANNER, SAVED ANALYSES, USAGE LIMITS, ANALYTICS
// ═══════════════════════════════════════════════════════════════

// ─── ATS SCANNER ─────────────────────────────────────────────
var _atsBase64 = null;
var _atsMime   = null;
var _atsStepTimers = [];

function atsHandleFile(input) {
  var file = input.files[0];
  if (!file) return;
  var ext = file.name.split('.').pop().toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') {
    alert('Only PDF and DOCX files are supported.');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('File is too large. Please upload a file under 5 MB.');
    return;
  }
  var reader = new FileReader();
  reader.onload = function(e) {
    var b64 = e.target.result.split(',')[1];
    _atsBase64 = b64;
    _atsMime = file.type || (ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf');
    document.getElementById('ats-dz-primary').textContent = file.name;
    var fi = document.getElementById('ats-file-info');
    document.getElementById('ats-file-name').textContent = file.name;
    if (fi) fi.style.display = 'flex';
    var dz = document.getElementById('ats-dropzone');
    if (dz) dz.classList.add('ats-dz-loaded');
  };
  reader.readAsDataURL(file);
}

function atsRemoveFile() {
  _atsBase64 = null;
  _atsMime = null;
  var fi = document.getElementById('ats-file-info');
  if (fi) fi.style.display = 'none';
  var dz = document.getElementById('ats-dropzone');
  if (dz) { dz.classList.remove('ats-dz-loaded'); }
  var p = document.getElementById('ats-dz-primary');
  if (p) p.textContent = 'Drop resume here or click to upload';
  var inp = document.getElementById('ats-file');
  if (inp) inp.value = '';
}

function atsDragOver(e) { e.preventDefault(); var dz=document.getElementById('ats-dropzone'); if(dz)dz.classList.add('ats-dz-drag'); }
function atsDragLeave(e) { var dz=document.getElementById('ats-dropzone'); if(dz)dz.classList.remove('ats-dz-drag'); }
function atsDrop(e) {
  e.preventDefault();
  var dz=document.getElementById('ats-dropzone'); if(dz)dz.classList.remove('ats-dz-drag');
  var file = e.dataTransfer.files[0];
  if (!file) return;
  var fakeInput = { files: [file] };
  atsHandleFile(fakeInput);
}

function atsUpdateCharCount() {
  var ta = document.getElementById('ats-jd');
  var cc = document.getElementById('ats-char-count');
  if (ta && cc) cc.textContent = ta.value.length.toLocaleString() + ' characters';
}

async function atsSubmit() {
  if (!window._supabaseSession) { if (typeof _showSignInModal === 'function') _showSignInModal(); return; }

  var jd = (document.getElementById('ats-jd') || {}).value || '';
  if (jd.trim().length < 50) {
    var errEl = document.getElementById('ats-err');
    if (errEl) { errEl.textContent = 'Please paste a job description (at least 50 characters).'; errEl.style.display = 'block'; }
    return;
  }

  var errEl2 = document.getElementById('ats-err');
  if (errEl2) errEl2.style.display = 'none';

  var btn = document.getElementById('ats-submit-btn');
  if (btn) btn.disabled = true;

  document.getElementById('ats-loading').style.display = 'flex';
  atsAnimSteps();

  var sessionRes = await _sb.auth.getSession();
  var token = (sessionRes.data && sessionRes.data.session) ? sessionRes.data.session.access_token : SUPA_KEY;

  try {
    var body = {
      jobDescription: jd,
      jobTitle: (document.getElementById('ats-job-title') || {}).value || '',
    };
    if (_atsBase64) { body.resumeBase64 = _atsBase64; body.mimeType = _atsMime; }

    var resp = await fetch(EDGE_BASE + '/ats-scanner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(body),
    });

    atsClearSteps();
    document.getElementById('ats-loading').style.display = 'none';

    if (!resp.ok) {
      var eb = await resp.json();
      if (resp.status === 429) { _showRateLimitMsg(eb, 'ATS Scanner'); if (btn) btn.disabled = false; return; }
      throw new Error(eb.error || 'API error ' + resp.status);
    }

    var result = await resp.json();
    _updateUsageMeter('ats', result._usageInfo);
    atsRenderResults(result);

  } catch (err) {
    atsClearSteps();
    document.getElementById('ats-loading').style.display = 'none';
    if (btn) btn.disabled = false;
    var errEl3 = document.getElementById('ats-err');
    if (errEl3) { errEl3.textContent = 'Scan failed: ' + (err.message || 'Please try again.'); errEl3.style.display = 'block'; }
  }
}

function atsAnimSteps() {
  var steps = ['ats-s1','ats-s2','ats-s3','ats-s4'];
  var delays = [0, 3000, 6500, 10000];
  steps.forEach(function(id, i) {
    _atsStepTimers.push(setTimeout(function() {
      steps.forEach(function(s) { var e=document.getElementById(s); if(e)e.classList.remove('active'); });
      if (i > 0) { var prev=document.getElementById(steps[i-1]); if(prev)prev.classList.add('done'); }
      var cur = document.getElementById(id); if(cur)cur.classList.add('active');
    }, delays[i]));
  });
}
function atsClearSteps() { _atsStepTimers.forEach(clearTimeout); _atsStepTimers = []; }

function atsRenderResults(r) {
  document.getElementById('ats-form-section').style.display = 'none';
  var results = document.getElementById('ats-results');
  results.style.display = 'block';
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });

  var score = Math.max(0, Math.min(100, r.match_score || 0));
  var circ = 327;
  var offset = circ - (score / 100) * circ;
  var col = score >= 70 ? 'var(--gn)' : score >= 55 ? 'var(--lb)' : score >= 40 ? 'var(--am)' : 'var(--or)';
  var fg = document.getElementById('ats-ring-fg');
  if (fg) { fg.style.stroke = col; fg.style.strokeDashoffset = offset; }

  var numEl = document.getElementById('ats-ring-num');
  if (numEl) {
    numEl.textContent = '0';
    var target = score; var cur2 = 0; var step2 = Math.ceil(target / 40);
    var iv = setInterval(function() { cur2 = Math.min(cur2 + step2, target); numEl.textContent = cur2; if (cur2 >= target) clearInterval(iv); }, 30);
  }

  var mlEl = document.getElementById('ats-match-label'); if (mlEl) mlEl.textContent = r.match_label || '';
  var vEl  = document.getElementById('ats-verdict');     if (vEl)  vEl.textContent  = r.verdict || '';

  var arEl = document.getElementById('ats-apply-rec');
  var arClass = { 'Apply Now':'ats-apply-green', 'Apply With Strong Cover Letter':'ats-apply-teal', 'Upskill First (3-6 months)':'ats-apply-amber', 'Not Ready Yet':'ats-apply-red' };
  if (arEl) { arEl.textContent = r.apply_recommendation || ''; arEl.className = 'ats-apply-rec ' + (arClass[r.apply_recommendation] || 'ats-apply-teal'); }

  var mkEl = document.getElementById('ats-matched-kw');
  if (mkEl) mkEl.innerHTML = (r.matched_keywords || []).map(function(kw) { return '<span class="ats-kw-tag ats-kw-tag-match">'+_e(kw)+'</span>'; }).join('');

  var misEl = document.getElementById('ats-missing-kw');
  if (misEl) misEl.innerHTML = (r.missing_keywords || []).map(function(kw) { return '<span class="ats-kw-tag ats-kw-tag-miss">'+_e(kw)+'</span>'; }).join('');

  var strEl = document.getElementById('ats-strengths');
  if (strEl) strEl.innerHTML = (r.strengths || []).map(function(s) {
    return '<div class="ats-strength-item"><span class="ats-str-dot">&#9670;</span><div><div class="ats-str-area">'+_e(s.area)+'</div><div class="ats-str-note">'+_e(s.note)+'</div></div></div>';
  }).join('');

  var gapEl = document.getElementById('ats-skill-gaps');
  if (gapEl) gapEl.innerHTML = (r.skill_gaps || []).map(function(g) {
    var pClass = { critical:'ats-gap-critical', important:'ats-gap-important', 'nice-to-have':'ats-gap-nice' }[g.importance] || '';
    return '<div class="ats-gap-item"><span class="ats-gap-badge ' + pClass + '">'+_e(g.importance)+'</span><div><div class="ats-gap-skill">'+_e(g.skill)+'</div><div class="ats-gap-note">'+_e(g.note)+'</div></div></div>';
  }).join('');

  var recEl = document.getElementById('ats-recommendations');
  if (recEl) recEl.innerHTML = (r.recommendations || []).map(function(rec) {
    var pClass = { high:'ats-rec-high', med:'ats-rec-med', low:'ats-rec-low' }[rec.priority] || '';
    return '<div class="ats-rec-item"><span class="ats-rec-dot ' + pClass + '"></span><div><div class="ats-rec-action">'+_e(rec.action)+'</div><div class="ats-rec-detail">'+_e(rec.detail)+'</div></div></div>';
  }).join('');
}

function atsReset() {
  document.getElementById('ats-form-section').style.display = '';
  document.getElementById('ats-results').style.display = 'none';
  var btn = document.getElementById('ats-submit-btn');
  if (btn) btn.disabled = false;
  var jd = document.getElementById('ats-jd');
  if (jd) jd.value = '';
  atsRemoveFile();
  var errEl = document.getElementById('ats-err');
  if (errEl) errEl.style.display = 'none';
  atsUpdateCharCount();
}

_pageInits.ats = function() {
  var gateEl = document.getElementById('ats-pro-gate');
  var formSec = document.getElementById('ats-form-section');
  if (!_currentUser) {
    if (formSec) formSec.style.display = 'none';
    if (gateEl) {
      gateEl.style.display = 'block';
      gateEl.innerHTML = '<div class="pro-page-gate" style="position:relative;margin-bottom:0;">'
        + '<div class="ppg-lock">&#128274;</div>'
        + '<div class="ppg-body"><div class="ppg-tag">Sign In Required</div>'
        + '<div class="ppg-title">ATS Job Match Scanner</div>'
        + '<div class="ppg-desc">Sign in to access the ATS scanner. Free accounts get 3 scans per month. Pro accounts get 30 per month.</div></div>'
        + '<div class="ppg-actions"><button class="ppg-btn" onclick="openAuthModal(\'signin\')">Sign In &rarr;</button></div></div>';
    }
  } else {
    if (formSec) formSec.style.display = '';
    if (gateEl) gateEl.style.display = 'none';
    atsReset();
    var ta = document.getElementById('ats-jd');
    if (ta) ta.oninput = atsUpdateCharCount;
    _renderUsageMeter('ats', 'ats-usage-meter');
  }
};

// ─── SAVED ANALYSES (PROFILE) ──────────────────────────────────
var _saCache = {};
var _saFilter = 'all';
var _SA_TYPE_INFO = {
  roast:     { icon: '🔥', label: 'Resume Roast',   scoreLabel: 'Score',     pct: true },
  pivot:     { icon: '🔀', label: 'Career Pivot',   scoreLabel: 'Readiness', pct: true },
  ats:       { icon: '📊', label: 'ATS Scan',       scoreLabel: 'Match',     pct: true },
  interview: { icon: '🎤', label: 'Mock Interview', scoreLabel: 'Score',     pct: false },
};

function _saRender(filter) {
  _saFilter = filter || 'all';
  var bodyEl = document.getElementById('saved-analyses-body');
  if (!bodyEl) return;

  var items = Object.values(_saCache).sort(function(a, b) {
    return new Date(b.created_at) - new Date(a.created_at);
  });
  var filtered = _saFilter === 'all' ? items : items.filter(function(i) { return i.type === _saFilter; });

  var filterDefs = [
    { key: 'all', label: 'All' },
    { key: 'roast', label: '🔥 Roast' },
    { key: 'pivot', label: '🔀 Pivot' },
    { key: 'ats', label: '📊 ATS' },
    { key: 'interview', label: '🎤 Interview' },
  ];
  var filterHtml = '<div class="sa-filters">' + filterDefs.map(function(f) {
    return '<button class="sa-filter-btn' + (_saFilter === f.key ? ' active' : '') + '" onclick="_saRender(\'' + f.key + '\')">' + f.label + '</button>';
  }).join('') + '</div>';

  if (filtered.length === 0) {
    var typeLabel = (_saFilter !== 'all' && _SA_TYPE_INFO[_saFilter]) ? _SA_TYPE_INFO[_saFilter].label + ' ' : '';
    bodyEl.innerHTML = filterHtml + '<p style="font-size:.78rem;color:var(--mt);padding:8px 0;">No ' + typeLabel + 'analyses saved yet.</p>';
    return;
  }

  var listHtml = filtered.map(function(item) {
    var info = _SA_TYPE_INFO[item.type] || { icon: '📄', label: item.type, scoreLabel: 'Score', pct: true };
    var scoreHtml = item.score != null ? '<span class="sa-score">' + item.score + (info.pct ? '%' : '/10') + '</span>' : '';
    var dateStr = new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return '<div class="sa-item" onclick="openSavedAnalysis(\'' + item.id + '\')" title="Click to view full analysis">'
      + '<span class="sa-type-icon">' + info.icon + '</span>'
      + '<div class="sa-body"><div class="sa-title">' + _e(item.title || info.label) + '</div><div class="sa-meta">' + info.label + ' &middot; ' + dateStr + '</div></div>'
      + scoreHtml
      + '<button class="sa-del" title="Delete this analysis" aria-label="Delete this analysis" onclick="event.stopPropagation();deleteSavedAnalysis(\'' + item.id + '\')">\u2715</button>'
      + '</div>';
  }).join('');

  bodyEl.innerHTML = filterHtml + '<div class="sa-scroll-wrap"><div class="sa-list">' + listHtml + '</div></div>';
}

function loadSavedAnalyses() {
  if (typeof _currentUser === 'undefined' || !_currentUser) return;
  if (typeof _sb === 'undefined') return;

  var bodyEl = document.getElementById('saved-analyses-body');
  if (!bodyEl) return;

  bodyEl.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">Loading&hellip;</p>';

  _sb.from('saved_analyses')
    .select('id, type, title, score, meta, result, created_at')
    .eq('user_id', _currentUser.id)
    .order('created_at', { ascending: false })
    .limit(50)
    .then(function(res) {
      if (res.error || !res.data || res.data.length === 0) {
        bodyEl.innerHTML = '<p style="font-size:.78rem;color:var(--mt);line-height:1.6;">No saved analyses yet. Use <strong style="color:var(--tx);cursor:pointer;" onclick="showPage(\'roaster\')">Resume Roaster</strong>, <strong style="color:var(--tx);cursor:pointer;" onclick="showPage(\'pivot\')">Career Pivot Advisor</strong>, <strong style="color:var(--tx);cursor:pointer;" onclick="showPage(\'ats\')">ATS Scanner</strong>, or <strong style="color:var(--tx);cursor:pointer;" onclick="showPage(\'mock\')">AI Mock Interview</strong> to generate your first analysis.</p>';
        return;
      }
      _saCache = {};
      _saFilter = 'all';
      res.data.forEach(function(item) { _saCache[item.id] = item; });
      _saRender('all');
    });
}

function openSavedAnalysis(id) {
  var item = _saCache[id];
  if (!item || !item.result) return;
  var type = item.type;
  var result = item.result;
  var meta = item.meta || {};

  if (type === 'roast') {
    showPage('roaster');
    setTimeout(function() {
      rRenderResults(result, meta.domain || '', meta.tier || '');
    }, 150);
  } else if (type === 'pivot') {
    showPage('pivot');
    setTimeout(function() {
      renderPivotResults(result, meta.fromTitle || 'Previous Role', meta.toTitle || 'Target Role', false);
    }, 150);
  } else if (type === 'ats') {
    showPage('ats');
    setTimeout(function() {
      atsRenderResults(result);
    }, 150);
  } else if (type === 'interview') {
    showPage('mock');
    setTimeout(function() {
      if (typeof _mock !== 'undefined') {
        _mock.qaHistory = result.qaHistory || [];
      }
      _mockTransitionTo('scorecard');
      _mockRenderScorecard(result);
    }, 150);
  }
}

// Wire loadSavedAnalyses into profile page init
_pageInits.profile = (function(_orig) {
  return function() {
    if (_orig) _orig();
    loadSavedAnalyses();
  };
})(_pageInits.profile);

// ─── YOUR DATA: download, delete saved items, delete account ─────────────────
var _ydKind = null;

function _ydStatus(text, isErr) {
  var el = document.getElementById('yd-status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('yd-status--err', !!isErr);
}

function deleteSavedAnalysis(id) {
  if (!_currentUser || typeof _sb === 'undefined') return;
  _sb.from('saved_analyses').delete().eq('id', id).eq('user_id', _currentUser.id).then(function(res) {
    if (res.error) { showToast('Could not delete that analysis. Please try again.'); return; }
    delete _saCache[id];
    if (Object.keys(_saCache).length === 0) loadSavedAnalyses(); else _saRender(_saFilter);
    showToast('Analysis deleted.');
  });
}

function downloadMyData() {
  if (!_currentUser || typeof _sb === 'undefined') return;
  var uid = _currentUser.id;
  var btn = document.getElementById('yd-export');
  if (btn) { btn.disabled = true; btn.textContent = 'Preparing\u2026'; }
  _ydStatus('');
  var q = function(table, col) {
    return _sb.from(table).select('*').eq(col, uid).then(function(r) { return r.error ? { error: r.error.message } : r.data; });
  };
  Promise.all([
    q('profiles', 'id'), q('saved_analyses', 'user_id'), q('advisor_sessions', 'user_id'), q('cert_progress', 'user_id'),
    q('challenge_streaks', 'id'), q('feature_usage', 'user_id'), q('feedback_items', 'user_id'),
    q('feedback_comments', 'user_id'), q('feedback_votes', 'user_id')
  ]).then(function(r) {
    var local = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('isd_') === 0) local[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    var out = {
      exported_at: new Date().toISOString(),
      account: { id: uid, email: _currentUser.email, created_at: _currentUser.created_at },
      profile: r[0], saved_analyses: r[1], cipher_conversations: r[2], certification_progress: r[3],
      challenge_streak: r[4], monthly_usage: r[5], feedback_posts: r[6], feedback_comments: r[7], feedback_votes: r[8],
      browser_storage: local
    };
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'infosecdeck-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
    _ydStatus('Your data was downloaded.');
  }).catch(function() {
    _ydStatus('Could not prepare your data. Please try again or email hello@infosecdeck.com.', true);
  }).then(function() {
    if (btn) { btn.disabled = false; btn.textContent = 'Download'; }
  });
}

function ydAsk(kind) {
  _ydKind = kind;
  var texts = {
    analyses: 'Delete every saved analysis? This cannot be undone.',
    chats: 'Delete every Cipher conversation? This cannot be undone.',
    account: 'This permanently deletes your account, profile, saved results, conversations, progress and feedback posts, and cancels any active subscription. A Lifetime plan or one-time purchase ends and is not refunded automatically. Type DELETE to confirm.'
  };
  var box = document.getElementById('yd-confirm');
  var input = document.getElementById('yd-confirm-input');
  document.getElementById('yd-confirm-text').textContent = texts[kind] || '';
  input.value = '';
  input.style.display = kind === 'account' ? '' : 'none';
  box.style.display = '';
  _ydStatus('');
  (kind === 'account' ? input : document.getElementById('yd-confirm-go')).focus();
}

function ydCancel() {
  _ydKind = null;
  var box = document.getElementById('yd-confirm');
  if (box) box.style.display = 'none';
}

function ydRun() {
  var kind = _ydKind;
  if (!kind || !_currentUser || typeof _sb === 'undefined') return;
  var uid = _currentUser.id;
  if (kind === 'account') {
    if (document.getElementById('yd-confirm-input').value.trim() !== 'DELETE') { _ydStatus('Type DELETE to confirm.', true); return; }
    _ydStatus('Deleting your account\u2026');
    _sb.auth.getSession().then(function(res) {
      var token = (res.data && res.data.session) ? res.data.session.access_token : '';
      return fetch(EDGE_BASE + '/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
        body: JSON.stringify({ confirm: 'DELETE' })
      }).then(function(r) { return r.json().then(function(d) { return { ok: r.ok && d.ok, error: d.error }; }); });
    }).then(function(out) {
      if (!out.ok) { _ydStatus(out.error || 'Could not delete the account. Please email hello@infosecdeck.com.', true); return; }
      try {
        Object.keys(localStorage).forEach(function(k) { if (k.indexOf('isd_') === 0 && k !== 'isd_cookie_consent') localStorage.removeItem(k); });
      } catch (e) {}
      Promise.resolve(_sb.auth.signOut({ scope: 'local' })).catch(function() {}).then(function() {
        ydCancel();
        showPage('home');
        showToast('Your account has been deleted.');
      });
    }).catch(function() {
      _ydStatus('Network error. Please try again.', true);
    });
    return;
  }
  var table = kind === 'analyses' ? 'saved_analyses' : 'advisor_sessions';
  _ydStatus('Deleting\u2026');
  _sb.from(table).delete().eq('user_id', uid).then(function(res) {
    if (res.error) { _ydStatus('Could not delete. Please try again.', true); return; }
    ydCancel();
    _ydStatus(kind === 'analyses' ? 'Saved analyses deleted.' : 'Cipher conversations deleted.');
    if (kind === 'analyses') loadSavedAnalyses();
  });
}

// ─── OTP USAGE COUNTER ────────────────────────────────────────
function _renderOtpUsage(product, limit) {
  if (_isPro()) return;
  var p = {};
  try { p = JSON.parse(localStorage.getItem('isd_profile') || '{}'); } catch(e) {}
  var purchases = p.purchases || {};
  if (!purchases['otp_' + product]) return;
  var used = purchases['otp_' + product + '_used'] || 0;
  var remaining = limit - used;
  var elId = product + '-otp-usage';
  var existing = document.getElementById(elId);
  if (!existing) {
    var container = document.getElementById('page-' + (product === 'roaster' ? 'roaster' : 'pivot'));
    if (!container) return;
    var usageEl = document.createElement('div');
    usageEl.id = elId;
    usageEl.className = 'otp-usage-banner';
    container.insertBefore(usageEl, container.firstChild);
    existing = usageEl;
  }
  var color = remaining <= 1 ? 'var(--rd)' : remaining <= 2 ? 'var(--am)' : 'var(--lb)';
  existing.innerHTML = '<span style="color:' + color + ';font-weight:700;">' + remaining + ' of ' + limit + ' uses remaining</span>'
    + (remaining === 0 ? ' &mdash; <a onclick="showPage(\'pricing\')" style="color:var(--lb);cursor:pointer;">Upgrade to Pro for a higher limit</a>' : '');
}

_pageInits.roaster = (function(_orig) {
  return function() { if (_orig) _orig(); _renderOtpUsage('roaster', 5); _renderUsageMeter('roaster', 'roaster-usage-meter'); };
})(_pageInits.roaster);

_pageInits.pivot = (function(_orig) {
  return function() { if (_orig) _orig(); _renderOtpUsage('pivot', 3); _renderUsageMeter('pivot', 'pivot-usage-meter'); };
})(_pageInits.pivot);

_pageInits.jobfit = (function(_orig) {
  return function() { if (_orig) _orig(); _renderUsageMeter('jobfit', 'jfa-usage-meter'); };
})(_pageInits.jobfit || null);

// ─── MONTHLY USAGE METER ─────────────────────────────────────────────────
var _usageMeterCache = {};

function _renderUsageMeter(feature, elId) {
  var el = document.getElementById(elId);
  if (!el) return;
  if (!_currentUser || typeof _sb === 'undefined') { el.style.display = 'none'; return; }

  var cached = _usageMeterCache[feature];
  if (cached && cached.ts && (Date.now() - cached.ts) < 30000) {
    _drawUsageMeter(el, feature, cached.used, cached.limit);
    return;
  }

  var isPro = _isPro();
  var limit = isPro ? 30 : 3;
  var monthKey = new Date().toISOString().slice(0, 7);

  _sb.from('feature_usage')
    .select('count')
    .eq('user_id', _currentUser.id)
    .eq('feature', feature)
    .eq('month_key', monthKey)
    .maybeSingle()
    .then(function(res) {
      var used = (res.data && res.data.count) ? res.data.count : 0;
      _usageMeterCache[feature] = { used: used, limit: limit, ts: Date.now() };
      _drawUsageMeter(el, feature, used, limit);
    })
    .catch(function() { el.style.display = 'none'; });
}

function _drawUsageMeter(el, feature, used, limit) {
  // Meters are hidden from UI — usage is tracked silently in cache for rate limiting logic
  el.style.display = 'none';
  // Cache is already set by _renderUsageMeter before calling this function
}

function _updateUsageMeter(feature, usageInfo) {
  if (!usageInfo) return;
  _usageMeterCache[feature] = { used: usageInfo.used, limit: usageInfo.limit, ts: Date.now() };
  // Meters are hidden; cache update is sufficient
}

function _showRateLimitMsg(errData, featureName) {
  var plan = errData.plan || 'free';
  var limit = errData.limit || (plan === 'pro' ? 30 : 3);
  if (plan === 'pro') {
    showToast('You\'ve reached your Pro limit of ' + limit + ' ' + featureName + ' runs this month. Resets on the 1st.');
    return;
  }
  // Free user hit limit — show persistent upgrade notification card
  var existing = document.getElementById('rate-limit-notice');
  if (existing) existing.remove();
  var notice = document.createElement('div');
  notice.id = 'rate-limit-notice';
  notice.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;background:#1e2738;border:1px solid rgba(255,92,92,.35);border-radius:12px;padding:18px 22px;max-width:420px;width:calc(100% - 48px);box-shadow:0 8px 32px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:10px;';
  notice.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">'
    + '<div><div style="font-weight:700;color:#ff5c5c;font-size:.9rem;">Monthly limit reached</div>'
    + '<div style="font-size:.8rem;color:#94a3b8;margin-top:4px;">You\'ve used all ' + limit + ' free ' + featureName + ' runs this month. Pro members get 30 runs/month.</div></div>'
    + '<button onclick="document.getElementById(\'rate-limit-notice\').remove()" style="background:none;border:none;color:#8197ae;cursor:pointer;font-size:1.1rem;line-height:1;padding:2px 4px;flex-shrink:0;">&times;</button>'
    + '</div>'
    + '<div style="display:flex;gap:10px;">'
    + '<button onclick="showPage(\'pricing\');document.getElementById(\'rate-limit-notice\').remove();" style="flex:1;background:#3b82f6;color:#fff;border:none;border-radius:8px;padding:9px 14px;font-weight:700;font-size:.8rem;cursor:pointer;">Upgrade to Pro &rarr;</button>'
    + '<button onclick="document.getElementById(\'rate-limit-notice\').remove()" style="flex:0;background:rgba(255,255,255,.06);color:#94a3b8;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:9px 14px;font-size:.8rem;cursor:pointer;">Dismiss</button>'
    + '</div>';
  document.body.appendChild(notice);
}

// ─── ADMIN USAGE PANEL ────────────────────────────────────────────────────
function _renderAdminUsage() {
  var el = document.getElementById('admin-usage-panel');
  if (!el || !_currentUser) return;

  el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">Loading usage data&hellip;</p>';

  _sb.auth.getSession().then(function(sessionRes) {
    var token = sessionRes.data && sessionRes.data.session ? sessionRes.data.session.access_token : null;
    if (!token) { el.innerHTML = '<p style="color:var(--rd);font-size:.78rem;">Not authenticated.</p>'; return; }
    return fetch(EDGE_BASE + '/admin-usage', {
      headers: { 'Authorization': 'Bearer ' + token }
    }).then(function(r) { return r.json(); }).then(function(data) {
    var errMsg = data.error || data.msg || data.message;
    if (errMsg) { el.innerHTML = '<p style="color:var(--rd);font-size:.78rem;">Error: ' + _e(errMsg) + '</p>'; return; }

    var users = data.users || [];
    var totals = data.totals || {};

    var monthLabel = 'current month';
    if (data.month) {
      var monthParts = data.month.split('-');
      if (monthParts.length === 2) {
        try { monthLabel = new Date(Number(monthParts[0]), Number(monthParts[1]) - 1).toLocaleString('default', {month:'long', year:'numeric'}); }
        catch(e) { monthLabel = data.month; }
      } else { monthLabel = data.month; }
    }

    if (users.length === 0) {
      el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">No AI feature usage recorded for ' + monthLabel + '.</p>';
      return;
    }

    var html = '<div class="au-header"><strong style="color:var(--lb);">AI Feature Usage — ' + monthLabel + '</strong>'
      + '<span class="au-totals">Totals: Roaster ' + (totals.roaster||0) + ' · Pivot ' + (totals.pivot||0) + ' · ATS ' + (totals.ats||0) + ' · JobFit ' + (totals.jobfit||0) + '</span></div>'
      + '<div class="au-table-wrap"><table class="au-table">'
      + '<thead><tr><th>User</th><th>Plan</th><th>Roaster</th><th>Pivot</th><th>ATS</th><th>Job Fit</th><th>Total</th></tr></thead><tbody>';

    users.forEach(function(u) {
      var planBadge = u.plan === 'pro' ? '<span class="au-pro">Pro</span>' : '<span class="au-free">Free</span>';
      html += '<tr>'
        + '<td class="au-email">' + (u.username ? '<strong>' + u.username + '</strong><br>' : '') + '<span style="color:var(--mt);font-size:.72rem;">' + u.email + '</span></td>'
        + '<td>' + planBadge + '</td>'
        + '<td class="au-num">' + u.roaster + '</td>'
        + '<td class="au-num">' + u.pivot + '</td>'
        + '<td class="au-num">' + u.ats + '</td>'
        + '<td class="au-num">' + u.jobfit + '</td>'
        + '<td class="au-num au-total">' + u.total + '</td>'
        + '</tr>';
    });

    html += '</tbody></table></div>';
    el.innerHTML = html;
    }).catch(function(err) {
      el.innerHTML = '<p style="color:var(--rd);font-size:.78rem;">Failed to load usage data.</p>';
    });
  }).catch(function() {
    el.innerHTML = '<p style="color:var(--rd);font-size:.78rem;">Failed to load usage data.</p>';
  });
}

_pageInits.profile = (function(_orig) {
  return function() {
    if (_orig) _orig();
    if (typeof isAdmin === 'function' && isAdmin()) {
      _renderAdminUsage();
      _renderBlogAdminPanel();
    }
  };
})(_pageInits.profile);

// ─── CERT ROI CALCULATOR (v33) ────────────────────────────────────────────
var CERT_STUDY_HOURS = {
  'tier-entry':     {min:40,  max:80},
  'tier-mid':       {min:80,  max:150},
  'tier-senior':    {min:120, max:200},
  'tier-principal': {min:150, max:250},
  'tier-exec':      {min:100, max:180}
};
var CERT_TIER_BONUS = {
  'tier-entry':     0.06,
  'tier-mid':       0.09,
  'tier-senior':    0.12,
  'tier-principal': 0.15,
  'tier-exec':      0.18
};
function _normCertKey(k) { return k.replace(/-/g,'_'); }

function initCertROI() {
  var sel = document.getElementById('crt-select');
  if(!sel || sel.options.length > 1) return;
  // Sort alphabetically by cert name (company name comes first in cert names, e.g. "CompTIA Security+")
  // CERTS also holds alias ids that point at the same record; list each cert once.
  var keys = Object.keys(CERTS).filter(function(k, i, all){
    return all.findIndex(function(o){ return CERTS[o] === CERTS[k]; }) === i;
  }).sort(function(a,b){
    return CERTS[a].name.localeCompare(CERTS[b].name);
  });
  keys.forEach(function(k){
    var opt = document.createElement('option');
    opt.value = k;
    // Display format: "CompTIA Security+ · Mid"
    var tierLabel = CERTS[k].tier ? CERTS[k].tier.split(' ')[0] : '';
    opt.textContent = CERTS[k].name + (tierLabel ? ' · ' + tierLabel : '');
    sel.appendChild(opt);
  });
}

function calcCertROI() {
  var sel     = document.getElementById('crt-select');
  var results = document.getElementById('crt-results');
  var detail  = document.getElementById('crt-detail');
  if(!sel || !sel.value) {
    if(results) results.style.display = 'none';
    if(detail)  detail.innerHTML = '';
    return;
  }
  var cert = CERTS[sel.value];
  if(!cert) return;

  // Exam cost — parse "$NNN" from issuer string
  var costMatch = cert.issuer ? cert.issuer.match(/\$[\d,]+/) : null;
  var examCost  = costMatch ? parseInt(costMatch[0].replace(/[$,]/g,'')) : 0;

  // Salary bonus — prefer CERT_BONUSES lookup, fall back to tier estimate
  var normKey  = _normCertKey(sel.value);
  var bonusPct = (typeof CERT_BONUSES !== 'undefined' && CERT_BONUSES[normKey])
               || CERT_TIER_BONUS[cert.tierClass] || 0.07;

  // Study hours by tier
  var sh = CERT_STUDY_HOURS[cert.tierClass] || {min:80, max:140};

  // ROI math
  var baseSalary  = 105000;
  var annualLift  = baseSalary * bonusPct;
  var monthlyLift = annualLift / 12;
  var monthsROI   = (examCost > 0 && monthlyLift > 0) ? Math.ceil(examCost / monthlyLift) : 0;

  // Job demand heuristic
  var tags    = cert.tags || [];
  var hasDod  = tags.some(function(t){ return t.indexOf('DoD') >= 0; });
  var hasHR   = tags.some(function(t){ return t.indexOf('HR filter') >= 0; });
  var domainCount = cert.domains ? cert.domains.length : 1;
  var demand;
  if(hasDod && hasHR)                demand = {label:'Very High', cls:'crt-demand-vhigh'};
  else if(hasDod || hasHR || bonusPct >= 0.12) demand = {label:'High',      cls:'crt-demand-high'};
  else if(bonusPct >= 0.09 || domainCount >= 3) demand = {label:'Medium',    cls:'crt-demand-med'};
  else                               demand = {label:'Growing',  cls:'crt-demand-grow'};

  // Render metrics
  var costEl = document.getElementById('crt-cost');
  var liftEl = document.getElementById('crt-lift');
  var roiEl  = document.getElementById('crt-roi');
  var hrEl   = document.getElementById('crt-hours');
  var demEl  = document.getElementById('crt-demand');
  if(costEl) costEl.textContent = examCost > 0 ? ('$' + examCost.toLocaleString()) : 'Varies';
  if(liftEl) { liftEl.textContent = '+' + Math.round(bonusPct * 100) + '%'; liftEl.className = 'crt-metric-val crt-green'; }
  if(roiEl)  roiEl.textContent   = monthsROI > 0 ? (monthsROI + ' mo') : 'N/A';
  if(hrEl)   hrEl.textContent    = sh.min + '\u2013' + sh.max + ' hrs';
  if(demEl)  { demEl.textContent = demand.label; demEl.className = 'crt-metric-val ' + demand.cls; }

  // Render detail line
  if(detail) {
    var liftAmt = Math.round(annualLift / 100) * 100;
    var roiStr  = monthsROI > 0
      ? 'recover the exam cost in ~<strong>' + monthsROI + ' months</strong> of salary benefit'
      : 'exact ROI unavailable (exam cost data missing)';
    var intro = examCost > 0
      ? 'At $' + examCost.toLocaleString() + ' exam cost, you\u2019ll ' + roiStr + '.'
      : 'Exam cost varies \u2014 check the issuer\'s site for current pricing.';
    detail.innerHTML = '<span class="crt-detail-text">Based on a $105K mid-market baseline \u2014 estimated <strong>+$' + liftAmt.toLocaleString() + '/yr</strong> salary lift. ' + intro + '</span>';
  }
  if(results) results.style.display = '';
}

// Hook into certs page init
_pageInits.certs = (function(_orig){
  return function(){ _orig(); initCertROI(); };
})(_pageInits.certs);

// ─── TRAINING PAGE ─────────────────────────────────────────────────────────
var TRAINING = ISD_DATA.training;

var _tFilter = 'all';

function filterTraining(cat) {
  _tFilter = cat;
  document.querySelectorAll('.t-filter-btn').forEach(function(b) {
    b.classList.toggle('active', b.getAttribute('data-cat') === cat);
  });
  renderTraining(cat);
}

function toggleTrainingCard(id) {
  var el = document.querySelector('.tcard[data-id="' + id + '"]');
  if(!el) return;
  el.classList.toggle('tcard-open');
}

function renderTraining(filter) {
  var list = document.getElementById('training-list');
  if(!list) return;
  var f = filter || _tFilter || 'all';
  var items = TRAINING.filter(function(t) {
    if(f === 'all') return true;
    if(f === 'featured') return t.featured;
    if(f === 'degree') return t.cat === 'degree-bachelor' || t.cat === 'degree-master';
    return t.cat === f;
  });
  var catColors = { cert:'rgba(0,224,122,.12)', 'degree-bachelor':'rgba(59,130,246,.12)', 'degree-master':'rgba(245,158,11,.12)', bootcamp:'rgba(249,115,22,.12)', platform:'rgba(56,189,248,.12)' };
  var catTx = { cert:'var(--gn)', 'degree-bachelor':'var(--bl)', 'degree-master':'var(--am)', bootcamp:'var(--or)', platform:'var(--lb)' };
  var catLabel = { cert:'Certificate', 'degree-bachelor':'Bachelor\'s', 'degree-master':'Master\'s', bootcamp:'Bootcamp', platform:'Platform' };
  if(!items.length) {
    list.innerHTML = '<div style="padding:24px;text-align:center;font-size:.8rem;color:var(--mt);">No programs in this category.</div>';
    return;
  }
  list.innerHTML = items.map(function(t) {
    var bg = catColors[t.cat] || 'rgba(255,255,255,.06)';
    var tx = catTx[t.cat] || 'var(--mt)';
    var lbl = catLabel[t.cat] || t.cat;
    var pill = t.duration ? '<span class="tcard-pill">' + t.duration + '</span>' : '';
    var featBadge = t.featured ? '<span class="tcard-featured-badge">★ Pick</span>' : '';
    var ctaText = (t.aff ? '★ ' : '') + (t.ctaLabel || 'Learn More →');
    var rel = 'noopener' + (t.aff ? ' sponsored' : '');
    return '<div class="tcard" data-id="' + t.id + '" onclick="toggleTrainingCard(\'' + t.id + '\')">'
      + '<div class="tcard-header">'
      + '<span class="tcard-icon">' + (t.icon||'📋') + '</span>'
      + '<div class="tcard-info"><div class="tcard-name">' + t.name + featBadge + '</div><div class="tcard-inst">' + t.inst + ' · ' + t.format + '</div></div>'
      + '<div class="tcard-meta"><span class="tcard-cat" style="background:' + bg + ';color:' + tx + ';">' + lbl + '</span>' + pill + '</div>'
      + '<span class="tcard-arrow">▾</span>'
      + '</div>'
      + '<div class="tcard-body">'
      + '<div class="tcard-facts"><span><b>Cost</b> ' + (t.cost || 'See program site') + '</span>'
      + (t.duration ? '<span><b>Length</b> ' + t.duration + '</span>' : '') + '</div>'
      + '<div class="tcard-desc">' + t.desc + '</div>'
      + ((t.tags || []).length ? '<div class="tcard-tags">' + t.tags.map(function(g) { return '<span class="tcard-tag">' + g + '</span>'; }).join('') + '</div>' : '')
      + '<a class="tcard-cta" href="' + t.url + '" target="_blank" rel="' + rel + '" onclick="event.stopPropagation()">' + ctaText + '</a>'
      + '</div></div>';
  }).join('');
}

_pageInits.training = function() { renderTraining(_tFilter); };

// ─── ROLE READINESS RADAR (v33) ───────────────────────────────────────────
var RADAR_DIMS = ['tech','certs','domain','handson','comms','exp'];
var RADAR_DIM_LABELS = ['Technical\nSkills','Certifications','Domain\nKnowledge','Hands-on\nPractice','Communication','Experience'];
// Importance weights: Experience and hands-on practice matter most; certs alone are least predictive
var RADAR_WEIGHTS = { tech: 1.5, certs: 0.75, domain: 1.25, handson: 2.0, comms: 1.0, exp: 2.5 };
var RADAR_WEIGHT_LABELS = { tech: 'High', certs: 'Low', domain: 'Medium', handson: 'Very High', comms: 'Medium', exp: 'Critical' };

// Until the member moves a slider (or has saved values) the chart shows only the target, not a made-up profile.
var _radarTouched = false;
var _radarCertsManual = false;

// Target scores per role [tech, certs, domain, handson, comms, exp]
var RADAR_TARGETS = {
  soc:  [6, 5, 5, 5, 6, 3],
  de:   [8, 6, 7, 7, 6, 5],
  ir:   [7, 6, 7, 8, 7, 5],
  ti:   [6, 5, 8, 6, 8, 4],
  pt:   [9, 7, 8, 9, 7, 5],
  rt:   [9, 7, 8, 9, 8, 7],
  cs:   [8, 7, 7, 8, 6, 5],
  se:   [8, 6, 7, 7, 6, 5],
  sa:   [8, 8, 9, 8, 8, 8],
  iam:  [6, 6, 6, 6, 6, 4],
  vm:   [7, 5, 6, 6, 6, 4],
  grc:  [4, 7, 7, 4, 8, 5],
  as:   [8, 5, 7, 8, 6, 5],
  ciso: [7, 9, 9, 6, 9, 9],
  ma:   [8, 5, 7, 8, 6, 4],
  risk: [4, 7, 7, 4, 7, 5],
  aise: [8, 6, 8, 7, 7, 4],
  mlrt: [9, 6, 9, 9, 7, 5],
  aits: [7, 5, 8, 6, 8, 4],
  mlsec: [7, 6, 7, 7, 6, 4]
};

var RADAR_ADVICE = {
  tech: {
    low: 'Build hands-on skills via TryHackMe, HackTheBox, or a home lab. Focus on tools specific to your target role.',
    med: 'Deepen expertise in the tools your target role uses daily — Splunk, Burp Suite, Wireshark, etc.',
    high: 'Strong technical foundation — focus on advanced techniques and breadth of exposure.'
  },
  certs: {
    low: 'Start with CompTIA Security+ or a role-aligned entry cert tracked in your Cert Tracker.',
    med: 'Pursue an intermediate cert that aligns with your target domain (e.g. CySA+, PNPT, AWS Security).',
    high: 'Solid cert portfolio — consider expert-level creds like OSCP, CISSP, or GREM.'
  },
  domain: {
    low: 'Study the security domains in the Security Domains Explorer — focus on your target role\'s home domain first.',
    med: 'Deepen knowledge in the specific domain your target role operates in. Read threat reports, framework docs.',
    high: 'Broad domain knowledge — now specialize. Depth in 1–2 areas sets you apart.'
  },
  handson: {
    low: 'Set up a home lab, join CTFs (picoCTF, HackTheBox), or contribute to open-source security projects.',
    med: 'Seek internships, bug bounties, or internal security projects. Real environments beat simulations.',
    high: 'Strong practical experience — make sure it\'s clearly quantified on your resume.'
  },
  comms: {
    low: 'Practice writing technical write-ups, incident reports, or a security blog. Communication is a force multiplier.',
    med: 'Develop executive communication: translate technical findings into business risk language.',
    high: 'Strong communicator — leverage this to lead projects, mentor others, and build your brand.'
  },
  exp: {
    low: 'Adjacent IT roles count — help desk, NOC, or IT admin all build pipeline experience.',
    med: 'Seek stretch assignments, cross-functional security projects, or a job change into a security-adjacent role.',
    high: 'Strong experience base — document scope, scale, and business impact on your resume.'
  }
};

// Role-relevant cert keys for each target role
var RADAR_CERT_MAP = {
  soc:   ['sec-plus','cysa','splunk-core','splunk-es','isc2-cc','gcia','gcih','sscp','az900'],
  de:    ['sec-plus','cysa','gcia','gcih','splunk-es','splunk-core'],
  ir:    ['gcih','gcfe','gcfa','sec-plus','cysa','ceh'],
  ti:    ['cysa','sec-plus','gcti','gnfa','gcia'],
  pt:    ['ejpt','ceh','pnpt','oscp','bscp','pentest-plus','gwapt','gpen','ecppt'],
  rt:    ['oscp','crto','osed','osce3','gxpn','gpen','ceh'],
  cs:    ['aws-pro','aws-sec','az500','gcp-ace','gcp-sec','ccsp','ccsk','aws-saa'],
  se:    ['sec-plus','cysa','az500','aws-sec','sscp','cissp'],
  sa:    ['cissp','cism','sabsa','togaf','ccsp','aws-sec','az500'],
  iam:   ['sec-plus','sc300','az900','okta-pro','okta-admin','cyberark-def','sailpoint','sc900','ciam','cimp','cige','cist','eiama','ping-pro','cissp'],
  vm:    ['sec-plus','cysa','aws-saa','az900'],
  grc:   ['cism','cisa','crisc','cissp','iso-li','iso27001-la','cgrc'],
  as:    ['bscp','gwapt','gweb','csslp','oscp','ejpt','ewapt'],
  ciso:  ['cissp','cism','cisa','crisc','cciso','ccsp','iso27001-la'],
  ma:    ['grem','gcfe','gcfa','cellebrite'],
  risk:  ['crisc','cism','cisa','cgrc','iso-li','aws-saa'],
  aise:  ['comptia-secaiplus','aws-aif','aws-aip','az900','aws-ml','google-ml','ai-102','ai-900'],
  mlrt:  ['oscp','osai','goaa','comptia-secaiplus','grem','ejpt','ceh'],
  aits:  ['comptia-secaiplus','aigp','ai-102','iso-42001-li','isaca-ai'],
  mlsec: ['comptia-secaiplus','aws-ml','az500','gaiops'],
};

// General Security certs that count toward ALL roles
var RADAR_GENERAL_CERTS = ['sec-plus','net-plus','cysa','casp','isc2-cc','sscp','cissp','ceh','gcih','gcia','gsec'];

// Maps role keys to role groups for guide text selection
var RADAR_ROLE_GROUPS = {
  soc:['soc','de','ti'],
  ir:['ir','ma'],
  pt:['pt','rt'],
  cloud:['cs'],
  iam:['iam'],
  grc:['grc','risk','vm'],
  appsec:['as'],
  ai:['aise','mlrt','aits','mlsec'],
  exec:['ciso','sa','se'],
};

// Role-specific guide content per dimension (tech, handson, domain)
var RADAR_GUIDE_OVERRIDES = {
  tech: {
    soc:    [['1–3','Know what a SIEM is; familiar with basic log concepts'],['4–6','Comfortable with Splunk or QRadar; can triage alerts, write basic correlation rules'],['7–8','Tune detection logic, automate response playbooks, query across multiple data sources'],['9–10','Expert-level threat hunting; builds custom analytics; recognized practitioner']],
    ir:     [['1–3','Know the IR lifecycle in theory; limited tooling experience'],['4–6','Use FTK Imager or Autopsy for disk triage; basic Volatility memory analysis'],['7–8','Full DFIR toolkit mastery; analyze memory, network, and host artifacts under time pressure'],['9–10','Leads major breach response; develops proprietary tooling or methodology']],
    pt:     [['1–3','Know what pen testing is; can run basic Nmap scans'],['4–6','Comfortable with Burp Suite, Metasploit basics, and manual web testing'],['7–8','Custom exploits, C2 framework operation, bypassing common defenses'],['9–10','Novel vulnerability research; advanced implant development; recognized CVEs']],
    cloud:  [['1–3','Basic cloud console familiarity; limited security configuration'],['4–6','Configure AWS/Azure/GCP security controls, IAM policies, and logging (CloudTrail, Security Hub)'],['7–8','CSPM tool expertise, IaC security (Terraform/CDK), multi-cloud threat detection'],['9–10','Cloud security architecture authority; leads large-scale cloud security programs']],
    iam:    [['1–3','Basic Active Directory or LDAP concepts; understand what SSO means'],['4–6','Administer Okta or Azure AD; configure MFA, SSO, and basic RBAC'],['7–8','SailPoint/CyberArk/BeyondTrust proficiency; design PAM workflows and governance processes'],['9–10','Enterprise IAM program design; deep expertise in federation, governance, and lifecycle management']],
    grc:    [['1–3','Familiar with NIST and ISO frameworks conceptually; no hands-on audit work'],['4–6','Can conduct a gap assessment against NIST CSF or ISO 27001; documenting controls'],['7–8','Lead audits and risk assessments; fluent with GRC platforms (Archer, ServiceNow)'],['9–10','Multi-framework program ownership; advises leadership on regulatory posture']],
    appsec: [['1–3','Know OWASP Top 10 by name; limited hands-on web testing'],['4–6','Use Burp Suite for manual testing; review code for common vulnerabilities; run SAST tools'],['7–8','Threat modeling, DAST integration in CI/CD, code review across multiple languages'],['9–10','Secure SDLC program ownership; discovered novel vulnerabilities; leads AppSec community']],
    ai:     [['1–3','Understand ML pipelines conceptually; limited hands-on model work'],['4–6','Can evaluate model inputs/outputs for adversarial risk; use AI governance frameworks'],['7–8','Adversarial ML testing (evasion, poisoning, extraction), AI red teaming, MLflow/model cards'],['9–10','Pioneering AI security research; contributes to AI safety standards and frameworks']],
    exec:   [['1–3','Familiar with major security frameworks; limited program management'],['4–6','Can map controls to NIST CSF or ISO 27001; present findings to technical teams'],['7–8','Fluent in enterprise risk management; regularly presents to non-technical stakeholders'],['9–10','Board-level security advisor; drives enterprise security strategy and investment decisions']],
  },
  handson: {
    soc:    [['1–3','Watched blue team tutorials; limited real alert triage'],['4–5','Completed SIEM labs (Splunk Boss of the SOC, TryHackMe SOC path)'],['6–7','Active home lab with SIEM + EDR; triaged real alerts in an internship or job'],['8–9','1–3 years of on-call SOC work; written and tuned production detection rules'],['10','3+ years as a practicing detection engineer or senior analyst']],
    ir:     [['1–3','Theoretical IR knowledge only'],['4–5','Completed digital forensics CTFs or DFIR labs (CyberDefenders, BTL1 practice)'],['6–7','Led tabletop exercises; performed forensic analysis on actual incidents'],['8–9','Responded to real breaches; produced court-ready reports or executive summaries'],['10','Led major breach response cases; developed incident response playbooks used in production']],
    pt:     [['1–3','Watched hacking tutorials; completed a few guided rooms'],['4–5','50+ TryHackMe/HackTheBox rooms; completed beginner CTFs'],['6–7','OSCP labs or equivalent; found bug bounty payouts; participated in multi-day CTFs'],['8–9','Conducted authorized penetration tests; red team engagements on real environments'],['10','Led red team operations; published CVEs or research; OSCP/CRTO/OSCE3 complete']],
    cloud:  [['1–3','Deployed a basic cloud resource; no security-specific labs'],['4–5','Completed AWS/Azure security labs; worked through cloud-native CTF challenges'],['6–7','Configured cloud security controls in a real environment or cloud security internship'],['8–9','Managed cloud security posture in production; responded to cloud-based incidents'],['10','Led cloud security architecture and incident response at enterprise scale']],
    iam:    [['1–3','Set up basic AD or Okta in a test environment'],['4–5','Configured MFA policies, SSO apps, and user provisioning in a lab or at work'],['6–7','Administered IAM for 100+ users; performed access certification reviews'],['8–9','Designed or migrated an IAM platform at scale; implemented PAM across an organization'],['10','Built or led an enterprise IAM program; managed vendor relationships and large-scale rollouts']],
    grc:    [['1–3','Read through a compliance framework; no direct audit participation'],['4–5','Completed risk assessment exercises or helped compile evidence for an audit'],['6–7','Led internal control reviews; wrote and maintained security policies'],['8–9','Primary owner for a compliance program (SOC 2, ISO 27001, PCI); managed external audits'],['10','Multi-framework compliance ownership; advised executives and regulators directly']],
    appsec: [['1–3','Ran automated scanner against a web app; no manual testing'],['4–5','Found vulnerabilities in DVWA or OWASP WebGoat; submitted basic bug bounty reports'],['6–7','Conducted manual pen tests on real applications; integrated SAST/DAST in a CI pipeline'],['8–9','Led AppSec program reviews; reported critical findings in production apps'],['10','Built a security testing program; CVE credits; leads AppSec community of practice']],
    ai:     [['1–3','Ran a pre-built ML model; no adversarial testing experience'],['4–5','Tested model behavior with adversarial inputs; completed AI safety lab exercises'],['6–7','Conducted red teaming against LLMs or ML pipelines in a lab or research setting'],['8–9','Published AI security findings; contributed to model safety evaluations in production'],['10','Led AI red team engagements; pioneering research recognized in the AI security community']],
    exec:   [['1–3','Participated in security projects; no leadership responsibility'],['4–5','Led a small security initiative or team; prepared a risk brief for management'],['6–7','Managed a security function; presented to senior leaders; owned a security roadmap'],['8–9','Department or program leader; accountable for security outcomes at organizational level'],['10','C-suite or VP-level security leadership; board-facing; sets strategic direction']],
  },
  domain: {
    soc:    [['1–3','Know common attack types by name; unfamiliar with kill chain methodology'],['4–6','Understand MITRE ATT&CK, alert types, and common threat actor TTPs'],['7–8','Deep knowledge of detection engineering, threat intel integration, and kill chain modeling'],['9–10','Recognized domain expert; produces or consumes threat research; shapes team methodology']],
    ir:     [['1–3','Know the 6-step IR lifecycle; unfamiliar with forensic artifacts'],['4–6','Understand artifacts (registry, MFT, prefetch, event logs) and malware analysis methodology'],['7–8','DFIR methodology mastery; can triage endpoint + network + memory evidence under pressure'],['9–10','Published DFIR research; recognized in the forensics/IR community; trains others']],
    pt:     [['1–3','Understand what pen testing involves; unfamiliar with vulnerability classes'],['4–6','Know PTES methodology, OWASP testing guide, and common exploit categories'],['7–8','Advanced knowledge of exploit development, post-exploitation, and evasion techniques'],['9–10','Novel vulnerability classes; contributes to security research; leads red team methodology']],
    cloud:  [['1–3','Know the shared responsibility model; unfamiliar with cloud-native threats'],['4–6','Understand cloud-specific threats (misconfigs, IMDS abuse, lateral movement) and logging'],['7–8','Multi-cloud threat modeling; expert in cloud-native attack paths and detection strategies'],['9–10','Shapes cloud security posture at enterprise scale; contributes to cloud security research']],
    iam:    [['1–3','Know what identity governance means; unfamiliar with specific frameworks'],['4–6','Understand Zero Trust principles, least privilege, federation (SAML/OAuth/OIDC), and lifecycle management'],['7–8','Deep knowledge of PAM, governance frameworks (NIST 800-63), and access risk scoring'],['9–10','Expert in IAM strategy; advises on enterprise identity architecture and regulatory compliance']],
    grc:    [['1–3','Familiar with NIST and ISO 27001 conceptually; no deep framework knowledge'],['4–6','Can map controls, understand risk scoring, and explain SOC 2 / PCI-DSS requirements'],['7–8','Expert in multiple frameworks; advises on control gaps, audit strategy, and third-party risk'],['9–10','Multi-framework authority; shapes compliance strategy for complex regulated environments']],
    appsec: [['1–3','Know OWASP Top 10 by name; unfamiliar with secure SDLC concepts'],['4–6','Understand threat modeling (STRIDE), secure code review principles, and common vulnerability classes'],['7–8','Deep SDLC security knowledge; API security, supply chain risk, and runtime protection strategies'],['9–10','AppSec thought leader; contributes to OWASP; shapes secure-by-design in engineering culture']],
    ai:     [['1–3','Understand that AI models can be attacked; no depth in adversarial ML'],['4–6','Know adversarial attack types (evasion, poisoning, extraction) and NIST AI RMF framework'],['7–8','Deep knowledge of AI safety methodology, red teaming, and model governance frameworks'],['9–10','Recognized AI security authority; contributes to safety standards or research publications']],
    exec:   [['1–3','Know major security frameworks by name; unfamiliar with enterprise risk concepts'],['4–6','Understand enterprise risk management, regulatory landscape, and board-level security concerns'],['7–8','Expert in security program governance, risk quantification (FAIR), and regulatory requirements'],['9–10','Trusted advisor at executive and board level; shapes industry thinking on security governance']],
  },
};

function _radarGetRoleGroup(role) {
  var groups = RADAR_ROLE_GROUPS;
  for (var g in groups) {
    if (groups[g].indexOf(role) !== -1) return g;
  }
  return null;
}

function _radarUpdateGuides(role) {
  var group = _radarGetRoleGroup(role);
  if (!group) return;
  ['tech','handson','domain'].forEach(function(dim) {
    var rows = RADAR_GUIDE_OVERRIDES[dim] && RADAR_GUIDE_OVERRIDES[dim][group];
    if (!rows) return;
    var guideEl = document.getElementById('rsl-guide-' + dim);
    if (!guideEl) return;
    guideEl.innerHTML = rows.map(function(r) {
      return '<div class="rsl-guide-row"><strong>' + r[0] + '</strong> ' + r[1] + '</div>';
    }).join('');
  });
}

function _radarCertScore(doneCerts, roleKey) {
  var combined = (RADAR_CERT_MAP[roleKey] || []).concat(RADAR_GENERAL_CERTS);
  var seen = {}; combined = combined.filter(function(k) { if(seen[k]) return false; seen[k]=true; return true; });
  var relevantDone = doneCerts.filter(function(k) { return combined.indexOf(k) !== -1; });
  var entry = 0, mid = 0, adv = 0;
  relevantDone.forEach(function(k) {
    var tc = (CERTS[k] && CERTS[k].tierClass) || '';
    if (/tier-entry|^entry$/.test(tc)) entry++;
    else if (/tier-mid|^mid$/.test(tc)) mid++;
    else if (/tier-senior|^senior$|tier-principal|tier-exec/.test(tc)) adv++;
  });
  if (adv >= 3) return 10;
  if (adv === 2) return 9;
  if (adv === 1) return 8;
  if (mid >= 3) return 7;
  if (mid === 2) return 6;
  if (mid === 1) return 5;
  if (entry >= 2) return 4;
  if (entry === 1) return 3;
  return relevantDone.length > 0 ? 2 : 1;
}

function _radarAutoPopulateCerts(role) {
  var note = document.getElementById('rsl-auto-note-certs');
  try {
    var prog = JSON.parse(localStorage.getItem('isd_cert_prog') || '{}');
    var trackerDone = Object.keys(prog).filter(function(k) { return prog[k] === 'done'; });
    var profCerts = [];
    try { var pf = JSON.parse(localStorage.getItem('isd_profile') || '{}'); profCerts = pf.myCerts || []; } catch(e) {}
    var seenM = {};
    var doneCerts = trackerDone.concat(profCerts).filter(function(k) { return seenM[k] ? false : (seenM[k] = true); });
    var combined = (RADAR_CERT_MAP[role] || []).concat(RADAR_GENERAL_CERTS);
    var relevantDone = doneCerts.filter(function(k) { return combined.indexOf(k) !== -1; });
    var el = document.getElementById('rs-certs');
    if (relevantDone.length && el && !_radarCertsManual) {
      el.value = String(_radarCertScore(doneCerts, role));
    }
    if (note) {
      note.textContent = !relevantDone.length
        ? (doneCerts.length
            ? 'None of the certifications in your tracker count toward this role yet.'
            : 'Mark certifications as done in the Certification Tracker or add them to your profile and they are counted here.')
        : _radarCertsManual
          ? 'You set this yourself. ' + relevantDone.length + ' of your certifications count toward this role.'
          : 'Set from ' + relevantDone.length + ' certification' + (relevantDone.length === 1 ? '' : 's') + ' in your tracker and profile that count toward this role. Move the slider to change it.';
    }
  } catch(e) {}
}

function _radarToggleGuide(dim) {
  var el = document.getElementById('rsl-guide-' + dim);
  if(!el) return;
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

function _radarExpSelect(val) {
  var el = document.getElementById('rs-exp');
  if(el) { el.value = val; updateRadar(true); }
}

function _radarGetValues() {
  return RADAR_DIMS.map(function(d) {
    var el = document.getElementById('rs-' + d);
    return el ? parseInt(el.value) : 5;
  });
}

function _radarPolyPoints(vals, cx, cy, maxR) {
  return vals.map(function(v, i) {
    var angle = (i * 60 - 90) * Math.PI / 180;
    var r = (v / 10) * maxR;
    return (cx + r * Math.cos(angle)).toFixed(2) + ',' + (cy + r * Math.sin(angle)).toFixed(2);
  }).join(' ');
}

function _radarDrawChart(current, target) {
  var svg = document.getElementById('radar-svg');
  if(!svg) return;
  var cx = 200, cy = 200, maxR = 155;

  // Draw grid rings
  var gridG = document.getElementById('radar-grid');
  if(gridG) {
    gridG.innerHTML = '';
    [2,4,6,8,10].forEach(function(level) {
      var r = (level / 10) * maxR;
      var pts = RADAR_DIMS.map(function(_, i) {
        var ang = (i * 60 - 90) * Math.PI / 180;
        return (cx + r * Math.cos(ang)).toFixed(2) + ',' + (cy + r * Math.sin(ang)).toFixed(2);
      }).join(' ');
      var poly = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      poly.setAttribute('points', pts);
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', level === 10 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)');
      poly.setAttribute('stroke-width', '1');
      gridG.appendChild(poly);
      // Ring label
      if(level % 4 === 0) {
        var lx = cx + (r + 2) * Math.cos(-90 * Math.PI / 180);
        var ly = cy + (r + 2) * Math.sin(-90 * Math.PI / 180);
        var txt = document.createElementNS('http://www.w3.org/2000/svg','text');
        txt.setAttribute('x', (lx - 12).toFixed(1));
        txt.setAttribute('y', (ly + 4).toFixed(1));
        txt.setAttribute('font-size','8');
        txt.setAttribute('fill','rgba(255,255,255,.2)');
        txt.setAttribute('font-family','monospace');
        txt.textContent = level;
        gridG.appendChild(txt);
      }
    });
  }

  // Draw axis lines
  var axesG = document.getElementById('radar-axes');
  if(axesG) {
    axesG.innerHTML = '';
    RADAR_DIMS.forEach(function(_, i) {
      var ang = (i * 60 - 90) * Math.PI / 180;
      var line = document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1', cx); line.setAttribute('y1', cy);
      line.setAttribute('x2', (cx + maxR * Math.cos(ang)).toFixed(2));
      line.setAttribute('y2', (cy + maxR * Math.sin(ang)).toFixed(2));
      line.setAttribute('stroke','rgba(255,255,255,.08)');
      line.setAttribute('stroke-width','1');
      axesG.appendChild(line);
    });
  }

  // Draw axis labels
  var labelsG = document.getElementById('radar-labels');
  if(labelsG) {
    labelsG.innerHTML = '';
    RADAR_DIM_LABELS.forEach(function(lbl, i) {
      var ang = (i * 60 - 90) * Math.PI / 180;
      var lx = cx + (maxR + 24) * Math.cos(ang);
      var ly = cy + (maxR + 24) * Math.sin(ang);
      var anchor = 'middle';
      if(lx < cx - 5) anchor = 'end';
      else if(lx > cx + 5) anchor = 'start';
      var parts = lbl.split('\n');
      var g = document.createElementNS('http://www.w3.org/2000/svg','g');
      parts.forEach(function(part, pi) {
        var txt = document.createElementNS('http://www.w3.org/2000/svg','text');
        txt.setAttribute('x', lx.toFixed(1));
        txt.setAttribute('y', (ly + (pi - (parts.length-1)/2) * 13).toFixed(1));
        txt.setAttribute('text-anchor', anchor);
        txt.setAttribute('font-size','11');
        txt.setAttribute('fill','rgba(221,230,240,.65)');
        txt.setAttribute('font-family','inherit');
        txt.setAttribute('font-weight','600');
        txt.textContent = part;
        g.appendChild(txt);
      });
      labelsG.appendChild(g);
    });
  }

  // Update polygons
  var tpoly = document.getElementById('radar-target-poly');
  var cpoly = document.getElementById('radar-current-poly');
  if(tpoly) tpoly.setAttribute('points', _radarPolyPoints(target, cx, cy, maxR));
  if(cpoly) cpoly.setAttribute('points', current ? _radarPolyPoints(current, cx, cy, maxR) : '');

  // Dot markers on current polygon
  var dotsG = document.getElementById('radar-dots');
  if(dotsG) {
    dotsG.innerHTML = '';
    (current || []).forEach(function(v, i) {
      var ang = (i * 60 - 90) * Math.PI / 180;
      var r = (v / 10) * maxR;
      var dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
      dot.setAttribute('cx', (cx + r * Math.cos(ang)).toFixed(2));
      dot.setAttribute('cy', (cy + r * Math.sin(ang)).toFixed(2));
      dot.setAttribute('r','4');
      dot.setAttribute('fill','#0dd4c8');
      dot.setAttribute('stroke','#0b1120');
      dot.setAttribute('stroke-width','1.5');
      dotsG.appendChild(dot);
    });
  }
}

function _radarRenderGaps(current, target, touched) {
  var container = document.getElementById('radar-gaps');
  if(!container) return;
  if(!touched) { container.innerHTML = '<p style="color:var(--mt);font-size:.78rem;line-height:1.6;">Move the sliders to rate yourself in each area. Your gaps against this role appear here.</p>'; return; }

  var dimNames = ['Technical Skills','Certifications','Domain Knowledge','Hands-on Practice','Communication','Experience'];
  var gaps = RADAR_DIMS.map(function(d, i) {
    var rawGap = target[i] - current[i];
    var weight = RADAR_WEIGHTS[d] || 1.0;
    return {dim: d, label: dimNames[i], gap: rawGap, weightedGap: rawGap * weight, cur: current[i], tgt: target[i], weight: weight, importanceLabel: RADAR_WEIGHT_LABELS[d] || 'Medium'};
  }).sort(function(a,b){ return b.weightedGap - a.weightedGap; });

  var html = '';
  gaps.forEach(function(g) {
    var importanceColor = g.importanceLabel === 'Critical' ? '#ff5c5c' : g.importanceLabel === 'Very High' ? '#f97316' : g.importanceLabel === 'High' ? '#f5c842' : '#64748b';
    var importanceBadge = '<span style="font-size:.5rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:' + importanceColor + ';margin-left:6px;opacity:.85;">' + g.importanceLabel + ' importance</span>';
    if(g.gap <= 0) {
      html += '<div class="rg-item rg-met"><span class="rg-icon">✓</span><div class="rg-body"><div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;"><span class="rg-lbl">' + g.label + '</span>' + importanceBadge + '</div><span class="rg-status rg-status-met">Met (' + g.cur + '/' + g.tgt + ')</span></div></div>';
    } else {
      var severity = g.gap >= 4 ? 'crit' : g.gap >= 2 ? 'warn' : 'minor';
      var sevLabel = g.gap >= 4 ? 'Critical gap' : g.gap >= 2 ? 'Important gap' : 'Minor gap';
      var advice = RADAR_ADVICE[g.dim];
      var adviceText = g.cur <= 3 ? advice.low : g.cur <= 6 ? advice.med : advice.high;
      html += '<div class="rg-item rg-' + severity + '">'
        + '<span class="rg-gap-badge">-' + g.gap + '</span>'
        + '<div class="rg-body">'
        + '<div class="rg-top"><div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;"><span class="rg-lbl">' + g.label + '</span>' + importanceBadge + '</div><span class="rg-status rg-status-' + severity + '">' + sevLabel + ' (' + g.cur + '/' + g.tgt + ')</span></div>'
        + '<p class="rg-advice">' + adviceText + '</p>'
        + '</div></div>';
    }
  });
  container.innerHTML = html || '<p style="color:var(--mt);font-size:.78rem;">Select a role to see your gap analysis.</p>';
}

function _radarUpdateSliderLabels(current, target, touched) {
  RADAR_DIMS.forEach(function(d, i) {
    var curEl = document.getElementById('rv-' + d);
    var tgtEl = document.getElementById('rt-' + d);
    if(curEl) curEl.textContent = touched ? current[i] : '\u2013';
    if(tgtEl) tgtEl.textContent = 'Target ' + target[i];
    if(curEl) {
      curEl.className = 'rsl-cur' + (!touched ? '' : current[i] >= target[i] ? ' rsl-cur-met' : current[i] >= target[i] - 2 ? ' rsl-cur-close' : ' rsl-cur-gap');
    }
  });
}

function updateRadar(fromUser) {
  if(fromUser) _radarTouched = true;
  var roleEl = document.getElementById('radar-role');
  var role = roleEl ? roleEl.value : 'soc';
  var target = RADAR_TARGETS[role] || RADAR_TARGETS.soc;
  // Re-score cert relevance and update guides when role changes
  _radarAutoPopulateCerts(role);
  _radarUpdateGuides(role);
  var current = _radarGetValues();
  _radarDrawChart(_radarTouched ? current : null, target);
  _radarUpdateSliderLabels(current, target, _radarTouched);
  _radarRenderGaps(current, target, _radarTouched);
}

function saveRadar() {
  var roleEl = document.getElementById('radar-role');
  var role = roleEl ? roleEl.value : 'soc';
  var vals = _radarGetValues();
  try {
    localStorage.setItem('isd_radar', JSON.stringify({role: role, values: vals, savedAt: Date.now()}));
    var msg = document.getElementById('radar-saved-msg');
    if(msg) { msg.textContent = 'Saved!'; setTimeout(function(){ msg.textContent=''; }, 2500); }
  } catch(e) {}
}

function _radarRestoreState() {
  try {
    var saved = JSON.parse(localStorage.getItem('isd_radar') || 'null');
    if(!saved) return;
    var roleEl = document.getElementById('radar-role');
    if(roleEl && saved.role) roleEl.value = saved.role;
    if(saved.values && saved.values.length === 6) {
      RADAR_DIMS.forEach(function(d, i) {
        var el = document.getElementById('rs-' + d);
        if(el) el.value = saved.values[i];
      });
      _radarTouched = true;
      _radarCertsManual = true;
    }
  } catch(e) {}
}

function initRadar() {
  _radarRestoreState();
  // Sync exp select to match restored slider value
  var expEl = document.getElementById('rs-exp');
  var expSel = document.getElementById('rsl-exp-select');
  if(expEl && expSel) {
    var v = parseInt(expEl.value);
    var closest = [1,2,4,6,8,10].reduce(function(a,b){ return Math.abs(b-v)<Math.abs(a-v)?b:a; });
    expSel.value = String(closest);
    expEl.value = String(closest);
  }
  var roleEl = document.getElementById('radar-role');
  var role = roleEl ? roleEl.value : 'soc';
  _radarAutoPopulateCerts(role);
  updateRadar();
}

_pageInits.radar = function() { initRadar(); };

// ═══════════════════════════════════════════════════════════════════════════════
// AI MOCK INTERVIEW (v34)
// ═══════════════════════════════════════════════════════════════════════════════

var _mock = {
  mode: 'text',
  role: '',
  persona: 'technical',
  difficulty: 'mid',
  questions: [],
  qaHistory: [],   // [{question, answer, score, feedback, strengths, improvements, fillerWords, isFollowup}]
  currentIdx: 0,
  isFollowup: false,
  followupQ: null,
  timer: null,
  timerLeft: 0,
  idleWarningShown: false,
  recognition: null,
  voiceTranscript: '',
  isRecording: false
};

var MOCK_FILLER_WORDS = [
  'um','uh','like','you know','basically','literally',
  'right','so','actually','kind of','sort of','i mean'
];

var MOCK_PERSONAS = {
  technical: { name: 'Technical Lead', icon: '⚙️' },
  ciso:      { name: 'CISO',           icon: '🛡️' },
  hr:        { name: 'HR Screener',    icon: '👤' }
};

// Timer durations in seconds
var MOCK_TIMER_SECS = { text: 180, voice: 120, followup: 90 };

// ── Init ──────────────────────────────────────────────────────────────────────

function initMock() {
  // Populate role dropdown once
  var sel = document.getElementById('mock-role');
  if (!sel || sel.options.length > 1) {
    selectMockMode(_mock.mode);
    _updateMockFreeNote();
    return;
  }
  sel.innerHTML = '';
  var opts = Object.keys(JT).map(function(k){ return {k:k, v:JT[k].title}; });
  opts.sort(function(a,b){ return a.v.localeCompare(b.v); });
  opts.forEach(function(r){
    var o = document.createElement('option');
    o.value = r.k; o.textContent = r.v;
    if (r.k === 'soc') o.selected = true;
    sel.appendChild(o);
  });
  selectMockMode(_mock.mode);
  _updateMockFreeNote();
}

function _updateMockFreeNote() {
  var note = document.getElementById('mock-free-note');
  if (!note) return;
  if (_isPro()) {
    note.innerHTML = '<span class="mock-pro-note">✓ Pro — many sessions a month</span>';
  } else {
    note.innerHTML = '<span class="mock-free-info">Free plan includes <strong>1 session</strong>. <a class="mock-upgrade-link" onclick="showPage(\'pricing\')">Upgrade to Pro</a> for many more.</span>';
  }
}

// ── Mode selection ─────────────────────────────────────────────────────────────

function selectMockMode(mode) {
  _mock.mode = mode;
  var tc = document.getElementById('mmc-text');
  var vc = document.getElementById('mmc-voice');
  if (tc) tc.classList.toggle('mmc-selected', mode === 'text');
  if (vc) vc.classList.toggle('mmc-selected', mode === 'voice');
}

// ── Start interview ────────────────────────────────────────────────────────────

async function startMockInterview() {
  if (!window._supabaseSession) {
    if (typeof _showSignInModal === 'function') _showSignInModal();
    else alert('Please sign in to use AI Mock Interview.');
    return;
  }

  var role      = (document.getElementById('mock-role')       || {}).value || 'soc';
  var persona   = (document.getElementById('mock-persona')    || {}).value || 'technical';
  var difficulty= (document.getElementById('mock-difficulty') || {}).value || 'mid';

  _mock.role       = role;
  _mock.persona    = persona;
  _mock.difficulty = difficulty;
  _mock.questions  = [];
  _mock.qaHistory  = [];
  _mock.currentIdx = 0;
  _mock.isFollowup = false;
  _mock.followupQ  = null;

  var btn = document.getElementById('mock-start-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Generating questions...'; }

  try {
    var token = window._supabaseSession.access_token;
    var resp  = await fetch(EDGE_BASE + '/mock-interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ action: 'start', role: JT[role] ? JT[role].title : role, persona: persona, difficulty: difficulty })
    });
    var data = await resp.json();

    if (!resp.ok) {
      if (data.error === 'free_limit_reached') {
        _showUpgradePrompt('AI Mock Interview');
        if (btn) { btn.disabled = false; btn.textContent = 'Start Interview →'; }
        return;
      }
      throw new Error(data.error || 'Failed to generate questions');
    }

    _mock.questions = data.questions || [];
    if (!_mock.questions.length) throw new Error('No questions returned');

    _mockTransitionTo('interview');
    _mockShowQuestion(0, false);

  } catch(e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Start Interview →'; }
    alert('Could not start interview: ' + e.message);
  }
}

// ── Screen transitions ─────────────────────────────────────────────────────────

function _mockTransitionTo(screen) {
  var screens = ['setup', 'interview', 'evaluating', 'scorecard'];
  screens.forEach(function(s) {
    var el = document.getElementById('mock-' + s);
    if (el) el.style.display = (s === screen) ? (s === 'setup' ? 'flex' : 'flex') : 'none';
  });
}

// ── Show question ──────────────────────────────────────────────────────────────

function _mockShowQuestion(idx, isFollowup) {
  var qObj = isFollowup ? _mock.followupQ : _mock.questions[idx];
  if (!qObj) return;
  var qText = qObj.question || qObj;

  // Header
  var qNum = idx + 1;
  var qNumEl = document.getElementById('mih-q-num');
  if (qNumEl) qNumEl.textContent = qNum;

  var p = MOCK_PERSONAS[_mock.persona] || MOCK_PERSONAS.technical;
  var personaEl = document.getElementById('mih-persona');
  if (personaEl) personaEl.innerHTML = '<span class="mih-persona-icon">' + p.icon + '</span><span class="mih-persona-name">' + p.name + '</span>';

  var modeBadge = document.getElementById('mih-mode-badge');
  if (modeBadge) modeBadge.textContent = _mock.mode === 'voice' ? '🎤 Voice' : '⌨️ Text';

  // Eyebrow
  var eyebrow = document.getElementById('mqw-eyebrow');
  if (eyebrow) {
    eyebrow.textContent = isFollowup ? 'Follow-up Question' : ('Question ' + qNum + ' of 5');
    eyebrow.className = 'mqw-eyebrow' + (isFollowup ? ' mqw-eyebrow-followup' : '');
  }

  // Follow-up banner
  var banner = document.getElementById('mqw-followup-banner');
  if (banner) banner.style.display = isFollowup ? 'flex' : 'none';

  // Question text
  var questionEl = document.getElementById('mqw-question');
  if (questionEl) questionEl.textContent = qText;

  // Reset answer area
  if (_mock.mode === 'text') {
    var taWrap = document.getElementById('mock-text-area');
    var voiceWrap = document.getElementById('mock-voice-area');
    if (taWrap)    taWrap.style.display    = 'flex';
    if (voiceWrap) voiceWrap.style.display = 'none';
    var ta = document.getElementById('mock-answer-text');
    if (ta) ta.value = '';
    var wc = document.getElementById('mat-char-count');
    if (wc) wc.textContent = '0';
  } else {
    var taWrap2 = document.getElementById('mock-text-area');
    var voiceWrap2 = document.getElementById('mock-voice-area');
    if (taWrap2)    taWrap2.style.display    = 'none';
    if (voiceWrap2) voiceWrap2.style.display = 'flex';
    var trans = document.getElementById('mva-transcript');
    if (trans) trans.textContent = 'Tap the mic to start speaking...';
    _mock.voiceTranscript = '';
    _mock.isRecording = false;
    var micBtn = document.getElementById('mva-mic-btn');
    if (micBtn) micBtn.classList.remove('mva-recording');
    var micLabel = document.getElementById('mva-mic-label');
    if (micLabel) micLabel.textContent = 'Start Speaking';
    var fc = document.getElementById('mva-filler-count');
    if (fc) fc.style.display = 'none';
    if (_mock.recognition) { try { _mock.recognition.stop(); } catch(e2){} _mock.recognition = null; }
  }

  // Clear status
  var status = document.getElementById('mock-eval-status');
  if (status) { status.textContent = ''; status.className = 'mock-eval-status'; }

  // Start timer
  _mockStartTimer(isFollowup);

  // TTS in voice mode
  if (_mock.mode === 'voice') _mockSpeak(qText);
}

// ── Timer ──────────────────────────────────────────────────────────────────────

function _mockStartTimer(isFollowup) {
  _mockStopTimer();
  _mock.timerLeft = isFollowup ? MOCK_TIMER_SECS.followup : MOCK_TIMER_SECS[_mock.mode];
  _mock.idleWarningShown = false;
  _mockUpdateTimerDisplay();
  _mock.timer = setInterval(function() {
    _mock.timerLeft--;
    _mockUpdateTimerDisplay();
    if (_mock.timerLeft === 45 && !_mock.idleWarningShown) {
      _mock.idleWarningShown = true;
      var status = document.getElementById('mock-eval-status');
      if (status) { status.textContent = '⏰ 45 seconds remaining'; status.className = 'mock-eval-status mes-warn'; }
    }
    if (_mock.timerLeft <= 0) {
      _mockStopTimer();
      submitMockAnswer(true);
    }
  }, 1000);
}

function _mockStopTimer() {
  if (_mock.timer) { clearInterval(_mock.timer); _mock.timer = null; }
}

function _mockUpdateTimerDisplay() {
  var el = document.getElementById('mih-timer');
  if (!el) return;
  var m = Math.floor(_mock.timerLeft / 60);
  var s = _mock.timerLeft % 60;
  el.textContent = m + ':' + (s < 10 ? '0' : '') + s;
  el.className = 'mih-timer' +
    (_mock.timerLeft <= 30 ? ' mih-timer-warn' : _mock.timerLeft <= 60 ? ' mih-timer-caution' : '');
}

// ── Text answer ────────────────────────────────────────────────────────────────

function mockTextKeyup() {
  var ta = document.getElementById('mock-answer-text');
  var wc = document.getElementById('mat-char-count');
  if (!ta || !wc) return;
  var words = ta.value.trim().split(/\s+/).filter(function(w){ return w.length > 0; });
  wc.textContent = words.length;
}

// ── Voice answer ───────────────────────────────────────────────────────────────

function toggleMockMic() {
  var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    alert('Speech recognition is not supported in this browser.\nPlease use Chrome or Edge, or switch to Text Mode.');
    return;
  }
  if (_mock.isRecording) {
    _mockStopRecording();
  } else {
    _mockStartRecording(SpeechRec);
  }
}

function _mockStartRecording(SpeechRec) {
  _mock.recognition = new SpeechRec();
  _mock.recognition.continuous = true;
  _mock.recognition.interimResults = true;
  _mock.recognition.lang = 'en-US';

  _mock.recognition.onresult = function(event) {
    var final = '';
    var interim = '';
    for (var i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) { final += event.results[i][0].transcript + ' '; }
      else { interim += event.results[i][0].transcript; }
    }
    if (final) _mock.voiceTranscript += final;
    var trans = document.getElementById('mva-transcript');
    if (trans) trans.textContent = (_mock.voiceTranscript + interim).trim() || 'Listening...';

    // Live filler word count
    var fillerCount = _mockCountFillerWords(_mock.voiceTranscript);
    var fc = document.getElementById('mva-filler-count');
    var fn = document.getElementById('mva-filler-num');
    if (fc && fn) {
      fn.textContent = fillerCount;
      fc.style.display = fillerCount > 0 ? 'block' : 'none';
    }
  };

  _mock.recognition.onerror = function() { _mockStopRecording(); };
  _mock.recognition.onend = function() {
    if (_mock.isRecording) { try { _mock.recognition.start(); } catch(e){} }
  };

  try {
    _mock.recognition.start();
    _mock.isRecording = true;
    var btn = document.getElementById('mva-mic-btn');
    if (btn) btn.classList.add('mva-recording');
    var lbl = document.getElementById('mva-mic-label');
    if (lbl) lbl.textContent = 'Stop Recording';
  } catch(e) { console.error('[mock] STT start:', e); }
}

function _mockStopRecording() {
  _mock.isRecording = false;
  if (_mock.recognition) { try { _mock.recognition.stop(); } catch(e){} _mock.recognition = null; }
  var btn = document.getElementById('mva-mic-btn');
  if (btn) btn.classList.remove('mva-recording');
  var lbl = document.getElementById('mva-mic-label');
  if (lbl) lbl.textContent = 'Start Speaking';
}

function _mockCountFillerWords(text) {
  var lower = text.toLowerCase();
  var count = 0;
  MOCK_FILLER_WORDS.forEach(function(fw) {
    var re = new RegExp('\\b' + fw.replace(/\s+/g, '\\s+') + '\\b', 'gi');
    var m = lower.match(re);
    if (m) count += m.length;
  });
  return count;
}

// ── TTS ────────────────────────────────────────────────────────────────────────

// Persona voice profiles: [rate, pitch, preferred voice names (priority order)]
var MOCK_VOICE_PROFILES = {
  technical: { rate: 0.95, pitch: 0.95, gender: 'male',   names: ['Daniel','Alex','Fred','Arthur','Google UK English Male','Microsoft David'] },
  ciso:      { rate: 0.88, pitch: 0.88, gender: 'male',   names: ['Daniel','Gordon','Alex','Arthur','Google UK English Male','Microsoft David'] },
  hr:        { rate: 1.0,  pitch: 1.05, gender: 'female', names: ['Samantha','Karen','Moira','Fiona','Google US English','Microsoft Zira','Microsoft Jenny'] }
};

function _mockPickVoice(profile) {
  var voices = window.speechSynthesis.getVoices();
  if (!voices || !voices.length) return null;
  // 1. Try exact preferred name match (highest quality, OS built-in)
  for (var i = 0; i < profile.names.length; i++) {
    var v = voices.find(function(v){ return v.name === profile.names[i]; });
    if (v) return v;
  }
  // 2. Try partial name match
  for (var i = 0; i < profile.names.length; i++) {
    var n = profile.names[i];
    var v = voices.find(function(v){ return v.name.indexOf(n) !== -1; });
    if (v) return v;
  }
  // 3. Fallback: any local en-US/en-GB voice (local = higher quality than remote)
  var local = voices.find(function(v){ return v.localService && v.lang.startsWith('en'); });
  if (local) return local;
  // 4. Any English voice
  return voices.find(function(v){ return v.lang.startsWith('en'); }) || null;
}

function _mockSpeak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();

  var profile = MOCK_VOICE_PROFILES[_mock.persona] || MOCK_VOICE_PROFILES.technical;

  // Split into sentences for natural pacing (pause between sentences)
  var sentences = text.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g) || [text];
  sentences = sentences.map(function(s){ return s.trim(); }).filter(function(s){ return s.length > 0; });

  // Queue each sentence as a separate utterance so the browser pauses naturally
  sentences.forEach(function(sentence, idx) {
    var utt = new SpeechSynthesisUtterance(sentence);
    utt.rate  = profile.rate + (Math.random() * 0.04 - 0.02);   // ±0.02 natural variance
    utt.pitch = profile.pitch + (Math.random() * 0.06 - 0.03);  // ±0.03 natural variance
    utt.volume = 1.0;

    // Set voice — must re-fetch inside closure as voices may now be loaded
    var voice = _mockPickVoice(profile);
    if (voice) utt.voice = voice;

    // Slightly longer pause after question marks and before the last sentence
    utt.onend = null; // browser handles queue naturally
    window.speechSynthesis.speak(utt);
  });
}

// ── Submit answer ──────────────────────────────────────────────────────────────

async function submitMockAnswer(timedOut) {
  var answer = '';
  var fillerWordCount = 0;

  if (_mock.mode === 'text') {
    var ta = document.getElementById('mock-answer-text');
    answer = ta ? ta.value.trim() : '';
  } else {
    if (_mock.isRecording) _mockStopRecording();
    answer = _mock.voiceTranscript.trim();
    fillerWordCount = _mockCountFillerWords(answer);
  }

  if (!answer && !timedOut) {
    var status = document.getElementById('mock-eval-status');
    if (status) { status.textContent = '⚠ Please enter an answer before submitting'; status.className = 'mock-eval-status mes-error'; }
    return;
  }
  if (!answer) answer = '[No answer provided — timed out]';

  _mockStopTimer();
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  _mockTransitionTo('evaluating');
  var mlText = document.getElementById('ml-text');
  if (mlText) mlText.textContent = 'Evaluating your answer...';

  try {
    var currentQ = _mock.isFollowup ? _mock.followupQ : _mock.questions[_mock.currentIdx];
    var qText = currentQ ? (currentQ.question || currentQ) : '';

    var token = window._supabaseSession.access_token;
    var resp = await fetch(EDGE_BASE + '/mock-interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({
        action: 'evaluate',
        role: JT[_mock.role] ? JT[_mock.role].title : _mock.role,
        persona: _mock.persona,
        difficulty: _mock.difficulty,
        question: qText,
        answer: answer,
        questionType: currentQ ? (currentQ.type || 'technical') : 'technical',
        isFollowup: _mock.isFollowup,
        fillerWordCount: fillerWordCount
      })
    });
    var evalData = await resp.json();
    if (!resp.ok) throw new Error(evalData.error || 'Evaluation failed');

    // Store result
    _mock.qaHistory.push({
      question: qText,
      answer: answer,
      score: evalData.score || 1,
      feedback: evalData.feedback || '',
      strengths: evalData.strengths || [],
      improvements: evalData.improvements || [],
      fillerWords: fillerWordCount,
      isFollowup: _mock.isFollowup
    });

    // Follow-up if score <= 5 and not already a follow-up
    if (!_mock.isFollowup && evalData.score <= 5 && evalData.follow_up_question) {
      _mock.followupQ = { question: evalData.follow_up_question, type: 'followup' };
      _mock.isFollowup = true;
      _mockTransitionTo('interview');
      _mockShowQuestion(_mock.currentIdx, true);
      return;
    }

    // Advance to next question
    _mock.isFollowup = false;
    _mock.followupQ  = null;
    _mock.currentIdx++;

    if (_mock.currentIdx < _mock.questions.length) {
      _mockTransitionTo('interview');
      _mockShowQuestion(_mock.currentIdx, false);
    } else {
      // All done — finalize
      if (mlText) mlText.textContent = 'Generating your scorecard...';
      await _mockFinalize();
    }

  } catch(e) {
    _mockTransitionTo('interview');
    var statusEl = document.getElementById('mock-eval-status');
    if (statusEl) { statusEl.textContent = '⚠ Evaluation failed: ' + e.message; statusEl.className = 'mock-eval-status mes-error'; }
  }
}

// ── Finalize ───────────────────────────────────────────────────────────────────

async function _mockFinalize() {
  try {
    var token = window._supabaseSession.access_token;
    var resp = await fetch(EDGE_BASE + '/mock-interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({
        action: 'finalize',
        role: JT[_mock.role] ? JT[_mock.role].title : _mock.role,
        persona: _mock.persona,
        difficulty: _mock.difficulty,
        mode: _mock.mode,
        qaHistory: _mock.qaHistory
      })
    });
    var sc = await resp.json();
    if (!resp.ok) throw new Error(sc.error || 'Finalization failed');

    _mockSaveLocalHistory(sc);
    _mockRenderScorecard(sc);
    _mockTransitionTo('scorecard');

  } catch(e) {
    _mockTransitionTo('interview');
    var statusEl = document.getElementById('mock-eval-status');
    if (statusEl) { statusEl.textContent = '⚠ Scorecard generation failed: ' + e.message; statusEl.className = 'mock-eval-status mes-error'; }
  }
}

// ── Local history (for trend chart) ───────────────────────────────────────────

function _mockSaveLocalHistory(sc) {
  try {
    var h = JSON.parse(localStorage.getItem('isd_mock_history') || '[]');
    h.push({ date: Date.now(), score: sc.overall_score || 0, role: _mock.role, persona: _mock.persona, hire: sc.hire_recommendation });
    if (h.length > 10) h = h.slice(-10);
    localStorage.setItem('isd_mock_history', JSON.stringify(h));
  } catch(e) {}
}

// ── Render scorecard ───────────────────────────────────────────────────────────

function _mockRenderScorecard(sc) {
  var hireColors = { 'Strong Hire': '#10e87e', 'Hire': '#0dd4c8', 'Hold': '#f5c842', 'No Hire': '#ff5c5c' };
  var color = hireColors[sc.hire_recommendation] || '#7a90a8';

  var hireEl = document.getElementById('msc-hire');
  if (hireEl) hireEl.innerHTML = '<span class="msc-hire-badge" style="background:' + color + '22;color:' + color + ';border-color:' + color + '55">' + _e(sc.hire_recommendation || 'Reviewed') + '</span>';

  var verdictEl = document.getElementById('msc-verdict');
  if (verdictEl) verdictEl.textContent = 'Overall Score: ' + (sc.overall_score || 0) + '/10';

  var summaryEl = document.getElementById('msc-summary');
  if (summaryEl) summaryEl.textContent = sc.summary || '';

  // Dimension scores
  var dims = sc.dimension_scores || {};
  var dimLabels = {
    technical_accuracy: 'Technical Accuracy',
    depth_detail: 'Depth & Detail',
    answer_structure: 'Answer Structure',
    communication_clarity: 'Communication Clarity',
    confidence: 'Confidence'
  };
  var scoresEl = document.getElementById('msc-scores');
  if (scoresEl) {
    scoresEl.innerHTML = Object.keys(dims).map(function(k) {
      var score = Number(dims[k]) || 0;
      var pct = (score / 10) * 100;
      var bc = score >= 7 ? '#10e87e' : score >= 5 ? '#0dd4c8' : '#f5c842';
      return '<div class="msc-dim">' +
        '<div class="msc-dim-header"><span class="msc-dim-label">' + _e(dimLabels[k] || k) + '</span><span class="msc-dim-score">' + score + '/10</span></div>' +
        '<div class="msc-dim-bar"><div class="msc-dim-fill" style="width:' + pct + '%;background:' + bc + '"></div></div>' +
        '</div>';
    }).join('');
  }

  // Insights + per-Q breakdown
  var breakdownEl = document.getElementById('msc-breakdown');
  if (breakdownEl) {
    var insightHtml = '';
    if (sc.top_strength)    insightHtml += '<div class="msc-insight msc-insight-good"><span class="msci-icon">💪</span><div><div class="msci-label">Key Strength</div><div class="msci-text">'+_e(sc.top_strength)+'</div></div></div>';
    if (sc.top_improvement) insightHtml += '<div class="msc-insight msc-insight-improve"><span class="msci-icon">📈</span><div><div class="msci-label">Area to Improve</div><div class="msci-text">'+_e(sc.top_improvement)+'</div></div></div>';
    if (sc.next_session_focus) insightHtml += '<div class="msc-insight msc-insight-focus"><span class="msci-icon">🎯</span><div><div class="msci-label">Study Before Next Session</div><div class="msci-text">'+_e(sc.next_session_focus)+'</div></div></div>';

    var qaHtml = '<div class="msc-qa-breakdown"><div class="msc-qa-header">Per-Question Breakdown</div>' +
      _mock.qaHistory.map(function(qa) {
        var sc2 = Number(qa.score) || 0;
        var sc2c = sc2 >= 7 ? '#10e87e' : sc2 >= 5 ? '#f5c842' : '#ff5c5c';
        return '<div class="msc-qa-item">' +
          '<div class="msc-qa-row"><span class="msc-qa-badge" style="color:' + sc2c + '">' + sc2 + '/10</span><span class="msc-qa-q">' + (qa.isFollowup ? '↩ ' : '') + _e(qa.question) + '</span></div>' +
          '<div class="msc-qa-feedback">'+_e(qa.feedback)+'</div>' +
          (qa.fillerWords > 0 ? '<div class="msc-qa-fillers">🗣️ '+_e(qa.fillerWords)+' filler word' + (qa.fillerWords !== 1 ? 's' : '') + ' detected</div>' : '') +
          '</div>';
      }).join('') + '</div>';

    breakdownEl.innerHTML = insightHtml + qaHtml;
  }

  // Trend chart
  _mockRenderTrend();
}

// ── Trend chart ────────────────────────────────────────────────────────────────

function _mockRenderTrend() {
  try {
    var h = JSON.parse(localStorage.getItem('isd_mock_history') || '[]');
    if (h.length < 3) return;
    var trendEl  = document.getElementById('msc-trend');
    var chartEl  = document.getElementById('msc-trend-chart');
    if (!trendEl || !chartEl) return;
    trendEl.style.display = 'block';

    var pts  = h.slice(-6);
    var W = 320, H = 72, pad = 10;
    var stepX = pts.length > 1 ? (W - 2*pad) / (pts.length - 1) : 0;
    var points = pts.map(function(p, i) {
      var x = pad + i * stepX;
      var y = H - pad - ((p.score - 1) / 9) * (H - 2*pad);
      return { x:x, y:y, score:p.score };
    });
    var polyline = points.map(function(p){ return p.x + ',' + p.y; }).join(' ');

    var gridLines = [3,5,7].map(function(sv) {
      var gy = H - pad - ((sv-1)/9)*(H-2*pad);
      return '<line x1="' + pad + '" y1="' + gy.toFixed(1) + '" x2="' + (W-pad) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>';
    }).join('');

    var dotLabels = points.map(function(p) {
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4" fill="#0dd4c8"/>' +
        '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 9).toFixed(1) + '" fill="#dde6f0" font-size="9" text-anchor="middle">' + p.score + '</text>';
    }).join('');

    var firstScore = pts[0].score, lastScore = pts[pts.length-1].score;
    var trendMsg = lastScore > firstScore
      ? '<span class="mtf-up">↑ Improving across ' + pts.length + ' sessions</span>'
      : lastScore < firstScore
        ? '<span class="mtf-down">↓ Scores dipped — keep practicing</span>'
        : '<span class="mtf-flat">→ Consistent performance</span>';

    chartEl.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:72px;">' +
        gridLines +
        '<polyline points="' + polyline + '" fill="none" stroke="#0dd4c8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        dotLabels +
      '</svg>' +
      '<div class="msc-trend-footer">' + trendMsg + '</div>';

  } catch(e) {}
}

// ── Reset ──────────────────────────────────────────────────────────────────────

function resetMockInterview() {
  _mockStopTimer();
  if (_mock.recognition) { try { _mock.recognition.stop(); } catch(e){} _mock.recognition = null; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  _mock.questions  = [];
  _mock.qaHistory  = [];
  _mock.currentIdx = 0;
  _mock.isFollowup = false;
  _mock.followupQ  = null;
  _mock.voiceTranscript = '';
  _mock.isRecording = false;

  var btn = document.getElementById('mock-start-btn');
  if (btn) { btn.disabled = false; btn.textContent = 'Start Interview →'; }
  _mockTransitionTo('setup');
}

// ── Page init hook ─────────────────────────────────────────────────────────────

_pageInits.mock = function() {
  initMock();
  // If user plan changes, update free note
  _updateMockFreeNote();
};

// ═══════════════════════════════════════════════════════════════════════════════
// SALARY NEGOTIATION SCRIPT GENERATOR (v35)
// ═══════════════════════════════════════════════════════════════════════════════

function _sngInit() {
  var sel = document.getElementById('sng-role');
  if (!sel || sel.options.length > 1) return;
  var opts = Object.keys(JT).map(function(k){ return {k:k, v:JT[k].title}; });
  opts.sort(function(a,b){ return a.v.localeCompare(b.v); });
  opts.forEach(function(r){
    var o = document.createElement('option');
    o.value = r.k; o.textContent = r.v;
    sel.appendChild(o);
  });
  // Pre-fill role from salary calculator if already chosen
  var scRole = document.getElementById('sc-role');
  if (scRole && scRole.value) sel.value = scRole.value;
}

// Wrap existing salary page init
_pageInits.salary = (function(_orig){
  return function(){
    if (_orig) _orig();
    _sngInit();
  };
})(_pageInits.salary);

async function generateNegotiationScript() {
  if (!_isPro()) { _showUpgradePrompt('Salary Negotiation Script Generator'); return; }
  if (!window._supabaseSession) { if (typeof _showSignInModal === 'function') _showSignInModal(); return; }

  var role    = (document.getElementById('sng-role')   || {}).value || '';
  var offer   = parseInt((document.getElementById('sng-offer')  || {}).value || '0');
  var target  = parseInt((document.getElementById('sng-target') || {}).value || '0');
  var exp     = (document.getElementById('sng-exp')    || {}).value || '3';
  var notes   = ((document.getElementById('sng-notes') || {}).value || '').trim();
  var strengths = Array.from(document.querySelectorAll('#sng-strengths input:checked')).map(function(el){ return el.value; });

  if (!role)              { alert('Please select a target role.'); return; }
  if (!offer || offer < 20000)  { alert('Please enter a valid current offer.'); return; }
  if (!target || target <= offer) { alert('Your target salary should be higher than the current offer.'); return; }

  var btn = document.getElementById('sng-gen-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Generating script...'; }

  try {
    var token = window._supabaseSession.access_token;
    var resp = await fetch(EDGE_BASE + '/salary-negotiation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({
        role: JT[role] ? JT[role].title : role,
        current_offer: offer,
        target_salary: target,
        experience_years: exp,
        strengths: strengths,
        notes: notes
      })
    });
    var data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Generation failed');
    _renderNegotiationScript(data, offer, target);
  } catch(e) {
    alert('Could not generate script: ' + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Generate My Script →'; }
  }
}

function _renderNegotiationScript(data, offer, target) {
  var out = document.getElementById('sng-output');
  if (!out) return;

  var sections = [
    { key: 'opening',           label: '📞 Opening Statement'    },
    { key: 'value_proposition', label: '💪 Your Value'           },
    { key: 'market_context',    label: '📊 Market Context'       },
    { key: 'counter_offer',     label: '💰 Counter-Offer Script' },
    { key: 'handle_pushback',   label: '🔄 If They Push Back'    },
    { key: 'closing',           label: '🤝 Closing Statement'    },
  ];

  var gap = (target || 0) - (offer || 0);
  var likelihood = _e(data.success_likelihood);

  var html = '<div class="sng-result">' +
    '<div class="sng-result-header">' +
      '<div class="sng-result-title">Your Negotiation Script</div>' +
      '<div class="sng-result-meta">' +
        '<span>Gap: <strong>$' + gap.toLocaleString() + '</strong></span>' +
        (likelihood ? '<span class="sng-likelihood">' + likelihood + '</span>' : '') +
      '</div>' +
    '</div>';

  sections.forEach(function(s) {
    if (!data[s.key]) return;
    html += '<div class="sng-section">' +
      '<div class="sng-section-label">'+_e(s.label)+'</div>' +
      '<div class="sng-section-text">' + _e(data[s.key]).replace(/\n/g, '<br>') + '</div>' +
      '</div>';
  });

  if (data.tips && data.tips.length) {
    html += '<div class="sng-tips">' +
      '<div class="sng-tips-label">⚡ Negotiation Tips</div>' +
      '<ul class="sng-tips-list">' +
      data.tips.map(function(t){ return '<li>' + _e(t) + '</li>'; }).join('') +
      '</ul></div>';
  }

  html += '<div class="sng-copy-row"><button class="sng-copy-btn" onclick="copySNGScript()">📋 Copy Full Script</button></div></div>';

  out.innerHTML = html;
  out.style.display = 'block';
  out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Store plain text for clipboard
  window._sngScriptText = sections
    .filter(function(s){ return !!data[s.key]; })
    .map(function(s){ return '=== '+_e(s.label)+' ===\n' + data[s.key]; })
    .join('\n\n');
}

function copySNGScript() {
  if (!window._sngScriptText) return;
  navigator.clipboard.writeText(window._sngScriptText).then(function() {
    var btn = document.querySelector('.sng-copy-btn');
    if (btn) { btn.textContent = '✓ Copied!'; setTimeout(function(){ btn.textContent = '📋 Copy Full Script'; }, 2200); }
  }).catch(function() {
    // Fallback
    var ta = document.createElement('textarea');
    ta.value = window._sngScriptText;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// JOB FIT ANALYZER — "Will I Get This Job?" (v35)
// ═══════════════════════════════════════════════════════════════════════════════

async function analyzeJobFit() {
  if (!window._supabaseSession) { if (typeof _showSignInModal === 'function') _showSignInModal(); return; }

  var jd    = ((document.getElementById('jfa-jd')    || {}).value || '').trim();
  var exp   = (document.getElementById('jfa-exp')   || {}).value || '3';
  var certs = (document.getElementById('jfa-certs') || {}).value || 'none';
  var pitch = loadProfile().pitch || '';

  if (!jd || jd.length < 100) { alert('Please paste a full job description (at least 100 characters).'); return; }
  if (!pitch) { showToast('Add your Professional Pitch in your profile before analyzing.'); showPage('profile'); return; }

  var btn = document.getElementById('jfa-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Analyzing...'; }

  try {
    var token = window._supabaseSession.access_token;
    var resp = await fetch(EDGE_BASE + '/job-fit-analyzer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ job_description: jd, experience_years: exp, certs_level: certs, elevator_pitch: pitch })
    });
    var data = await resp.json();
    if (!resp.ok) { if (resp.status === 429) { _showRateLimitMsg(data, 'Job Fit Analyzer'); return; } throw new Error(data.error || 'Analysis failed'); }
    _updateUsageMeter('jobfit', data._usageInfo);
    _renderJobFit(data);
  } catch(e) {
    alert('Analysis failed: ' + e.message);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Analyze My Fit →'; }
  }
}

function _renderJobFit(data) {
  var out = document.getElementById('jfa-output');
  if (!out) return;

  var fitColors = {
    'Strong Candidate':      '#10e87e',
    'Competitive Candidate': '#0dd4c8',
    'Reach Role':            '#f5c842',
    'Not Ready Yet':         '#ff5c5c'
  };
  var color = fitColors[data.fit_label] || '#7a90a8';
  var score = Number(data.fit_score) || 0;

  var html = '<div class="jfa-result">' +
    '<div class="jfa-result-header">' +
      '<div class="jfa-result-badge" style="background:' + color + '18;color:' + color + ';border-color:' + color + '44">' + _e(data.fit_label || 'Analyzed') + '</div>' +
      '<div class="jfa-result-score" style="color:' + color + '">' + score + '%</div>' +
    '</div>' +
    '<div class="jfa-honest-take">'+_e(data.honest_take)+'</div>';

  // Dimension bars
  var dims = data.dimension_scores || {};
  var dimLabels = { experience: 'Experience Match', certifications: 'Certification Match', technical_skills: 'Technical Skills', domain_knowledge: 'Domain Knowledge' };
  if (Object.keys(dims).length) {
    html += '<div class="jfa-dims">';
    Object.keys(dims).forEach(function(k) {
      var pct = Math.max(0, Math.min(100, Number(dims[k]) || 0));
      var bc = pct >= 70 ? '#10e87e' : pct >= 50 ? '#0dd4c8' : pct >= 30 ? '#f5c842' : '#ff5c5c';
      html += '<div class="jfa-dim">' +
        '<div class="jfa-dim-header"><span class="jfa-dim-label">' + _e(dimLabels[k] || k) + '</span><span class="jfa-dim-score">' + pct + '%</span></div>' +
        '<div class="jfa-dim-bar"><div class="jfa-dim-fill" style="width:' + pct + '%;background:' + bc + '"></div></div>' +
        '</div>';
    });
    html += '</div>';
  }

  // Gaps
  if (data.gaps && data.gaps.length) {
    html += '<div class="jfa-gaps"><div class="jfa-gaps-label">📌 Gaps to Close</div>';
    data.gaps.forEach(function(g) {
      html += '<div class="jfa-gap-item">' +
        '<div class="jfa-gap-name">'+_e(g.gap)+'</div>' +
        '<div class="jfa-gap-how">'+_e(g.how_to_close)+'</div>' +
        '</div>';
    });
    html += '</div>';
  }

  // Recommendation
  if (data.recommendation) {
    var recColor = data.recommendation.includes('Apply Now') ? '#10e87e'
      : data.recommendation.includes('Cover Letter') ? '#0dd4c8'
      : data.recommendation.includes('gaps first') ? '#f5c842' : '#ff5c5c';
    html += '<div class="jfa-rec" style="border-color:' + recColor + '33;background:' + recColor + '0a">' +
      '<span class="jfa-rec-arrow" style="color:' + recColor + '">→</span>' +
      '<span style="color:' + recColor + ';font-weight:600;">'+_e(data.recommendation)+'</span>' +
      '</div>';
  }

  html += '</div>';
  out.innerHTML = html;
  out.style.display = 'block';
  out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── v36: Salary Tools Accordion + JFA Profile Pitch ─────────────────────────

// Salary toggle accordion: shows/hides calc or negotiation panel below toggle row
var _salActiveTool = null;
function toggleSalTool(which) {
  var panel   = document.getElementById('sal-expand-panel');
  var calcEl  = document.getElementById('sal-calc');
  var sngEl   = document.getElementById('sng-tool');
  var calcCard = document.getElementById('sal-tc-calc');
  var sngCard  = document.getElementById('sal-tc-sng');
  var calcArrow = document.getElementById('sal-arrow-calc');
  var sngArrow  = document.getElementById('sal-arrow-sng');
  if (!panel) return;

  if (_salActiveTool === which) {
    // Collapse current
    panel.classList.remove('open');
    if (calcEl)  calcEl.style.display  = 'none';
    if (sngEl)   sngEl.style.display   = 'none';
    if (calcCard) calcCard.classList.remove('sal-tc-active');
    if (sngCard)  sngCard.classList.remove('sal-tc-active');
    if (calcArrow) calcArrow.textContent = '\u25be';
    if (sngArrow)  sngArrow.textContent  = '\u25be';
    _salActiveTool = null;
  } else {
    _salActiveTool = which;
    if (which === 'calc') {
      if (calcEl) calcEl.style.display = '';
      if (sngEl)  sngEl.style.display  = 'none';
      if (calcCard) calcCard.classList.add('sal-tc-active');
      if (sngCard)  sngCard.classList.remove('sal-tc-active');
      if (calcArrow) calcArrow.textContent = '\u25b4';
      if (sngArrow)  sngArrow.textContent  = '\u25be';
    } else {
      if (sngEl)  sngEl.style.display  = '';
      if (calcEl) calcEl.style.display  = 'none';
      if (sngCard)  sngCard.classList.add('sal-tc-active');
      if (calcCard) calcCard.classList.remove('sal-tc-active');
      if (sngArrow)  sngArrow.textContent  = '\u25b4';
      if (calcArrow) calcArrow.textContent  = '\u25be';
    }
    panel.classList.add('open');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// On salary page load, reset accordion state
_pageInits.salary = (function(_orig) {
  return function() {
    if (_orig) _orig();
    _salActiveTool = null;
    var panel = document.getElementById('sal-expand-panel');
    if (panel) panel.classList.remove('open');
    var calcEl = document.getElementById('sal-calc');
    var sngEl  = document.getElementById('sng-tool');
    if (calcEl) calcEl.style.display = 'none';
    if (sngEl)  sngEl.style.display  = 'none';
    ['sal-tc-calc','sal-tc-sng'].forEach(function(id){var el=document.getElementById(id);if(el)el.classList.remove('sal-tc-active');});
    var ca = document.getElementById('sal-arrow-calc'); if(ca) ca.textContent='\u25be';
    var sa = document.getElementById('sal-arrow-sng');  if(sa) sa.textContent='\u25be';
  };
})(_pageInits.salary);

// Populate JFA pitch display from profile
function _jfaLoadPitch() {
  var p = loadProfile();
  var display = document.getElementById('jfa-pitch-display');
  var missing = document.getElementById('jfa-pitch-missing');
  if (!display) return;
  if (p && p.pitch && p.pitch.trim()) {
    display.textContent = p.pitch.trim();
    display.style.display = 'block';
    if (missing) missing.style.display = 'none';
  } else {
    display.style.display = 'none';
    if (missing) missing.style.display = 'flex';
  }
}

// Run JFA from inside job detail modal
async function _jdRunJFA() {
  if (!window._supabaseSession) { _jdTriggerAuth(); return; }
  var job = window._jdCurrentJob;
  if (!job) return;
  var pitch = loadProfile().pitch || '';
  if (!pitch) { showToast('Add a Professional Pitch in your profile to use this feature.'); return; }

  var btn = document.getElementById('jd-jfa-run-btn');
  var resultEl = document.getElementById('jd-jfa-result');
  if (btn) { btn.disabled = true; btn.textContent = 'Analyzing...'; }
  if (resultEl) resultEl.innerHTML = '<div style="padding:12px;text-align:center;color:var(--mt);font-size:.85rem;">Analyzing your fit...</div>';

  try {
    var jd = (job.description || job.title + ' at ' + job.company_name).substring(0, 5000);
    var token = window._supabaseSession.access_token;
    var resp = await fetch(EDGE_BASE + '/job-fit-analyzer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ job_description: jd, experience_years: '3', certs_level: 'none', elevator_pitch: pitch })
    });
    var data = await resp.json();
    if (!resp.ok) { if (resp.status === 429) { _showRateLimitMsg(data, 'Job Fit Analyzer'); return; } throw new Error(data.error || data.message || 'HTTP ' + resp.status); }
    // Render compact result in modal
    var fitColors = { 'Strong Candidate': '#10e87e', 'Competitive Candidate': '#0dd4c8', 'Reach Role': '#f5c842', 'Not Ready Yet': '#ff5c5c' };
    var color = fitColors[data.fit_label] || '#7a90a8';
    var html = '<div class="jd-jfa-result-inner">' +
      '<div class="jd-jfa-result-badge" style="background:' + color + '18;color:' + color + ';border-color:' + color + '44">' +
        _e(data.fit_label || 'Analyzed') + ' — ' + (Number(data.fit_score) || 0) + '%' +
      '</div>' +
      '<div class="jd-jfa-honest-take">'+_e(data.honest_take)+'</div>';
    if (data.recommendation) {
      html += '<div class="jd-jfa-rec" style="color:' + color + ';">'+_e(data.recommendation)+'</div>';
    }
    html += '</div>';
    if (resultEl) resultEl.innerHTML = html;
  } catch(e) {
    if (resultEl) resultEl.innerHTML = '<div style="color:#ff5c5c;font-size:.83rem;padding:8px 0;">Analysis failed: '+_e(e.message)+'</div>';
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Re-check Fit →'; }
  }
}

// Init jobs page — load listings only (JFA is now in the job detail modal)
_pageInits.jobs = function() {
  // Reset filters on page open
  var searchInput = document.getElementById('jf-search-input');
  if (searchInput) searchInput.value = '';
  _jobSearchQuery = '';
  loadJobs();
};

// ── Recruiters Interest Form ──────────────────────────────────────────────
async function submitRecruiterInterest() {
  var name = (document.getElementById('rif-name') || {}).value || '';
  var company = (document.getElementById('rif-company') || {}).value || '';
  var email = (document.getElementById('rif-email') || {}).value || '';
  var roles = (document.getElementById('rif-roles') || {}).value || '';
  var errEl = document.getElementById('rif-error');
  if (!name.trim() || !email.trim()) {
    if (errEl) { errEl.textContent = 'Please enter your name and email.'; errEl.style.display = 'block'; }
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (errEl) { errEl.textContent = 'Please enter a valid email address.'; errEl.style.display = 'block'; }
    return;
  }
  if (errEl) errEl.style.display = 'none';
  var btn = document.querySelector('.rif-submit-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
  try {
    if (window._sb) {
      await window._sb.from('feature_events').insert({
        event: 'recruiter_interest',
        meta: { name: name.trim(), company: company.trim(), email: email.trim(), roles: roles.trim() },
      });
    }
    // Fire-and-forget admin email notification
    fetch(EDGE_BASE + '/recruiter-notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), company: company.trim(), email: email.trim(), roles: roles.trim() }),
    }).catch(function() {});
    var formWrap = document.getElementById('recruiter-form-wrap');
    var successEl = document.getElementById('rif-success');
    if (formWrap) formWrap.style.display = 'none';
    if (successEl) successEl.style.display = 'flex';
  } catch(e) {
    if (btn) { btn.disabled = false; btn.textContent = 'Notify Me at Launch'; }
    if (errEl) { errEl.textContent = 'Something went wrong. Please try again.'; errEl.style.display = 'block'; }
  }
}

_pageInits.recruiters = function() {
  // Reset form on page open
  var formWrap = document.getElementById('recruiter-form-wrap');
  var successEl = document.getElementById('rif-success');
  var errEl = document.getElementById('rif-error');
  var btn = document.querySelector('.rif-submit-btn');
  if (formWrap) formWrap.style.display = '';
  if (successEl) successEl.style.display = 'none';
  if (errEl) errEl.style.display = 'none';
  if (btn) { btn.disabled = false; btn.textContent = 'Notify Me at Launch'; }
};

// ── Personalized News Briefing ─────────────────────────────────────────────
var _newsDomain = 'general';
var NB_CACHE_KEY = 'isd_briefing';
var NB_FREE_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24h for free users

function newsDomainPick(el, domain) {
  _newsDomain = domain;
  document.querySelectorAll('#news-domain-chips .nb-chip').forEach(function(c) { c.classList.remove('active'); });
  el.classList.add('active');
}

function _nbShow(id, show) {
  var el = document.getElementById(id);
  if (el) el.style.display = show ? (id === 'news-meta' ? 'flex' : 'block') : 'none';
}

function _nbTimestamp(isoStr) {
  try {
    var d = new Date(isoStr);
    return 'Generated ' + d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch(e) { return ''; }
}

function _nbCooldownMsg(generatedAt) {
  var elapsed = Date.now() - new Date(generatedAt).getTime();
  var remaining = NB_FREE_INTERVAL_MS - elapsed;
  if (remaining <= 0) return null;
  var h = Math.floor(remaining / 3600000);
  var m = Math.floor((remaining % 3600000) / 60000);
  return 'Next free refresh in ' + (h > 0 ? h + 'h ' : '') + m + 'm';
}

function _nbUrgencyClass(urgency) {
  return { critical: 'nb-urg-critical', high: 'nb-urg-high', medium: 'nb-urg-medium', low: 'nb-urg-low' }[urgency] || 'nb-urg-low';
}

function renderBriefing(data) {
  // Intro
  var intro = document.getElementById('news-intro');
  var introText = document.getElementById('news-intro-text');
  if (intro && introText && data.briefing_intro) {
    introText.textContent = data.briefing_intro;
    intro.style.display = 'block';
  }

  // Feed
  var feed = document.getElementById('news-feed');
  if (!feed) return;
  feed.innerHTML = data.articles.map(function(a) {
    var tags = (a.tags || []).map(function(t) {
      return '<span class="nb-tag">'+_e(t)+'</span>';
    }).join('');
    return '<div class="nb-card">'
      + '<div class="nb-card-top">'
      +   '<span class="nb-source">'+_e(a.source)+'</span>'
      +   '<span class="nb-urgency ' + _nbUrgencyClass(a.urgency) + '">' + _e(a.urgency || 'low') + '</span>'
      + '</div>'
      + '<a class="nb-title" href="' + _e(_safeUrl(a.link)) + '" target="_blank" rel="noopener">'+_e(a.title)+'</a>'
      + '<p class="nb-summary">'+_e(a.summary)+'</p>'
      + (a.why_it_matters ? '<div class="nb-why"><span class="nb-why-label">Why it matters</span> '+_e(a.why_it_matters)+'</div>' : '')
      + (tags ? '<div class="nb-tags">' + tags + '</div>' : '')
      + '</div>';
  }).join('');

  // Timestamp
  var ts = document.getElementById('news-ts');
  if (ts && data.generated_at) ts.textContent = _nbTimestamp(data.generated_at);
  _nbShow('news-meta', true);

  // Cooldown message for free users
  if (!data.is_pro) {
    var msg = _nbCooldownMsg(data.generated_at);
    var cd = document.getElementById('news-cooldown');
    if (cd && msg) { cd.textContent = msg; cd.style.display = 'inline'; }
    _nbShow('news-pro-upsell', true);
  }

  // Re-enable button
  var btn = document.getElementById('news-gen-btn');
  var lbl = document.getElementById('news-gen-label');
  if (btn) btn.disabled = false;
  if (lbl) lbl.textContent = 'Refresh Briefing';
}

function generateBriefing() {
  if (!_currentUser) {
    _nbShow('news-auth-gate', true);
    _nbShow('news-loading', false);
    return;
  }

  // Free user cooldown check
  if (!_isPro()) {
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(NB_CACHE_KEY) || 'null'); } catch(e) {}
    if (cached && cached.generated_at) {
      var elapsed = Date.now() - new Date(cached.generated_at).getTime();
      if (elapsed < NB_FREE_INTERVAL_MS) {
        // Show cached result
        _nbShow('news-loading', false);
        _nbShow('news-error', false);
        _nbShow('news-auth-gate', false);
        renderBriefing(cached);
        return;
      }
    }
  }

  // Show loading
  _nbShow('news-loading', true);
  _nbShow('news-error', false);
  _nbShow('news-intro', false);
  _nbShow('news-auth-gate', false);
  _nbShow('news-pro-upsell', false);
  var feed = document.getElementById('news-feed');
  if (feed) feed.innerHTML = '';
  var btn = document.getElementById('news-gen-btn');
  var lbl = document.getElementById('news-gen-label');
  if (btn) btn.disabled = true;
  if (lbl) lbl.textContent = 'Fetching…';

  var p = loadProfile() || {};
  var certs = [];
  try {
    var cp = JSON.parse(localStorage.getItem('isd_cert_prog') || '{}');
    certs = Object.keys(cp).filter(function(k) { return cp[k] > 0; }).slice(0, 6);
  } catch(e) {}

  _sb.auth.getSession().then(function(sessionRes) {
    var session = sessionRes.data && sessionRes.data.session;
    if (!session) {
      return _sb.auth.refreshSession().then(function(r) { return r.data && r.data.session; });
    }
    // Refresh if token is expired or within 60s of expiry
    var exp = session.expires_at;
    var nowSec = Math.floor(Date.now() / 1000);
    if (exp && (exp - nowSec) < 60) {
      return _sb.auth.refreshSession().then(function(r) { return r.data && r.data.session || session; });
    }
    return session;
  }).then(function(session) {
    if (!session || !session.access_token) {
      _nbShow('news-loading', false);
      _nbShow('news-auth-gate', true);
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = 'Generate Briefing';
      return;
    }
    fetch(EDGE_BASE + '/daily-briefing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
      body: JSON.stringify({
        domain: _newsDomain,
        role: p.role || '',
        certs: certs,
      }),
    })
    .then(function(r) {
      var status = r.status;
      return r.text().then(function(text) {
        var data = null;
        try { data = JSON.parse(text); } catch(e) {}
        return { ok: r.ok, status: status, data: data, raw: text };
      });
    })
    .then(function(res) {
      _nbShow('news-loading', false);
      if (!res.ok || (res.data && res.data.error)) {
        var errMsg = (res.data && res.data.error) ? res.data.error : ('Server error ' + res.status);
        if (res.status === 429) errMsg = 'You have used this month’s briefings (' + (res.data && res.data.used || '?') + '/' + (res.data && res.data.limit || '?') + '). The limit resets next month.';
        var errEl = document.getElementById('news-error');
        if (errEl) { errEl.textContent = 'Error: ' + errMsg; errEl.style.display = 'block'; }
        if (btn) btn.disabled = false;
        if (lbl) lbl.textContent = 'Try Again';
        return;
      }
      var data = res.data;
      // Cache for free users
      if (!_isPro()) {
        try { localStorage.setItem(NB_CACHE_KEY, JSON.stringify(data)); } catch(e) {}
      }
      renderBriefing(data);
    })
    .catch(function(err) {
      _nbShow('news-loading', false);
      var errEl = document.getElementById('news-error');
      if (errEl) { errEl.textContent = 'Failed to connect. Please try again. (' + (err && err.message ? err.message : 'Network error') + ')'; errEl.style.display = 'block'; }
      if (btn) btn.disabled = false;
      if (lbl) lbl.textContent = 'Try Again';
    });
  }).catch(function() {
    _nbShow('news-loading', false);
    var errEl = document.getElementById('news-error');
    if (errEl) { errEl.textContent = 'Session error — please sign out and sign back in, then try again.'; errEl.style.display = 'block'; }
    if (btn) btn.disabled = false;
    if (lbl) lbl.textContent = 'Try Again';
  });
}

_pageInits.news = function() {
  _nbShow('news-error', false);
  _nbShow('news-intro', false);
  _nbShow('news-pro-upsell', false);

  // Set domain chip from profile if available
  var p = loadProfile() || {};
  if (p.domain) {
    var chip = document.querySelector('#news-domain-chips .nb-chip[data-domain="' + p.domain + '"]');
    if (chip) { newsDomainPick(chip, p.domain); }
  }

  if (!_currentUser) {
    _nbShow('news-auth-gate', true);
    _nbShow('news-loading', false);
    var feed = document.getElementById('news-feed');
    if (feed) feed.innerHTML = '';
    return;
  }
  _nbShow('news-auth-gate', false);

  // Auto-load: show cached if available, otherwise auto-generate
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(NB_CACHE_KEY) || 'null'); } catch(e) {}
  if (cached && cached.generated_at && cached.articles && cached.articles.length) {
    var elapsed = Date.now() - new Date(cached.generated_at).getTime();
    if (elapsed < NB_FREE_INTERVAL_MS || _isPro()) {
      renderBriefing(cached);
      var lbl = document.getElementById('news-gen-label');
      if (lbl) lbl.textContent = 'Refresh Briefing';
      return;
    }
  }
  // No valid cache — auto-generate
  generateBriefing();
};

// ─── CAREER LADDER JOB TITLE TOOLTIPS (global overlay, click-based) ──────
(function() {
  var _activeTipJc = null;

  function getGlobalTip() {
    var t = document.getElementById('jc-global-tip');
    if (!t) {
      t = document.createElement('div');
      t.id = 'jc-global-tip';
      t.className = 'tip';
      document.body.appendChild(t);
    }
    return t;
  }

  function closeAllTips() {
    var gt = document.getElementById('jc-global-tip');
    if (gt) gt.classList.remove('tip-open');
    if (_activeTipJc) { _activeTipJc.classList.remove('tip-open'); _activeTipJc = null; }
  }

  function openJcTip(e, el) {
    e.stopPropagation();
    var wasOpen = (el === _activeTipJc);
    closeAllTips();
    if (wasOpen) return;

    // Read content from inline .tip data container
    var inlineTip = el.querySelector('.tip');
    var titleEl = inlineTip && inlineTip.querySelector('.tipt');
    var bodyEl = inlineTip && inlineTip.querySelector('.tipb');
    if (!titleEl && !bodyEl) return;

    var gt = getGlobalTip();
    gt.innerHTML = (titleEl ? '<div class="tipt">' + titleEl.innerHTML + '</div>' : '')
                 + (bodyEl  ? '<div class="tipb">' + bodyEl.innerHTML  + '</div>' : '');

    el.classList.add('tip-open');
    _activeTipJc = el;

    var rect = el.getBoundingClientRect();
    var tipW = 260;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    var left = Math.max(8, Math.min(rect.left + rect.width / 2 - tipW / 2, vw - tipW - 8));
    gt.style.left = left + 'px';
    gt.style.width = tipW + 'px';
    gt.style.transform = '';

    // Remove old caret
    var oldCaret = gt.querySelector('.tip-caret');
    if (oldCaret) oldCaret.remove();
    var caret = document.createElement('span');
    caret.className = 'tip-caret';

    var spaceAbove = rect.top;
    var spaceBelow = vh - rect.bottom;

    if (spaceAbove >= 140 || spaceAbove > spaceBelow) {
      gt.style.top = (rect.top - 10) + 'px';
      gt.style.transform = 'translateY(-100%)';
      caret.classList.add('down');
      var cl = (rect.left + rect.width / 2) - left;
      caret.style.left = Math.max(10, Math.min(cl, tipW - 10)) + 'px';
      caret.style.transform = 'translateX(-50%)';
    } else {
      gt.style.top = (rect.bottom + 10) + 'px';
      caret.classList.add('up');
      var cl2 = (rect.left + rect.width / 2) - left;
      caret.style.left = Math.max(10, Math.min(cl2, tipW - 10)) + 'px';
      caret.style.transform = 'translateX(-50%)';
    }
    gt.appendChild(caret);
    gt.classList.add('tip-open');
  }

  document.addEventListener('click', function(e) {
    var jc = e.target.closest('.jc');
    if (jc) {
      openJcTip(e, jc);
    } else if (!e.target.closest('#jc-global-tip')) {
      closeAllTips();
    }
  });

  // Close on scroll to avoid stale positioning
  window.addEventListener('scroll', closeAllTips, true);
})();

// ─── CERT RANKINGS (v43) ──────────────────────────────────────────────────
var _crTab = 'demand', _crDomain = 'all', _crTier = 'all', _crShown = 25;
var CR_PAGE = 25;          // rows per "Show more" step
var CR_HOURLY_VALUE = 20;  // $/hr put on study time in the Best Value ranking

function _rankCerts(tab, domain, tier) {
  var BASE_SAL = 105000;
  var seen = [];
  var keys = Object.keys(CERTS).filter(function(k) {
    var c = CERTS[k];
    // CERTS holds alias ids (securityx, cysa-plus, …) pointing at the same record: list each cert once,
    // and skip certs the vendor has retired or renamed.
    if (seen.indexOf(c) >= 0) return false;
    seen.push(c);
    if (/legacy name|\(legacy\)/i.test(c.name)) return false;
    if (domain !== 'all') {
      var d = c.domains || [];
      if (d.indexOf(domain) < 0 && d.indexOf('All Domains') < 0) return false;
    }
    if (tier !== 'all') {
      if (tier === 'tier-principal') {
        if (c.tierClass !== 'tier-principal' && c.tierClass !== 'tier-exec') return false;
      } else {
        if (c.tierClass !== tier) return false;
      }
    }
    return true;
  });

  return keys.map(function(k) {
    var c = CERTS[k];
    var normKey = _normCertKey(k);
    var bonusPct = (typeof CERT_BONUSES !== 'undefined' && CERT_BONUSES[normKey])
                 || (typeof CERT_TIER_BONUS !== 'undefined' && CERT_TIER_BONUS[c.tierClass]) || 0.07;
    var costMatch = c.issuer ? c.issuer.match(/\$[\d,]+/) : null;
    var examCost = costMatch ? parseInt(costMatch[0].replace(/[$,]/g,'')) : 0;
    var annualLift = Math.round(BASE_SAL * bonusPct / 100) * 100;
    var sh = (typeof CERT_STUDY_HOURS !== 'undefined' && CERT_STUDY_HOURS[c.tierClass]) || {min:80,max:140};
    var tags = c.tags || [];
    var hasDod = tags.some(function(t){return t.indexOf('DoD')>=0;});
    var hasHR = tags.some(function(t){return t.indexOf('HR filter')>=0;});
    var hasFree = c.links && c.links.some(function(l){return l.t==='rlf';});
    var domainBreadth = (c.domains && c.domains.indexOf('All Domains')>=0) ? 5 : (c.domains||[]).length;
    var score = 0, metrics = {};

    if (tab === 'demand') {
      score += hasDod ? 30 : 0;
      score += hasHR ? 25 : 0;
      score += tags.indexOf('Vendor-neutral') >= 0 ? 10 : 0;
      score += domainBreadth * 5;
      score += Math.round(bonusPct * 100);
      var demandLabel = (hasDod && hasHR) ? 'Very High' : (hasDod || hasHR || bonusPct >= 0.12) ? 'High' : (bonusPct >= 0.09 || domainBreadth >= 3) ? 'Medium' : 'Moderate';
      metrics = { primary:'Demand: '+demandLabel, secondary:'+'+Math.round(bonusPct*100)+'% est. salary lift', tertiary:domainBreadth>=4?'All Domains':(c.domains||['–']).join(', ') };

    } else if (tab === 'salary') {
      score = Math.round(bonusPct * 10000);
      metrics = { primary:'+'+Math.round(bonusPct*100)+'% est. salary lift', secondary:'+$'+annualLift.toLocaleString()+'/yr', tertiary:examCost?'$'+examCost.toLocaleString()+' exam':'Cost varies' };

    } else if (tab === 'value') {
      // Estimated first-year pay lift per dollar invested (exam fee + study time). Certs with no published fee aren't ranked.
      var invest = examCost + ((sh.min + sh.max) / 2) * CR_HOURLY_VALUE;
      var multiple = annualLift / invest;
      score = examCost > 0 ? Math.round(multiple * 1000) : -1;
      metrics = { primary:'~'+multiple.toFixed(1)+'× first-year return (est.)', secondary:'+$'+annualLift.toLocaleString()+'/yr est. lift', tertiary:'$'+examCost.toLocaleString()+' exam + '+sh.min+'–'+sh.max+' study hrs' };

    } else if (tab === 'beginner') {
      if (c.tierClass !== 'tier-entry' && c.tierClass !== 'tier-mid') { score = -1; }
      else {
        score += examCost <= 0 ? 10 : examCost <= 200 ? 30 : examCost <= 400 ? 20 : examCost <= 600 ? 10 : 0;
        score += hasFree ? 20 : 0;
        score += tags.indexOf('Vendor-neutral') >= 0 ? 15 : 0;
        score += hasDod ? 15 : 0;
        score += hasHR ? 10 : 0;
        score += Math.round((120 - sh.min) / 4);
        metrics = { primary:sh.min+'–'+sh.max+' study hrs', secondary:hasFree?'✓ Free resources available':'Paid resources', tertiary:examCost?'$'+examCost.toLocaleString()+' exam':'Cost varies' };
      }
    }
    return { key:k, cert:c, score:score, metrics:metrics };
  }).filter(function(r){return r.score>=0;}).sort(function(a,b){return b.score-a.score;});
}

function renderCertRankings() {
  var listEl = document.getElementById('cr-list');
  if (!listEl) return;
  var ranked = _rankCerts(_crTab, _crDomain, _crTier);
  var medals = ['🥇','🥈','🥉'];
  var tierLabels = {'tier-entry':'Entry','tier-mid':'Mid','tier-senior':'Senior','tier-principal':'Principal','tier-exec':'Exec'};
  var tierColors = {'tier-entry':'var(--gn)','tier-mid':'var(--lb)','tier-senior':'var(--bl)','tier-principal':'var(--pu)','tier-exec':'var(--am)'};

  var noteEl = document.getElementById('cr-note');
  if (noteEl) noteEl.textContent = _CR_NOTES[_crTab] || '';
  if (ranked.length === 0) {
    listEl.innerHTML = '<p style="color:var(--mt);font-size:.85rem;text-align:center;padding:40px 0;">No certs match this filter combination.</p>';
    return;
  }
  var total = ranked.length;
  ranked = ranked.slice(0, _crShown);
  listEl.innerHTML = ranked.map(function(r, i) {
    var c = r.cert;
    var rank = i + 1;
    var medal = i < 3 ? medals[i] : '';
    var tierColor = tierColors[c.tierClass] || 'var(--mt)';
    var tierLabel = tierLabels[c.tierClass] || '';
    var tags = (c.tags||[]).slice(0,3).map(function(t){return '<span class="cr-tag">'+t+'</span>';}).join('');
    return '<div class="cr-card" onclick="openCert(\''+r.key+'\')">'
      +'<div class="cr-rank">'+(medal||'<span style="font-size:.75rem;font-family:var(--fm);color:var(--mt);">#'+rank+'</span>')+'</div>'
      +'<div class="cr-body">'
      +'<div class="cr-name">'+c.name+'</div>'
      +'<div class="cr-issuer">'+(c.issuer||'')+'</div>'
      +'<div class="cr-meta-row"><span class="cr-tier-badge" style="color:'+tierColor+';border-color:'+tierColor+';">'+tierLabel+'</span>'+tags+'</div>'
      +'</div>'
      +'<div class="cr-metrics">'
      +'<div class="cr-metric-primary">'+r.metrics.primary+'</div>'
      +'<div class="cr-metric-secondary">'+r.metrics.secondary+'</div>'
      +'<div class="cr-metric-tertiary">'+r.metrics.tertiary+'</div>'
      +'</div>'
      +'<div class="cr-arrow">›</div>'
      +'</div>';
  }).join('') + (total > ranked.length
    ? '<button class="cr-more" onclick="crShowMore()">Show '+Math.min(CR_PAGE, total - ranked.length)+' more <span>('+(total - ranked.length)+' remaining)</span></button>'
    : '<div class="cr-end">'+total+' cert'+(total===1?'':'s')+' ranked</div>');
}

var _CR_NOTES = {
  demand:'Score blends DoD 8140 approval, HR-filter status, vendor-neutrality, breadth across domains and estimated pay lift.',
  salary:'Estimated pay lift: individually researched where we have a figure, otherwise a tier-level estimate. Directional only, not survey data.',
  value:'Estimated first-year pay lift divided by what the cert costs you: exam fee plus study time valued at $'+CR_HOURLY_VALUE+'/hr. Certs without a published exam fee are not ranked here.',
  beginner:'Entry and mid-tier certs scored on exam cost, free study resources, vendor-neutrality, DoD/HR recognition and study time.'
};
function crShowMore() { _crShown += CR_PAGE; renderCertRankings(); }

function crSetTab(tab, el) {
  _crTab = tab; _crShown = CR_PAGE;
  document.querySelectorAll('.cr-tab').forEach(function(b){b.classList.remove('active');});
  if (el) el.classList.add('active');
  renderCertRankings();
}
function crSetDomain(domain, el) {
  _crDomain = domain; _crShown = CR_PAGE;
  document.querySelectorAll('#cr-domain-chips .cr-chip').forEach(function(b){b.classList.remove('active');});
  if (el) el.classList.add('active');
  renderCertRankings();
}
function crSetTier(tier, el) {
  _crTier = tier; _crShown = CR_PAGE;
  document.querySelectorAll('#cr-tier-chips .cr-chip').forEach(function(b){b.classList.remove('active');});
  if (el) el.classList.add('active');
  renderCertRankings();
}

_pageInits['certranks'] = function() {
  _crTab = 'demand'; _crDomain = 'all'; _crTier = 'all'; _crShown = CR_PAGE;
  document.querySelectorAll('.cr-tab').forEach(function(b,i){b.classList.toggle('active',i===0);});
  document.querySelectorAll('#cr-domain-chips .cr-chip').forEach(function(b,i){b.classList.toggle('active',i===0);});
  document.querySelectorAll('#cr-tier-chips .cr-chip').forEach(function(b,i){b.classList.toggle('active',i===0);});
  renderCertRankings();
};

// ─── v44: Salary Dynamic % by Job Title ──────────────────────────────────────
var CERT_ROLE_WEIGHTS = {
  soc:   {gcih:1.0,gcfa:1.0,gcfe:0.75,gpen:0.75,cissp:0.75,cism:0.5,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,oscp:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  de:    {gcih:1.0,gcfa:1.0,gcfe:1.0,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,gpen:0.75,cissp:0.75,cism:0.5,oscp:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  ir:    {gcih:1.0,gcfa:1.0,gcfe:1.0,gpen:0.75,cissp:0.75,cism:0.5,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,oscp:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  ti:    {gcfa:1.0,gcfe:1.0,gcih:0.75,gpen:0.75,cissp:0.75,oscp:0.5,cism:0.5,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  ma:    {gcfa:1.0,gcfe:1.0,gcih:0.75,gpen:0.5,oscp:0.5,cissp:0.5,cism:0.5,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  pt:    {oscp:1.0,gpen:1.0,gcih:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,gcfa:0.75,gcfe:0.75,cissp:0.5,cism:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  rt:    {oscp:1.0,gpen:1.0,gcih:0.75,gcfa:0.75,gcfe:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,cissp:0.5,cism:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  as:    {aws_sec:1.0,azure_sec:1.0,gcp_sec:1.0,oscp:0.75,ccsp:0.75,gpen:0.75,cissp:0.75,gcih:0.5,gcfa:0.5,gcfe:0.5,cism:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  iam:   {cissp:1.0,azure_sec:1.0,aws_sec:0.75,gcp_sec:0.75,cism:0.75,ccsp:0.75,crisc:0.5,cisa:0.5,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5,masters:0.75,phd:0.75},
  vm:    {cissp:0.75,gpen:0.75,oscp:0.75,gcih:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,gcfa:0.5,gcfe:0.5,cism:0.5,ccsp:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  grc:   {cissp:1.0,cism:1.0,cisa:1.0,crisc:1.0,ccsp:0.75,masters:0.75,phd:0.75,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  se:    {aws_sec:1.0,azure_sec:1.0,gcp_sec:1.0,cissp:0.75,ccsp:0.75,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5,cism:0.5,cisa:0.5,crisc:0.5,masters:0.75,phd:0.75},
  sa:    {cissp:1.0,cism:1.0,ccsp:1.0,masters:1.0,phd:1.0,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,crisc:0.75,cisa:0.75,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  cs:    {aws_sec:1.0,ccsp:1.0,azure_sec:1.0,gcp_sec:1.0,cissp:0.75,cism:0.5,masters:0.75,phd:0.75,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5,cisa:0.5,crisc:0.5},
  ciso:  {cissp:1.0,cism:1.0,cisa:1.0,crisc:1.0,masters:1.0,phd:1.0,ccsp:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  risk:  {crisc:1.0,cisa:1.0,cissp:0.75,cism:0.75,masters:0.75,phd:0.75,ccsp:0.5,aws_sec:0.5,azure_sec:0.5,gcp_sec:0.5,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  aise:  {aws_sec:1.0,azure_sec:1.0,gcp_sec:1.0,cissp:0.75,masters:0.75,phd:1.0,ccsp:0.75,oscp:0.5,gpen:0.5,cism:0.5,cisa:0.5,crisc:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  mlrt:  {oscp:0.75,gpen:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,masters:1.0,phd:1.0,cissp:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5,cism:0.5,cisa:0.5,crisc:0.5,ccsp:0.5},
  aits:  {masters:1.0,phd:1.0,cissp:0.75,cism:0.75,aws_sec:0.75,azure_sec:0.75,gcp_sec:0.75,ccsp:0.5,cisa:0.5,crisc:0.5,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5},
  mlsec: {aws_sec:1.0,azure_sec:1.0,gcp_sec:1.0,cissp:0.5,masters:0.75,phd:0.75,ccsp:0.75,cism:0.5,cisa:0.5,crisc:0.5,oscp:0.5,gpen:0.5,gcih:0.5,gcfa:0.5,gcfe:0.5}
};

var _ALL_SALARY_CERTS = [
  ['cissp','CISSP'],['cism','CISM'],['aws_sec','AWS Security Specialty'],
  ['ccsp','CCSP'],['oscp','OSCP'],['cisa','CISA'],['crisc','CRISC'],
  ['azure_sec','Azure Security (SC-500)'],['gcp_sec','GCP Security Engineer'],
  ['gpen','GPEN'],['gcih','GCIH'],['gcfa','GCFA'],['gcfe','GCFE'],
  ['masters',"Master's Degree"],['phd','PhD']
];

// ─── v45: Cert Search & Add ───────────────────────────────────────────────────
var _salaryTopCertKeys = {};

function _salCertBonus(certKey, roleKey) {
  var normKey = certKey.replace(/-/g,'_');
  var base = CERT_BONUSES[normKey] || 0;
  if (!base && typeof CERTS !== 'undefined' && CERTS[certKey]) {
    base = (CERT_TIER_BONUS && CERT_TIER_BONUS[CERTS[certKey].tierClass]) || 0.06;
  }
  var weights = (CERT_ROLE_WEIGHTS && roleKey && CERT_ROLE_WEIGHTS[roleKey]) || {};
  var w = weights[normKey] !== undefined ? weights[normKey] : 0.5;
  return base * w;
}

var _salaryCurrentRole = '';
function _buildCertList(roleKey) {
  _salaryCurrentRole = roleKey || '';
  var el = document.getElementById('sc-cert-bonuses');
  if (!el) return;
  var checked = {};
  el.querySelectorAll('input[type=checkbox]').forEach(function(cb) {
    if (cb.checked) checked[cb.value] = true;
  });
  var addedEl = document.getElementById('sc-cert-added');
  if (addedEl) addedEl.innerHTML = '';
  var weights = (CERT_ROLE_WEIGHTS && roleKey && CERT_ROLE_WEIGHTS[roleKey]) || {};
  var scored = _ALL_SALARY_CERTS.map(function(c) {
    var base = CERT_BONUSES[c[0]] || 0;
    var w = weights[c[0]] !== undefined ? weights[c[0]] : 0.5;
    var bonus = base * w;
    return {key: c[0], label: c[1], bonus: bonus, pct: Math.round(bonus * 100)};
  }).sort(function(a, b) { return b.pct - a.pct; });
  var top = scored.slice(0, 10);
  _salaryTopCertKeys = {};
  top.forEach(function(t) { _salaryTopCertKeys[t.key] = true; });
  el.innerHTML = top.map(function(item) {
    return '<label class="sc-cert-cb"><input type="checkbox" value="' + item.key + '" data-bonus="' + item.bonus + '"'
      + (checked[item.key] ? ' checked' : '') + ' onchange="calcSalary()"> '
      + item.label + ' <span class="sc-cert-pct">(+' + item.pct + '%)</span></label>';
  }).join('');
  // Inject added-certs container + search UI (once)
  if (!document.getElementById('sc-cert-search-wrap')) {
    var addedDiv = document.createElement('div');
    addedDiv.id = 'sc-cert-added';
    addedDiv.className = 'sc-cert-bonuses';
    addedDiv.style.marginTop = '6px';
    el.parentNode.insertBefore(addedDiv, el.nextSibling);
    var wrap = document.createElement('div');
    wrap.id = 'sc-cert-search-wrap';
    wrap.className = 'sc-cert-search-wrap';
    wrap.innerHTML = '<input type="text" class="sc-cert-search" id="sc-cert-searchbox" placeholder="Search for more Certifications..." autocomplete="off">'
      + '<div class="sc-cert-dropdown" id="sc-cert-dropdown"></div>';
    addedDiv.parentNode.insertBefore(wrap, addedDiv.nextSibling);
    document.getElementById('sc-cert-searchbox').addEventListener('input', function() {
      _salarySearchInput(this);
    });
    document.getElementById('sc-cert-searchbox').addEventListener('focus', function() {
      _salarySearchInput(this);
    });
  } else {
    var sb = document.getElementById('sc-cert-searchbox');
    if (sb) sb.value = '';
    var dd = document.getElementById('sc-cert-dropdown');
    if (dd) { dd.innerHTML = ''; dd.classList.remove('open'); }
  }
}


function _salarySearchInput(el) {
  var roleKey = _salaryCurrentRole;
  var q = el.value.trim().toLowerCase();
  var dd = document.getElementById('sc-cert-dropdown');
  if (!dd) return;
  if (q.length < 1) { dd.innerHTML = ''; dd.classList.remove('open'); return; }
  var addedKeys = {};
  var addedEl = document.getElementById('sc-cert-added');
  if (addedEl) addedEl.querySelectorAll('input').forEach(function(cb) { addedKeys[cb.value] = true; });
  var results = [];
  if (typeof CERTS !== 'undefined') {
    Object.keys(CERTS).forEach(function(k) {
      if (_salaryTopCertKeys[k] || addedKeys[k]) return;
      var c = CERTS[k];
      if (!c || !c.name) return;
      if (c.name.toLowerCase().indexOf(q) < 0 && k.toLowerCase().indexOf(q) < 0) return;
      var bonus = _salCertBonus(k, roleKey);
      results.push({key: k, name: c.name, bonus: bonus, pct: Math.round(bonus * 100)});
    });
  }
  results.sort(function(a, b) { return b.pct - a.pct; });
  results = results.slice(0, 8);
  if (results.length === 0) {
    dd.innerHTML = '<div class="sc-cert-dd-empty">No certifications found</div>';
    dd.classList.add('open');
    return;
  }
  dd.innerHTML = results.map(function(r) {
    var safeName = r.name.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    return '<div class="sc-cert-dd-item" onclick="_salaryAddCert(\'' + r.key + '\',\'' + safeName + '\',' + r.bonus + ')">'
      + '<span>' + r.name + '</span>'
      + '<span class="sc-cert-pct">(+' + r.pct + '%)</span>'
      + '</div>';
  }).join('');
  dd.classList.add('open');
}

document.addEventListener('click', function(e) {
  if (!e.target.closest('#sc-cert-search-wrap')) {
    var dd = document.getElementById('sc-cert-dropdown');
    if (dd) { dd.innerHTML = ''; dd.classList.remove('open'); }
  }
});

function _salaryAddCert(key, name, bonusDecimal) {
  var container = document.getElementById('sc-cert-added');
  if (!container) return;
  if (container.querySelector('input[value="' + key + '"]')) return;
  var pct = Math.round(bonusDecimal * 100);
  var chip = document.createElement('label');
  chip.className = 'sc-cert-cb sc-cert-added-chip';
  chip.innerHTML = '<input type="checkbox" checked value="' + key + '" data-bonus="' + bonusDecimal + '" onchange="calcSalary()">'
    + ' ' + name + ' <span class="sc-cert-pct">(+' + pct + '%)</span>'
    + ' <button type="button" class="sc-cert-remove" onclick="event.preventDefault();_salaryRemoveCert(this)">&#x2715;</button>';
  container.appendChild(chip);
  var sb = document.getElementById('sc-cert-searchbox');
  if (sb) sb.value = '';
  var dd = document.getElementById('sc-cert-dropdown');
  if (dd) { dd.innerHTML = ''; dd.classList.remove('open'); }
  calcSalary();
}

function _salaryRemoveCert(btn) {
  var chip = btn.closest('.sc-cert-added-chip');
  if (chip) chip.remove();
  calcSalary();
}

// ══════════════════════════════════════════════════════════════════
// v58 — FEATURE REQUESTS & ISSUES (feedback page)
// ══════════════════════════════════════════════════════════════════

var _fbType         = 'feature'; // 'feature' | 'issue'
var _fbItems        = [];
var _fbUserVotes    = {};        // { itemId: 1 | -1 | 0 }
var _fbOpenComments = {};        // { itemId: true }

// ── Page init ──────────────────────────────────────────────────────
_pageInits['feedback'] = function() {
  _fbType = 'feature';
  document.getElementById('fb-tab-feature').classList.add('active');
  document.getElementById('fb-tab-issue').classList.remove('active');
  var fw = document.getElementById('fb-form-wrap');
  if (fw) fw.style.display = 'none';
  _fbOpenComments = {};
  fbLoadItems();
};

// ── Type toggle ────────────────────────────────────────────────────
function fbSetType(type) {
  _fbType = type;
  document.getElementById('fb-tab-feature').classList.toggle('active', type === 'feature');
  document.getElementById('fb-tab-issue').classList.toggle('active', type === 'issue');
  var lbl = document.getElementById('fb-form-type-label');
  if (lbl) lbl.textContent = type === 'feature' ? 'Submit a Feature Request' : 'Report an Issue / Bug';
  fbLoadItems();
}

// ── Load items from Supabase ───────────────────────────────────────
function fbLoadItems() {
  var listEl = document.getElementById('fb-list');
  if (!listEl) return;
  listEl.innerHTML = '<div class="fb-loading">Loading\u2026</div>';

  var statusFilter = (document.getElementById('fb-status-filter') || {}).value || '';
  var sort         = (document.getElementById('fb-sort') || {}).value || 'score';

  var q = _sb.from('feedback_with_votes').select('*').eq('type', _fbType);
  if (statusFilter) q = q.eq('status', statusFilter);

  q.then(function(r) {
    if (r.error) { listEl.innerHTML = '<div class="fb-empty">Error loading items. Please try again.</div>'; return; }
    var items = r.data || [];
    // Sort client-side
    items.sort(function(a, b) {
      if (sort === 'score') return (b.score - a.score) || (new Date(b.created_at) - new Date(a.created_at));
      return new Date(b.created_at) - new Date(a.created_at);
    });
    _fbItems = items;

    // Fetch user's votes if logged in
    if (_currentUser) {
      var ids = items.map(function(i) { return i.id; });
      if (ids.length === 0) { fbRenderList(); return; }
      _sb.from('feedback_votes').select('item_id,vote').eq('user_id', _currentUser.id).in('item_id', ids).then(function(vr) {
        _fbUserVotes = {};
        if (vr.data) vr.data.forEach(function(v) { _fbUserVotes[v.item_id] = v.vote; });
        fbRenderList();
      });
    } else {
      _fbUserVotes = {};
      fbRenderList();
    }
  });
}

// ── Render list ────────────────────────────────────────────────────
function fbRenderList() {
  var listEl = document.getElementById('fb-list');
  if (!listEl) return;
  if (!_fbItems.length) {
    var label = _fbType === 'feature' ? 'feature request' : 'issue';
    listEl.innerHTML = '<div class="fb-empty">No ' + label + 's yet \u2014 be the first to submit!</div>';
    return;
  }
  listEl.innerHTML = _fbItems.map(function(item) { return fbItemCard(item); }).join('');
}

// ── Item card HTML ─────────────────────────────────────────────────
function fbItemCard(item) {
  var score   = parseInt(item.score) || 0;
  var uv      = _fbUserVotes[item.id] || 0;
  var upCls   = uv === 1  ? ' fb-voted-up'   : '';
  var dnCls   = uv === -1 ? ' fb-voted-down' : '';
  var body    = _escFb(item.body || '');
  var bodyTrunc = body.length > 200 ? body.slice(0, 200) + '\u2026' : body;
  var cc      = parseInt(item.comment_count) || 0;
  var statusHtml = '<span class="fb-status-badge fb-status-' + _escFb(item.status) + '">' + _fbStatusLabel(item.status) + '</span>';
  var typeHtml   = '<span class="fb-type-chip ' + _escFb(item.type) + '">' + (item.type === 'feature' ? '\u2728 Feature' : '\uD83D\uDC1B Issue') + '</span>';
  var expanded   = _fbOpenComments[item.id] ? '' : 'style="display:none"';
  return '<div class="fb-item" id="fb-item-' + _escFb(item.id) + '">'
    + '<div class="fb-item-vote-col">'
    +   '<button class="fb-upvote' + upCls + '" onclick="fbVote(\'' + _escFb(item.id) + '\',1)" title="Upvote">\u25B2</button>'
    +   '<div class="fb-score" id="fb-score-' + _escFb(item.id) + '">' + score + '</div>'
    +   '<button class="fb-downvote' + dnCls + '" onclick="fbVote(\'' + _escFb(item.id) + '\',-1)" title="Downvote">\u25BC</button>'
    + '</div>'
    + '<div class="fb-item-main">'
    +   '<div class="fb-item-header">'
    +     '<div class="fb-item-title">' + _escFb(item.title) + '</div>'
    +     statusHtml
    +   '</div>'
    +   '<div class="fb-item-meta">'
    +     typeHtml
    +     '<span class="fb-meta-sep">&middot;</span>'
    +     '<span class="fb-meta-author">' + _escFb(item.user_name || 'Anonymous') + '</span>'
    +     '<span class="fb-meta-sep">&middot;</span>'
    +     '<span class="fb-meta-date">' + _fbTimeAgo(item.created_at) + '</span>'
    +   '</div>'
    + (bodyTrunc ? '<div class="fb-item-body">' + bodyTrunc + '</div>' : '')
    +   '<div class="fb-item-footer">'
    +     '<button class="fb-expand-btn" id="fb-expand-' + _escFb(item.id) + '" onclick="fbToggleComments(\'' + _escFb(item.id) + '\')">'
    +       '\uD83D\uDCAC ' + cc + ' comment' + (cc !== 1 ? 's' : '') + ((_fbOpenComments[item.id]) ? ' \u25B2 Collapse' : ' \u25BC Expand')
    +     '</button>'
    +   '</div>'
    +   '<div class="fb-comments-wrap" id="fb-cmts-' + _escFb(item.id) + '" ' + expanded + '>'
    +     '<div class="fb-comment-list" id="fb-clist-' + _escFb(item.id) + '"></div>'
    +     fbCommentForm(item.id)
    +   '</div>'
    + '</div>'
    + '</div>';
}

function _fbStatusLabel(s) {
  return {open:'Open','in-progress':'In Progress',completed:'Completed',closed:'Closed'}[s] || s;
}

function _fbTimeAgo(iso) {
  if (!iso) return '';
  var diff = Date.now() - new Date(iso).getTime();
  var mins = Math.floor(diff/60000), hrs = Math.floor(mins/60), days = Math.floor(hrs/24);
  if (mins < 2)  return 'just now';
  if (mins < 60) return mins + 'm ago';
  if (hrs  < 24) return hrs  + 'h ago';
  if (days < 30) return days + 'd ago';
  return new Date(iso).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
}

function _escFb(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// ── Voting ─────────────────────────────────────────────────────────
function fbVote(itemId, dir) {
  if (!_currentUser) { fbShowLoginGate(); return; }

  var prev = _fbUserVotes[itemId] || 0;

  // Optimistic update
  var scoreEl = document.getElementById('fb-score-' + itemId);
  var card    = document.getElementById('fb-item-' + itemId);
  var upBtn   = card && card.querySelector('.fb-upvote');
  var dnBtn   = card && card.querySelector('.fb-downvote');

  function applyVoteClasses(v) {
    if (!upBtn || !dnBtn) return;
    upBtn.classList.toggle('fb-voted-up',   v === 1);
    dnBtn.classList.toggle('fb-voted-down', v === -1);
  }

  var newVote;
  if (prev === dir) {
    // Unvote
    newVote = 0;
    _fbUserVotes[itemId] = 0;
    applyVoteClasses(0);
    if (scoreEl) scoreEl.textContent = (parseInt(scoreEl.textContent) - dir);
    _sb.from('feedback_votes').delete().eq('item_id', itemId).eq('user_id', _currentUser.id).then(function(r) {
      if (r.error) { _fbUserVotes[itemId] = prev; applyVoteClasses(prev); if(scoreEl) scoreEl.textContent=(parseInt(scoreEl.textContent)+dir); showToast('Vote error. Try again.'); }
      else _fbRefreshScore(itemId);
    });
  } else if (prev === 0) {
    // New vote
    newVote = dir;
    _fbUserVotes[itemId] = dir;
    applyVoteClasses(dir);
    if (scoreEl) scoreEl.textContent = (parseInt(scoreEl.textContent) + dir);
    _sb.from('feedback_votes').insert({item_id:itemId, user_id:_currentUser.id, vote:dir}).then(function(r) {
      if (r.error) { _fbUserVotes[itemId] = 0; applyVoteClasses(0); if(scoreEl) scoreEl.textContent=(parseInt(scoreEl.textContent)-dir); showToast('Vote error. Try again.'); }
      else _fbRefreshScore(itemId);
    });
  } else {
    // Flip vote
    newVote = dir;
    _fbUserVotes[itemId] = dir;
    applyVoteClasses(dir);
    if (scoreEl) scoreEl.textContent = (parseInt(scoreEl.textContent) + dir * 2);
    _sb.from('feedback_votes').update({vote:dir}).eq('item_id', itemId).eq('user_id', _currentUser.id).then(function(r) {
      if (r.error) { _fbUserVotes[itemId] = prev; applyVoteClasses(prev); if(scoreEl) scoreEl.textContent=(parseInt(scoreEl.textContent)-dir*2); showToast('Vote error. Try again.'); }
      else _fbRefreshScore(itemId);
    });
  }
}

function _fbRefreshScore(itemId) {
  _sb.from('feedback_with_votes').select('score').eq('id', itemId).single().then(function(r) {
    if (!r.error && r.data) {
      var el = document.getElementById('fb-score-' + itemId);
      if (el) el.textContent = r.data.score;
    }
  });
}

// ── Login gate ─────────────────────────────────────────────────────
function fbShowLoginGate() {
  var gate = document.getElementById('fb-login-gate');
  if (!gate) return;
  gate.style.display = 'block';
  gate.scrollIntoView({behavior:'smooth', block:'nearest'});
  clearTimeout(window._fbGateTimer);
  window._fbGateTimer = setTimeout(function() { gate.style.display = 'none'; }, 6000);
}

// ── Submit form ────────────────────────────────────────────────────
function fbOpenForm() {
  if (!_currentUser) { openAuthModal('signin'); return; }
  var fw = document.getElementById('fb-form-wrap');
  if (!fw) return;
  fw.style.display = 'block';
  fw.scrollIntoView({behavior:'smooth', block:'nearest'});
  setTimeout(function() { var t = document.getElementById('fb-title'); if(t) t.focus(); }, 200);
  var lbl = document.getElementById('fb-form-type-label');
  if (lbl) lbl.textContent = _fbType === 'feature' ? 'Submit a Feature Request' : 'Report an Issue / Bug';
}

function fbCloseForm() {
  var fw = document.getElementById('fb-form-wrap');
  if (fw) fw.style.display = 'none';
  var t = document.getElementById('fb-title'); if(t) t.value = '';
  var b = document.getElementById('fb-body');  if(b) b.value = '';
  var h = document.getElementById('fb-char-hint'); if(h) h.textContent = '0 / 120';
}

function fbSubmitItem() {
  var titleEl = document.getElementById('fb-title');
  var bodyEl  = document.getElementById('fb-body');
  var btn     = document.getElementById('fb-submit-item-btn');
  var title   = (titleEl && titleEl.value.trim()) || '';
  var body    = (bodyEl  && bodyEl.value.trim())  || '';
  if (title.length < 3) { showToast('Please enter a title (at least 3 characters).'); if(titleEl) titleEl.focus(); return; }
  if (!_currentUser) { openAuthModal('signin'); return; }

  var p = loadProfile();
  var userName = (p.username || p.name || _currentUser.email.split('@')[0] || 'Anonymous').slice(0, 60);

  if (btn) { btn.disabled = true; btn.textContent = 'Submitting\u2026'; }

  _sb.from('feedback_items').insert({
    type:      _fbType,
    title:     title.slice(0, 120),
    body:      body.slice(0, 2000),
    user_id:   _currentUser.id,
    user_name: userName
  }).select().single().then(function(r) {
    if (r.error) {
      showToast('Error: ' + r.error.message);
      if (btn) { btn.disabled = false; btn.textContent = 'Submit'; }
      return;
    }
    fbCloseForm();
    showToast('Submitted! Thanks for your feedback \uD83D\uDE4F');
    fbNotifyAdmin(r.data);
    fbLoadItems();
    if (btn) { btn.disabled = false; btn.textContent = 'Submit'; }
  });
}

// ── Admin notification (fire-and-forget) ───────────────────────────
function fbNotifyAdmin(item) {
  _sb.auth.getSession().then(function(sr) {
    var token = sr.data && sr.data.session && sr.data.session.access_token;
    if (!token || !item) return;
    fetch(EDGE_BASE + '/feedback-notify', {
      method: 'POST',
      headers: { 'Content-Type':'application/json', 'Authorization':'Bearer '+token },
      body: JSON.stringify({ itemId:item.id, type:item.type, title:item.title, userName:item.user_name })
    }).catch(function() {}); // swallow errors — fire and forget
  });
}

// ── Comments ───────────────────────────────────────────────────────
function fbToggleComments(itemId) {
  var wrap = document.getElementById('fb-cmts-' + itemId);
  var btn  = document.getElementById('fb-expand-' + itemId);
  if (!wrap) return;
  var isOpen = _fbOpenComments[itemId];
  _fbOpenComments[itemId] = !isOpen;
  wrap.style.display = isOpen ? 'none' : 'block';
  var item = _fbItems.find(function(i) { return i.id === itemId; }) || {};
  var cc   = parseInt(item.comment_count) || 0;
  if (btn) btn.textContent = '\uD83D\uDCAC ' + cc + ' comment' + (cc !== 1 ? 's' : '') + ((!isOpen) ? ' \u25B2 Collapse' : ' \u25BC Expand');
  if (!isOpen) fbLoadComments(itemId);
}

function fbLoadComments(itemId) {
  var listEl = document.getElementById('fb-clist-' + itemId);
  if (!listEl) return;
  _sb.from('feedback_comments').select('*').eq('item_id', itemId).order('created_at', {ascending:true}).then(function(r) {
    if (r.error) { listEl.innerHTML = '<div class="fb-comment"><span style="color:var(--mt);font-size:.78rem;">Could not load comments.</span></div>'; return; }
    listEl.innerHTML = fbRenderComments(r.data || []);
  });
}

function fbRenderComments(comments) {
  if (!comments.length) return '<div style="font-size:.78rem;color:var(--mt);padding:8px 0;">No comments yet \u2014 be the first!</div>';
  return comments.map(function(c) {
    var canDel = _currentUser && c.user_id === _currentUser.id;
    return '<div class="fb-comment">'
      + '<div class="fb-comment-header">'
      +   '<span class="fb-comment-author">' + _escFb(c.user_name||'Anonymous') + '</span>'
      +   '<span style="display:flex;align-items:center;gap:8px;">'
      +     '<span class="fb-comment-time">' + _fbTimeAgo(c.created_at) + '</span>'
      +     (canDel ? '<button class="fb-comment-delete" onclick="fbDeleteComment(\'' + _escFb(c.id) + '\',\'' + _escFb(c.item_id) + '\')" title="Delete">&#x2715;</button>' : '')
      +   '</span>'
      + '</div>'
      + '<div class="fb-comment-body">' + _escFb(c.body) + '</div>'
      + '</div>';
  }).join('');
}

function fbCommentForm(itemId) {
  return '<div class="fb-comment-form" id="fb-cform-' + _escFb(itemId) + '">'
    + '<textarea class="fb-comment-input" id="fb-cinput-' + _escFb(itemId) + '" placeholder="Add a comment\u2026" rows="2"></textarea>'
    + '<button class="fb-comment-submit" onclick="fbPostComment(\'' + _escFb(itemId) + '\')">Post</button>'
    + '</div>';
}

function fbPostComment(itemId) {
  if (!_currentUser) { openAuthModal('signin'); return; }
  var inp = document.getElementById('fb-cinput-' + itemId);
  var body = inp && inp.value.trim();
  if (!body || body.length < 2) { showToast('Please write a comment first.'); return; }
  var p = loadProfile();
  var userName = (p.username || p.name || _currentUser.email.split('@')[0] || 'Anonymous').slice(0, 60);
  _sb.from('feedback_comments').insert({
    item_id:   itemId,
    user_id:   _currentUser.id,
    user_name: userName,
    body:      body.slice(0, 1000)
  }).then(function(r) {
    if (r.error) { showToast('Error: ' + r.error.message); return; }
    if (inp) inp.value = '';
    fbLoadComments(itemId);
    // Update comment count in cached items
    var idx = _fbItems.findIndex ? _fbItems.findIndex(function(i) { return i.id===itemId; }) : -1;
    if (idx > -1) _fbItems[idx].comment_count = (parseInt(_fbItems[idx].comment_count)||0) + 1;
    var btn = document.getElementById('fb-expand-' + itemId);
    if (btn) { var cc = parseInt((_fbItems[idx]||{}).comment_count)||0; btn.textContent = '\uD83D\uDCAC ' + cc + ' comment' + (cc!==1?'s':'') + ' \u25B2 Collapse'; }
  });
}

function fbDeleteComment(commentId, itemId) {
  if (!confirm('Delete this comment?')) return;
  _sb.from('feedback_comments').delete().eq('id', commentId).eq('user_id', _currentUser.id).then(function(r) {
    if (r.error) { showToast('Error: ' + r.error.message); return; }
    fbLoadComments(itemId);
  });
}

// ── Admin: status management ───────────────────────────────────────
function _renderAdminFeedback() {
  var el = document.getElementById('admin-feedback-panel');
  if (!el) return;
  el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">Loading\u2026</p>';
  _sb.from('feedback_items').select('id,type,title,status,user_name,created_at').order('created_at', {ascending:false}).then(function(r) {
    if (r.error) { el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">Error: ' + _e(r.error.message) + '</p>'; return; }
    var items = r.data || [];
    if (!items.length) { el.innerHTML = '<p style="font-size:.78rem;color:var(--mt);">No submissions yet.</p>'; return; }
    el.innerHTML = items.map(function(item) {
      var typeChip = '<span class="fb-type-chip ' + _escFb(item.type) + '" style="font-size:.5rem;">' + (item.type==='feature'?'Feature':'Issue') + '</span>';
      return '<div class="fb-admin-item">'
        + '<div class="fb-admin-item-info">'
        +   '<div class="fb-admin-item-title">' + typeChip + ' ' + _escFb(item.title) + '</div>'
        +   '<div class="fb-admin-item-meta">' + _escFb(item.user_name||'Anonymous') + ' &middot; ' + _fbTimeAgo(item.created_at) + '</div>'
        + '</div>'
        + '<select class="fb-admin-status-select" onchange="fbAdminSetStatus(\'' + _escFb(item.id) + '\',this.value)">'
        +   ['open','in-progress','completed','closed'].map(function(s) {
              return '<option value="' + s + '"' + (item.status===s?' selected':'') + '>' + _fbStatusLabel(s) + '</option>';
            }).join('')
        + '</select>'
        + '</div>';
    }).join('');
  });
}

function fbAdminSetStatus(itemId, newStatus) {
  _sb.from('feedback_items').update({status:newStatus, updated_at:new Date().toISOString()}).eq('id', itemId).then(function(r) {
    if (r.error) { showToast('Error: ' + r.error.message); return; }
    showToast('Status updated to \u201c' + _fbStatusLabel(newStatus) + '\u201d');
  });
}

// ── Wire _renderAdminFeedback into profile page init ───────────────
_pageInits.profile = (function(_o) {
  return function() {
    if (_o) _o();
    if (typeof isAdmin === 'function' && isAdmin()) _renderAdminFeedback();
  };
})(_pageInits.profile);

// ── Open the page named in the URL path (or an old #hash) on first load (shared links) ──
// Stripe-return and ?post= deep links are handled by their own blocks above.
(function() {
  function go() {
    var s = window.location.search;
    if (window._fromCheckout || s.indexOf('post=') !== -1 || s.indexOf('checkout=') !== -1) return;
    var home = window.location.pathname === '/' || window.location.pathname === '/index.html';
    if (home && !window.location.hash) return;
    _routeFromHash();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
})();

// ─── ACCESSIBILITY: dialog behavior and keyboard access ─────────────────────
// Modals open and close by many different mechanisms (classes or inline display), so this watches their
// state instead of editing every open/close function: ARIA roles, Escape to close, Tab kept inside the
// open dialog, and focus returned to what opened it. Also makes click-only elements keyboard-operable.
(function () {
  var MODALS = {
    'blog-modal':        { label: 'Blog post',            close: function () { closePost(); } },
    'iprep-modal':       { label: 'Interview prep',       close: function () { closeIprepModal(); } },
    'job-detail-modal':  { label: 'Job details',          close: function () { closeJobDetail(); } },
    'cert-compare-modal':{ label: 'Compare certifications', close: function () { closeCertCompare(); } },
    'cert-detail-panel': { label: 'Certification details', close: function () { closeCert(); } },
    'dc-modal':          { label: 'Daily challenge',      close: function () { closeDCModal(); } },
    'quiz-modal':        { label: 'Career quiz',          close: function () { closeQuizModal(); } },
    'auth-modal':        { label: 'Sign in',              close: function () { closeAuthModal(); } },
    'path-chooser-modal':{ label: 'Find your path',       close: function () { closePathChooser(); } },
    'blog-edit-modal':   { label: 'Edit blog post',       close: function () { closeBlogEditor(); } }
  };
  var OPEN_CLASSES = ['open', 'ccm-open', 'dc-modal-open'];
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  var stack = [];   // ids of open modals, oldest first
  var openers = {}; // id -> element that had focus when the modal opened

  function isOpen(el) {
    for (var i = 0; i < OPEN_CLASSES.length; i++) if (el.classList.contains(OPEN_CLASSES[i])) return true;
    var d = el.style.display;
    return d !== '' && d !== 'none';
  }
  function focusables(el) {
    return Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), function (n) { return n.offsetParent !== null; });
  }
  function sync(id) {
    var el = document.getElementById(id); if (!el) return;
    var open = isOpen(el), idx = stack.indexOf(id);
    if (open && idx === -1) {
      stack.push(id);
      openers[id] = document.activeElement;
      setTimeout(function () {
        var f = focusables(el)[0];
        if (!f) { el.setAttribute('tabindex', '-1'); f = el; }
        try { f.focus({ preventScroll: true }); } catch (e) {}
      }, 60);
    } else if (!open && idx !== -1) {
      stack.splice(idx, 1);
      var back = openers[id]; delete openers[id];
      if (back && document.body.contains(back) && back.focus) { try { back.focus({ preventScroll: true }); } catch (e) {} }
    }
  }
  function init() {
    Object.keys(MODALS).forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', MODALS[id].label);
      new MutationObserver(function () { sync(id); }).observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      sync(id);
    });
  }
  document.addEventListener('keydown', function (e) {
    var top = stack.length ? stack[stack.length - 1] : null;
    if (top && e.key === 'Escape') { e.preventDefault(); MODALS[top].close(); return; }
    if (top && e.key === 'Tab') {
      var el = document.getElementById(top), f = el ? focusables(el) : [];
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    // Enter / Space activates click-only elements that we made focusable below.
    var t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('data-kb') === '1') {
      e.preventDefault(); t.click();
    }
  });

  // Make div/span/li elements that only have an inline onclick reachable and operable by keyboard.
  var NATIVE = /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL)$/;
  function enhance(root) {
    var nodes = (root || document).querySelectorAll('[onclick]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (NATIVE.test(n.tagName) || n.hasAttribute('tabindex') || n.getAttribute('data-kb')) continue;
      var h = n.getAttribute('onclick') || '';
      if (h.indexOf('event.target===this') !== -1 || h.indexOf('stopPropagation') !== -1) continue; // backdrops
      if (n.querySelector('a,button,input,select,textarea')) continue; // contains real controls
      n.setAttribute('tabindex', '0');
      if (!n.getAttribute('role')) n.setAttribute('role', 'button');
      n.setAttribute('data-kb', '1');
    }
  }
  var pending = false;
  function scheduleEnhance() {
    if (pending) return; pending = true;
    setTimeout(function () { pending = false; enhance(document); }, 200);
  }
  function start() {
    init(); enhance(document);
    new MutationObserver(scheduleEnhance).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// ─── HOME v3: path chooser, returning-visitor quick start, data-driven sections, scroll reveal ───────────
document.documentElement.classList.add('js-hp3');

// Guests pick where they are starting. "Not sure yet" opens the quiz.
function heroDoor(kind) {
  if (kind === 'unsure') { openPathChooser(); return; }
  if (kind === 'student') { showPage('training'); return; }
  if (kind === 'practitioner') { showPage('certs'); return; }
  // career changers: the plain-English first-role guide when it has loaded, else the career ladder
  var slug = 'how-to-get-into-cybersecurity-with-no-experience';
  if (_dbPosts.some(function (p) { return p.slug === slug; })) { showPage('blog'); openPost(slug); }
  else showPage('ladder');
}

function _heroNextStep(p) {
  var prog = getCertProgress(), inprog = Object.keys(prog).filter(function (k) { return prog[k] === 'inprog' && CERTS[k]; })[0];
  var cx = null; try { cx = JSON.parse(localStorage.getItem('isd_cipher') || 'null'); } catch (e) {}
  if (!p.targetRole && cx && cx.top && cx.top.length) return { t: 'Review your Cipher plan', d: 'Your best fit: ' + cx.top[0].name + '. Set it as your target role to unlock your roadmap.', b: 'Open my plan', go: function () { showPage('cipher'); } };
  if (!p.targetRole) return { t: 'Set your target role', d: 'It unlocks your salary view, job matches, and roadmap.', b: 'Open my profile', go: function () { showPage('profile'); } };
  if (inprog) return { t: 'Keep going: ' + CERTS[inprog].name, d: 'Your study plan is in progress.', b: 'Open cert tracker', go: function () { showPage('certs'); } };
  if (localStorage.getItem('isd_quiz_done') !== '1') return { t: 'Not sure this is the right role?', d: 'The Career Quiz compares you with every path.', b: 'Take the quiz', go: function () { openHomeQuiz(); } };
  return { t: 'See how ready you are for ' + p.targetRole, d: 'Compare your skills with what the role asks for.', b: 'Check readiness', go: function () { showPage('radar'); } };
}

var _heroCopy = null;
function renderHeroQuickStart() {
  var signedIn = (typeof _currentUser !== 'undefined') && _currentUser;
  var doors = document.getElementById('hp3-doors'), wel = document.getElementById('hp3-welcome'), p = loadProfile();
  // The headline changes for returning members and goes back to the original for guests.
  var h1 = document.querySelector('.hero-h1'), lead = document.querySelector('.hero-lead');
  if (h1 && lead) {
    if (!_heroCopy) _heroCopy = { h1: h1.innerHTML, lead: lead.innerHTML };
    if (signedIn) {
      h1.innerHTML = 'Pick up where<br><span class="hero-accent">you left off.</span>';
      lead.textContent = 'Your path, your progress, and the next best step, all in one place.';
    } else { h1.innerHTML = _heroCopy.h1; lead.innerHTML = _heroCopy.lead; }
  }
  if (signedIn) {
    if (wel) wel.style.display = 'none';
    var box = document.getElementById('hmv-next');
    if (box) {
      var n = _heroNextStep(p);
      box.textContent = '';
      var k = document.createElement('div'); k.className = 'hmv-next-k'; k.textContent = 'Your next step';
      var t = document.createElement('div'); t.className = 'hmv-next-t'; t.textContent = n.t;
      var d = document.createElement('div'); d.className = 'hmv-next-d'; d.textContent = n.d;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hmv-next-b'; b.textContent = n.b; b.onclick = n.go;
      box.appendChild(k); box.appendChild(t); box.appendChild(d); box.appendChild(b);
    }
    return;
  }
  var top = p.quizResults && p.quizResults[0];
  if (top && top.title && localStorage.getItem('isd_quiz_done') === '1' && wel) {
    document.getElementById('hp3-welcome-t').textContent = 'Your top quiz match: ' + top.title + (top.pct ? ' (' + top.pct + '% match)' : '');
    wel.style.display = 'block';
    if (doors) doors.style.display = 'none';
  } else {
    if (wel) wel.style.display = 'none';
    if (doors) doors.style.display = '';
  }
}

// Path tiles come from data/domains.js, so a new domain appears here without editing HTML.
function renderHomePaths() {
  var grid = document.getElementById('hp3-paths-grid');
  if (!grid) return;
  var ids = Object.keys(ISD_DATA.domains);
  grid.textContent = '';
  ids.forEach(function (id, i) {
    var d = ISD_DATA.domains[id];
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hp3-path hp3-reveal';
    b.style.transitionDelay = ((i % 3) * 0.08) + 's';
    b.onclick = function () { showDomain(id); };
    b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    var mk = function (cls, txt) { var el = document.createElement('div'); el.className = cls; el.textContent = txt; return el; };
    b.appendChild(mk('hp3-path-i', d.icon || ''));
    b.appendChild(mk('hp3-path-n', d.name));
    b.appendChild(mk('hp3-path-t', d.tag || ''));
    if (d.hot) b.appendChild(mk('hp3-path-h', 'In demand: ' + d.hot));
    if (id === 'aisec') b.appendChild(mk('hp3-path-new', 'NEW'));
    grid.appendChild(b);
  });
}

// Counts and the last-checked date are computed from the data files, so they stay accurate on their own.
function renderHomeFresh() {
  var host = document.getElementById('hp3-fresh-stats');
  if (!host) return;
  var seen = {}, certs = [];
  Object.keys(ISD_DATA.certs).forEach(function (k) { var c = ISD_DATA.certs[k]; if (!seen[c.name]) { seen[c.name] = 1; certs.push(c); } });
  var last = '';
  certs.concat(ISD_DATA.tools, ISD_DATA.events).forEach(function (r) { if (r.verified && r.verified > last) last = r.verified; });
  var when = last ? new Date(last + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  var tiles = [[certs.length, 'Certifications'], [ISD_DATA.tools.length, 'Tools'], [ISD_DATA.glossary.length, 'Glossary terms'], [Object.keys(ISD_DATA.domains).length, 'Career paths']];
  host.textContent = '';
  tiles.forEach(function (t) {
    var el = document.createElement('div'); el.className = 'hp3-fs';
    var n = document.createElement('div'); n.className = 'hp3-fs-n'; n.setAttribute('data-count', t[0]); n.textContent = t[0];
    var l = document.createElement('div'); l.className = 'hp3-fs-l'; l.textContent = t[1];
    el.appendChild(n); el.appendChild(l); host.appendChild(el);
  });
  if (when) {
    var ok = document.createElement('div'); ok.className = 'hp3-fs hp3-fs--ok'; ok.style.gridColumn = '1 / -1';
    var n2 = document.createElement('div'); n2.className = 'hp3-fs-n'; n2.textContent = 'Last checked ' + when;
    var l2 = document.createElement('div'); l2.className = 'hp3-fs-l'; l2.textContent = 'Every record shows when it was last checked';
    ok.appendChild(n2); ok.appendChild(l2); host.appendChild(ok);
  }
}

// Scroll reveal for the new sections, with a count-up on the numbers (skipped for reduced motion).
function initHomeReveal() {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')); if (isNaN(target)) return;
    var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = pre + Math.round(target).toLocaleString('en-US') + suf; return; }
    var t0 = null, dur = 1300;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + Math.round(target * e).toLocaleString('en-US') + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var els = document.querySelectorAll('.hp3-reveal');
  if (!window.IntersectionObserver) { els.forEach(function (e) { e.classList.add('hp3-in'); }); return; }
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('hp3-in');
      en.target.querySelectorAll('[data-count]').forEach(countUp);
      obs.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  els.forEach(function (e) { obs.observe(e); });
  // numbers that sit inside .hp3-fresh-stats are created after the observer is set up, so observe their container
  document.querySelectorAll('.hp3-fresh-stats [data-count]').forEach(function (n) { n.textContent = '0'; });
}

(function () {
  function go() { renderHomePaths(); renderHomeFresh(); renderHeroQuickStart(); initHomeReveal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

// ─── ICONS: swap emoji for the SVG icons in the sprite (data/icons.js has the map) ───────────────────────
// Static markup was converted at build time; this handles everything that arrives later (data files, JS templates,
// toasts, AI output). Emoji in attributes, <option> text and <title> are removed because those can't hold an icon.
var ISD_ICONS = (function () {
  var MAP = (window.ISD_DATA && ISD_DATA.icons && ISD_DATA.icons.map) || {};
  var keys = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; });
  if (!keys.length) return { scan: function () {} };
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var RE = new RegExp('(' + keys.map(esc).join('|') + ')\\uFE0F?', 'g');
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, TITLE: 1, NOSCRIPT: 1, SVG: 1, svg: 1 };
  var NS = 'http://www.w3.org/2000/svg';
  function make(e) {
    var m = MAP[e], svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ic ic-' + m.i + (m.c ? ' ic-' + m.c : ''));
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(NS, 'use'); use.setAttribute('href', '#i-' + m.i); svg.appendChild(use);
    return svg;
  }
  function swapText(node) {
    var t = node.nodeValue; RE.lastIndex = 0;
    if (!RE.test(t)) return;
    RE.lastIndex = 0;
    var frag = document.createDocumentFragment(), last = 0, mt;
    while ((mt = RE.exec(t))) {
      if (mt.index > last) frag.appendChild(document.createTextNode(t.slice(last, mt.index)));
      frag.appendChild(make(mt[1])); last = mt.index + mt[0].length;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  function stripAttrs(el) {
    ['title', 'placeholder', 'aria-label', 'alt', 'data-full', 'data-desc'].forEach(function (a) {
      var v = el.getAttribute && el.getAttribute(a);
      if (v) { RE.lastIndex = 0; if (RE.test(v)) { RE.lastIndex = 0; el.setAttribute(a, v.replace(RE, '').replace(/^\s+/, '')); } }
    });
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentNode && !SKIP[root.parentNode.nodeName]) swapText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    stripAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return (n.parentNode && !SKIP[n.parentNode.nodeName]) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    }), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(swapText);
    root.querySelectorAll('[title],[placeholder],[aria-label],[data-full],[data-desc]').forEach(stripAttrs);
  }
  var queue = [], pending = false;
  function flush() { pending = false; var q = queue; queue = []; q.forEach(scan); }
  function start() {
    scan(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === 'characterData') queue.push(m.target);
        else m.addedNodes.forEach(function (n) { queue.push(n); });
      });
      if (!pending && queue.length) { pending = true; requestAnimationFrame(flush); }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  return { scan: scan };
})();
if (document.title) document.title = document.title.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}️]\s*/gu, '');


// ─── CIPHER: AI career guide (edge function career-advisor) ──────────────────────────────────────────────
var _cx = { id: null, busy: false, active: null, latest: null, usage: null, pendingStart: false };
var CX_PARTS = 4;

function openPathChooser() { var m = document.getElementById('path-chooser-modal'); if (m) m.classList.add('open'); }
function closePathChooser() { var m = document.getElementById('path-chooser-modal'); if (m) m.classList.remove('open'); }

function _cxSignedIn() { return !!(window._supabaseSession && window._supabaseSession.access_token); }
function _cxEl(id) { return document.getElementById(id); }
async function _cxCall(payload) {
  var r = await fetch(EDGE_BASE + '/career-advisor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + window._supabaseSession.access_token },
    body: JSON.stringify(payload)
  });
  var d = {}; try { d = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, data: d };
}
function _cxMk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function cxShow(name) {
  ['intro', 'chat', 'building', 'result'].forEach(function (n) { var el = _cxEl('cx-' + n); if (el) el.style.display = (n === name) ? '' : 'none'; });
  window.scrollTo(0, 0);
}
function _cxError(msg) { var e = _cxEl('cx-error'); if (!e) return; e.textContent = msg || ''; e.style.display = msg ? '' : 'none'; }

async function cxLoadStatus() {
  var usage = _cxEl('cx-usage'), start = _cxEl('cx-start'), resume = _cxEl('cx-resume'), last = _cxEl('cx-last');
  if (!usage) return;
  resume.style.display = 'none'; last.style.display = 'none'; start.disabled = false;
  _cxShowKnown(null);
  if (!_cxSignedIn()) {
    start.textContent = 'Create a free account to start';
    usage.textContent = 'A free account is required. Free accounts get 1 conversation a month; Pro gets 3.';
    return;
  }
  start.textContent = 'Start the conversation';
  usage.textContent = 'Checking your conversations\u2026';
  var r = await _cxCall({ action: 'status' });
  if (!r.ok) { usage.textContent = 'Cipher is unavailable right now. Please try again shortly.'; return; }
  _cx.usage = r.data.usage; _cx.active = r.data.active; _cx.latest = r.data.latest;
  _cxShowKnown(r.data.profile_hint, !!r.data.active);
  var u = r.data.usage;
  usage.textContent = '';
  var strong = _cxMk('strong', '', u.remaining + ' of ' + u.limit);
  usage.appendChild(strong);
  usage.appendChild(document.createTextNode(' conversation' + (u.limit === 1 ? '' : 's') + ' left this month' + (u.plan === 'free' ? '. Pro includes 3 a month.' : '.')));
  if (r.data.active) { resume.style.display = ''; start.style.display = 'none'; } else { start.style.display = ''; }
  if (r.data.latest && r.data.latest.result) last.style.display = '';
  if (!r.data.active && u.remaining === 0) { start.disabled = true; start.textContent = 'No conversations left this month'; }
}

async function cxStart() {
  if (!_cxSignedIn()) {
    _cx.pendingStart = true;
    showToast('Create a free account to talk with Cipher.');
    if (typeof openAuthModal === 'function') openAuthModal('signup');
    return;
  }
  if (_cx.busy) return; _cx.busy = true;
  var btn = _cxEl('cx-start'); btn.disabled = true; btn.textContent = 'Starting\u2026';
  try {
    var r = await _cxCall({ action: 'start' });
    if (r.status === 429) { await cxLoadStatus(); return; }
    if (!r.ok) { _cxEl('cx-usage').textContent = 'Cipher is unavailable right now. Please try again shortly.'; btn.disabled = false; btn.textContent = 'Start the conversation'; return; }
    cxOpenChat(r.data.session);
  } finally { _cx.busy = false; }
}
function _cxShowKnown(h, resuming) {
  var el = _cxEl('cx-known'); if (!el) return;
  el.textContent = '';
  var bits = h ? [h.current_role, h.experience_label ? h.experience_label + ' of experience' : '', h.target_role ? 'aiming for ' + h.target_role : ''].filter(Boolean) : [];
  if (!bits.length || resuming) { el.style.display = 'none'; return; }
  el.appendChild(_cxMk('strong', '', 'Cipher will start from your profile: '));
  el.appendChild(document.createTextNode(bits.join(' \u00b7 ') + '. '));
  var a = _cxMk('a', '', 'Out of date? Update your profile first.'); a.href = '#'; a.onclick = function (e) { e.preventDefault(); showPage('profile'); };
  el.appendChild(a); el.style.display = '';
}
function cxResume() { if (_cx.active) cxOpenChat(_cx.active); }
function cxOpenChat(session) {
  _cx.id = session.id; _cx.turns = session.user_turns || 0;
  var log = _cxEl('cx-log'); log.textContent = '';
  (session.messages || []).forEach(function (m) { _cxAppend(m.role === 'assistant' ? 'bot' : 'me', m.content); });
  _cxSteps(session.part || 1);
  _cxError('');
  _cxEl('cx-finish-early').style.display = session.can_finish ? '' : 'none';
  cxShow('chat');
  log.scrollTop = log.scrollHeight;
  var inp = _cxEl('cx-input'); inp.value = ''; setTimeout(function () { inp.focus(); }, 80);
}
function _cxAppend(who, text) {
  var log = _cxEl('cx-log');
  var m = _cxMk('div', 'cx-msg cx-msg--' + who, text);
  log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
}
function _cxSteps(part) {
  document.querySelectorAll('#cx-steps .cx-step').forEach(function (s) {
    var n = parseInt(s.getAttribute('data-p'), 10);
    s.classList.toggle('cx-on', n === part); s.classList.toggle('cx-done', n < part);
  });
}
function _cxTyping(on) {
  var log = _cxEl('cx-log'), t = _cxEl('cx-typing');
  if (on && !t) { t = _cxMk('div', 'cx-typing'); t.id = 'cx-typing'; t.setAttribute('aria-label', 'Cipher is typing'); t.appendChild(document.createElement('i')); t.appendChild(document.createElement('i')); t.appendChild(document.createElement('i')); log.appendChild(t); log.scrollTop = log.scrollHeight; }
  if (!on && t) t.remove();
}
async function cxSend() {
  if (_cx.busy) return;
  var inp = _cxEl('cx-input'), text = inp.value.trim();
  if (!text) return;
  _cx.busy = true; _cxError('');
  var send = _cxEl('cx-send'); send.disabled = true; inp.disabled = true;
  var bubble = _cxAppend('me', text); inp.value = '';
  _cxTyping(true);
  try {
    var r = await _cxCall({ action: 'message', session_id: _cx.id, text: text });
    _cxTyping(false);
    if (!r.ok) {
      bubble.remove(); inp.value = text;
      if (r.status === 409 && r.data.error === 'turn_limit') { cxFinish(); return; }
      _cxError(r.data && r.data.error === 'message_too_long' ? 'That message is too long. Please keep it under 1,200 characters.' : 'That did not go through. Please try sending it again.');
      return;
    }
    var d = r.data;
    _cxAppend('bot', d.reply); _cxSteps(d.part); _cx.turns = d.user_turns;
    _cxEl('cx-finish-early').style.display = d.can_finish ? '' : 'none';
    if (d.complete) { setTimeout(cxFinish, 1400); return; }
  } catch (e) {
    _cxTyping(false); bubble.remove(); inp.value = text; _cxError('Connection problem. Please try again.');
  } finally { _cx.busy = false; send.disabled = false; inp.disabled = false; if (_cxEl('cx-chat').style.display !== 'none') inp.focus(); }
}
async function cxFinish() {
  if (_cx.busy && !_cx.finishing) return;
  _cx.busy = true; _cx.finishing = true;
  cxShow('building');
  try {
    var r = await _cxCall({ action: 'finish', session_id: _cx.id });
    if (!r.ok) {
      cxShow('chat');
      _cxError(r.data && r.data.error === 'too_early' ? 'Cipher needs a few more answers first.' : 'Cipher could not build your plan just now. Your conversation is saved. Try again in a moment.');
      _cxEl('cx-finish-early').style.display = '';
      return;
    }
    _cx.latest = { id: r.data.session_id, result: r.data.result };
    _cxCache(r.data.result);
    cxRenderResult(r.data.result);
  } catch (e) {
    cxShow('chat'); _cxError('Connection problem. Your conversation is saved. Please try again.');
  } finally { _cx.busy = false; _cx.finishing = false; }
}
function cxLeave() { cxShow('intro'); cxLoadStatus(); }
async function cxShowLast() {
  if (_cx.latest && _cx.latest.result) { cxRenderResult(_cx.latest.result); return; }
  var r = await _cxCall({ action: 'status' });
  if (r.ok && r.data.latest) { _cx.latest = r.data.latest; cxRenderResult(r.data.latest.result); }
}
function _cxCache(res) {
  try {
    localStorage.setItem('isd_cipher', JSON.stringify({ at: Date.now(), top: (res.top_paths || []).map(function (p) { return { id: p.domain_id, name: p.role_title || p.domain_name }; }) }));
  } catch (e) {}
}
function cxSetTarget(title) {
  var p = loadProfile(); p.targetRole = title;
  try { localStorage.setItem(_PROFILE_KEY, JSON.stringify(p)); } catch (e) {}
  if (typeof _currentUser !== 'undefined' && _currentUser && typeof _sb !== 'undefined' && _sb) {
    Promise.resolve(_sb.from('profiles').upsert({ id: _currentUser.id, target_role: title })).catch(function () {});
  }
  if (typeof _renderMemberBanner === 'function' && typeof _currentUser !== 'undefined' && _currentUser) _renderMemberBanner();
  showToast('Target role set to ' + title + '.');
}
function _cxList(items, cls) { var ul = _cxMk('ul', 'cx-ul' + (cls ? ' ' + cls : '')); (items || []).forEach(function (t) { ul.appendChild(_cxMk('li', '', t)); }); return ul; }
function cxRenderResult(res) {
  var root = _cxEl('cx-result'); root.textContent = '';
  root.appendChild(_cxMk('div', 'cx-eyebrow', 'Your plan from Cipher'));
  root.appendChild(_cxMk('h1', 'cx-h1', 'Here is what fits you'));
  root.appendChild(_cxMk('div', 'cx-sum', res.summary || ''));
  if (res.confidence === 'low') root.appendChild(_cxMk('p', 'cx-note', 'Cipher did not get a lot to go on, so treat this as a starting point. You can always take the quiz to compare.'));

  var exper = res.stage === 'experienced';
  root.appendChild(_cxMk('div', 'cx-sec', exper ? 'Your best next moves' : 'Your best-fit paths'));
  var paths = _cxMk('div', 'cx-paths');
  (res.top_paths || []).forEach(function (p, i) {
    var c = _cxMk('div', 'cx-path');
    var top = _cxMk('div', 'cx-path-top');
    top.appendChild(_cxMk('div', 'cx-path-n', (i + 1) + '. ' + p.domain_name));
    top.appendChild(_cxMk('span', 'cx-pill cx-pill--' + p.strength, p.strength === 'strong' ? 'Strong fit' : p.strength === 'possible' ? 'Worth a look' : 'Good fit'));
    c.appendChild(top);
    if (p.role_title) c.appendChild(_cxMk('div', 'cx-path-role', (exper ? 'Next role: ' : 'Starting point: ') + p.role_title));
    if (p.why && p.why.length) c.appendChild(_cxList(p.why));
    if (p.watch_outs && p.watch_outs.length) c.appendChild(_cxList(p.watch_outs, 'cx-ul--warn'));
    if (p.first_roles && p.first_roles.length) c.appendChild(_cxMk('div', 'cx-note', (exper ? 'Roles to aim for: ' : 'Common first roles: ') + p.first_roles.join(', ')));
    var act = _cxMk('div', 'cx-path-actions');
    var explore = _cxMk('button', 'cx-btn cx-btn--pri', 'Explore this path'); explore.type = 'button'; explore.onclick = function () { showDomain(p.domain_id); };
    act.appendChild(explore);
    if (p.role_title) { var set = _cxMk('button', 'cx-btn', 'Set as my target role'); set.type = 'button'; set.onclick = function () { cxSetTarget(p.role_title); }; act.appendChild(set); }
    c.appendChild(act); paths.appendChild(c);
  });
  root.appendChild(paths);

  if (res.starter_cert) {
    root.appendChild(_cxMk('div', 'cx-sec', exper ? 'A good next cert' : 'A good first cert'));
    var cc = _cxMk('div', 'cx-cert');
    cc.appendChild(_cxMk('div', 'cx-cert-n', res.starter_cert.name));
    cc.appendChild(_cxMk('div', 'cx-cert-r', res.starter_cert.reason || ''));
    var cb = _cxMk('button', 'cx-btn', 'See the cert details'); cb.type = 'button'; cb.onclick = function () { openCert(res.starter_cert.id); };
    cc.appendChild(cb); root.appendChild(cc);
  }
  if (res.plan && res.plan.length) {
    root.appendChild(_cxMk('div', 'cx-sec', 'Your first 90 days'));
    var plan = _cxMk('div', 'cx-plan');
    res.plan.forEach(function (ph) {
      var d = _cxMk('div', 'cx-phase');
      d.appendChild(_cxMk('div', 'cx-phase-w', ph.when)); d.appendChild(_cxMk('div', 'cx-phase-f', ph.focus)); d.appendChild(_cxList(ph.actions));
      plan.appendChild(d);
    });
    root.appendChild(plan);
  }
  if (res.reality_check && res.reality_check.length) { root.appendChild(_cxMk('div', 'cx-sec', 'A realistic note')); root.appendChild(_cxList(res.reality_check)); }
  if (res.open_questions && res.open_questions.length) { root.appendChild(_cxMk('div', 'cx-sec', 'Worth exploring next')); root.appendChild(_cxList(res.open_questions)); }

  // Cipher is the front door: the other career tools pick up from its result.
  root.appendChild(_cxMk('div', 'cx-sec', 'Take it further'));
  var nxt = _cxMk('div', 'cx-path-actions');
  [['Check my readiness', 'radar'], ['Plan a switch from my current role', 'pivot'], ['Build my career roadmap', 'career-ladder']].forEach(function (x) {
    var b = _cxMk('button', 'cx-btn', x[0]); b.type = 'button'; b.onclick = function () { showPage(x[1]); }; nxt.appendChild(b);
  });
  root.appendChild(nxt);

  _cxRenderSaveCard(root, res);

  var foot = _cxMk('div', 'cx-foot');
  var quiz = _cxMk('button', 'cx-btn', 'Compare with the quiz'); quiz.type = 'button'; quiz.onclick = function () { showPage('home'); openHomeQuiz(); };
  var home = _cxMk('button', 'cx-btn', 'Back to home'); home.type = 'button'; home.onclick = function () { showPage('home'); };
  foot.appendChild(quiz); foot.appendChild(home); root.appendChild(foot);
  root.appendChild(_cxMk('p', 'cx-disc', 'Cipher is an AI career guide. This plan is based only on what you told it and is a starting point, not a guarantee or professional advice. Your plan is saved to your account.'));
  cxShow('result');
}
function cxOnAuthChange() {
  var pg = _cxEl('page-cipher');
  if (!pg || pg.style.display !== 'block') return;
  cxLoadStatus();
  if (_cx.pendingStart && _cxSignedIn()) { _cx.pendingStart = false; setTimeout(cxStart, 400); }
}
_pageInits.cipher = function () { cxShow('intro'); cxLoadStatus(); };

// ── Cipher plan -> profile (review-then-save; nothing is written until the member presses Save profile) ──
function _cxPrefillFrom(res) {
  var sug = (res && res.profile_suggestions) || {}, p = loadProfile(), fields = {}, rows = [];
  var expLabels = { '0': 'Student / No experience', '1': 'Less than 1 year', '2': '1–3 years', '4': '3–6 years', '6': '6–10 years', '10': '10+ years' };
  var target = sug.target_role || ((res.top_paths || [])[0] || {}).role_title || '';
  if (target && target !== p.targetRole) { fields.targetRole = target; rows.push({ label: 'Target role', value: target, note: p.targetRole ? 'replaces “' + p.targetRole + '”' : '' }); }
  if (sug.current_role && !p.currentRole) { fields.currentRole = sug.current_role; rows.push({ label: 'Current role', value: sug.current_role, note: '' }); }
  if (sug.experience && expLabels[sug.experience] && !p.exp) { fields.exp = sug.experience; rows.push({ label: 'Experience', value: expLabels[sug.experience], note: '' }); }
  if (sug.bio && !p.bio) { fields.bio = sug.bio; rows.push({ label: 'Bio', value: sug.bio, note: '' }); }
  var cert = null;
  if (res.starter_cert && res.starter_cert.id && !getCertProgress()[res.starter_cert.id]) {
    cert = { id: res.starter_cert.id, name: res.starter_cert.name };
    rows.push({ label: 'Cert tracker', value: cert.name + ' as planned', note: '' });
  }
  return { fields: fields, cert: cert, rows: rows };
}
function _cxRenderSaveCard(root, res) {
  var pf = _cxPrefillFrom(res);
  if (!pf.rows.length) return;
  root.appendChild(_cxMk('div', 'cx-sec', 'Add this to your profile'));
  var card = _cxMk('div', 'cx-save');
  card.appendChild(_cxMk('p', 'cx-save-lead', 'Cipher can fill in your profile from what you said. You review everything first, and nothing is saved until you press Save profile.'));
  var dl = _cxMk('dl', 'cx-save-rows');
  pf.rows.forEach(function (r) {
    dl.appendChild(_cxMk('dt', '', r.label));
    var dd = _cxMk('dd', '', r.value);
    if (r.note) dd.appendChild(_cxMk('span', 'cx-save-note', ' (' + r.note + ')'));
    dl.appendChild(dd);
  });
  card.appendChild(dl);
  var b = _cxMk('button', 'cx-btn cx-btn--pri', 'Review in my profile'); b.type = 'button'; b.onclick = function () { cxPrefillProfile(res); };
  card.appendChild(b); root.appendChild(card);
}
function cxPrefillProfile(res) {
  var pf = _cxPrefillFrom(res);
  if (!pf.rows.length) { showToast('Your profile already matches this plan.'); showPage('profile'); return; }
  window._cxPending = pf;
  showPage('profile');
}
var _CX_FIELD_IDS = { targetRole: 'pf-target-role', currentRole: 'pf-current-role', exp: 'pf-exp', bio: 'pf-bio' };
var _CX_FIELD_NAMES = { targetRole: 'target role', currentRole: 'current role', exp: 'experience', bio: 'bio' };
function _cxClearPrefillMarks() {
  Object.keys(_CX_FIELD_IDS).forEach(function (k) { var el = document.getElementById(_CX_FIELD_IDS[k]); if (el) el.classList.remove('cx-prefilled'); });
  var b = document.getElementById('cx-prefill-banner'); if (b) b.remove();
}
function cxApplyPrefill() {
  var pend = window._cxPending, host = document.getElementById('profile-auth-content');
  if (!pend || !host) return;
  var names = [];
  Object.keys(pend.fields).forEach(function (k) {
    var el = document.getElementById(_CX_FIELD_IDS[k]); if (!el) return;
    el.value = pend.fields[k]; el.classList.add('cx-prefilled'); names.push(_CX_FIELD_NAMES[k]);
  });
  var banner = document.getElementById('cx-prefill-banner');
  if (!banner) {
    banner = _cxMk('div', 'cx-prefill'); banner.id = 'cx-prefill-banner'; banner.setAttribute('role', 'status');
    banner.appendChild(_cxMk('div', 'cx-prefill-t', 'Filled in from your Cipher plan'));
    var txt = _cxMk('div', 'cx-prefill-d'); txt.id = 'cx-prefill-d'; banner.appendChild(txt);
    if (pend.cert) {
      var lab = _cxMk('label', 'cx-prefill-cert'); var cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'cx-prefill-cert'; cb.checked = true;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' Also mark ' + pend.cert.name + ' as planned in my cert tracker')); banner.appendChild(lab);
    }
    var d = _cxMk('button', 'cx-btn', 'Discard suggestions'); d.type = 'button'; d.onclick = cxDiscardPrefill; banner.appendChild(d);
    host.insertBefore(banner, host.firstChild);
    var card = document.getElementById('cx-profile-card'); if (card) card.style.display = 'none';
  }
  var t = document.getElementById('cx-prefill-d');
  if (t) t.textContent = (names.length ? 'Updated in the form below: ' + names.join(', ') + '. ' : '') + 'Review and edit them, then press Save profile. Nothing is saved yet.';
}
function cxDiscardPrefill() {
  var pend = window._cxPending, stored = loadProfile();
  // initProfile() only fills fields that have a stored value, so put every prefilled field back by hand
  if (pend) Object.keys(pend.fields).forEach(function (k) { var el = document.getElementById(_CX_FIELD_IDS[k]); if (el) el.value = stored[k] || ''; });
  window._cxPending = null; _cxClearPrefillMarks();
  var card = document.getElementById('cx-profile-card'); if (card) card.style.display = '';
  if (typeof initProfile === 'function') initProfile();
}
(function () {
  var _init = initProfile;
  initProfile = function () { var r = _init.apply(this, arguments); cxApplyPrefill(); cxEnsureProfileCard(); return r; };
  var _save = saveProfile;
  saveProfile = function () {
    var pend = window._cxPending;
    var r = _save.apply(this, arguments);
    if (pend) {
      var cb = document.getElementById('cx-prefill-cert');
      if (pend.cert && cb && cb.checked) {
        var prog = getCertProgress();
        if (!prog[pend.cert.id]) { prog[pend.cert.id] = 'planned'; saveCertProgress(prog); if (typeof syncCertProgressToDB === 'function') syncCertProgressToDB(pend.cert.id, 'planned'); }
      }
      window._cxPending = null; _cxClearPrefillMarks();
      var card = document.getElementById('cx-profile-card'); if (card) card.style.display = '';
    }
    return r;
  };
})();
// an account-level entry point: the member's latest finished plan, read straight from their own advisor_sessions rows
function cxEnsureProfileCard() {
  var host = document.getElementById('profile-auth-content');
  if (!host || typeof _sb === 'undefined' || !_sb || typeof _currentUser === 'undefined' || !_currentUser) return;
  if (_cx.cardAt && Date.now() - _cx.cardAt < 30000) { _cxDrawProfileCard(); return; }
  _cx.cardAt = Date.now();
  Promise.resolve(_sb.from('advisor_sessions').select('id,result,completed_at').eq('status', 'completed').order('completed_at', { ascending: false }).limit(1).maybeSingle())
    .then(function (r) { if (r && r.data && r.data.result) { _cx.latest = { id: r.data.id, result: r.data.result, completed_at: r.data.completed_at }; } _cxDrawProfileCard(); })
    .catch(function () {});
}
function _cxDrawProfileCard() {
  var host = document.getElementById('profile-auth-content'), l = _cx.latest;
  var card = document.getElementById('cx-profile-card');
  if (!host || !l || !l.result) { if (card) card.remove(); return; }
  if (!card) { card = _cxMk('div', 'cx-prefill cx-prefill--card'); card.id = 'cx-profile-card'; host.insertBefore(card, host.firstChild); }
  card.textContent = '';
  var when = l.completed_at ? new Date(l.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  var top = ((l.result.top_paths || [])[0] || {}).domain_name || '';
  card.appendChild(_cxMk('div', 'cx-prefill-t', 'Your Cipher plan' + (when ? ' · ' + when : '')));
  card.appendChild(_cxMk('div', 'cx-prefill-d', (top ? 'Top path: ' + top + '. ' : '') + 'Fill in your profile from what Cipher heard.'));
  var pf = _cxPrefillFrom(l.result), row = _cxMk('div', 'cx-prefill-row');
  if (pf.rows.length) { var a = _cxMk('button', 'cx-btn cx-btn--pri', 'Fill in my profile'); a.type = 'button'; a.onclick = function () { cxPrefillProfile(l.result); }; row.appendChild(a); }
  var v = _cxMk('button', 'cx-btn', 'View my plan'); v.type = 'button'; v.onclick = function () { showPage('cipher'); cxRenderResult(l.result); }; row.appendChild(v);
  card.appendChild(row);
  card.style.display = window._cxPending ? 'none' : '';
}
(function () {
  var inp = _cxEl('cx-input');
  if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cxSend(); } });
})();
