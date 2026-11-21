(() => {
  'use strict';
  const doc = JSON.parse(document.getElementById('result-data').textContent);
  const sheets = new Map((doc.sheets || []).map(s => [s.name, s]));
  const rows = name => sheets.get(name)?.rows || [];
  const steps = rows('Steps'), links = rows('Links');
  const byId = new Map(steps.map(s => [s['Step ID'], s]));
  const recipes = new Map(rows('Recipes').map(r => [r['Recipe ID'], r]));
  const units = new Map(rows('Content units').map(r => [r.ID, r]));
  const states = new Map(rows('Customer States').map(r => [r.State, r]));
  const routes = new Map(), outgoing = new Map(), incoming = new Map();
  const $ = id => document.getElementById(id);
  const text = value => value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  const audiences = s => Array.isArray(s.Audiences) ? s.Audiences : text(s.Audiences).split(',').map(v => v.trim()).filter(Boolean);
  const populated = value => value != null && text(value).trim() !== '';
  const number = value => value.toLocaleString('en');
  const searchText = new Map(steps.map(s => [s['Step ID'], Object.values(s).map(text).join(' ').toLowerCase()]));
  let selected = steps[0]?.['Step ID'], pageIndex = 0, tableIndex = 0, matches = steps;
  const pageSize = 12, tableSize = 50;
  const kept = new Set();
  const stateLabels = {'Unaware':'Has not noticed the problem','Problem-aware':'Recognises the problem','Solution-aware':'Explores ways to solve it','Product-aware':'Looks at your offer','Decision':'Compares before choosing','Purchase':'Is ready to act','Advocacy':'Could recommend you'};
  const stateLabel = value => stateLabels[value] || value || 'Not recorded';
  const audienceLabel = value => ({'Prospect user':'People who may use it','Prospect buyer':'People who may buy it','Customer user':'People using it','Customer buyer':'People who bought it'})[value] || value;
  const formatLabel = value => text(value).includes(': ') ? text(value).split(': ').slice(1).join(': ') : value;
  const labels = {'When':'What you need','Why it works':'Why this could work','Risk':'What to watch for','How to apply':'How you could use it','CTA':'Possible next action'};

  function el(tag, content, className) {
    const node = document.createElement(tag);
    if (content != null) node.textContent = text(content);
    if (className) node.className = className;
    return node;
  }
  function button(label, action, className) {
    const node = el('button', label, className);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function addIndex(index, key, value) {
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(value);
  }
  for (const link of links) {
    addIndex(outgoing, link.From, link);
    addIndex(incoming, link.To, link);
  }
  for (const row of rows('Routes')) addIndex(routes, row['Route ID'], row);
  const routeFindings = [...routes.values()].filter(route => route.some(r => r.Check !== 'OK'));
  $('result-name').textContent = doc.name || 'Your result';
  document.title = `${doc.name || 'Content possibilities'} · Content Atlas`;
  $('counts').textContent = `${number(steps.length)} possible pieces · ${number(links.length)} connections · ${number(routes.size)} routes`;
  $('route-count').textContent = number(routes.size);
  $('brief').append(el('p', doc.request?.requirement || 'No brief was recorded.'));
  if (doc.request?.anchors) {
    for (const [key, values] of Object.entries(doc.request.anchors)) {
      if (Array.isArray(values) && values.length) $('brief').append(el('p', `${key}: ${values.join(', ')}`));
    }
  }

  const fields = {audience: 'Audiences', state: 'State', format: 'Format', channel: 'Channel', placement: 'Surface'};
  for (const [id, key] of Object.entries(fields)) {
    const values = [...new Set(steps.flatMap(s => id === 'audience' ? audiences(s) : [text(s[key])]).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    for (const value of values) {
      const option = el('option', id === 'state' ? stateLabel(value) : id === 'audience' ? audienceLabel(value) : value);
      option.value = value;
      $(id).append(option);
    }
    $(id).addEventListener('change', applyFilters);
  }
  $('search').addEventListener('input', applyFilters);
  $('filters').addEventListener('submit', event => event.preventDefault());
  $('filters').addEventListener('reset', () => setTimeout(applyFilters, 0));

  function filtered() {
    const query = $('search').value.trim().toLowerCase();
    return steps.filter(s => (!query || searchText.get(s['Step ID']).includes(query)) &&
      Object.entries(fields).every(([id,key]) => !$(id).value ||
        (id === 'audience' ? audiences(s).includes($(id).value) : text(s[key]) === $(id).value)));
  }
  function applyFilters() {
    matches = filtered();
    pageIndex = 0;
    if (!matches.some(s => s['Step ID'] === selected)) selected = matches[0]?.['Step ID'];
    renderList();
    renderDetail();
  }
  function paginate(node, count, size, current, go) {
    node.replaceChildren();
    if (!count) return;
    const previous = button('Previous', () => go(current - 1));
    const next = button('Next', () => go(current + 1));
    previous.disabled = current === 0;
    next.disabled = (current + 1) * size >= count;
    node.append(previous, el('span', `${number(current*size+1)}–${number(Math.min((current+1)*size,count))} of ${number(count)}`), next);
  }
  function renderList() {
    $('pieces').replaceChildren();
    const start = pageIndex * pageSize;
    $('result-status').textContent = `${number(matches.length)} of ${number(steps.length)} possibilities · source order, unranked`;
    for (const step of matches.slice(start, start + pageSize)) {
      const id = step['Step ID'];
      const item = button('', () => openPiece(id), 'piece-option');
      if (id === selected) item.setAttribute('aria-current', 'true');
      item.append(el('strong', step.Name || id), el('span', [stateLabel(step.State), formatLabel(step.Format)].filter(populated).join(' · ')),
        el('small', `${step.Channel || 'Channel not recorded'} · ${step.Surface || 'Placement not recorded'}`));
      $('pieces').append(item);
    }
    if (!matches.length) $('pieces').append(el('p', 'No pieces match these filters. Clear a filter or try another search.', 'empty'));
    paginate($('pagination'), matches.length, pageSize, pageIndex, value => {
      pageIndex=value; renderList(); $('pieces').querySelector('button')?.focus();
    });
  }
  function showView(name, remember=true) {
    for (const view of ['start','pieces','routes','compare','summary']) $(`view-${view}`).hidden = view !== name;
    for (const control of document.querySelectorAll('[data-view]')) {
      if (control.dataset.view === name) control.setAttribute('aria-current','page');
      else control.removeAttribute('aria-current');
    }
    if (remember) history.pushState(null,'',`#view=${encodeURIComponent(name)}`);
  }
  for (const control of document.querySelectorAll('[data-view]')) control.addEventListener('click', event => {event.preventDefault();showView(control.dataset.view);if(control.matches('a.entry-action')){$('view-'+control.dataset.view).scrollIntoView({block:'start'});}});

  function openPiece(id, updateHash=true) {
    if (!byId.has(id)) return;
    let cleared = false;
    if (!matches.some(s => s['Step ID'] === id)) {
      $('search').value = '';
      for (const field of Object.keys(fields)) $(field).value = '';
      matches = steps;
      cleared = true;
    }
    selected = id;
    pageIndex = Math.floor(matches.findIndex(s => s['Step ID'] === id) / pageSize);
    showView('pieces',false);
    renderList();
    renderDetail();
    if (cleared) $('result-status').textContent += ' · filters cleared to show the connected piece';
    if (updateHash) history.pushState(null,'',`#piece=${encodeURIComponent(id)}`);
    const heading = $('piece-detail').querySelector('h2');
    heading?.focus({preventScroll:true});
    if (innerWidth <= 850) $('piece-detail').scrollIntoView({block:'start'});
  }
  function supportBlock(parent, label, value) {
    if (!populated(value)) return;
    const block = el('div', null, 'support-block');
    block.append(el('h4', label), el('p', value));
    parent.append(block);
  }
  function section(label) {
    const node = el('section', null, 'detail-section');
    node.append(el('h3', label));
    return node;
  }
  function renderDetail() {
    const root = $('piece-detail');
    root.replaceChildren();
    const s = byId.get(selected);
    if (!s) { root.append(el('p', 'Select a possibility to inspect its audience, placement, connections and supporting details.', 'empty')); return; }
    root.append(button('Back to pieces', () => {
      document.querySelector('.piece-list').scrollIntoView({block:'start'});
      $('pieces').querySelector('[aria-current]')?.focus({preventScroll:true});
    },'quiet back-to-list'));
    const heading = el('h2', s.Name || selected);
    heading.tabIndex = -1;
    root.append(el('p', `${selected} · ${s.Kind || 'Content piece'}`, 'eyebrow'), heading);
    const meta = el('dl', null, 'piece-meta');
    for (const [label,value] of [['Who it serves',audiences(s).map(audienceLabel).join(', ')],['What the reader knows',stateLabel(s.State)],['Format',formatLabel(s.Format)],['Channel',s.Channel],['Placement',s.Surface]]) {
      const entry = el('div');
      entry.append(el('dt',label),el('dd', populated(value) ? value : 'Not recorded'));
      meta.append(entry);
    }
    root.append(meta);
    const keep = button(kept.has(selected) ? 'Remove from comparison' : 'Add to comparison', () => {
      if (kept.has(selected)) kept.delete(selected);
      else if (kept.size < 3) kept.add(selected);
      else { $('result-status').textContent='Your comparison has three pieces. Remove one in Compare to add another.'; $('result-status').focus(); return; }
      renderCompare(); renderDetail(); root.querySelector('.keep')?.focus();
    },'quiet keep');
    root.append(keep);
    const recipe = recipes.get(text(s.Source).split(' ')[0]);
    const unit = units.get(s.Source);
    const supporting = section('Supporting details');
    const state = states.get(s.State);
    supportBlock(supporting, 'The reader’s question', state?.['Question in their head']);
    const detail = recipe || unit;
    if (detail) {
      for (const key of ['When','Why it works','Risk','How to apply','What they need to see','Desired response','CTA']) supportBlock(supporting,labels[key] || key,detail[key]);
    }
    if (supporting.childElementCount === 1) supporting.append(el('p','No supporting detail is recorded for this piece.'));
    const extra = document.createElement('details');
    extra.append(el('summary','Source fields'));
    for (const [key,value] of Object.entries(s)) supportBlock(extra,key,value);
    if (detail) for (const [key,value] of Object.entries(detail)) supportBlock(extra,key,value);
    supporting.append(extra);
    root.append(supporting);

    const related = section('Routes through this piece');
    const memberships = [...routes.entries()].filter(([,route]) => route.some(r => r['Step ID'] === selected));
    for (const [id,route] of memberships) related.append(button(`${id} · ${route[0].Route || 'Route'}`, () => {
      showView('routes');
      const card = document.getElementById(`route-${id}`);
      card?.scrollIntoView({block:'start'});
      card?.querySelector('h3').focus({preventScroll:true});
    },'connection'));
    if (!memberships.length) related.append(el('p','No composed route includes this piece yet.'));
    root.append(related);

    const out = outgoing.get(selected) || [], into = incoming.get(selected) || [];
    const connected = section(`Connections · ${number(out.length + into.length)}`);
    const direction = document.createElement('select');
    direction.setAttribute('aria-label','Connection direction');
    for (const [value,label] of [['out',`Leads onward · ${number(out.length)}`],['in',`Leads here · ${number(into.length)}`]]) {
      const option=el('option',label); option.value=value; direction.append(option);
    }
    const list=el('div');
    let limit=8;
    const more=button('Show more connections',()=>{limit+=12;renderConnections();},'more-button');
    function renderConnections() {
      list.replaceChildren();
      const values=direction.value==='out'?out:into;
      for (const link of values.slice(0,limit)) {
        const target=direction.value==='out'?link.To:link.From;
        const targetStep=byId.get(target);
        const item=button('',()=>openPiece(target),'connection');
        item.append(el('strong',targetStep?.Name || target),el('span',`${target} · ${link.Link || 'Connection'} · ${link.Detail || ''}`));
        item.disabled=!targetStep;
        list.append(item);
      }
      if (!values.length) list.append(el('p','No connections recorded in this direction.'));
      more.hidden=values.length<=limit;
      more.textContent=`Show more connections (${number(Math.max(0,values.length-limit))} remaining)`;
    }
    direction.addEventListener('change',()=>{limit=8;renderConnections();});
    connected.append(direction,list,more);
    root.append(connected);
    renderConnections();
  }

  for (const [id,route] of routes) {
    const card=el('article',null,'route-card'); card.id=`route-${id}`;
    const heading=el('h3',route[0].Route || id); heading.tabIndex=-1;
    card.append(el('p',id,'eyebrow'),heading);
    const bad=route.filter(r=>r.Check!=='OK');
    card.append(el('span',bad.length?`${bad.length} steps with findings`:'All recorded step checks OK','badge'));
    const list=document.createElement('ol');
    for (const row of [...route].sort((a,b)=>Number(a.Step)-Number(b.Step))) {
      const item=document.createElement('li');
      const target=byId.get(row['Step ID']);
      const control=button('',()=>openPiece(row['Step ID']),'route-step');
      control.append(el('strong',target?.Name || row['Step ID']),el('span',[row.State,row.Format,row.Channel,row.Surface].filter(populated).join(' · ')));
      control.disabled=!target;
      item.append(control);
      if (row.Check!=='OK') item.append(el('p',row.Check || 'Check not recorded','finding'));
      list.append(item);
    }
    card.append(list);
    const why=document.createElement('details'); why.append(el('summary','Why this route'));
    const reasoning=[...new Set(route.map(r=>r.Why).filter(populated))];
    for (const value of reasoning) why.append(el('p',value));
    if (!reasoning.length) why.append(el('p','No reasoning is recorded for this route.'));
    card.append(why); $('routes').append(card);
  }
  if (!routes.size) $('routes').append(el('p','No routes have been composed in this result yet. Content pieces and their connections remain available.','empty'));

  $('summary-counts').textContent=`${number(steps.length)} possible pieces, ${number(new Set(steps.map(s=>s.State).filter(populated)).size)} reader states, ${number(new Set(steps.flatMap(audiences)).size)} audiences and ${number(routes.size)} composed routes. ${number(routeFindings.length)} routes have recorded findings.`;
  for (const name of ['Request check','Anchor check','Placement','Coverage']) {
    const data=rows(name);
    if (!sheets.has(name)) continue;
    const group=section(name);
    if (name==='Request check' && !data.length) group.append(el('p','Every requested value is an atlas value.'));
    else if (name==='Anchor check') {
      const findings=data.filter(r=>r.Finding && r.Finding!=='OK');
      group.append(el('p',`${number(data.length)} audience/state combinations checked; ${number(findings.length)} recorded findings.`));
      if (findings.length) group.append(table(name,findings,Object.keys(findings[0])));
    } else group.append(table(name,data,sheets.get(name).columns));
    $('findings').append(group);
  }
  function table(name, data, columns) {
    const wrap=el('div',null,'table-wrap');
    wrap.tabIndex=0;
    const grid=document.createElement('table');
    grid.append(el('caption',`${name} · ${number(data.length)} rows in this view`));
    const head=document.createElement('thead'), header=document.createElement('tr');
    for (const column of columns || []) {const cell=el('th',column);cell.scope='col';header.append(cell);}
    head.append(header);grid.append(head);
    const body=document.createElement('tbody');
    for (const row of data) {const line=document.createElement('tr');for(const key of columns || []) line.append(el('td',row[key]));body.append(line);}
    grid.append(body);wrap.append(grid);return wrap;
  }
  for (const sheet of doc.sheets || []) {const option=el('option',`${sheet.name} · ${number(sheet.rows.length)} rows`);option.value=sheet.name;$('sheet-choice').append(option);}
  function renderTable() {
    const sheet=sheets.get($('sheet-choice').value);
    if (!sheet) return;
    $('sheet-description').textContent=sheet.description || '';
    $('sheet-data').replaceChildren(table(sheet.name,sheet.rows.slice(tableIndex*tableSize,(tableIndex+1)*tableSize),sheet.columns));
    paginate($('sheet-pagination'),sheet.rows.length,tableSize,tableIndex,value=>{tableIndex=value;renderTable();});
  }
  $('sheet-choice').addEventListener('change',()=>{tableIndex=0;renderTable();});
  function renderCompare() {
    $('compare-count').textContent=kept.size;
    $('comparison').replaceChildren();
    for (const id of kept) {
      const s=byId.get(id), recipe=recipes.get(text(s.Source).split(' ')[0]) || units.get(s.Source) || {};
      const card=el('article',null,'route-card');card.append(el('h3',s.Name || id));
      for (const [label,value] of [['Reader starting point',stateLabel(s.State)],['Format',formatLabel(s.Format)],['Channel',s.Channel],['Placement',s.Surface],['Who it serves',audiences(s).map(audienceLabel).join(', ')],['What you need',recipe.When],['Why this could work',recipe['Why it works']],['What to watch for',recipe.Risk],['Time to first result',s['Time to first result']]]) supportBlock(card,label,value || 'Not recorded');
      card.append(button('Inspect this piece',()=>openPiece(id),'quiet'),button('Remove',()=>{kept.delete(id);renderCompare();$('comparison').querySelector('button')?.focus();},'quiet'));
      $('comparison').append(card);
    }
    if (!kept.size) $('comparison').append(el('p','No pieces kept yet. Open a piece in All pieces and choose “Add to comparison”.','empty'),button('Explore pieces',()=>showView('pieces'),'quiet'));
  }
  for (const value of [...new Set(steps.map(s=>s.State))].sort((a,b)=>Object.keys(stateLabels).indexOf(a)-Object.keys(stateLabels).indexOf(b))) {
    const count=steps.filter(s=>s.State===value).length, st=states.get(value);
    const card=el('article',null,'entry-card'),link=el('a',`View ${stateLabel(value)} pieces`,'entry-action');
    link.href=`#view=pieces&state=${encodeURIComponent(value || '')}`;
    link.onclick=e=>{e.preventDefault();history.pushState(null,'',link.hash);followHash();$('search').focus({preventScroll:true});$('view-pieces').scrollIntoView({block:'start'});};
    card.append(el('span',`${number(count)} possible pieces`,'eyebrow'),el('strong',stateLabel(value)),el('span',st?.Definition || 'Explore the pieces recorded for this starting point.'),link);
    $('reader-starts').append(card);
  }
  if (!steps.length) $('reader-starts').append(el('p','No pieces are recorded in this result. Inspect the brief and summary for findings.','empty'));
  const sourceLink=document.querySelector('a[href="possibilities.json"]');
  if (sourceLink) {sourceLink.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));sourceLink.download='possibilities.json';sourceLink.textContent='Download data';}
  $('result-status').tabIndex=-1;
  renderCompare();renderList();renderDetail();renderTable();
  function followHash() {
    const params=new URLSearchParams(location.hash.slice(1)),id=params.get('piece'),view=params.get('view');
    if (id && byId.has(id)) openPiece(id,false);
    else {if(view==='pieces' && params.has('state')){$('filters').reset();$('state').value=params.get('state');applyFilters();}showView(['start','pieces','routes','compare','summary'].includes(view)?view:'start',false);}
  }
  window.addEventListener('popstate',followHash);
  window.addEventListener('hashchange',followHash);
  $('theme').onclick=()=>{const root=document.documentElement;root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';$('theme').textContent=root.dataset.theme==='dark'?'Switch to light':'Switch to dark';};
  followHash();
})();
