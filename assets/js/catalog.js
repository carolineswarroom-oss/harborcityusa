/* Homepage catalog filters and "Give me a record" (V3.3.1 behaviour).
   V3.4 fix: shelf links now point to series pages, so the old click handler that used the link
   as a CSS selector (and threw an error) only runs for in-page #shelf- links. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const cards=[...document.querySelectorAll('#catalog-shelves .book-card')];
  const groups=[...document.querySelectorAll('#catalog-shelves .family')];
  const controls=$('catalog-controls'); if(controls) controls.hidden=false;
  const draw=$('random-button'); if(draw){ draw.disabled=false;draw.removeAttribute('title'); }
  function applyFilters(shouldOpen=false){
    if(!$('book-search')) return;
    const query=$('book-search').value.trim().toLocaleLowerCase();
    const fam=$('series-filter').value, author=$('author-filter').value, audience=$('audience-filter').value;
    let count=0;
    for(const group of groups){let matched=0;
      for(const card of group.querySelectorAll('.book-card')){
        const show=(!query||card.dataset.search.includes(query))&&(!fam||group.dataset.family===fam)&&(!author||card.dataset.author===author)&&(!audience||card.dataset.audience===audience);
        card.hidden=!show;if(show) matched++;
      }
      group.hidden=!matched;count+=matched;
      if(matched&&(query||fam||author||audience||shouldOpen)) group.open=true;
    }
    $('result-count').textContent=`Showing ${count} of ${cards.length} records`;
    $('no-results').hidden=(count!==0);
    $('no-results').textContent=count?'':'No records match those filters. Try a different title or clear the filters.';
  }
  for(const id of ['book-search','series-filter','author-filter','audience-filter']){
    const el=$(id);if(el)el.addEventListener(id==='book-search'?'input':'change',()=>applyFilters());
  }
  const reset=$('reset-filters');
  if(reset) reset.addEventListener('click',()=>{
    for(const id of ['book-search','series-filter','author-filter','audience-filter'])$(id).value='';
    applyFilters();
  });
  for(const a of document.querySelectorAll('a[href^="#shelf-"]')){
    a.addEventListener('click',()=>{const target=document.getElementById(a.getAttribute('href').slice(1));if(target){target.hidden=false;target.open=true;}});
  }
  const young=$('random-young'); if(young){ young.disabled=false;young.removeAttribute('title'); }
  const YOUNG=['Picture Book','Middle Grade'];
  for(const btn of [draw,young]) if(btn) btn.addEventListener('click',()=>{
    const kids=btn===young;
    const candidates=cards.filter(c=>c.querySelector('.buy-links a')&&(!kids||YOUNG.includes(c.dataset.audience)));
    if(!candidates.length) return;
    const target=candidates[Math.floor(Math.random()*candidates.length)];
    const link=target.querySelector('h3 a');
    const p=$('random-result');p.replaceChildren();
    p.append(kids?'YOUNG READER FILE: ':'RECOVERED FILE: ');
    const a=document.createElement('a');a.textContent=target.querySelector('h3').textContent+' \u2192';a.href=link?link.href:target.querySelector('.buy-links a').href;
    p.append(a);p.classList.add('visible');
  });
  for(const stamp of document.querySelectorAll('.new-stamp[data-filed-date]')){
    const filed=new Date(stamp.dataset.filedDate+'T00:00:00Z');
    const days=(new Date()-filed)/86400000;
    stamp.hidden=Number.isNaN(filed.getTime())||days<0||days>30;
  }
  applyFilters();
})();
