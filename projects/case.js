(() => {
  'use strict';
  const create = (tag, cls, content) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content != null) node.textContent = content;
    return node;
  };
  const link = (href, label, cls = 'case-button') => {
    const a = create('a', cls, label); a.href = href; return a;
  };
  const safeImage = (url) => typeof url === 'string' && /^projects\/media\/[a-f0-9]{32,64}\.webp$/.test(url);
  const safeLink = (url) => {
    try { return new URL(url).protocol === 'https:' ? url : ''; } catch { return ''; }
  };
  const draft = {
    title: '프로젝트 제목',
    category: 'CASE STUDY · 샘플',
    summary: '이 프로젝트가 무엇이고, 누구를 위해 무엇을 바꿨는지 한두 문장으로 적어요.',
    role: '기획 · 디자인 · 퍼블리싱 중 맡은 범위',
    period: 'YYYY.MM',
    tools: '사용 도구 또는 제작 환경',
    sections: {
      challenge: '의뢰받은 목표와 기존 화면의 문제를 적어요. 예: 모바일에서 사용자가 핵심 정보를 찾기 어려웠다.',
      approach: '가장 중요한 디자인 결정 한두 가지와 그 이유를 적어요. 작업 과정을 전부 나열할 필요는 없어요.',
      outcome: '제작한 결과물과 실제로 확인된 변화만 적어요. 지표가 없으면 무엇을 납품하거나 개선했는지 한 줄이면 충분해요.'
    },
    cover: { caption: '대표 이미지 1장 · 완성 화면이나 대표 목업' },
    gallery: [{ caption: '핵심 화면 1 · 대표 페이지 또는 흐름' }, { caption: '핵심 화면 2 · 모바일, 디테일 또는 작업 전후' }]
  };
  function figure(media, cover = false) {
    const f = create('figure', cover ? 'case-cover' : '');
    if (safeImage(media?.src)) {
      const im = create('img', 'case-image');
      im.src = media.src; im.alt = media.alt || '';
      if (!cover) im.loading = 'lazy'; else im.fetchPriority = 'high';
      im.decoding = 'async'; f.append(im);
    } else {
      const panel = create('div', 'case-placeholder');
      panel.append(create('span', 'case-place-label', media?.caption || '이미지 영역'));
      f.append(panel);
    }
    if (!cover && safeImage(media?.src) && media.caption) f.append(create('figcaption', '', media.caption));
    return f;
  }
  function block(label, title, content) {
    const section = create('section', 'case-section');
    const head = create('div');
    head.append(create('p', 'case-index', label), create('h2', '', title));
    section.append(head, content); return section;
  }
  function render(root, data, demo) {
    document.title = data.title + ' | VANI';
    if (!demo) document.querySelector('meta[name=robots]')?.remove();
    const hero = create('header', 'case-hero');
    hero.append(create('p', 'case-kicker', data.category || 'CASE STUDY'), create('h1', '', data.title));
    if (data.summary) hero.append(create('p', 'case-summary', data.summary));
    const facts = [['내 역할', data.role], ['기간', data.period], ['도구', data.tools]].filter(([,v]) => v);
    if (facts.length) {
      const dl = create('dl', 'case-meta');
      facts.forEach(([k,v]) => { const row=create('div');row.append(create('dt','',k),create('dd','',v));dl.append(row); });
      hero.append(dl);
    }
    root.replaceChildren(hero);
    if (data.cover) root.append(figure(data.cover,true));
    [['CONTEXT','배경과 목표','challenge'],['DIRECTION','제작 방향','approach']].forEach(([lbl,h,k]) => {
      if(data.sections?.[k]) root.append(block(lbl,h,create('p','case-prose',data.sections[k])));
    });
    if(data.gallery?.length){const g=create('div','case-gallery');data.gallery.forEach(m=>g.append(figure(m)));root.append(block('SELECTED SCREENS','주요 화면',g));}
    if(data.sections?.outcome) root.append(block('OUTCOME','결과',create('p','case-prose',data.sections.outcome)));
    const foot = create('div','case-foot-action');
    foot.append(link('work.html','작업 목록으로'));
    if(safeLink(data.liveUrl)) foot.append(link(data.liveUrl,'실제 사이트 보기'));
    root.append(foot);
  }
  let dataPromise;
  const read = () => dataPromise ||= fetch('projects/published.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('load');return r.json();}).then(j=>Array.isArray(j.projects)?j.projects:[]);
  const root = document.getElementById('case');
  if(root){
    const q = new URLSearchParams(location.search);
    if(q.get('demo')==='1') render(root,draft,true);
    else read().then(items=>{
      const p=items.find(x=>x.slug===q.get('id'));
      if(p) render(root,p,false); else throw Error('missing');
    }).catch(()=>root.replaceChildren(create('p','case-status','지금 볼 수 있는 프로젝트가 아니에요.'),link('work.html','작업 목록으로')));
  }
  const list=document.getElementById('vani-project-list');
  if(list) read().then(items=>{
    if(!items.length)return;
    const grid=create('div','vani-project-grid');
    items.forEach(p=>{
      const a=link('project.html?id='+encodeURIComponent(p.slug), undefined,'vani-project-card');
      if(safeImage(p.cover?.src)){const im=create('img');im.src=p.cover.src;im.alt='';im.loading='lazy';a.append(im);}
      a.append(create('strong','',p.title));
      if(p.category)a.append(create('p','',p.category));
      grid.append(a);
    });
    list.replaceChildren(grid);
    const sample=document.getElementById('vani-template-link');if(sample)sample.hidden=true;
  }).catch(()=>{});
})();
