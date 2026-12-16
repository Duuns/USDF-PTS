/* New PTS only. Move the live header fields without copying or recalculating them. */
(function () {
  'use strict';
  const selector='html.pts-beta #pts-profile > .pf-hero.pf-card';
  const element=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;return e;};
  const clean=e=>e?.textContent.trim().replace(/\s+/g,' ')||'';
  const key=e=>clean(e).toLowerCase().replace(/:$/,'');
  const keys=new Map([['position','role'],['office','office'],['uniform medal','medal'],['joined','joined'],['service time','service']]);

  function enhance(hero){
    if(hero.classList.contains('ph-ready') || getComputedStyle(hero).getPropertyValue('--ph-asset').trim()!=='1')return;
    const child=(e,s)=>e?.querySelector(':scope > '+s);
    const photo=child(hero,'.pf-avatar'),identity=child(hero,'.pf-id'),facts=child(hero,'dl.pf-facts');
    const name=child(identity,'.pf-name'),rank=child(identity,'.pf-rankline'),actions=child(hero,'.pf-actions');
    if(!photo||!name||!rank||!facts)return;
    const fields={};
    for(const fact of facts.children){
      const type=keys.get(key(child(fact,'dt')));
      if(!type||fields[type]||!fact.matches('.pf-fact')||!child(fact,'dd'))return;
      fields[type]=fact;
    }
    if(!fields.joined||!fields.service)return;
    const kicker=child(identity,'.pf-kicker'),motto=child(identity,'.pf-motto'),tags=child(identity,'.pf-tags');
    const role=fields.role,office=fields.office,medal=fields.medal;
    const officeLink=actions&&[...actions.querySelectorAll('a.pf-btn')].find(a=>key(a)==='view office');
    const content=element('div','ph-content'),head=element('div','ph-heading');
    hero.insertBefore(content,photo);
    content.append(photo,identity,facts);
    identity.prepend(head);
    head.append(name);
    if(tags)head.append(tags);
    if(role){
      const roleList=element('dl','ph-duty');
      roleList.append(role);
      head.after(roleList);
      if(kicker){
        const label=child(role,'dd');
        if(key(kicker) && key(kicker)!==key(label))label.append(kicker);
        else kicker.hidden=true;
      }
    } else if(kicker) head.after(kicker);
    if(motto && (clean(motto) || motto.querySelector('img,i'))){
      const caption=element('span','ph-caption');
      caption.textContent='Habbo motto'; caption.setAttribute('aria-hidden','true');
      motto.before(caption);
    }
    for(const [kind,fact] of Object.entries(fields))fact.classList.add('ph-'+kind);
    for(const fact of [office,medal]){
      if(!fact)continue;
      const dt=child(fact,'dt'),dd=child(fact,'dd'),val=child(dd,'.pf-fact-val'),sub=child(dd,'.pf-fact-sub');
      const seal=child(fact,'img.pf-fact-seal');
      const img=seal||dd.querySelector('img');
      if(img){
        // A seal or medal may itself be linked or supply a native tooltip.
        let art=img;
        while(!seal && art.parentElement!==dd && art.parentElement!==val && !clean(art.parentElement))art=art.parentElement;
        if(seal||art.parentElement===dd||art.parentElement===val){
          const mark=element('span','ph-emblem');mark.append(art);dd.prepend(mark);
          fact.classList.add('ph-has-art');
        }
      }
      if(val && sub && clean(val) && clean(sub)){
        const code=fact===medal?val:sub;
        const full=fact===medal?sub:val;
        if(clean(code).length<=16 && !code.querySelector('img,button,a')){
          code.classList.add('ph-code');dt.append(code);
          full.classList.add('ph-label');
        }
      }
    }
    if(office&&officeLink){
      officeLink.classList.add('ph-visit');
      child(office,'dd').append(officeLink);
    }
    if(actions){
      if(actions.childElementCount||clean(actions))head.append(actions);
      else actions.hidden=true;
    }
    hero.classList.add('ph-ready');
    keepDistinction(hero);
  }
  /* Integration fix: footer.php's HCC distinction script places #pts-hcc-row after .pf-tags,
     which this redesign moves into .ph-heading. The row is only shown as a direct child of
     .pf-id, so move it back to .pf-id (after the rank line, where it sat before). The HCC
     script leaves a row that is already inside .pf-id alone. */
  function keepDistinction(hero){
    const row=hero.querySelector('.pts-hcc-row');
    const identity=hero.querySelector('.ph-content > .pf-id');
    if(!row||!identity||row.parentElement===identity)return;
    const rank=identity.querySelector(':scope > .pf-rankline');
    if(rank)rank.after(row); else identity.appendChild(row);
  }
  function start(){
    const host=document.querySelector('html.pts-beta #pts-profile');
    if(!host||host.dataset.phBound)return;
    host.dataset.phBound='1';
    const apply=()=>document.querySelectorAll(selector).forEach(hero=>{enhance(hero);if(hero.classList.contains('ph-ready'))keepDistinction(hero);});
    apply();
    // Catch a complete header replacement, without watching the service record.
    new MutationObserver(apply).observe(host,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
  window.addEventListener('pageshow',()=>document.querySelectorAll(selector).forEach(enhance));
})();

/* Round 3 (proposal 2026-12-16): Service time and Reach out modals in the header style.
   Reads the tables PTS already rendered; the originals stay in the page (hidden by CSS once
   .pm-ready is set). No requests or storage. If a table does not look as expected, the modal
   is left as it is. */
(function () {
  'use strict';
  const clean = e => (e?.textContent || '').replace(/\s+/g, ' ').trim();
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const shortDate = s => {
    const m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})$/.exec(s);
    return m ? `${+m[1]} ${m[2].slice(0, 3)} ${m[3]}` : s;
  };
  const int = s => { const n = parseInt(String(s).replace(/[^\d-]/g, ''), 10); return Number.isFinite(n) ? n : null; };
  const fmt = n => n.toLocaleString('en-US');
  const sailorName = () => clean(document.querySelector('#pts-profile .pf-name'));

  function heading(content, kicker, title) {
    const t = content.querySelector('.modal-title');
    if (!t) return null;
    const wrap = make('div', 'pm-head');
    const k = make('span', 'pm-kicker', kicker);
    const name = sailorName();
    if (name) { k.append(' · '); k.append(make('b', '', name)); }
    t.before(wrap);
    wrap.append(k, t);
    t.textContent = title;
    return wrap;
  }

  function stat(cls, label, value, sub) {
    const d = make('div', 'pm-stat' + (cls ? ' ' + cls : ''));
    const dd = make('dd', '', value);
    if (sub) dd.append(make('small', '', sub));
    d.append(make('dt', '', label), dd);
    return d;
  }

  function serviceTime(content) {
    const rows = [...content.querySelectorAll('.modal-body tbody tr')].map(r => [...r.cells].map(clean));
    const bold = [...content.querySelectorAll('.modal-footer b')].map(b => int(clean(b)));
    if (!rows.every(r => r.length === 4) || bold.length < 4 || bold.some(n => n === null)) return false;
    const [off, before, reset, filler] = bold;
    const weeks = (clean(content.querySelector('.modal-footer')).match(/\((\d+) weeks?\)/) || [])[1];
    const fact = document.querySelector('#pts-profile .ph-service');
    const heroSub = (clean(fact?.querySelector('.pf-fact-sub')).match(/[\d,]+\s*days?/) || [])[0];
    const heroVal = clean(fact?.querySelector('.pf-fact-val'));

    heading(content, 'Service record', 'Service time');
    const body = content.querySelector('.modal-body');
    const stats = make('dl', 'pm-stats');
    stats.append(
      stat('pm-stat--main', 'Service time', heroSub || fmt(before - off - reset + filler) + ' days', heroVal),
      stat('', 'Off duty', fmt(off) + ' days', `${weeks || Math.round(off / 7)} weeks · ${rows.length} ${rows.length === 1 ? 'log' : 'logs'}`),
      stat('', 'Adjustments', `${reset ? '−' + reset : 0} / ${filler ? '+' + filler : 0}`, 'reset / filler days'));

    const section = make('div', 'pm-section');
    section.append(make('h5', 'pm-caption', 'Leave & absence logs'), make('span', '', rows.length ? 'Newest first' : 'None'));
    const list = make('ul', 'pm-list');
    rows.slice().reverse().forEach(([type, start, end, days]) => {
      const n = int(days);
      const li = make('li', 'pm-row' + (n !== null && n <= 0 ? ' pm-row--flag' : ''));
      const range = make('span', 'pm-range', shortDate(start));
      range.append(make('span', 'pm-arrow', '→'), shortDate(end));
      if (n !== null && n <= 0) range.append(make('span', 'pm-flag', 'End date is before the start date'));
      const d = make('span', 'pm-days', n === null ? days : (n < 0 ? '−' + Math.abs(n) : String(n)));
      if (n !== null) d.append(make('small', '', Math.abs(n) === 1 ? 'day' : 'days'));
      li.append(make('span', 'pm-type', type), range, d);
      list.append(li);
    });

    const note = make('p', 'pm-note');
    note.append(make('b', '', fmt(before) + ' days'), ' before leave, discharges or R2 · ',
      make('b', '', String(off)), ' days off duty · reset removed ', make('b', '', String(reset)),
      ' · filler added ', make('b', '', String(filler)));
    body.append(stats, section, list, note);
    return true;
  }

  function availability(content) {
    const rows = [...content.querySelectorAll('.modal-body tbody tr')];
    const days = rows.filter(r => r.cells.length === 2).map(r => [...r.cells].map(clean));
    if (!days.length) return false;
    const ea = rows.find(r => r.cells.length === 1)?.querySelector('a[href]');
    const zone = (clean(content.querySelector('.modal-body .form-text')).match(/\(([A-Z]{2,5})\)/) || [])[1];

    const head = heading(content, 'Reach out', 'Availability');
    if (head && zone) {
      const chip = make('span', 'pm-chip');
      chip.append(make('i', 'fa-regular fa-clock'), `All times in ${zone}`);
      head.append(chip);
    }
    let today = '';
    try { today = new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }); } catch (e) { /* old browser */ }
    const week = make('ul', 'pm-week');
    days.forEach(([day, value]) => {
      const li = make('li', 'pm-day' + (day === today ? ' is-today' : ''));
      const name = make('span', 'pm-day-name', day);
      if (day === today) name.append(make('span', 'pm-today', 'Today'));
      const v = make('span', 'pm-day-val', value || 'Not set');
      if (/flexible/i.test(value)) v.classList.add('is-flex');
      if (!value) v.classList.add('is-empty');
      li.append(name, v);
      week.append(li);
    });
    const body = content.querySelector('.modal-body');
    body.append(week);
    if (ea) {
      const box = make('div', 'pm-ea');
      const icon = make('span', 'pm-ea-icon');
      icon.append(make('i', 'fa-solid fa-user-tie'));
      const text = make('span', 'pm-ea-text');
      text.append(make('span', 'pm-caption', 'Reach out to their executive assistant'), make('b', '', clean(ea)));
      const link = make('a', '', 'View profile');
      link.href = ea.href;
      box.append(icon, text, link);
      body.append(box);
    }
    return true;
  }

  function enhance() {
    if (!document.querySelector('html.pts-beta #pts-profile')) return;
    for (const [id, build] of [['stLogModal', serviceTime], ['COFModal', availability]]) {
      const content = document.querySelector(`#${id} > .modal-dialog > .modal-content`);
      if (!content || content.dataset.pmTried) continue;
      content.dataset.pmTried = '1';
      try { if (build(content)) content.classList.add('pm-ready'); }
      catch (e) { if (window.console) console.warn('pts-profile-header: modal left as is', e); }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, { once: true });
  else enhance();
  // In case PTS fills a modal later: try again when one opens.
  document.addEventListener('show.bs.modal', e => {
    const c = e.target?.querySelector?.(':scope > .modal-dialog > .modal-content');
    if (c && !c.classList.contains('pm-ready')) { delete c.dataset.pmTried; enhance(); }
  });
})();
