import {builderPage,builderClick,builderEnter,syncWheel} from './builder.js?v=171';
import {ONE,brandName,brandKey,defaults,cleanState,keyOf,brandOf,priceInfo,filterProducts,featureLabels,requestedFeatures,buildRequest,uNum,CHANNEL_LINE} from './catalog-engine.js?v=180';
const main=document.getElementById('main'),dock=document.getElementById('action-dock');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',arrow:'M5 12h14m-6-6 6 6-6 6',back:'m14 6-6 6 6 6',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',compare:'M5 4v16m7-12v12m7-17v17M2 20h20',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',sliders:'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-4m0-4V3M1 14h6m2-6h6m2 9h6',heat:'M6 20c-5-5 5-7 0-12m6 12c-5-5 5-7 0-17m6 17c-5-5 5-7 0-12',vibration:'M8 6h8v12H8zM4 8 2 10l2 2-2 2 2 2m16-8 2 2-2 2 2 2-2 2',cruise:'M4.2 17a9 9 0 1 1 15.6 0M12 13l4-5M5 13h2m10 0h2M12 4v2m-6 1 1 1m11-1-1 1M8 20h8',info:'M12 8h.01M11 12h1v4m10-4a10 10 0 1 1-20 0 10 10 0 0 1 20 0',check:'m5 12 4 4L19 6',search:'M21 21l-5-5m2-6a7 7 0 1 1-14 0 7 7 0 0 1 14 0',photo:'M3 6h4l2-3h6l2 3h4v14H3zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',zoom:'M21 21l-5-5M10 6v8m-4-4h8m3 0a7 7 0 1 1-14 0 7 7 0 0 1 14 0',share:'M12 16V3m-5 5 5-5 5 5M5 12v9h14v-9',shield:'m12 3 9 4v5c0 5-9 9-9 9s-9-4-9-9V7l9-4m-4 9 3 3 5-6',truck:'M1 5h14v12H1zM15 9h4l3 4v4h-7M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M18 6 6 18'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.info}"/></svg>`;
const storage={read(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}},write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let selection=cleanState(storage.read('bmw.studio.v2',{}));selection.model='';selection.year='';
let favorites=storage.read('bmw.studio.favorites',[]),compared=storage.read('bmw.studio.compare',[]);
if(!Array.isArray(favorites))favorites=[];if(!Array.isArray(compared))compared=[];
let catalog=[],currentView='',currentProduct=null,detailBranch='',photoIndex=0,visible=12,heroIndex=0,parsedConfig='',lastRoute='',detailBack='#/catalog';
const scrollPositions=new Map();
const tg=window.Telegram?.WebApp,inTelegram=!!tg?.initData;
const money=n=>n==null?'Уточним цену':new Intl.NumberFormat('ru-RU').format(n)+' ₽';
const number=n=>new Intl.NumberFormat('ru-RU').format(n);
const modeName=p=>p.availability==='stock'?'В наличии':'Под заказ';
const featuresDone=()=>['heating','vibration','cruise'].every(k=>selection[k]);
const carDone=()=>selection.brand&&(ONE(selection.brand)||selection.series);
function save(){selection=cleanState(selection);storage.write('bmw.studio.v2',selection);}
function notify(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove('show'),2800);}
function track(kind,p){window.BMWAnalytics?.track(kind,{mode:p?.availability||(['stock','order'].includes(selection.availability)?selection.availability:null),series:p?.series||selection.series||null,product:p?.id});}
function productKey(value){return catalog.find(p=>keyOf(p)===value);}
function selectedPrice(p,branch){return priceInfo(p,selection,branch);}
const OPT_LABELS={heat:'Подогрев',carbon:'Карбоновая отделка',led:'LED-экран и подсветка',acc:'Адаптивный круиз',vib:'Вибрация'};const optState={};
function optSet(p){const k=keyOf(p);if(!optState[k])optState[k]=new Set(p.optDefaults||[]);return optState[k];}
function optTotal(p){const on=optSet(p);return p.optBase+p.opts.filter(o=>on.has(o.k)).reduce((a,o)=>a+o.price,0);}
function optLines(p){const on=optSet(p),sel=p.opts.filter(o=>on.has(o.k)).map(o=>o.l||OPT_LABELS[o.k]);return `\nКомплектация: ${(p.baseLabel||'Кожаный руль').toLowerCase()}${sel.length?' + '+sel.join(' + '):''}\nИтого с опциями: ${money(optTotal(p))}`;}
function optBox(p){const on=optSet(p);return `<div class="opt-box"><div class="opt-head">Соберите комплектацию</div><div class="opt-base"><span>${p.baseLabel||'Кожаный руль'}</span><b>${money(p.optBase)}</b></div>${p.opts.map(o=>`<button type="button" class="opt-row" role="switch" data-opt="${o.k}" data-opt-key="${esc(keyOf(p))}" aria-checked="${on.has(o.k)}"><span class="opt-switch"></span><span class="opt-name">${o.l||OPT_LABELS[o.k]}</span><b>+${money(o.price)}</b></button>`).join('')}<div class="opt-total"><span>Итого</span><b data-opt-total>${money(optTotal(p))}</b></div></div>`;}
const EMB=['BMW','Mercedes','Porsche','Toyota','Audi'];const EXTRA=()=>[]; /* 07.11.2026 по просьбе владельца пока только BMW, Mercedes, Porsche; вернуть: ['Toyota','Audi'].filter(b=>catalog.some(p=>p.series===b)) */
function priceText(p,branch){if(p.priceOnRequest)return 'Цена по запросу';if(p.priceOnRequest)return "Цена по запросу";if(p.optBase)return (currentView==='wheel'&&currentProduct===p)?money(optTotal(p)):money(p.optBase+p.opts.filter(o=>(p.optDefaults||[]).includes(o.k)).reduce((a,o)=>a+o.price,0));const info=selectedPrice(p,branch);return info.min==null?'Уточним цену':info.range?number(info.min)+'–'+number(info.max)+' ₽':money(info.min);}
function productRoute(p,branch){return `#/wheel/${p.availability}/${encodeURIComponent(p.id)}/${branch||(p.series==='E'?(['E60','Eother'].includes(selection.branch)?selection.branch:'E'):p.series)}`;}
function visualizationLabel(p) {
  return p.illustration ? '<span class="wheel-visual-label">Визуализация</span>' : '';
}
function photo(p,index=0,full=false) {
  const useCover = index === 0 && (!full || p.framedCover);
  const src = useCover ? (p.thumb || `thumbs/${p.availability}-${p.id}.webp`) : p.photos[index];
  const description = p.illustration ? 'визуализация' : `фото ${index+1}`;
  return `<div class="image-frame"><img src="${esc(src)}?v=153" alt="Руль ${esc(brandOf(p))} № ${esc(NUM(p))}, ${description}" ${full?'fetchpriority="high"':'loading="lazy"'} decoding="async">${visualizationLabel(p)}</div>`;
}
function favButton(p){const on=favorites.includes(keyOf(p));return `<button class="icon-button heart-button ${on?'active':''}" data-fav="${esc(keyOf(p))}" aria-pressed="${on}" aria-label="${on?'Убрать из избранного':'В избранное'}: ${esc(NUM(p))} · ${modeName(p)}">${icon('heart')}</button>`;}
function compareButton(p){const on=compared.includes(keyOf(p));return `<button class="compare-toggle ${on?'active':''}" data-compare="${esc(keyOf(p))}" aria-pressed="${on}">${icon(on?'check':'compare')}${on?'Добавлен':'Сравнить'}</button>`;}
function cardMedia(p){return `<a class="product-link" href="${productRoute(p)}" aria-label="Открыть руль ${esc(NUM(p))}">${photo(p)}</a>`;}
function card(p){const info=selectedPrice(p);return `<article class="product-card reveal"><div class="product-image-wrap">${cardMedia(p)}<span class="pill ${p.availability==='stock'?'stock':''}">${modeName(p)}</span>${favButton(p)}${p.photos.length>1?`<span class="photo-count">${icon('photo')}${p.photos.length} фото</span>`:''}</div><div class="product-meta"><div class="product-topline"><span>${esc(brandOf(p))}</span><span>${ONE(p.series)?'Под заказ':SER(p)+' серия'}</span></div><a href="${productRoute(p)}"><h2>Руль № ${esc(NUM(p))}${p.hasScreen?' · экран':''}</h2></a>${p.material?`<p class="product-material">${esc(p.material)}</p>`:''}<p class="price-caption">${esc(p.optBase?'Цена с опциями по каталогу':info.caption)}</p><strong class="card-price ${info.range?'range':''}">${priceText(p)}</strong><div class="product-bottom"><a class="card-link" href="${productRoute(p)}">Подробнее ${icon('arrow')}</a>${compareButton(p)}</div></div></article>`;}
function steps(active){return `<nav class="steps" aria-label="Этапы подбора">${[['Марка','#/pick','Ваш автомобиль'],['Функции','#/configure/functions','Подогрев, вибрация, круиз'],['Ваши варианты','#/results','Каталог с ценами']].map(([label,url,sub],i)=>`<a class="step ${i===active?'active':i<active?'done':''}" href="${url}" ${i===active?'aria-current="step"':''}><span class="step-number">${i<active?'✓':'0'+(i+1)}</span>${label}<small>${sub}</small></a>`).join('')}</nav>`;}
function back(url,text='Назад'){return `<a class="back-link" href="${url}">${icon('back')}${text}</a>`;}
const HOWTO={heating:'Посмотрите на штатный руль и панель рядом с ним: кнопка со значком руля и волнами означает, что подогрев есть. Ещё его можно найти в меню автомобиля. Не уверены — пришлите фото руля, проверим.',vibration:'Вибрация руля — это предупреждение о выезде из полосы. Если в машине есть кнопка или пункт меню «Предупреждение о выходе из полосы» и руль дрожит при пересечении разметки без поворотника — вибрация есть. Не уверены — пришлите фото руля и салона.',cruise:'Кнопки круиза обычно на левой стороне руля: значок спидометра со стрелкой, «SET», «RES». Если есть кнопки дистанции (значок машины с полосками) — это адаптивный круиз.'};
const featureConfig=[{key:'heating',title:'Подогрев',icon:'heat',description:'Тёплый руль для холодного утра. Выберите нужную комплектацию.',options:[['yes','Нужен'],['no','Не нужен'],['unknown','Не знаю']]},{key:'vibration',title:'Вибрация',icon:'vibration',description:'Руль коротко вибрирует, если машина уходит с полосы. Нужна ли вибрация на новом руле?',options:[['yes','Нужна'],['no','Не нужна'],['unknown','Не знаю']]},{key:'cruise',title:'Круиз-контроль',icon:'cruise',description:'Нужны ли кнопки круиз-контроля на новом руле?',options:[['yes','Нужен'],['no','Не нужен'],['unknown','Не знаю']]}];
// Wheel bounds [left, top, right, bottom] in each cover scaled to 400px wide.
const HERO_BOUNDS = {
  'g72-dec03': [47, 134, 357, 429],
  'g76-dec05': [40, 133, 351, 445],
  'f81-nov13': [32, 113, 371, 453],
  'g77-dec05': [41, 151, 347, 452],
  'g68-nov13': [10, 129, 369, 474],
  'g74-dec05': [31, 129, 346, 441],
  'g70-nov23': [42, 149, 344, 439],
  'g73-dec05': [42, 155, 345, 455],
  'f80-nov13': [28, 133, 362, 453],
  'g79-dec05': [39, 113, 346, 417],
  'g69-nov13': [17, 111, 381, 454],
  'g78-dec05': [49, 151, 342, 440],
  'f83-nov13': [42, 123, 360, 442],
  'g71-nov23': [53, 171, 340, 445],
  'g80-dec05': [27, 120, 376, 472],
  'g67-nov13': [28, 130, 374, 470],
  'g75-dec05': [45, 133, 327, 401],
  'f82-nov13': [49, 122, 376, 445],
};
const HERO_INTERVAL_MS = 2500;
let heroOrder = null;
function heroProducts() {
  heroOrder ??= Object.keys(HERO_BOUNDS).map(id => catalog.find(p => p.id === id && brandOf(p) === 'BMW' && p.photos?.length)).filter(Boolean);
  return heroOrder;
}
function heroPhotoStyle(id) {
  const [left, top, right, bottom] = HERO_BOUNDS[id];
  const scale = 82 / (right - left); // The widest part of the wheel fills 82% of the frame.
  const photoWidth = 400 * scale;
  const photoLeft = 50 - ((left + right) / 2) * scale;
  const photoTop = 49 - ((top + bottom) / 2) * scale;
  return `--hero-photo-width:${photoWidth.toFixed(3)}%;--hero-photo-left:${photoLeft.toFixed(3)}%;--hero-photo-top:${photoTop.toFixed(3)}%`;
}
function heroLoad(slide) {
  const img = slide.querySelector('img');
  if (img.dataset.src) {
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
  slide.classList.add('framed');
  return img;
}
function heroCaption(p){return `<a class="hh-caption" id="hero-caption" href="${productRoute(p)}"><span><b>Руль № ${esc(NUM(p))}</b><em>${esc(brandOf(p))} · ${modeName(p).toLowerCase()}</em></span><strong>${priceText(p)}</strong></a>`;}
function heroContent() {
  const list = heroProducts();
  if (!list.length) return '';
  heroIndex %= list.length;
  const nextIndex = (heroIndex + 1) % list.length;
  const slides = list.map((product, index) => {
    const active = index === heroIndex;
    const photoAttribute = active || index === nextIndex ? 'src' : 'data-src';
    const wheel = `Руль BMW № ${esc(NUM(product))}`;
    const src = `${esc(product.photos[0])}?v=153`;
    const style = heroPhotoStyle(product.id);
    const classes = active ? ' active framed' : '';
    return `<a class="hh-slide${classes}" href="${productRoute(product)}" tabindex="${active ? 0 : -1}" aria-hidden="${!active}" aria-label="Открыть ${wheel}${product.illustration ? ', визуализация' : ''}" style="${style};--hero-photo:url('${src}')"><img ${photoAttribute}="${src}" alt="${wheel}" ${active ? 'fetchpriority="high"' : ''} decoding="async">${visualizationLabel(product)}</a>`;
  });
  return `<div class="hh-slides">${slides.join('')}</div>${heroCaption(list[heroIndex])}`;
}
let pickBrand='',pickSeries='';

function availBlock(ser){const n=a=>catalog.filter(p=>p.series===ser&&p.availability===a&&!p.hideInOrder).length,st=n('stock'),or=n('order');return `<div class="pick-avail"><span class="pick-avail-title">Как хотите получить руль?</span><button class="btn blue pick-go" data-pick-go="stock" ${st?'':'disabled'}>${st?`Смотреть в наличии <small>${st}</small>`:'В наличии сейчас нет'}</button><button class="btn ghost pick-go" data-pick-go="order" ${or?'':'disabled'}>Под заказ <small>${or}</small></button></div>`;}
function pickPage(){
 const tile=(v,l)=>`<button class="brand-tile" data-pick-brand="${v}" aria-pressed="${pickBrand===v}"><span class="brand-emblem">${EMB.includes(v)?`<img src="emblems/${v.toLowerCase()}.png?v=153" alt="" loading="eager">`:`<b style="font-size:20px">${v[0]}</b>`}</span><strong>${l}</strong></button>`;
 const body=ONE(pickBrand)?`<section class="pick-body"><h2 class="pick-h2">${pickBrand==='Mercedes'?'Mercedes-Benz':pickBrand}</h2>${availBlock(pickBrand)}</section>`:pickBrand==='BMW'?`<section class="pick-body"><h2 class="pick-h2">Выберите кузов 👇</h2><div class="brand-tiles brand-long pick-series">${['E','F','G','U'].map(ser=>`<button class="brand-tile" data-pick-tab="${ser}" aria-pressed="${pickSeries===ser}"><span class="brand-emblem"><b class="series-letter">${ser}</b></span><strong>${ser} кузов</strong></button>`).join('')}</div>${pickSeries?`${availBlock(pickSeries==='U'?'G':pickSeries)}<div class="pick-list-title">Подходящие кузова${pickSeries==='E'?' · только под заказ':''}</div>${pickSeries==='U'?`<p class="help-note">${icon('info')}${U_NOTE}</p>`:''}<ul class="pick-list">${MODELS[pickSeries].map(([v,l])=>`<li><b>${esc(v.replace(' (M6)',''))}</b><span>${esc(l.split(' · ')[0])}</span></li>`).join('')}</ul>`:''}</section>`:'';
 return `<div class="page-shell pick-page">${steps(0)}<h1 class="pick-title">Выберите марку 👇</h1><div class="brand-tiles brand-long">${tile('BMW','BMW')}${tile('Mercedes','Mercedes-Benz')}${tile('Porsche','Porsche')}${EXTRA().map(b=>tile(b,b)).join('')}</div>${body}</div>`;}
function homePage(){
 const pick=(ser,n)=>catalog.filter(p=>p.series===ser&&p.photos?.length).slice(0,n);
 const gal=[...pick('F',3),...pick('G',2),...pick('E',1),...pick('Mercedes',1),...pick('Porsche',1)];
 const brands=[['BMW','BMW'],['Mercedes','MERCEDES'],['Porsche','PORSCHE']];
 const tile=(a,b,c)=>`<div class="nt-tile"><b>${a}</b><span>${b}</span><p>${c}</p></div>`;
 const q=(t,a)=>`<details class="nt-q"><summary>${t}</summary><p>${a}</p></details>`;
 return `<div class="nt-home">
 <section class="nt-hero"><div class="nt-hero-in"><div class="nt-hero-photo hh-visual bmw-wheel-carousel" id="hero-visual">${heroContent()}</div><h1 class="nt-hero-title">Любой руль на ваше авто</h1><div class="nt-cta"><a class="nt-btn red" href="#/catalog">Купить готовый руль <i>→</i></a><a class="nt-btn line" href="#/build">Собрать свой руль</a></div></div></section>
 <section class="nt-brands" aria-label="Марки">${brands.map(([v,l])=>`<button class="nt-brand" data-pick-brand="${v}"><span class="nt-brand-name">${l}</span><small>ГЕРМАНИЯ</small><img src="emblems/${v.toLowerCase()}.png?v=153" alt="" loading="lazy"></button>`).join('')}<a class="nt-btn red nt-all" href="#/catalog">Весь каталог</a></section>
 <section class="nt-light nt-numbers"><div class="nt-wrap"><h2>Руль под вашу машину</h2><div class="nt-tiles">${tile('6','МЕСЯЦЕВ','гарантия на руль')}${tile('3 000 ₽','ПРЕДОПЛАТА','5 000 ₽ для рулей от 50 000 ₽')}${tile('~3','НЕДЕЛИ','срок изготовления под заказ')}${tile('1','ДЕНЬ','Отправляем в день заказа')}</div></div></section>
 <section class="nt-dark"><div class="nt-wrap"><div class="nt-head"><h2>Готовые рули</h2><a href="#/catalog" class="nt-link">Весь каталог →</a></div><div class="product-grid nt-grid">${gal.map(p=>`<div class="nt-cardwrap">${card(p)}</div>`).join('')}</div></div></section>
 <section class="nt-light nt-quality"><div class="nt-wrap nt-two"><div><span class="nt-kick dark">Качество</span><h2>Детали Вашего руля</h2></div><ul class="nt-list"><li><b>Материалы</b> по выбранной комплектации</li><li><b>Карбоновая отделка</b> варианты представлены в каталоге</li><li><b>Состав поставки</b> согласуем до оплаты</li><li><b>Подушка безопасности</b> наличие и происхождение уточняются для конкретного комплекта</li><li><b>Гарантия</b> 6 месяцев</li></ul></div></section>
 <section class="nt-dark nt-steps"><div class="nt-wrap"><h2>Как заказать</h2><ol class="nt-stepgrid"><li><b>01</b><h3>Выберите готовый руль</h3><p>Откройте каталог и найдите подходящий вариант.</p></li><li><b>02</b><h3>Напишите в Telegram</h3><p>Отправьте менеджеру номер руля и фото вашего штатного руля.</p></li><li><b>03</b><h3>Предоплата и изготовление</h3><p>Предоплата 3 000 ₽ (5 000 ₽ для рулей от 50 000 ₽). Под заказ около 3 недель, рули из наличия отправляем в день заказа.</p></li><li><b>04</b><h3>Получите руль</h3><p>Доставка по России и в другие страны или самовывоз в Одинцово.</p></li></ol><a class="nt-btn red" href="#/catalog">Купить готовый руль <i>→</i></a></div></section>
 <section class="nt-light nt-faq"><div class="nt-wrap"><h2>Вопросы и ответы</h2><div class="nt-tabs" role="tablist">${['Заказ','Оплата','Доставка','Качество'].map((t,i)=>`<button role="tab" data-nt-tab="${i}" class="${i?'':'on'}" aria-selected="${!i}">${t}</button>`).join('')}</div>
 <div class="nt-pane on" data-nt-pane="0">${q('Как заказать?','Откройте готовый руль в каталоге и нажмите кнопку Telegram. Отправьте менеджеру номер руля и фото вашего штатного руля.')}${q('Как понять, подойдёт ли руль?','Пришлите кузов, год и фото штатного руля. Проверим крепление, кнопки и разъёмы до заказа.')}</div>
 <div class="nt-pane" data-nt-pane="1">${q('Нужна ли предоплата?','Да: 3 000 ₽. Для рулей от 50 000 ₽ залог 5 000 ₽.')}${q('Где посмотреть цену?','Цена указана в карточке руля. Точную сумму с выбранной комплектацией подтвердим в Telegram.')}</div>
 <div class="nt-pane" data-nt-pane="2">${q('Сколько ждать?','Под заказ около 3 недель. Рули из наличия отправляем в день заказа.')}${q('Куда доставляете?','По России и в другие страны. Самовывоз в Одинцово.')}</div>
 <div class="nt-pane" data-nt-pane="3">${q('Из чего сделан руль?','Материалы и состав зависят от выбранной комплектации. Сведения об изготовителе, происхождении деталей и составе поставки необходимо подтвердить до заказа.')}${q('Есть ли гарантия?','В каталоге заявлена гарантия 6 месяцев. Она не ограничивает другие права по закону; условия конкретного товара указываются в документах заказа.')}</div></div></section>
 </div>`;}
function featuresPage(){return `<div class="page-shell">${steps(1)}<section id="features"><div class="section-heading"><div><h2>Сначала — нужные функции.</h2><p>Не знаете комплектацию? Выберите «Не знаю» — поможем разобраться.</p></div><a class="muted" href="#/pick">${esc(carLabel())} · изменить</a></div><div class="features-grid">${featureConfig.map(f=>`<section class="feature-card"><div class="feature-title"><h3 id="label-${f.key}">${f.title}</h3><span class="feature-icon">${icon(f.icon)}</span></div><p>${f.description}</p>${HOWTO[f.key]?`<details class="howto"><summary>${icon('info')}Как проверить?</summary><p>${HOWTO[f.key]}</p></details>`:''}<div role="radiogroup" aria-labelledby="label-${f.key}" class="option-stack">${f.options.map(([v,l])=>`<button role="radio" aria-checked="${selection[f.key]===v}" class="choice" data-feature="${f.key}" data-value="${v}"><span>${l}</span><span aria-hidden="true"></span></button>`).join('')}</div></section>`).join('')}</div><p class="help-note">${icon('info')}Подогрев, вибрацию и круиз проверим для Вашей машины. Новый руль сам по себе не добавляет отсутствующие системы автомобиля.</p><div class="section-actions"><p id="feature-progress">${featuresDone()?'Функции выбраны. Покажем подходящие рули.':'Выберите по одному варианту в каждом блоке.'}</p><button class="btn big-cta" data-next-car ${featuresDone()?'':'disabled'}>Перейти в каталог ${icon('arrow')}</button></div></section></div>`;}
function benefits(){return `<section class="editorial-strip" aria-label="Как устроен подбор"><div>${icon('photo')}<span><b>Смотрите реальные рули</b><p>Фотографии каждой модели из нашего каталога.</p></span></div><div>${icon('sliders')}<span><b>Сравнивайте комплектации</b><p>Цены и нужные функции рядом с выбранным рулём.</p></span></div><div>${icon('shield')}<span><b>Проверим перед заказом</b><p>Уточним кузов, кнопки и совместимость по фото.</p></span></div></section>`;}
function supportBanner(){return `<section class="support-banner"><div><h2>Можно просто прислать фото.</h2><p>Покажите Ваш нынешний руль менеджеру. Поможем определить кузов, нужные кнопки и подходящую комплектацию.</p></div><a class="btn light" href="${esc(helpLink())}" data-telegram>Подобрать по фото ${icon('arrow')}</a></section>`;}
const MODELS={
 E:[['E60','5 серия · E60','E60'],['E81 / E82 / E87 / E88','1 серия · E81 / E82 / E87 / E88','Eother'],['E90 / E91 / E92 / E93','3 серия · E90 / E91 / E92 / E93','Eother'],['E84','X1 · E84','Eother'],['E70','X5 · E70','Eother'],['E71','X6 · E71','Eother'],['E89','Z4 · E89','Eother']],
 F:[['F20 / F21 / F40','1 серия · F20 / F21 / F40','Fsmall'],['F22 / F23 / F44 / F45','2 серия · F22 / F23 / F44 / F45','Fsmall'],['F30 / F31 / F35','3 серия · F30 / F31 / F35','Fsmall'],['F32 / F33 / F36','4 серия · F32 / F33 / F36','Fsmall'],['F10 / F11 / F18','5 серия · F10 / F11 / F18','Flarge'],['F06 / F12 / F13','6 серия · F06 / F12 / F13','Flarge'],['F01 / F02 / F03','7 серия · F01 / F02 / F03','Flarge'],['F48 / F49','X1 · F48 / F49','Fsmall'],['F39','X2 · F39','Fsmall'],['F25','X3 · F25','Fsmall'],['F26','X4 · F26','Fsmall'],['F15','X5 · F15','Fsmall'],['F16','X6 · F16','Fsmall'],['F87','M2 · F87','Fsmall'],['F80','M3 · F80','Fsmall'],['F82 / F83','M4 · F82 / F83','Fsmall'],['F10 / F90','M5 · F10 / F90','Flarge'],['F06 / F12 / F13 (M6)','M6 · F06 / F12 / F13','Flarge'],['F91 / F92 / F93','M8 · F91 / F92 / F93','Flarge'],['F34','3 GT · F34','Fsmall'],['F07','5 GT · F07','Flarge']],
 G:[['G20 / G21','3 серия · G20 / G21','G'],['G22 / G23 / G26','4 серия · G22 / G23 / G26','G'],['G30 / G31','5 серия · G30 / G31','G'],['G60 / G61','5 серия · G60 / G61','G'],['G11 / G12','7 серия · G11 / G12','G'],['G01','X3 · G01','G'],['G02','X4 · G02','G'],['G05','X5 · G05','G'],['G06','X6 · G06','G'],['G07','X7 · G07','G'],['G80 / G81','M3 · G80 / G81','G'],['G82 / G83','M4 · G82 / G83','G']],
 U:[['U06','2 Active Tourer · U06','G'],['U10','X2 / iX2 · U10','G'],['U11','X1 / iX1 · U11','G'],['U12','X1 удлинённый, Китай · U12','G']]};
function NUM(p){return uNum(p,selection);}
function SER(p){return isU()&&p.series==='G'?'U':p.series;}
const UL='U кузов',isU=()=>selection.series==='G'&&selection.model===UL,serOn=v=>v==='U'?isU():v==='G'?selection.series==='G'&&!isU():selection.series===v,U_NOTE='Рули и цены — как у G-серии, отличаются кнопки. Кнопки подберём по фото Вашего руля.';
function carLabel(){return [brandName(selection.brand),selection.model||(['E','F','G'].includes(selection.series)?selection.series+' серия':''),selection.year].filter(Boolean).join(' · ')||'Автомобиль пока не выбран';}
function summaryPanel(){return `<aside class="summary-panel"><div class="eyebrow">Ваша конфигурация</div><h3>Всё важное — здесь.</h3>${featureConfig.map(f=>`<div class="summary-row"><span>${f.title}</span><b>${esc(featureLabels[f.key][selection[f.key]]||'Уточним')}</b></div>`).join('')}<div class="summary-row"><span>Автомобиль</span><b id="summary-car">${esc(carLabel())}</b></div><p>Выбранные функции попадут в заявку. Совместимость и итоговую комплектацию подтвердим по фото.</p><a class="text-button" href="#/configure/functions">Изменить функции</a></aside>`;}
function availabilityButtons(){const locked=ONE(selection.brand)||selection.series==='E';return `<span class="availability-label">Как хотите получить руль?</span><div class="segmented" role="group" aria-label="Способ покупки">${(locked?[['order','Под заказ · 2–3 недели']]:[['all','Все варианты'],['stock','В наличии'],['order','Под заказ']]).map(([v,l])=>`<button data-availability="${v}" aria-pressed="${selection.availability===v}">${l}</button>`).join('')}</div>${locked?'<p class="help-note">Для этой категории доступен заказ. Точный срок подтвердит менеджер.</p>':''}`;}
function carPage(){return `<div class="page-shell">${steps(1)}<div class="compact-hero"><div class="eyebrow">Шаг 02 / Автомобиль</div><h1>Теперь — Ваша машина.</h1><p>Укажите то, что знаете. Остальное определим по фото штатного руля.</p></div><div class="section-heading"><div><h2>Для какого автомобиля?</h2></div></div><div class="configure-layout"><div><section class="vehicle-panel"><span class="field-label">Марка</span><div class="brand-options">${[['BMW','BMW','В наличии и под заказ'],['Mercedes','Mercedes-Benz','Под заказ'],['Porsche','Porsche','Под заказ'],...EXTRA().map(b=>[b,b,'Под заказ'])].map(([v,l,d])=>`<button class="brand-option" data-brand="${v}" aria-pressed="${selection.brand===v}"><strong>${l}</strong><small>${d}</small>${selection.brand===v?icon('check'):''}</button>`).join('')}</div>${selection.brand==='BMW'?`<span class="field-label">Поколение кузова</span><div class="series-options">${['E','F','G','U'].map(v=>`<button class="series-option" data-series="${v}" aria-pressed="${serOn(v)}"><strong>${v}</strong><small>серия BMW</small></button>`).join('')}</div>`:''}${selection.brand?`${selection.brand==='Mercedes'?'<p class="help-note">'+icon('info')+'В каталоге несколько дизайнов Mercedes-Benz. Подберём по модели, году и фото штатного руля.</p>':''}<div id="availability-options">${availabilityButtons()}</div>`:'<p class="help-note">Выберите марку, чтобы увидеть доступные варианты.</p>'}</section><div class="section-actions"><a class="back-link" href="#/">${icon('back')}К функциям</a><button class="btn" data-show-results ${carDone()?'':'disabled'}>Показать варианты ${icon('arrow')}</button></div><a class="text-button muted" href="${esc(helpLink())}" data-telegram>Не знаю кузов — подобрать по фото ↗</a></div>${summaryPanel()}</div>${benefits()}</div>`;}
function configChips(){const chips=[],x=(k,label,ic)=>`<span class="filter-chip removable">${ic?icon(ic):''}${esc(label)}<button data-clear="${k}" aria-label="Убрать: ${esc(label)}">×</button></span>`;if(selection.brand)chips.push(x('car',carLabel(),'sliders'));if(selection.availability==='stock')chips.push(x('availability','В наличии'));if(selection.availability==='order')chips.push(x('availability','Под заказ'));for(const f of featureConfig)if(selection[f.key]&&selection[f.key]!=='unknown')chips.push(x(f.key,featureLabels[f.key][selection[f.key]],f.icon));if(selection.budget)chips.push(x('budget','До '+number(Number(selection.budget))+' ₽'));if(selection.q)chips.push(x('q','«'+selection.q+'»','search'));return `<div id="chips">${chips.length?`<div class="filter-overview">${chips.join('')}${chips.length>1?'<button class="filter-chip clear-all" data-clear="all">Сбросить всё</button>':''}</div>`:''}</div>`;}
function shortcuts(){return `<div class="catalog-shortcuts" role="group" aria-label="Категории каталога">${[['','Все рули'],['E','BMW E'],['F','BMW F'],['G','BMW G'],['U','BMW U'],['Mercedes','Mercedes-Benz'],['Porsche','Porsche'],...EXTRA().map(b=>[b,b])].map(([v,l])=>`<button data-category="${v}" class="${serOn(v)?'active':''}" aria-pressed="${serOn(v)}">${l}</button>`).join('')}</div>`;}
function catalogPage(results=false){return `<div class="page-shell">${results?steps(2):''}<div class="catalog-head"><div><h1>${results?'Ваши варианты':'Каталог рулей'}<span id="results-count"></span></h1><p>${results?'Выберите дизайн. Нужные функции уже сохранены.':'Рули с фото, комплектациями и ценами.'}</p></div><a class="btn ghost small" href="#/configure/car">${icon('sliders')}Изменить</a></div>${configChips()}${!results?shortcuts():''}<button class="btn ghost small filters-trigger" data-open-filters>${icon('sliders')}Фильтры</button><div class="filters-backdrop" data-close-filters></div><div class="catalog-toolbar"><div class="sheet-head"><b>Фильтры</b><button class="sheet-close" data-close-filters aria-label="Закрыть фильтры">×</button></div><div class="segmented" aria-label="Наличие">${(ONE(selection.brand)||selection.series==='E'?[['order','Под заказ']]:[['all','Все варианты'],['stock','В наличии'],['order','Под заказ']]).map(([v,l])=>`<button data-availability="${v}" aria-pressed="${selection.availability===v}">${l}</button>`).join('')}</div><div class="search-sort"><label class="search-box">${icon('search')}<input id="catalog-search" placeholder="Номер руля, материал…" value="${esc(selection.q)}" aria-label="Поиск по номеру или материалу"></label><select class="sort-select budget-select" id="budget-filter" aria-label="Бюджет">${[['','Любой бюджет'],['20000','До 20 000 ₽'],['30000','До 30 000 ₽'],['40000','До 40 000 ₽'],['50000','До 50 000 ₽'],['70000','До 70 000 ₽']].map(([v,l])=>`<option value="${v}" ${selection.budget===v?'selected':''}>${l}</option>`).join('')}</select><select class="sort-select" id="catalog-sort" aria-label="Порядок сортировки">${[['recommended','Сначала наличие'],['price-asc','Цена по возрастанию'],['price-desc','Цена по убыванию'],['photos','Больше фотографий']].map(([v,l])=>`<option value="${v}" ${selection.sort===v?'selected':''}>${l}</option>`).join('')}</select></div><button class="btn blue sheet-apply" data-close-filters>Показать варианты</button></div><div class="filter-note">${icon('info')}Подбор по категории каталога. Вибрацию, кнопки круиза и совместимость с Вашим автомобилем подтвердим по фото.</div><div id="catalog-products"></div>${supportBanner()}${faq()}</div>`;}
function paintProducts(){setTimeout(observeReveal,0);const chipBox=document.getElementById('chips');if(chipBox)chipBox.outerHTML=configChips();const items=filterProducts(catalog,selection),count=document.getElementById('results-count'),out=document.getElementById('catalog-products');if(!out)return;count.textContent=items.length;out.classList.remove('refresh');void out.offsetWidth;out.classList.add('refresh');out.innerHTML=items.length?`<div class="product-grid">${items.map(card).join('')}</div>`:`<div class="empty-state">${icon('search')}<h2>Давайте подберём иначе.</h2><p>По этим условиям нет вариантов в каталоге. Попробуйте другой бюджет или попросите менеджера найти нужный руль.</p><div class="empty-actions"><button class="btn" data-reset-filters>Сбросить фильтры</button><a class="btn light" href="${esc(helpLink())}" data-telegram>Помочь с подбором</a></div></div>`;}
function faq(){return `<section class="faq-list"><div class="section-heading"><h2>Чтобы выбрать спокойно.</h2></div><details class="disclosure"><summary>Как понять, подойдёт ли руль?</summary><p>Пришлите менеджеру кузов, год и фотографию Вашего штатного руля. Проверим крепление, кнопки, разъёмы и нужные функции. Категория E/F/G помогает сузить выбор, окончательный подбор делаем по автомобилю.</p></details><details class="disclosure"><summary>Подогрев и круиз появятся, если их раньше не было?</summary><p>Выбор функции в каталоге — пожелание к комплектации. Установка нового руля сама по себе не добавляет подогрев, вибрацию или адаптивный круиз. Возможность дооснащения нужно обсудить отдельно.</p></details><details class="disclosure"><summary>Что входит в стоимость?</summary><p>Цена относится к комплектации, указанной рядом с товаром. Состав поставки, подушку безопасности, электронику, подключение и доставку согласуем с менеджером до заказа.</p></details><details class="disclosure"><summary>Как заказать?</summary><p>Откройте понравившийся руль и нажмите «Заказать в Telegram». В черновике сообщения будут номер модели и выбранные функции. Отправьте его менеджеру и приложите фото Вашего руля.</p></details></section>`;}
function helpLink(){return 'https://t.me/samoha8989?text='+encodeURIComponent(buildRequest([],selection,(location.origin+location.pathname).replace(/\/$/,'')));}
function buyLink(products){
 let message=buildRequest(products,selection,location.href,currentView==='wheel'&&currentProduct?{[keyOf(currentProduct)]:detailBranch}:{});
 if(products.length===1&&products[0].optBase)message=message.split('\n').filter(l=>!l.startsWith('Цена в каталоге:')&&!/^(Подогрев|Вибрация|Круиз-контроль):/.test(l)&&l!==CHANNEL_LINE).join('\n').trim()+'\n'+optLines(products[0])+'\n\n'+CHANNEL_LINE;
 return 'https://t.me/samoha8989?text='+encodeURIComponent(message);
}
function priceBreakdown(p,branch){
 if(p.optBase||p.priceOnRequest)return '';
 const options=p.prices[branch]?[ [branch,p.prices[branch]] ]:p.prices.default?[['default',p.prices.default]]:Object.entries(p.prices);
 const branchNames={E60:'E60 · только рестайлинг',Eother:'Другие кузова E',Fsmall:'Группа F · уточним по автомобилю',Flarge:'Группа F · уточним по автомобилю'};
 return '<div class="price-breakdown"><h2>Стоимость комплектаций</h2>'+options.map(([key,o])=>'<div class="price-package">'+(options.length>1?'<b>'+esc(branchNames[key]||key)+'</b>':'')+['unheated','heated','single'].filter(k=>Number.isFinite(o[k])).map(k=>'<div><span>'+({unheated:'Без подогрева',heated:'С подогревом',single:'По каталогу'})[k]+'</span><strong>'+money(o[k])+'</strong></div>').join('')+'</div>').join('')+'<p>Подушку, кнопки и остальные детали комплекта подтвердим перед заказом.</p></div>';
}

function photoStatus(p) {
  if (p.illustration) return 'Визуализация';
  return p.photos.length > 1 ? 'Листайте фото пальцем' : 'Реальная фотография';
}

function detailPage(p,branch){const info=selectedPrice(p,branch),options=p.prices[branch]||p.prices.default;return `<div class="page-shell">${back(detailBack,'К выбранным рулям')}<div class="detail-layout"><section class="detail-gallery" aria-label="Фотографии руля ${esc(NUM(p))}">${p.videoFirst?`<div class="detail-video first"><video src="${esc(p.video)}" autoplay muted loop playsinline controls preload="metadata"></video><span>Видео руля</span></div>`:''}<div class="photo-swipe"><div class="photo-track" id="photo-track">${p.photos.map((_,i)=>`<button class="main-photo" data-open-photo="${i}" aria-label="Увеличить фото ${i+1}">${i===0?photo(p,0,true):photo(p,i,true).replace('fetchpriority="high"','loading="lazy"')}</button>`).join('')}</div><span class="zoom-caption">${icon('zoom')}Рассмотреть ближе</span></div>${p.photos.length>1?`<div class="detail-thumbs" aria-label="Выбрать фотографию">${p.photos.map((src,i)=>`<button data-thumb="${i}" class="${i===photoIndex?'active':''}" aria-label="Фото ${i+1}" aria-pressed="${i===photoIndex}"><img src="${esc(src)}?v=153" loading="lazy" alt="Ракурс ${i+1}"></button>`).join('')}</div>`:''}${p.video&&!p.videoFirst?`<div class="detail-video"><video src="${esc(p.video)}" autoplay muted loop playsinline controls preload="metadata"></video><span>Видео руля</span></div>`:''}<div class="gallery-navigation"><span id="photo-position">${photoIndex+1} / ${p.photos.length} · ${photoStatus(p)}</span></div></section><section class="detail-info"><div class="detail-title"><h1>Руль № ${esc(NUM(p))}<small>${modeName(p)}</small></h1>${favButton(p)}</div><a class="btn blue primary-buy" data-buy="${esc(keyOf(p))}" href="${esc(buyLink([p]))}" data-telegram>Заказать в Telegram ${icon('arrow')}</a><p class="purchase-note">Откроется черновик сообщения менеджеру.<br>Добавьте фото Вашего нынешнего руля.</p><div class="detail-price" ${p.optBase?'data-opt-total':''}>${priceText(p,branch)}</div><p class="detail-price-label">${p.optBase?'Цена с выбранными опциями':'Цена в каталоге'}</p>${p.optBase?optBox(p):priceBreakdown(p,branch)}<div class="eyebrow">${esc(brandOf(p))}${ONE(p.series)?' · под заказ':' / Кузов '+SER(p)}</div><p class="detail-subtitle">${esc(p.material||'Выберите нужную комплектацию')}${p.hasScreen?' · С экраном':''}</p><span class="pill ${p.availability==='stock'?'stock':''}">${modeName(p)}</span><div class="detail-preferences"><b>${selection.brand&&selection.brand===brandKey(p)?esc(carLabel()):'Проверим под Ваш автомобиль'}</b><p>${esc(requestedFeatures(selection).join(' · ')||'Нужные функции можно выбрать в подборе.')}</p><p>Совместимость, вибрацию и круиз подтвердим по фото.</p><a href="#/configure/functions">Изменить функции ↗</a></div><div class="detail-secondary">${compareButton(p)}<button class="text-button" data-share>Поделиться ${icon('share')}</button></div><details class="disclosure" open><summary>Совместимость</summary><p>${esc(brandOf(p))}${ONE(p.series)?'':' · '+SER(p)+' серия'}. Конкретную модель, год, разъёмы и функции проверим по фото штатного руля. Окончательно подбираем по кузову и фото штатного руля.</p></details><details class="disclosure"><summary>Комплектация</summary><p>Состав зависит от выбранной комплектации. Подушку, кнопки, эмблему и дополнительные функции согласуем в заявке. Цена деталей, не указанных отдельно в каталоге, уточняется у менеджера.</p></details><details class="disclosure"><summary>Доставка и заказ</summary><p>Отправляем в любой город России Авито Доставкой (или любой транспортной компанией). В другие страны отправляем СДЭКом. ${p.availability==='stock'?'Руль в наличии — менеджер подтвердит остаток и дату отправки.':'Под заказ — ориентир 2–3 недели, точную дату подтвердит менеджер.'}</p></details></section></div><section class="detail-lower"><div class="section-heading"><div><h2>Ещё один взгляд на выбор.</h2><p>Другие рули из этой категории.</p></div><a href="#/catalog">Весь каталог ↗</a></div><div class="product-grid">${catalog.filter(x=>x.series===p.series&&keyOf(x)!==keyOf(p)).slice(0,4).map(card).join('')}</div></section>${supportBanner()}</div>`;}
function favoritesPage(){const items=favorites.map(productKey).filter(Boolean);return `<div class="page-shell"><div class="catalog-head"><div><h1>Избранное<span>${items.length}</span></h1><p>То, что зацепило. Сохранено на этом устройстве.</p></div><a class="btn ghost small" href="#/catalog">В каталог</a></div>${items.length?`<div class="product-grid">${items.map(card).join('')}</div>`:`<div class="empty-state">${icon('heart')}<h2>Здесь будет Ваш короткий список.</h2><p>Нажимайте на сердечко у понравившегося руля. Сохранённые модели будут ждать здесь.</p><a class="btn" href="#/catalog">Посмотреть каталог ${icon('arrow')}</a></div>`}${supportBanner()}</div>`;}
function comparePage(){const items=compared.map(productKey).filter(Boolean);return `<div class="page-shell"><div class="catalog-head compare-heading"><div><h1>Сравните детали.</h1><p>До трёх рулей рядом. На телефоне листайте карточки в сторону.</p></div>${items.length?'<button class="btn ghost small" data-share>Поделиться '+icon('share')+'</button>':''}</div>${items.length?`<div class="compare-board">${items.map(p=>`<article class="compare-item"><a href="${productRoute(p)}">${photo(p)}</a><div class="compare-item-content"><h2>${brandOf(p)} № ${esc(NUM(p))}</h2><div class="summary-row"><span>Цена</span><b>${priceText(p)}</b></div><div class="summary-row"><span>Комплектация</span><b>${esc(selectedPrice(p).caption)}</b></div><div class="summary-row"><span>Получение</span><b>${modeName(p)}</b></div><div class="summary-row"><span>Материал</span><b>${esc(p.material||'По выбранному дизайну')}</b></div><div class="summary-row"><span>Фотографии</span><b>${p.photos.length}</b></div><div class="summary-row"><span>Вибрация / круиз</span><b>Проверим по фото</b></div><a class="btn" href="${productRoute(p)}">Рассмотреть ${icon('arrow')}</a><button class="compare-remove" data-compare="${esc(keyOf(p))}">Убрать из сравнения</button></div></article>`).join('')}${items.length<3?'<a class="compare-placeholder" href="#/catalog">'+icon('plus')+'Добавить ещё руль</a>':''}</div><div class="support-banner"><div><h2>Помочь выбрать между ними?</h2><p>Менеджер получит номера всех рулей и пожелания к функциям.</p></div><a class="btn" href="${esc(buyLink(items))}" data-telegram>Обсудить подборку ${icon('arrow')}</a></div>`:`<div class="empty-state">${icon('compare')}<h2>У каждого — свой характер.</h2><p>Добавьте до трёх моделей кнопкой «Сравнить» в каталоге, чтобы увидеть цены и комплектации рядом.</p><a class="btn" href="#/catalog">Выбрать рули ${icon('arrow')}</a></div>`}</div>`;}
function updateCounts(){document.querySelectorAll('[data-fav-count]').forEach(el=>el.textContent=favorites.length||'');document.querySelectorAll('[data-compare-count]').forEach(el=>el.textContent=compared.length||'');}
function paintDock(){
 if(currentView==='features'){dock.innerHTML=`<div class="mobile-action-dock"><div><strong>${['heating','vibration','cruise'].filter(k=>selection[k]).length} из 3 функций</strong><small>Дальше покажем рули</small></div><button class="btn big-cta" data-next-car ${featuresDone()?'':'disabled'}>В каталог ${icon('arrow')}</button></div>`;}
 else if(currentView==='car'){dock.innerHTML=`<div class="mobile-action-dock"><div><strong>${brandName(selection.brand)||'Ваш автомобиль'}</strong><small>${esc(selection.model||selection.series||'Выберите марку и поколение')}</small></div><button class="btn" data-show-results ${carDone()?'':'disabled'}>Показать варианты ${icon('arrow')}</button></div>`;}
 else if(currentView==='wheel'&&currentProduct){dock.innerHTML=`<div class="mobile-action-dock"><div><strong>${priceText(currentProduct,detailBranch)}</strong><small>Руль № ${esc(NUM(currentProduct))}</small></div><a class="btn blue" href="${esc(buyLink([currentProduct]))}" data-buy="${esc(keyOf(currentProduct))}" data-telegram>Заказать ${icon('arrow')}</a></div>`;}
 else if(compared.length&&currentView!=='compare'){dock.innerHTML=`<div class="bottom-compare"><p>В сравнении: <b>${compared.length} из 3</b></p><a class="btn" href="#/compare">Сравнить рули ${icon('arrow')}</a></div>`;}
 else dock.innerHTML='';
}
function updateFeatureUI(){
 for(const f of featureConfig){const group=main.querySelector(`[aria-labelledby="label-${f.key}"]`);if(!group)continue;group.querySelectorAll('[data-feature]').forEach((el,i)=>{el.setAttribute('aria-checked',String(selection[f.key]===el.dataset.value));el.tabIndex=selection[f.key]?selection[f.key]===el.dataset.value?0:-1:i===0?0:-1;});}
 document.querySelectorAll('[data-next-car]').forEach(el=>el.disabled=!featuresDone());
 const progress=document.getElementById('feature-progress');if(progress)progress.textContent=featuresDone()?'Функции выбраны. Покажем подходящие рули.':'Выберите по одному варианту в каждом блоке.';
 paintDock();
}
function syncPhotoUI(){main.querySelectorAll('[data-thumb]').forEach(el=>{const active=Number(el.dataset.thumb)===photoIndex;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});const pos=document.getElementById('photo-position');if(pos)pos.textContent=`${photoIndex+1} / ${currentProduct.photos.length} · ${photoStatus(currentProduct)}`;}
function changePhoto(next,smooth=true){if(!currentProduct)return;photoIndex=Math.max(0,Math.min(currentProduct.photos.length-1,next));const track=document.getElementById('photo-track');if(track)track.scrollTo({left:photoIndex*track.clientWidth,behavior:smooth?'smooth':'instant'});syncPhotoUI();}
document.addEventListener('scroll',e=>{const t=e.target;if(t?.classList?.contains('card-track')){const i=Math.round(t.scrollLeft/Math.max(1,t.clientWidth));t.closest('.product-image-wrap')?.querySelectorAll('.card-dots i').forEach((d,j)=>d.classList.toggle('on',j===i));return;}if(t?.id!=='photo-track'||!currentProduct)return;const i=Math.round(t.scrollLeft/Math.max(1,t.clientWidth));if(i!==photoIndex){photoIndex=i;syncPhotoUI();track('photo_change',currentProduct);}},true);
function configurationURL(){
 const url=new URL(location.origin+location.pathname),params=new URLSearchParams();
 const fields={heating:'h',vibration:'v',cruise:'c',brand:'b',series:'s',branch:'g',model:'m',year:'y',availability:'a',budget:'budget'};
 for(const [k,v]of Object.entries(fields))if(selection[k])params.set(v,selection[k]);
 if(currentView==='compare')params.set('p',compared.join(','));
 const route=currentView==='wheel'&&currentProduct?productRoute(currentProduct,detailBranch):currentView==='compare'?'#/compare':'#/results';
 url.hash=route.slice(1)+'?'+params.toString();return url.href;
}
async function share(){const url=configurationURL();try{if(navigator.share){await navigator.share({title:'BMW Steering Wheels — мой выбор',url});return}await navigator.clipboard.writeText(url);notify('Ссылка скопирована — можно отправлять.');}catch(error){if(error.name==='AbortError')return;try{const input=document.createElement('textarea');input.value=url;input.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(input);input.select();const copied=document.execCommand('copy');input.remove();if(!copied)throw Error();notify('Ссылка скопирована.');}catch{notify('Не удалось скопировать. Можно отправить ссылку из адресной строки.');}}}
function parseShared(query){if(!query||query===parsedConfig)return;parsedConfig=query;const params=new URLSearchParams(query),map={h:'heating',v:'vibration',c:'cruise',b:'brand',s:'series',g:'branch',m:'model',y:'year',a:'availability',budget:'budget'};const shared={...defaults};let present=false;for(const [from,to]of Object.entries(map))if(params.has(from)){shared[to]=params.get(from);present=true;}if(present){selection=cleanState(shared);save();}if(params.has('p')){compared=params.get('p').split(',').filter(k=>productKey(k)).slice(0,3);storage.write('bmw.studio.compare',compared);}}
function applyLegacy(parts){const [view,mode,branch]=parts;
 if(view==='brand'){selection.brand=mode==='Mercedes'?'Mercedes':'BMW';selection.series=mode==='Mercedes'?'Mercedes':'';selection.branch=selection.series;selection.model='';selection.availability=mode==='Mercedes'?'order':'all';save();return 'car';}
 if(view==='buy')return 'features';
 if(['series','e-groups','f-groups'].includes(view)){selection.brand='BMW';selection.series=view==='e-groups'?'E':view==='f-groups'?'F':'';selection.branch=selection.series;selection.model='';selection.availability=['stock','order'].includes(mode)?mode:'all';save();return 'car';}
 if(view==='catalog'&&parts.length>1){selection.availability=['stock','order'].includes(mode)?mode:'order';const b=(branch||mode)==='CS'?'G':(branch||mode)==='E56'?'E60':branch||mode;selection.brand=b==='Mercedes'?'Mercedes':'BMW';selection.series=b.startsWith('E')?'E':b.startsWith('F')?'F':b;selection.branch=b;selection.model='';save();return 'catalog';}
 return null;
}
let revealObs=null;
function observeReveal(){const els=main.querySelectorAll('.reveal:not(.in)');if(!('IntersectionObserver'in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){els.forEach(el=>el.classList.add('in'));return;}revealObs??=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');revealObs.unobserve(e.target);}}),{rootMargin:'0px 0px -6% 0px'});els.forEach(el=>revealObs.observe(el));}
function render({keepScroll=false}={}){document.body.classList.remove('filters-open');
 const oldY=window.scrollY;window.BMWGallery?.close();stopHero();
 if(lastRoute)scrollPositions.set(lastRoute,oldY);
 const raw=location.hash.replace(/^#\/?/,''),[path,query]=raw.split('?'),parts=path.split('/');parseShared(query);
 let view=path===''?'home':path==='configure/functions'?'features':path==='configure/car'?'car':parts[0];view=applyLegacy(parts)||view;if(!['home','pick','features','car','catalog','results','wheel','favorites','compare','build'].includes(view))view='home';if(view==='build'&&lastRoute!=='build')builderEnter();
 if(view==='wheel'){
  let [,mode,id,branch]=parts;
  if(!['stock','order'].includes(mode)){const legacy=catalog.find(p=>p.legacyId===mode);if(legacy){mode=legacy.availability;id=legacy.id;branch=parts[2];}}
  let decodedId;try{decodedId=decodeURIComponent(id||'')}catch{decodedId=''}currentProduct=catalog.find(p=>p.id===decodedId&&p.availability===mode);
  if(!currentProduct){main.innerHTML=`<div class="page-shell">${back('#/catalog','В каталог')}<div class="empty-state">${icon('search')}<h2>Не удалось найти этот руль.</h2><p>Посмотрите актуальные модели в каталоге или отправьте ссылку менеджеру.</p><a class="btn" href="#/catalog">Открыть каталог</a></div></div>`;currentView='not-found';paintDock();return;}
  detailBranch=branch==='E56'?'E60':branch==='CS'?'G':branch||currentProduct.series;photoIndex=0;
  if(['catalog','results','favorites','compare'].includes(currentView))detailBack='#/'+currentView;
 }
 currentView=view;
 main.innerHTML=view==='build'?builderPage(catalog):view==='home'?homePage():view==='pick'?pickPage():view==='features'?featuresPage():view==='car'?carPage():view==='catalog'||view==='results'?catalogPage(view==='results'):view==='wheel'?detailPage(currentProduct,detailBranch):view==='favorites'?favoritesPage():view==='compare'?comparePage():`<div class="page-shell"><div class="empty-state"><h2>Начнём с Вашего руля.</h2><a class="btn" href="#/">Перейти к подбору</a></div></div>`;
 if(['catalog','results'].includes(view))paintProducts();
 if(view==='build')syncWheel();
 const activeNav=['pick','features','car'].includes(view)?'configure':['results','wheel'].includes(view)?'catalog':view;
 document.querySelectorAll('[data-nav]').forEach(el=>{const active=el.dataset.nav===activeNav;el.classList.toggle('active',active);if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 updateCounts();paintDock();if(view==='features')updateFeatureUI();if(view==='home')scheduleHero();observeReveal();document.body.classList.toggle('is-home',view==='home');
 document.title=(view==='build'?'Конструктор руля':view==='wheel'?'Руль № '+NUM(currentProduct):view==='compare'?'Сравнение рулей':view==='favorites'?'Избранные рули':view==='car'?'Ваш автомобиль':view==='catalog'||view==='results'?'Каталог рулей':'Руль под Ваш характер')+' | BMW Steering Wheels';
 track('page_view');if(view==='wheel')track('product_view',currentProduct);
 if(inTelegram){try{if(view==='home')tg.BackButton.hide();else tg.BackButton.show();}catch{}}
 const restore=keepScroll?oldY:['catalog','results'].includes(view)?scrollPositions.get(raw)||0:0;
 window.scrollTo({top:restore,behavior:'instant'});main.focus({preventScroll:true});lastRoute=raw;
}
let stopHero = () => {};
function scheduleHero() {
  stopHero();
  const box = document.getElementById('hero-visual');
  if (!box || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const slides = [...box.querySelectorAll('.hh-slide')];
  if (slides.length < 2) return;

  const controls = new AbortController();
  const options = {signal: controls.signal};
  const ready = new Set();
  let visible = !('IntersectionObserver' in window);
  let initialPhotoSettled = false;
  let timer;
  const observer = !visible ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncTimer();
  }) : null;

  function show(index) {
    heroIndex = index;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', String(!active));
      slide.tabIndex = active ? 0 : -1;
    });
    const caption = box.querySelector('.hh-caption');
    if (caption) caption.outerHTML = heroCaption(heroProducts()[index]);
  }

  function advance() {
    for (let offset = 1; offset < slides.length; offset++) {
      const next = (heroIndex + offset) % slides.length;
      if (!ready.has(next)) continue;
      show(next);
      return;
    }
  }

  function syncTimer() {
    if (controls.signal.aborted || !visible || !initialPhotoSettled || box.contains(document.activeElement)) {
      clearInterval(timer);
      timer = undefined;
      return;
    }
    timer ??= setInterval(advance, HERO_INTERVAL_MS);
  }

  function prepare(index) {
    return heroLoad(slides[index]).decode().then(() => ready.add(index), () => {});
  }

  box.addEventListener('focusin', syncTimer, options);
  box.addEventListener('focusout', () => queueMicrotask(syncTimer), options);
  stopHero = () => {
    clearInterval(timer);
    controls.abort();
    observer?.disconnect();
  };
  observer?.observe(box);
  const start = heroIndex;
  prepare(start).then(() => {
    if (controls.signal.aborted) return;
    initialPhotoSettled = true;
    // Load the other covers while the first wheel is visible so the timer can stay fixed.
    for (let offset = 1; offset < slides.length; offset++) prepare((start + offset) % slides.length);
    syncTimer();
  });
}
function refreshSavedButtons(){document.querySelectorAll('[data-fav]').forEach(el=>{const on=favorites.includes(el.dataset.fav);if(el.classList.contains('active')!==on){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));const p=productKey(el.dataset.fav);el.setAttribute('aria-label',(on?'Убрать из избранного: ':'В избранное: ')+(p?NUM(p):''));});document.querySelectorAll('.compare-toggle').forEach(el=>{const on=compared.includes(el.dataset.compare);el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on));el.innerHTML=icon(on?'check':'compare')+(on?'Добавлен':'Сравнить');});updateCounts();paintDock();}
function chooseFeature(key,value){if(!featureLabels[key]||!Object.hasOwn(featureLabels[key],value))return;selection[key]=value;save();updateFeatureUI();try{tg?.HapticFeedback?.selectionChanged()}catch{}}
function showResults(){
 if(!carDone())return;
 if(selection.year&&(!/^\d{4}$/.test(selection.year)||Number(selection.year)<1980||Number(selection.year)>new Date().getFullYear()+1)){notify('Укажите год четырьмя цифрами или оставьте поле пустым.');document.getElementById('car-year')?.focus();return;}
 selection.q='';selection.budget='';visible=12;save();location.hash='#/results';
}
let brandGlow=null,brandGlowTimer=0,brandTouch=null,brandTouchFrame=0;
function lightBrand(el,x,y){
 if(!el||currentView!=='home')return;
 clearTimeout(brandGlowTimer);
 if(brandGlow!==el){brandGlow?.classList.remove('is-lit');brandGlow=el;el.classList.add('is-lit');}
 const r=el.getBoundingClientRect();
 el.style.setProperty('--brand-x',Math.max(0,Math.min(100,(x-r.left)/r.width*100))+'%');
 el.style.setProperty('--brand-y',Math.max(0,Math.min(100,(y-r.top)/r.height*100))+'%');
}
function fadeBrand(delay=380){clearTimeout(brandGlowTimer);brandGlowTimer=setTimeout(()=>{brandGlow?.classList.remove('is-lit');brandGlow=null;},delay);}
function lightBrandAt(x,y){if(currentView!=='home')return;const el=document.elementFromPoint(x,y)?.closest('.nt-brand');if(el)lightBrand(el,x,y);else fadeBrand(120);}
document.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch'&&event.isPrimary&&event.button===0)lightBrandAt(event.clientX,event.clientY);},{passive:true});
document.addEventListener('pointermove',event=>{if(event.pointerType!=='touch'&&event.isPrimary)lightBrandAt(event.clientX,event.clientY);},{passive:true});
document.addEventListener('pointerup',event=>{if(event.pointerType!=='touch')fadeBrand();},{passive:true});
document.addEventListener('touchstart',event=>{const t=event.touches[0];if(t){brandTouch={x:t.clientX,y:t.clientY};lightBrandAt(t.clientX,t.clientY);}},{passive:true});
document.addEventListener('touchmove',event=>{const t=event.touches[0];if(t){brandTouch={x:t.clientX,y:t.clientY};lightBrandAt(t.clientX,t.clientY);}},{passive:true});
for(const event of ['touchend','touchcancel'])document.addEventListener(event,()=>{brandTouch=null;fadeBrand();},{passive:true});
window.addEventListener('scroll',()=>{if(!brandTouch||brandTouchFrame)return;brandTouchFrame=requestAnimationFrame(()=>{brandTouchFrame=0;if(brandTouch)lightBrandAt(brandTouch.x,brandTouch.y);});},{passive:true});
document.addEventListener('click',event=>{
 if(builderClick(event,catalog))return;
 const el=event.target.closest('button,a');if(!el)return;
 if(el.dataset.nav==='home'&&currentView==='home'){event.preventDefault();window.scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true});return;}
 if(el.dataset.opt){const p=productKey(el.dataset.optKey);if(p){const on=optSet(p);on.has(el.dataset.opt)?on.delete(el.dataset.opt):on.add(el.dataset.opt);el.setAttribute('aria-checked',on.has(el.dataset.opt));document.querySelectorAll('[data-opt-total]').forEach(x=>{x.textContent=money(optTotal(p));x.classList.remove('bump');void x.offsetWidth;x.classList.add('bump')});document.querySelectorAll('.mobile-action-dock strong').forEach(x=>x.textContent=money(optTotal(p)));document.querySelectorAll('[data-buy]').forEach(a=>a.href=buyLink([p]));}return;}
 if(el.dataset.pickTab){pickSeries=el.dataset.pickTab;render({keepScroll:true});return;}
 if(el.dataset.pickBrand){if(el.dataset.pickBrand!==pickBrand)pickSeries='';pickBrand=el.dataset.pickBrand;const go=()=>document.querySelector('.pick-body')?.scrollIntoView({behavior:'smooth',block:'start'});if(currentView!=='pick'){location.hash='#/pick';setTimeout(go,350);return;}render({keepScroll:true});go();return;}
 if(el.hasAttribute('data-pick-go')){const av=['stock','order'].includes(el.dataset.pickGo)?el.dataset.pickGo:'all',one=ONE(pickBrand),ser=one?pickBrand:pickSeries==='U'?'G':pickSeries;selection={...selection,brand:one?pickBrand:'BMW',series:ser,branch:ser,model:!one&&pickSeries==='U'?UL:'',year:'',availability:av,q:'',budget:''};save();visible=12;track('series_select');location.hash='#/configure/functions';return;}
 if(el.dataset.feature){chooseFeature(el.dataset.feature,el.dataset.value);return;}
 if(el.hasAttribute('data-next-car')){if(featuresDone()){selection.q='';selection.budget='';visible=12;save();location.hash=carDone()?'#/results':'#/pick';}return;}
 if(el.hasAttribute('data-show-results')){showResults();return;}
 if(el.hasAttribute('data-brand')){const brand=el.dataset.brand;selection={...selection,brand,series:ONE(brand)?brand:'',branch:ONE(brand)?brand:'',model:'',year:'',availability:ONE(brand)?'order':'all'};save();render({keepScroll:true});track('series_select');return;}
 if(el.dataset.series){const u=el.dataset.series==='U';selection.series=u?'G':el.dataset.series;selection.branch=selection.series;selection.model=u?UL:'';if(selection.series==='E')selection.availability='order';save();render({keepScroll:true});track('series_select');return;}
 if(el.hasAttribute('data-availability')){selection.availability=el.dataset.availability;save();visible=12;if(['catalog','results'].includes(currentView)){paintProducts();main.querySelectorAll('[data-availability]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.availability===selection.availability)));}else render({keepScroll:true});track('mode_select');return;}
 if(el.hasAttribute('data-category')){const u=el.dataset.category==='U';selection.series=u?'G':el.dataset.category;selection.brand=ONE(selection.series)?selection.series:selection.series?'BMW':'';selection.branch=selection.series;selection.model=u?UL:'';selection.availability=selection.series==='E'||ONE(selection.series)?'order':'all';selection.q='';visible=12;save();render({keepScroll:true});return;}
 if(el.dataset.fav){const key=el.dataset.fav;if(!productKey(key))return;const on=favorites.includes(key);favorites=on?favorites.filter(k=>k!==key):[...favorites,key];storage.write('bmw.studio.favorites',favorites);if(currentView==='favorites')render({keepScroll:true});else refreshSavedButtons();notify(on?'Руль убран из избранного.':'Сохранено в избранном на этом устройстве.');return;}
 if(el.dataset.compare){const key=el.dataset.compare;if(!productKey(key))return;if(compared.includes(key))compared=compared.filter(k=>k!==key);else{if(compared.length>=3){notify('В сравнении уже три руля. Уберите один, чтобы добавить другой.');return;}compared.push(key);}storage.write('bmw.studio.compare',compared);if(currentView==='compare')render({keepScroll:true});else refreshSavedButtons();return;}
 if(el.hasAttribute('data-more')){const y=window.scrollY;visible+=12;paintProducts();window.scrollTo({top:y,behavior:'instant'});return;}
 if(el.hasAttribute('data-reset-filters')){selection={...selection,q:'',budget:'',availability:selection.series==='E'||ONE(selection.brand)?'order':'all'};save();render({keepScroll:true});return;}
 if(el.hasAttribute('data-package')){const previousPhoto=photoIndex;selection.heating=el.dataset.package;if(currentProduct?.series==='Mercedes'){selection.vibration=el.dataset.package==='yes'?'yes':'no';}save();render({keepScroll:true});if(previousPhoto)changePhoto(previousPhoto,false);return;}
 if(el.hasAttribute('data-open-photo')){const p=currentProduct;window.BMWGallery?.open(p,Number(el.dataset.openPhoto),index=>{if(currentProduct===p&&currentView==='wheel')changePhoto(index,false)});return;}
 if(el.hasAttribute('data-thumb')){changePhoto(Number(el.dataset.thumb));return;}
 if(el.hasAttribute('data-photo-step')){changePhoto(photoIndex+Number(el.dataset.photoStep));return;}
 if(el.hasAttribute('data-share')){share();return;}
 if(el.dataset.homeMode){event.preventDefault();const mode=el.dataset.homeMode;selection={...selection,brand:'',series:'',branch:'',model:'',year:'',availability:mode,q:'',budget:''};save();visible=12;location.hash='#/catalog';return;}
 if(el.dataset.clear){const k=el.dataset.clear;if(k==='all'){selection={...selection,brand:'',series:'',branch:'',model:'',year:'',heating:'unknown',vibration:'unknown',cruise:'unknown',availability:'all',q:'',budget:''};}else if(k==='car'){selection={...selection,brand:'',series:'',branch:'',model:'',year:'',availability:selection.availability==='order'?'order':selection.availability};}else if(['heating','vibration','cruise'].includes(k))selection[k]='unknown';else if(k==='availability')selection.availability='all';else selection[k]='';save();visible=12;render({keepScroll:true});return;}
 if(el.hasAttribute('data-open-filters')){document.body.classList.add('filters-open');return;}
 if(el.hasAttribute('data-close-filters')){document.body.classList.remove('filters-open');return;}
 if(el.dataset.buy){track('buy_click',productKey(el.dataset.buy));}
 if(el.hasAttribute('data-telegram')&&inTelegram){event.preventDefault();tg.openTelegramLink(el.href);}
 if(el.id==='analytics-optout'){window.BMWAnalytics?.optOut();el.textContent='Статистика отключена';el.disabled=true;}
});
document.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='catalog-search'){selection.q=el.value.slice(0,100);save();visible=12;paintProducts();}
 if(el.id==='car-year'){el.value=el.value.replace(/\D/g,'').slice(0,4);selection.year=el.value;save();document.getElementById('summary-car')?.replaceChildren(document.createTextNode(carLabel()));paintDock();}
 if(el.id==='car-model'&&el.tagName==='INPUT'){selection.model=el.value.slice(0,60);save();document.getElementById('summary-car')?.replaceChildren(document.createTextNode(carLabel()));paintDock();}
});
document.addEventListener('change',event=>{
 const el=event.target;
 if(el.id==='catalog-sort'||el.id==='budget-filter'){selection[el.id==='catalog-sort'?'sort':'budget']=el.value;save();visible=12;paintProducts();}
 if(el.id==='car-model'&&el.tagName==='SELECT'){selection.model=el.value;selection.branch=(MODELS[selection.series]||[]).find(([v])=>v===el.value)?.[2]||selection.series;save();document.getElementById('summary-car')?.replaceChildren(document.createTextNode(carLabel()));paintDock();}
});
document.addEventListener('keydown',event=>{const el=event.target;if(el.matches('[data-feature]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)){event.preventDefault();const buttons=[...el.parentElement.querySelectorAll('[data-feature]')],index=buttons.indexOf(el),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+buttons.length)%buttons.length;chooseFeature(buttons[next].dataset.feature,buttons[next].dataset.value);buttons[next].focus();}});
window.addEventListener('hashchange',()=>{visible=12;if(!catalog.length)return;if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(()=>render());else render();});
document.addEventListener('visibilitychange',scheduleHero);
function telegramSetup(){if(!inTelegram)return;try{tg.ready();tg.expand();tg.setHeaderColor('#111316');tg.setBackgroundColor('#111316');const inset=tg.contentSafeAreaInset||{};document.documentElement.style.setProperty('--safe-top',(inset.top||0)+'px');document.documentElement.style.setProperty('--safe-bottom',(inset.bottom||0)+'px');tg.BackButton.onClick(()=>{if(window.BMWGallery?.isOpen){window.BMWGallery.close();return}location.hash=currentView==='car'?'#/':currentView==='wheel'?detailBack:currentView==='results'?'#/configure/car':'#/';});tg.onEvent('contentSafeAreaChanged',()=>{const safe=tg.contentSafeAreaInset||{};document.documentElement.style.setProperty('--safe-top',(safe.top||0)+'px');document.documentElement.style.setProperty('--safe-bottom',(safe.bottom||0)+'px');});}catch{}}
async function start(){try{const response=await fetch('catalog.json?v=179',{cache:'no-cache'});if(!response.ok)throw Error();catalog=await response.json();if(!Array.isArray(catalog)||!catalog.length)throw Error();favorites=[...new Set(favorites)].filter(k=>typeof k==='string'&&productKey(k));compared=[...new Set(compared)].filter(k=>typeof k==='string'&&productKey(k)).slice(0,3);document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));telegramSetup();render();}catch(error){console.error('Catalog could not be loaded',error);main.innerHTML=`<div class="page-shell"><div class="empty-state">${icon('info')}<h2>Каталог пока не загрузился.</h2><p>Проверьте подключение и попробуйте ещё раз. Также можно сразу написать менеджеру.</p><div class="empty-actions"><button class="btn" id="retry-catalog">Загрузить снова</button><a class="btn ghost" href="https://t.me/samoha8989" data-telegram>Написать менеджеру</a></div></div></div>`;document.getElementById('retry-catalog').onclick=start;}}
start();
