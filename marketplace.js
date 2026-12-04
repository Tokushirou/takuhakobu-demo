/* Скрипты страницы «Объявления» (market/). Тема, меню и localStorage — в common.js, справочник моделей — в data/motorcycles.js.
   Справочник моделей отдельной витриной больше не показывается: у каждой модели своя страница moto/<марка>/<модель>/. */
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const store=window.TK.storage;
const U=window.TK.url;
const brands=[...new Set((window.TK_MOTO?.models||[]).map(item=>item.brand))].sort((a,b)=>a.localeCompare(b,'ru'));
const modelHref=l=>{const m=(window.TK_MOTO?.models||[]).find(x=>x.id===l.model_id);return m?U(window.TKShell.modelPath(m.brand,m.model)):''};
const ITEM=document.body.dataset.page==='market/item',SALON=document.body.dataset.page==='market/salon';
// На странице объявления (market/item/?id=…) содержимое выводится прямо в страницу, а не во всплывающее окно
const bikeDialog=$('#bike-dialog')||{open:true,showModal(){},close(){},addEventListener(){}};
// постоянный адрес объявления на сервере (/market/auto/subaru/levorg/100245/), в превью — market/item/?id=…
const itemHref=id=>{const l=D&&D.listings.get(id);return l&&window.TK.listingUrl?window.TK.listingUrl(l):U('market/item/')+'?id='+encodeURIComponent(id)};
// Страница марки или модели (/market/auto/subaru/levorg/): сервер передаёт фильтр в <meta name="tk-market">
const MARKET_META=(()=>{try{return JSON.parse(document.querySelector('meta[name="tk-market"]')?.content||'null')}catch{return null}})();
const LISTING_META=document.querySelector('meta[name="tk-listing-id"]')?.content||'';
/* ---- Объявления (прототип: данные из demo-store.js) ---- */
const D=window.TKDemo;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rub=n=>(Number(n)||0).toLocaleString('ru-RU')+' ₽';
const DOCS={pts_paper:'Бумажный ПТС',epts:'ЭПТС',none:'Без документов',foreign:'Японские документы'};
const listingFilters=$('#listing-filters'),listingGrid=$('#listing-grid'),listingEmpty=$('#listing-empty');
const V=window.TK_VEHICLES||{carBrands:[],carModels:{},fields:{},modelsOf:()=>[]};
const KINDS={moto:'Мотоцикл',car:'Автомобиль',part:'Запчасть'};
let KIND=(()=>{const q=new URLSearchParams(location.search);return KINDS[q.get('kind')]?q.get('kind'):MARKET_META&&KINDS[MARKET_META.kind]?MARKET_META.kind:'moto'})();
let SORT='new',COND='';
const condOf=l=>(kindOf(l)==='part'?l.part_condition==='new':l.condition==='new')?'new':'used';
const COND_TAG={new:'Новый',used:'С пробегом'},PART_TAG={new:'Новая',used:'Б/у',contract:'Контрактная'};
const fmtPhone=p=>{const d=String(p||'').replace(/\D/g,'');return d.length===11&&/^[78]/.test(d)?`8 ${d.slice(1,4)} ${d.slice(4,7)}-${d.slice(7,9)}-${d.slice(9)}`:String(p||'')};
// «Без пробега по РФ» — техника с пробегом в Японии, но в России ещё не ездила (так пишут и в карточке, и в характеристиках)
const condLabel=l=>kindOf(l)==='part'?(PART_TAG[l.part_condition]||'Б/у'):condOf(l)==='used'&&l.no_rf_mileage?'Без пробега по РФ':COND_TAG[condOf(l)];
/* Регион / город (как на Drom). Город по умолчанию — по часовому поясу браузера, точнее — кнопкой «Определить» */
const normCity=v=>String(v||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim();
const GEO_CITIES=(window.TK_GEO&&window.TK_GEO.cities)||[];
const cityInfo=new Map(GEO_CITIES.map(c=>[normCity(c[0]),{name:c[0],region:c[1],lat:c[2],lon:c[3]}]));
const distKm=(a,b)=>{const r=x=>x*Math.PI/180,dLat=r(b.lat-a.lat),dLon=r(b.lon-a.lon),h=Math.sin(dLat/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLon/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const GEO={mode:'all',city:(()=>{let c=store.get('tk-geo-city');if(c&&cityInfo.has(normCity(c)))return cityInfo.get(normCity(c)).name;try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;c=(window.TK_GEO&&window.TK_GEO.tz||{})[tz]}catch{c=''}return c&&cityInfo.has(normCity(c))?c:''})()};
{const m=store.get('tk-geo-mode');if(GEO.city&&(m==='city'||m==='region'))GEO.mode=m;}
function geoMatch(l){
  if(GEO.mode==='all')return true;const me=cityInfo.get(normCity(GEO.city));if(!me)return true;
  const c=cityInfo.get(normCity(l.city));if(!c)return false;
  return GEO.mode==='region'?c.region===me.region:c===me;
}
const SORTS={new:'Сначала новые',cheap:'Сначала дешёвые',expensive:'Сначала дорогие',near:'Ближе ко мне',year:'Новее по году',mileage:'Меньше пробег'};
const kindOf=l=>l.kind||'moto';
// класс мотоцикла берём из объявления, а если не указан — по модели из справочника
const catOf=l=>l.category||((window.TK_MOTO?.models||[]).find(m=>l.model_id?m.id===l.model_id:(m.brand===l.brand&&normName(m.model)===normName(l.model)))||{}).category||'';
// марка и модель для фильтра: у запчасти — техника, к которой она подходит
const bmOf=l=>kindOf(l)==='part'?{brand:l.fits_brand||'',model:l.fits_model||''}:{brand:l.brand||'',model:l.model||''};
// показать только фильтры выбранного типа; скрытые отключаем, чтобы они не влияли на поиск
function applyFilterKind(){
  $$('[data-kind]',listingFilters).forEach(n=>{const on=n.dataset.kind.split(' ').includes(KIND);n.hidden=!on;$$('input,select',n).forEach(c=>{c.disabled=!on})});
  $$('[data-kind-tab]').forEach(b=>{const on=b.dataset.kindTab===KIND;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});
  const t=$('.market-title h2');if(t&&!ITEM)t.innerHTML=({moto:'Мотоциклы в продаже',car:'Автомобили в продаже',part:'Запчасти в продаже'})[KIND];
}
function setKind(k){KIND=KINDS[k]?k:'moto';const u=new URL(location.href);
  // на странице /market/<тип>/… смена типа ведёт на /market/<новый тип>/ (у запчастей своей страницы пока нет)
  if(MARKET_META&&window.TK.KIND_SLUG){const s=window.TK.KIND_SLUG[KIND];u.pathname='/market/'+(s?s+'/':'');if(s)u.searchParams.delete('kind');else u.searchParams.set('kind',KIND)}else u.searchParams.set('kind',KIND);history.replaceState(null,'',u.pathname+u.search+u.hash);clearFilters(true);applyFilterKind();syncFilters('kind');placeholderForKind();window.__paintCond&&window.__paintCond();renderListings()}

/* ---- Фильтры: связанные поля пересчитываются друг от друга ----
   Модель сама подставляет марку, класс и объём; выбор класса, объёма или марки сужает остальные списки.
   Характеристики объявлений (кузов, топливо, документы…) показывают только то, что есть среди подходящих объявлений. */
const COND_LABEL=Object.fromEntries((V.fields&&V.fields.partCondition)||[]);
const ORIGIN_LABEL=Object.fromEntries((V.fields&&V.fields.partOrigin)||[]);
const MILEAGE=[['5000','до 5 000 км'],['10000','до 10 000 км'],['20000','до 20 000 км'],['30000','до 30 000 км'],['50000','до 50 000 км']];
const VOLUME=[['0-250','до 250 см³'],['250-500','250–500 см³'],['500-750','500–750 см³'],['750-1000','750–1000 см³'],['1000-9999','свыше 1000 см³']];
const CAR_VOLUME=[['0-1000','до 1,0 л'],['1000-1500','1,0–1,5 л'],['1500-2000','1,5–2,0 л'],['2000-2500','2,0–2,5 л'],['2500-3500','2,5–3,5 л'],['3500-99999','свыше 3,5 л']];
const normName=v=>String(v||'').toLowerCase().replace(/[\s\-]+/g,'');
const inBucket=(b,cc)=>{if(!b)return true;const[a,z]=b.split('-').map(Number);const c=Number(cc)||0;return a===0?(c>0&&c<=z):(c>a&&c<=z)};
const bucketOf=(list,cc)=>{if(!(Number(cc)>0))return '';const r=list.find(x=>inBucket(x[0],cc));return r?r[0]:''};
const OWNERS_LABEL={1:'Один',2:'Два',3:'Три',4:'Четыре и более'};
const FITS_LABEL={moto:'Мотоцикла',car:'Автомобиля'};
const ORDER_RU=(a,b)=>String(a).localeCompare(String(b),'ru');
const FILTER_NAMES=['q','brand','model','category','volume','volume_car','price_from','price_to','year_from','year_to','fits_vehicle','fits_year','part_category','mileage','body','fuel','transmission','drive','steering','documents','customs','owners','color','part_condition','part_origin','qty_from','seller','place','negotiable','video','chassis','frame','engine_no','part_fb','part_lr','photo','ship','repair','docs_ok','track'];
const ctl=n=>listingFilters&&listingFilters.elements[n];
const val=n=>{const el=ctl(n);if(!el||el.disabled)return '';return el.type==='checkbox'?(el.checked?'1':''):String(el.value||'').trim()};
const formVals=()=>{const o={};FILTER_NAMES.forEach(n=>{const x=val(n);if(x)o[n]=x});return o};
function setVal(n,v){const el=ctl(n);if(!el)return;if(el.type==='checkbox'){el.checked=!!v;return}if(el.tagName==='SELECT'&&v&&![...el.options].some(o=>o.value===v))el.add(new Option(v,v));if(n==='model'&&v)el.disabled=false;el.value=v||''}
function clearFilters(keepQ){FILTER_NAMES.forEach(n=>{if(keepQ&&n==='q')return;setVal(n,'')})}
// список вариантов выпадающего поля; выбранное значение остаётся в списке всегда
function setOpts(n,items,all,cur){const el=ctl(n);if(!el)return;const sig=JSON.stringify([items,all,cur]);if(el.dataset.sig===sig)return;el.dataset.sig=sig;
  el.innerHTML='';el.add(new Option(all,''));items.forEach(it=>{const a=Array.isArray(it);el.add(new Option(a?it[1]:it,a?it[0]:it))});
  if(cur&&![...el.options].some(o=>o.value===cur))el.add(new Option(cur,cur));el.value=cur||'';
  const lb=el.closest('label');if(lb&&n!=='model'&&n!=='brand')lb.classList.toggle('no-opts',el.options.length<2)}

/* справочник мотоциклов: каталог + модели из объявлений, которых в каталоге нет */
function motoRows(){
  const rows=(window.TK_MOTO?.models||[]).map(m=>({brand:m.brand,model:m.model,category:m.category||'',cc:Number(m.engine)||0}));
  const seen=new Set(rows.map(r=>r.brand+'|'+normName(r.model)));
  D.listings.publicList().filter(l=>kindOf(l)==='moto').forEach(l=>{const k=(l.brand||'')+'|'+normName(l.model);if(!l.brand||!l.model||seen.has(k))return;seen.add(k);rows.push({brand:l.brand,model:l.model,category:catOf(l),cc:Number(l.engine_cc)||0})});
  return rows;
}
function syncMoto(changed){
  const rows=motoRows();const cur={brand:val('brand'),model:val('model'),category:val('category'),volume:val('volume')};
  const rowOf=(b,m)=>rows.find(r=>(!b||r.brand===b)&&normName(r.model)===normName(m));
  if(changed==='model'&&cur.model){const r=rowOf(cur.brand,cur.model);if(r){cur.brand=r.brand;if(r.category)cur.category=r.category;const bk=bucketOf(VOLUME,r.cc);if(bk)cur.volume=bk}}
  // skip — поле, для которого строим список; сама модель списки марки, класса и объёма не сужает (иначе класс нельзя сменить)
  const ok=(r,skip)=>(skip==='brand'||!cur.brand||r.brand===cur.brand)&&(skip==='category'||!cur.category||r.category===cur.category)&&(skip==='volume'||!cur.volume||inBucket(cur.volume,r.cc))&&(skip==='model'||skip==='brand'||skip==='category'||skip==='volume'||!cur.model||normName(r.model)===normName(cur.model));
  // то, что не подходит под только что выбранное, сбрасываем: сначала модель, потом остальное
  for(const f of ['model','brand','category','volume']){if(f===changed)continue;if(rows.some(r=>ok(r)))break;cur[f]=''}
    const brands=[...new Set(rows.filter(r=>ok(r,'brand')).map(r=>r.brand))].sort(ORDER_RU);
  const models=rows.filter(r=>ok(r,'model')).sort((a,b)=>ORDER_RU(a.brand+a.model,b.brand+b.model));
  const cats=new Set(rows.filter(r=>ok(r,'category')).map(r=>r.category).filter(Boolean));
  const vols=new Set(rows.filter(r=>ok(r,'volume')).map(r=>bucketOf(VOLUME,r.cc)).filter(Boolean));
  setOpts('brand',brands,'Все марки',cur.brand);
  setOpts('model',models.map(r=>[r.model,cur.brand?r.model:r.brand+' '+r.model]),cur.brand||cur.category||cur.volume?'Все модели':'Выберите марку или класс',cur.model);
  setOpts('category',CLASSES.filter(c=>cats.has(c)),'Все классы',cur.category);
  setOpts('volume',VOLUME.filter(x=>vols.has(x[0])),'Любой',cur.volume);
  const m=ctl('model');if(m)m.disabled=!(cur.brand||cur.category||cur.volume||cur.model);
}
const CLASSES=['Турэндуро','Скутер','Мини','Нейкед','Классика','Туринг','Спорт','Эндуро','Круизер','Мотард'];
function syncCar(changed){
  const cur={brand:val('brand'),model:val('model')};
  const models=cur.brand?[...new Set([...V.modelsOf(cur.brand),...D.listings.publicList().filter(l=>kindOf(l)==='car'&&l.brand===cur.brand).map(l=>l.model).filter(Boolean)])].sort(ORDER_RU):[];
  if(changed==='brand'&&cur.model&&!models.some(x=>normName(x)===normName(cur.model)))cur.model='';
  const brands=[...new Set([...V.carBrands,...D.listings.publicList().filter(l=>kindOf(l)==='car').map(l=>l.brand).filter(Boolean)])].sort(ORDER_RU);
  setOpts('brand',brands,'Все марки',cur.brand);
  setOpts('model',models,cur.brand?'Все модели':'Сначала выберите марку',cur.model);
  const m=ctl('model');if(m)m.disabled=!cur.brand;
}
function syncPart(changed){
  const v=formVals();const base=()=>D.listings.publicList().filter(l=>kindOf(l)==='part');
  let brand=v.brand||'',model=v.model||'';
  if(changed==='model'&&model&&!brand){const l=base().find(x=>x.fits_model===model);if(l)brand=l.fits_brand||''}
  const brands=[...new Set(base().filter(l=>matches(l,{...v,brand,model},'brand')).map(l=>l.fits_brand).filter(Boolean))].sort(ORDER_RU);
  const models=[...new Set(base().filter(l=>matches(l,{...v,brand,model},'model')).map(l=>l.fits_model).filter(Boolean))].sort(ORDER_RU);
  if(changed==='brand'&&model&&!models.includes(model))model='';
  setOpts('brand',brands,'Все марки',brand);
  setOpts('model',models,'Все модели',model);
  const m=ctl('model');if(m)m.disabled=false;
}
/* характеристики объявлений: показываем только варианты, которые есть среди объявлений, подходящих под остальные фильтры */
const LF=[
  ['color',l=>l.color,null,null,['moto','car']],
  ['body',l=>l.body,null,()=>V.fields.body,['car']],['fuel',l=>l.fuel,null,()=>V.fields.fuel,['car']],['transmission',l=>l.transmission,null,()=>V.fields.transmission,['car']],
  ['drive',l=>l.drive,null,()=>V.fields.drive,['car']],['steering',l=>l.steering,null,()=>V.fields.steering,['car']],
  ['documents',l=>l.documents,DOCS,()=>Object.keys(DOCS),['moto','car']],
  ['owners',l=>l.owners!=null&&l.owners!==''?String(Math.min(4,Number(l.owners)||1)):'',OWNERS_LABEL,()=>['1','2','3','4'],['moto','car']],
  ['part_category',l=>l.part_category,null,()=>V.fields.partCategory,['part']],
  ['part_condition',l=>l.part_condition,COND_LABEL,()=>Object.keys(COND_LABEL),['part']],
  ['part_origin',l=>l.part_origin,ORIGIN_LABEL,()=>Object.keys(ORIGIN_LABEL),['part']],
  ['fits_vehicle',l=>l.fits_vehicle,FITS_LABEL,()=>['moto','car'],['part']],
  ['part_fb',l=>l.part_fb,{front:'Передняя',rear:'Задняя'},()=>['front','rear'],['part']],
  ['part_lr',l=>l.part_lr,{left:'Левая',right:'Правая'},()=>['left','right'],['part']]
];
const LFB=[['mileage',MILEAGE,(l,b)=>l.mileage_km!=null&&l.mileage_km!==''&&Number(l.mileage_km)<=Number(b),['moto','car']],['volume_car',CAR_VOLUME,(l,b)=>inBucket(b,l.engine_cc),['car']]];
function syncListingFacets(){
  const v=formVals();const all=D.listings.publicList().filter(l=>kindOf(l)===KIND);
  const defaults={color:'Любой',body:'Любой',fuel:'Любое',transmission:'Любая',drive:'Любой',steering:'Любой',documents:'Любые',owners:'Любое',part_category:'Все категории',part_condition:'Любое',part_origin:'Любое',fits_vehicle:'Любой',part_fb:'Любая',part_lr:'Любая',mileage:'Любой',volume_car:'Любой'};
  LF.forEach(([n,get,labels,canon,kinds])=>{if(!kinds.includes(KIND))return;
    const cnt=new Map();all.filter(l=>matches(l,v,n)).forEach(l=>{const x=get(l);if(x)cnt.set(String(x),(cnt.get(String(x))||0)+1)});
    let keys=canon?canon().map(String).filter(k=>cnt.has(k)):[...cnt.keys()].sort(ORDER_RU);
    cnt.forEach((c,k)=>{if(!keys.includes(k))keys.push(k)});
    setOpts(n,keys.map(k=>[k,((labels&&labels[k])||k)+' · '+cnt.get(k)]),defaults[n],v[n]||'')});
  LFB.forEach(([n,list,test,kinds])=>{if(!kinds.includes(KIND))return;
    const pool=all.filter(l=>matches(l,v,n));
    setOpts(n,list.filter(([b])=>pool.some(l=>test(l,b))),defaults[n],v[n]||'')});
  // продавец: виды продавцов и ниже — каждый салон, у которого есть подходящие объявления
  const cnt=new Map();all.filter(l=>l.dealer_id&&matches(l,v,'seller')).forEach(l=>cnt.set(l.dealer_id,(cnt.get(l.dealer_id)||0)+1));
  setOpts('seller',[...Object.entries(SELLER_LABEL),...D.util.salons().filter(d=>cnt.has(d.id)||d.id===v.seller).sort((a,b)=>ORDER_RU(a.public_name,b.public_name)).map(d=>[d.id,d.public_name+' · '+(cnt.get(d.id)||0)])],'Все',v.seller||'');
}
function syncFilters(changed){
  if(!listingFilters||!D)return;
  if(KIND==='moto')syncMoto(changed);else if(KIND==='car')syncCar(changed);else syncPart(changed);
  syncListingFacets();paintActive();
}
/* один предикат для списка и для пересчёта вариантов: skip — поле, которое не учитываем */
function matches(l,v,skip){
  const on=n=>n!==skip&&v[n];
  if(on('q')){const q=v.q.toLowerCase();
    const hit=`${l.title} ${l.brand||''} ${l.model||''} ${l.city} ${l.color||''} ${l.public_no||''} ${l.part_name||''} ${l.oem_no||''} ${l.fits_brand||''} ${l.fits_model||''} ${l.trim||''}`.toLowerCase().includes(q)
      ||(l.oem_no&&q.replace(/[^a-z0-9]/gi,'')&&l.oem_no.replace(/[^A-Z0-9]/g,'').toLowerCase().includes(q.replace(/[^a-z0-9]/gi,'')))
      ||(D.util.normNo(q)&&l.public_no===D.util.normNo(q));
    if(!hit)return false}
  const bm=bmOf(l);
  if(on('brand')&&bm.brand!==v.brand)return false;
  if(on('model')&&normName(bm.model)!==normName(v.model))return false;
  if(on('category')&&catOf(l)!==v.category)return false;
  if(on('volume')&&!inBucket(v.volume,l.engine_cc))return false;
  if(on('volume_car')&&!inBucket(v.volume_car,l.engine_cc))return false;
  if(on('mileage')&&!(l.mileage_km!=null&&l.mileage_km!==''&&Number(l.mileage_km)<=Number(v.mileage)))return false;
  if(on('price_from')&&!(Number(l.price)>=Number(v.price_from)))return false;
  if(on('price_to')&&!(Number(l.price)<=Number(v.price_to)))return false;
  if(on('year_from')&&!(Number(l.year)>=Number(v.year_from)))return false;
  if(on('year_to')&&!(Number(l.year)<=Number(v.year_to)))return false;
  if(on('fits_year')){const y=Number(v.fits_year),a=Number(l.fits_year_from)||0,b=Number(l.fits_year_to)||9999;if(!(y>=a&&y<=b))return false}
  if(on('qty_from')&&!(Number(l.quantity)>=Number(v.qty_from)))return false;
  if(on('customs')&&!!l.customs_cleared!==(v.customs==='yes'))return false;
  if(on('negotiable')&&!l.price_negotiable)return false;
  if(on('video')&&!(l.videos||[]).length)return false;
  if(on('photo')&&!(l.photos||[]).length)return false;
  if(on('ship')&&!l.ship_rf)return false;
  if(on('docs_ok')&&!l.docs_ok)return false;
  if(on('track')&&!l.track_only)return false;
  if(on('repair')&&l.repair!==v.repair)return false;
  const has=(x,q)=>String(x||'').toLowerCase().replace(/[\s-]/g,'').includes(String(q).toLowerCase().replace(/[\s-]/g,''));
  if(on('chassis')&&!has(l.chassis,v.chassis))return false;
  if(on('frame')&&!has(l.frame_no,v.frame))return false;
  if(on('engine_no')&&!has(l.engine_no,v.engine_no))return false;
  for(const [n,get] of LF){if(on(n)&&String(get(l)||'')!==v[n])return false}
  if(on('place')){const st=D.util.stockStatus(l);if(!(v.place==='transit'?st==='transit':v.place==='ru'?st==='stock':st!=='stock'))return false}
  if(on('seller')){if(v.seller==='dealer'&&!(l.dealer_id&&!D.util.isCompany(l)))return false;if(v.seller==='private'&&l.dealer_id)return false;if(v.seller==='own'&&!D.util.isCompany(l))return false;if(!SELLER_LABEL[v.seller]&&l.dealer_id!==v.seller)return false}
  return (!COND||condOf(l)===COND)&&geoMatch(l);
}
/* строка выбранных фильтров с крестиками */
const PLACE_LABEL={ru:'В наличии в России',transit:'В пути из Японии',jp:'В Японии'},SELLER_LABEL={private:'Частные лица',dealer:'Салоны и магазины',own:'Техника Takuhakobu'};
const rangeText=(a,b,unit,f=nf)=>(a?'от '+f(a):'')+(a&&b?' ':'')+(b?'до '+f(b):'')+(unit?' '+unit:'');
function activeList(){
  const v=formVals(),out=[];const add=(names,text)=>out.push({names,text});
  const lab=(list,k)=>(list.find(x=>x[0]===k)||[,k])[1];
  if(v.q)add(['q'],'«'+v.q+'»');
  if(v.brand)add(['brand'],v.brand);if(v.model)add(['model'],v.model);if(v.category)add(['category'],v.category);
  if(v.volume)add(['volume'],lab(VOLUME,v.volume));if(v.volume_car)add(['volume_car'],lab(CAR_VOLUME,v.volume_car));
  if(v.price_from||v.price_to)add(['price_from','price_to'],'Цена '+rangeText(v.price_from,v.price_to,'₽'));
  if(v.year_from||v.year_to)add(['year_from','year_to'],'Год '+rangeText(v.year_from,v.year_to,'',x=>x));
  if(v.fits_vehicle)add(['fits_vehicle'],'Для '+FITS_LABEL[v.fits_vehicle].toLowerCase());
  if(v.fits_year)add(['fits_year'],'Подходит на '+v.fits_year+' г.');
  if(v.part_category)add(['part_category'],v.part_category);
  if(v.part_condition)add(['part_condition'],COND_LABEL[v.part_condition]||v.part_condition);
  if(v.part_origin)add(['part_origin'],ORIGIN_LABEL[v.part_origin]||v.part_origin);
  if(v.qty_from)add(['qty_from'],'В наличии от '+v.qty_from+' шт.');
  if(v.mileage)add(['mileage'],'Пробег '+lab(MILEAGE,v.mileage));
  ['body','fuel','transmission','drive','steering','color'].forEach(n=>{if(v[n])add([n],v[n])});
  if(v.documents)add(['documents'],DOCS[v.documents]||v.documents);
  if(v.customs)add(['customs'],v.customs==='yes'?'Растаможен':'Не растаможен');
  if(v.owners)add(['owners'],'Владельцев: '+(OWNERS_LABEL[v.owners]||v.owners).toLowerCase());
  if(v.seller)add(['seller'],SELLER_LABEL[v.seller]||D.util.dealerById(v.seller)?.public_name||'Салон');if(v.place)add(['place'],PLACE_LABEL[v.place]);
  if(v.chassis)add(['chassis'],'Кузов: '+v.chassis);if(v.frame)add(['frame'],'Кузов/рама: '+v.frame);if(v.engine_no)add(['engine_no'],'Двигатель: '+v.engine_no);
  if(v.part_fb)add(['part_fb'],{front:'Передняя',rear:'Задняя'}[v.part_fb]||v.part_fb);if(v.part_lr)add(['part_lr'],{left:'Левая',right:'Правая'}[v.part_lr]||v.part_lr);
  if(v.photo)add(['photo'],'Только с фото');if(v.repair)add(['repair'],v.repair==='yes'?'Требуется ремонт':'Не требуется ремонт');if(v.ship)add(['ship'],'Отправка ТК по РФ');
  if(v.negotiable)add(['negotiable'],'Торг возможен');if(v.docs_ok)add(['docs_ok'],'Документы в порядке');if(v.track)add(['track'],'Без ПТС / только для трека');if(v.video)add(['video'],'Есть видео');
  return out;
}
function paintActive(){
  const box=$('#active-filters');if(!box)return;const list=activeList();
  box.hidden=!list.length;
  box.innerHTML=list.length?list.map((a,i)=>`<button class="active-chip" type="button" data-clear="${a.names.join(',')}" aria-label="Убрать: ${esc(a.text)}">${esc(a.text)} <b aria-hidden="true">×</b></button>`).join('')+'<button class="active-chip clear-all" type="button" data-clear="*">Сбросить всё</button>':'';
  const more=$$('#more-filters [name]').filter(el=>!el.disabled&&(el.type==='checkbox'?el.checked:String(el.value||'').trim())).length;
  const mc=$('#more-count');if(mc){mc.hidden=!more;mc.textContent=more}
}
function extraActive(){return Object.keys(formVals()).some(k=>k!=='seller')}
/* карточки выводятся порциями: первые 24, остальные по кнопке «Показать ещё» */
const PAGE=24;let LIST=[],SHOWN=PAGE;
function paintMore(){
  let b=$('#listing-more');
  if(LIST.length<=SHOWN){b&&b.remove();return}
  if(!b){b=document.createElement('button');b.id='listing-more';b.type='button';b.className='button ghost listing-more';listingGrid.after(b)}
  b.textContent='Показать ещё ('+(LIST.length-SHOWN)+')';
}
function renderListings(){
  if(!D||!listingGrid)return;
  if(listingFilters){syncListingFacets();paintActive()}
  const v=formVals();const sort=SORT;
  const favOnly=new URLSearchParams(location.search).get('fav')==='1';
  const me=cityInfo.get(normCity(GEO.city));
  const nearBtn=$('[data-sort="near"]');if(nearBtn)nearBtn.hidden=!me;
  const carMoto=KIND!=='part';$$('[data-sort="year"],[data-sort="mileage"]').forEach(b=>b.hidden=!carMoto);
  const anyF=extraActive();
  let list=D.listings.publicList().filter(l=>!favOnly||D.favorites.has(l.id)).filter(l=>kindOf(l)===KIND&&matches(l,v,'')&&(v.seller||anyF||!D.util.isCompany(l)));
  const dist=l=>{const c=cityInfo.get(normCity(l.city));return c&&me?distKm(me,c):1e9};
  const byNew=(a,b)=>(b.published_at||'').localeCompare(a.published_at||'');
  list.sort(sort==='cheap'?(a,b)=>a.price-b.price:sort==='expensive'?(a,b)=>b.price-a.price:sort==='near'&&me?(a,b)=>dist(a)-dist(b)||byNew(a,b):sort==='year'&&carMoto?(a,b)=>(Number(b.year)||0)-(Number(a.year)||0)||byNew(a,b):sort==='mileage'&&carMoto?(a,b)=>(a.mileage_km==null||a.mileage_km===''?1e9:Number(a.mileage_km))-(b.mileage_km==null||b.mileage_km===''?1e9:Number(b.mileage_km))||byNew(a,b):byNew);
  $('#listing-count').textContent=list.length;
  const fl=$('#fav-link');if(fl){$('#fav-count').textContent=D.favorites.count();fl.href=favOnly?location.pathname:'?fav=1';fl.classList.toggle('on',favOnly);fl.firstChild.textContent=favOnly?'Все объявления · ♥ ':'♥ Избранное '}
  LIST=list;SHOWN=PAGE;listingGrid.innerHTML=list.slice(0,SHOWN).map(cardHtml).join('');paintMore();
  listingEmpty.style.display=list.length?'none':'block';
  renderOwn();
}
const nf=n=>Number(n).toLocaleString('ru-RU');
const kmText=v=>v!=null&&v!==''?nf(v)+' км':'—';
const ccText=v=>Number(v)>0?nf(v)+' см³':'—';
const litres=cc=>Number(cc)>0?(Math.round(Number(cc)/100)/10).toLocaleString('ru-RU',{minimumFractionDigits:1})+' л':'';
const fitsText=l=>[l.fits_brand,l.fits_model].filter(Boolean).join(' ')+(l.fits_year_from||l.fits_year_to?' '+(l.fits_year_from||'…')+'–'+(l.fits_year_to||'…'):'');
function cardSpecs(l){
  const k=kindOf(l);
  const rows=k==='part'
    ?[['Состояние',COND_LABEL[l.part_condition]||'—'],['Номер',l.oem_no||'—'],['Подходит',fitsText(l)||'—'],['Кол-во',l.quantity?l.quantity+' шт.':'—']]
    :k==='car'
    ?[['Год',l.year||'—'],['Пробег',kmText(l.mileage_km)],['Двигатель',[litres(l.engine_cc)||(l.fuel==='Электро'?'':'—'),l.fuel].filter(Boolean).join(' · ')||'—'],['КПП · привод',[l.transmission,l.drive].filter(Boolean).join(' · ')||'—']]
    :[['Год',l.year||'—'],['Пробег',kmText(l.mileage_km)],['Объём',ccText(l.engine_cc)],['Город',l.city||'—']];
  return '<dl class="lot-specs">'+rows.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')+'</dl>';
}
// название салона ссылкой на его страницу
const salonLink=l=>{const d=D.util.dealerById(l.dealer_id);return d?`<a class="salon-link" href="${esc(window.TK.salonUrl(d))}">${esc(d.public_name)}</a>`:esc(D.util.sellerLabel(l))};
function cardHtml(l){const own=D.util.isCompany(l);const st=D.util.stockStatus(l);const seller=own?'Takuhakobu':l.dealer_id?({moto:'Мотосалон',car:'Автосалон',part:'Магазин'}[kindOf(l)])+' · '+salonLink(l):'Частное лицо';
  return `<article class="lot-card${own?' own':''}" data-listing="${l.id}" data-kind-card="${kindOf(l)}" tabindex="0"><div class="lot-photo">${l.photos?.[0]?`<img src="${l.photos[0]}" alt="${esc(l.title)}" loading="lazy">`:''}<span class="lot-badge upcoming">${own?'Takuhakobu · ':''}${D.util.STOCK[st]}</span><span class="cond-tag cond-${condOf(l)}">${condLabel(l)}</span>${(l.videos||[]).length?'<span class="stock-badge s-video" title="Есть видеообзор">▶ видео</span>':''}${l.track_only?'<span class="stock-badge s-track" title="Без ПТС — для трека и соревнований, на учёт в ГИБДД не ставится">Без ПТС · трек</span>':''}${l.demo?'<span class="listing-demo" data-dev="remove">демо</span>':''}<button class="favorite ${D.favorites.has(l.id)?'on':''}" type="button" data-fav-listing="${l.id}" aria-pressed="${D.favorites.has(l.id)}" aria-label="${D.favorites.has(l.id)?'Убрать из избранного':'В избранное'}">♥</button></div>
    <div class="lot-body"><small>${seller} · ${esc(l.city)}${l.commission?' · комиссия':''}${l.public_no?' · № '+esc(l.public_no):''}</small><h3>${esc(l.title)}</h3>
    ${cardSpecs(l)}
    <div class="lot-price"><b>${rub(l.price)}</b><small>${l.old_price>l.price?'<s>'+rub(l.old_price)+'</s> · ':''}${l.price_negotiable?'торг возможен':'цена'}</small></div></div></article>`}
function renderOwn(){const box=$('#own');if(!box)return;const own=D.listings.publicList().filter(D.util.isCompany).filter(l=>kindOf(l)===KIND);const filtered=[...new FormData(listingFilters)].some(([k,v])=>k!=='sort'&&String(v).trim())||new URLSearchParams(location.search).get('fav')==='1';box.hidden=!own.length||filtered;$('#own-grid').innerHTML=own.slice(0,3).map(cardHtml).join('')}
const stockText=l=>D.util.STOCK[D.util.stockStatus(l)]+(D.util.stockStatus(l)==='stock'?', '+l.city:'')+(l.storage?' · '+l.storage:'');
function specRows(l){
  const spec=(k,v)=>v===null||v===undefined||v===''?'':`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  const k=kindOf(l);const num='';   // номер объявления — в строке «Объявление № … · опубликовано», а не в характеристиках
  if(k==='part')return num+spec('Название',l.part_name)+spec('Категория',l.part_category)+spec('Каталожный номер (OEM)',l.oem_no)+spec('Состояние',COND_LABEL[l.part_condition])+spec('Происхождение',ORIGIN_LABEL[l.part_origin])+spec('Количество',l.quantity?l.quantity+' шт.':'')+spec('Подходит к',(l.fits_vehicle?KINDS[l.fits_vehicle]+': ':'')+fitsText(l))+spec('Где сейчас',stockText(l))+(l.commission?spec('Продажа','Комиссионная'):'');
  if(k==='car')return num+spec('Марка и модель',l.brand+' '+l.model)+spec('Состояние',condLabel(l))+spec('Комплектация',l.trim)+spec('Год',l.year)+spec('Пробег',l.mileage_km!=null?nf(l.mileage_km)+' км':'')+spec('Двигатель',[ccText(l.engine_cc)!=='—'?ccText(l.engine_cc):'',l.hp?l.hp+' л.с.':'',l.fuel].filter(Boolean).join(' · '))+spec('Коробка передач',l.transmission)+spec('Привод',l.drive)+spec('Руль',l.steering)+spec('Тип кузова',l.body)+spec('Цвет',l.color)+spec('Владельцев по ПТС',l.owners)+spec('Документы',l.track_only?'Без ПТС, только для трека':DOCS[l.documents])+spec('Документы в порядке',l.docs_ok?'Да':'')+spec('Ремонт',l.repair==='yes'?'Требуется ремонт':l.repair==='no'?'Не требуется ремонт':'')+spec('Растаможен в РФ',l.customs_cleared?'Да':'Нет')+spec('Где сейчас',stockText(l))+(l.commission?spec('Продажа','Комиссионная'):'');
  return num+spec('Марка и модель',l.brand+' '+l.model)+spec('Состояние',condLabel(l))+spec('Год',l.year)+spec('Пробег',l.mileage_km!=null?nf(l.mileage_km)+' км':'')+spec('Объём',l.engine_cc?l.engine_cc+' см³':'')+spec('Класс',l.category)+spec('Цвет',l.color)+spec('Документы',l.track_only?'Без ПТС, только для трека':DOCS[l.documents])+spec('Документы в порядке',l.docs_ok?'Да':'')+spec('Растаможен в РФ',l.customs_cleared?'Да':'Нет')+spec('Где сейчас',stockText(l))+(l.commission?spec('Продажа','Комиссионная'):'');
}
// в витрине — краткие карточки; полное объявление (описание, все фото, видео) подгружается при открытии
async function openListingView(id){
  if(D&&D.listings.load)await D.listings.load(id);
  const l=D&&D.listings.get(id);if(l)id=l.id;const pub=l&&D.listings.publicList().some(x=>x.id===id);const me=D&&D.auth.current();
  if(!l||(!pub&&!(me&&(me.id===l.seller_user_id||D.util.isStaff(me))))){$('#bike-content').innerHTML='<h2>Объявление недоступно</h2><p>Оно снято с публикации или ещё не прошло модерацию.</p>';bikeDialog.showModal();return}
  if(pub)D.listings.view(id);
  const seller=D.util.user(l.seller_user_id);const dealer=l.dealer_id&&D.util.dealerById(l.dealer_id);
  const spec=(k,v)=>v===null||v===undefined||v===''?'':`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  $('#bike-content').innerHTML=`<div class="dialog-kicker">/ Объявление${l.demo?' <span data-dev="remove">· демо</span>':''}</div><h2>${esc(l.title)}</h2>
    ${pub?'':'<div class="launch-badge">Не опубликовано: видно только вам — статус «'+esc(D.listings.STATUS[l.status])+'».</div>'}
    <div class="listing-gallery">${(l.photos||[]).map((p,i)=>`<img src="${p}" alt="Фото ${i+1}" ${i?'loading="lazy"':''}>`).join('')}</div>
    ${(l.videos||[]).length?`<div class="listing-videos">${l.videos.map(v=>`<figure><video src="${v.url}" ${v.poster?`poster="${v.poster}"`:''} controls preload="none" playsinline></video><figcaption>Видеообзор${v.seconds?' · '+Math.floor(v.seconds/60)+':'+String(v.seconds%60).padStart(2,'0'):''}</figcaption></figure>`).join('')}</div>`:''}
    <p class="listing-price big">${rub(l.price)}${l.old_price>l.price?` <s>${rub(l.old_price)}</s>`:''}${l.price_negotiable?' <small>торг</small>':''}</p>
    <dl class="listing-specs">${specRows(l)}</dl>
    <p class="listing-desc">${esc(l.description)}</p>${kindOf(l)==='moto'&&modelHref(l)?`<p><a class="cab-link-inline" href="${modelHref(l)}">Всё о модели ${esc(l.brand+' '+l.model)}: цены на аукционах, лоты, расчёт растаможки</a></p>`:''}
    <div class="listing-seller"><b>${dealer?(dealer.kind==='company'?esc(dealer.public_name):salonLink(l)):'Частный продавец'}</b><span>${dealer&&dealer.kind==='company'?'Компания Takuhakobu — в наличии':dealer?'Проверенный '+(kindOf(l)==='moto'?'мотосалон':'продавец')+(dealer.address?' · '+esc(dealer.city+', '+dealer.address):''):esc(l.city||'')}${dealer?.working_hours?' · '+esc(dealer.working_hours):''}</span>
      <div class="listing-contact" data-contact-box><button class="button ghost" type="button" data-contact="${l.id}">Показать контакты</button></div></div>
    <div class="cab-actions"><button class="button primary" type="button" data-write="${l.id}">Написать продавцу</button><button class="button ghost" type="button" data-fav-listing="${l.id}">${D.favorites.has(l.id)?'В избранном ♥':'В избранное ♥'}</button><button class="button ghost" type="button" data-share="${l.id}">Скопировать ссылку</button><button class="button ghost" type="button" data-report="${l.id}">Пожаловаться</button></div>
    <p class="listing-meta">${l.public_no?'Объявление № '+esc(l.public_no)+' · ':''}Опубликовано ${l.published_at?new Date(l.published_at).toLocaleDateString('ru-RU'):'—'} · просмотров: ${l.views||0}</p><div id="related"></div>`;
  if(pub)renderRelated(l);
  if(!bikeDialog.open)bikeDialog.showModal();
}
/* Под объявлением: другие предложения этого продавца и похожие (та же марка/класс, близкая цена) */
function renderRelated(l){
  const box=$('#related');if(!box)return;
  const all=D.listings.publicList().filter(x=>x.id!==l.id);
  const same=x=>l.dealer_id?x.dealer_id===l.dealer_id:(!x.dealer_id&&x.seller_user_id===l.seller_user_id);
  const mine=all.filter(same).slice(0,3);
  const taken=new Set(mine.map(x=>x.id));
  const score=x=>{let n=0;if(x.brand===l.brand)n+=3;if(x.model===l.model)n+=3;if(l.category&&x.category===l.category)n+=2;const a=Number(l.price)||0,b=Number(x.price)||0;if(a&&b){const r=Math.abs(a-b)/a;if(r<=.2)n+=2;else if(r<=.4)n+=1}if(Math.abs((Number(x.year)||0)-(Number(l.year)||0))<=3)n+=1;return n};
  const similar=all.filter(x=>!taken.has(x.id)).map(x=>[score(x),x]).filter(a=>a[0]>=3).sort((a,b)=>b[0]-a[0]).slice(0,3).map(a=>a[1]);
  const who=l.dealer_id?(D.util.dealerById(l.dealer_id)?.public_name||'продавца'):'этого продавца';
  box.innerHTML=(mine.length?`<h3 class="related-title">Другие объявления продавца</h3><div class="listing-grid related-grid">${mine.map(cardHtml).join('')}</div>`:'')+(similar.length?`<h3 class="related-title">Похожие объявления</h3><div class="listing-grid related-grid">${similar.map(cardHtml).join('')}</div>`:'');
}
/* Салоны: список (страница объявлений и market/salon/) и страница салона — только его объявления */
const salonLogo=d=>`<span class="salon-logo">${d.logo?`<img src="${esc(d.logo)}" alt="">`:esc((String(d.public_name||'').match(/[«"]\s*(\S)/)||[,String(d.public_name||'С')[0]])[1].toUpperCase())}</span>`;
function salonRows(){const n=new Map();D.listings.publicList().forEach(l=>l.dealer_id&&n.set(l.dealer_id,(n.get(l.dealer_id)||0)+1));
  return D.util.salons().map(d=>({d,n:n.get(d.id)||0})).sort((a,b)=>b.n-a.n||ORDER_RU(a.d.public_name,b.d.public_name))}
const salonCard=({d,n})=>`<a class="salon-card" href="${esc(window.TK.salonUrl(d))}">${salonLogo(d)}<span><b>${esc(d.public_name)}</b><small>${esc(d.city||'')}</small><small>Объявлений: ${n}</small></span></a>`;
function renderSalonList(){const box=$('#salon-list');if(!box||!D)return;const rows=salonRows(),top=6;
  box.innerHTML=rows.length?`<div class="salon-grid">${rows.slice(0,top).map(salonCard).join('')}</div>${rows.length>top?`<a class="button ghost" href="${U('market/salon/')}">Все салоны (${rows.length})</a>`:''}`:''}
function renderSalonPage(){
  const id=document.querySelector('meta[name="tk-salon-id"]')?.content||new URLSearchParams(location.search).get('id'),box=$('#salon-content');if(!D||!box)return;
  const d=id&&D.util.salons().find(x=>x.id===id);
  if(!d){const rows=id?[]:salonRows();box.innerHTML=rows.length?`<div class="salon-grid">${rows.map(salonCard).join('')}</div>`:`<div class="market-empty is-shown">${id?'Такого салона нет или он больше не размещается.':'Салонов пока нет.'} <a class="cab-link-inline" href="${U('market/')}">Все объявления</a></div>`;return}
  document.title=document.querySelector('meta[name="tk-salon-id"]')?document.title:d.public_name+' — Takuhakobu';
  $('#salon-title').textContent=d.public_name;$('#salon-lead').textContent=d.city||'';
  const list=D.listings.publicList().filter(l=>l.dealer_id===d.id).sort((a,b)=>(b.published_at||'').localeCompare(a.published_at||''));
  const kinds=Object.entries({moto:'Мотоциклы',car:'Автомобили',part:'Запчасти'}).map(([k,t])=>[k,t,list.filter(l=>kindOf(l)===k).length]).filter(x=>x[2]);
  let kind=kinds[0]?.[0],shown=PAGE;
  const row=(t,v)=>v?`<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`:'';
  box.innerHTML=`<div class="salon-head">${salonLogo(d)}<div><dl>${row('Адрес',[d.city,d.address].filter(Boolean).join(', '))}${row('Часы работы',d.working_hours)}${row('Объявлений',String(list.length))}</dl>${d.description?`<p>${esc(d.description)}</p>`:''}</div></div>
    <div class="source-chips" id="salon-kinds" role="group" aria-label="Что продаёт салон"></div><div class="listing-grid" id="salon-grid"></div><div class="salon-more"></div>`;
  const draw=()=>{const cur=list.filter(l=>kindOf(l)===kind);
    $('#salon-kinds').innerHTML=kinds.map(([k,t,n])=>`<button class="source-chip${k===kind?' on':''}" type="button" data-salon-kind="${k}" aria-pressed="${k===kind}">${t} · ${n}</button>`).join('');
    $('#salon-grid').innerHTML=cur.length?cur.slice(0,shown).map(cardHtml).join(''):'';
    $('.salon-more',box).innerHTML=!list.length?'<div class="market-empty is-shown">Сейчас у салона нет объявлений.</div>':(cur.length>shown?`<button class="button ghost" type="button" data-salon-more>Показать ещё (${cur.length-shown})</button>`:'')+`<a class="button ghost" href="${U('market/')}?kind=${kind}&seller=${encodeURIComponent(d.id)}">Подобрать по фильтрам</a>`};
  box.addEventListener('click',e=>{const k=e.target.closest('[data-salon-kind]');if(k){kind=k.dataset.salonKind;shown=PAGE;draw()}else if(e.target.closest('[data-salon-more]')){shown+=PAGE;draw()}});
  draw();
}
function goCabinet(route){location.href=U('cabinet.html')+(route?'#'+route:'')}
function reportForm(id){
  if(!D.auth.current())return goCabinet('login');
  $('#bike-content').innerHTML=`<div class="dialog-kicker">/ Жалоба</div><h2>Что не так с объявлением?</h2><form class="market-form" id="report-form"><label>Причина<select name="reason" required><option value="">Выберите</option>${Object.entries(D.reports.REASONS).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label><label>Комментарий<textarea name="comment" maxlength="2000" placeholder="Необязательно"></textarea></label><p class="cab-error" role="alert"></p><button class="button primary" type="submit">Отправить</button></form>`;
  $('#report-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;const f=new FormData(form);try{await D.reports.create(id,f.get('reason'),f.get('comment'));$('#bike-content').innerHTML='<h2>Спасибо</h2><p>Жалоба отправлена модератору. Мы проверим объявление.</p>'}catch(err){$('.cab-error',form).textContent=err.userMessage||err.message}};
}
function listingFromHash(){if(location.hash==='#own'&&listingFilters){setVal('seller','own');syncFilters('seller');renderListings();setTimeout(()=>$('#listings').scrollIntoView(),50);return}const m=location.hash.match(/^#listing-([A-Za-z0-9-]+)$/);if(m)location.replace(itemHref(m[1]))}
// справочник автомобилей для подсказок поиска (марки и модели — из vehicle-catalog.js)
if(!window.TK_CARS&&V.carBrands.length)window.TK_CARS={brands:V.carBrands.map(name=>({name,aliases:[]})),models:V.carBrands.flatMap(b=>V.modelsOf(b).map(n=>({id:'car:'+b+':'+n,brand:b,model:n,meta:'',engine:0,hp:0})))};
function initGeo(){
  const box=$('#geo-chips');if(!box)return;const panel=$('#geo-panel'),input=$('#geo-input'),list=$('#geo-list'),msg=$('#geo-msg');
  const chip=(m,t)=>`<button class="source-chip${GEO.mode===m?' on':''}" type="button" data-geo="${m}" aria-pressed="${GEO.mode===m}">${esc(t)}</button>`;
  const paint=()=>{const me=cityInfo.get(normCity(GEO.city));
    box.innerHTML=chip('all','Все регионы')+(me?(me.region===me.name?'':chip('region',me.region))+chip('city',me.name):'')+`<button class="source-chip${panel.hidden?'':' on'}" type="button" data-geo="other" aria-expanded="${!panel.hidden}">Другой город</button>`};
  const setCity=(name,mode)=>{const c=cityInfo.get(normCity(name));if(!c)return;GEO.city=c.name;GEO.mode=mode||'city';store.set('tk-geo-city',c.name);store.set('tk-geo-mode',GEO.mode);panel.hidden=true;input.value='';closeList();msg.textContent='';paint();renderListings()};
  let items=[],act=-1;
  function closeList(){list.hidden=true;list.innerHTML='';input.setAttribute('aria-expanded','false');items=[];act=-1}
  function drawList(){const q=normCity(input.value);if(!q){closeList();return}
    const all=[...cityInfo.values()];items=[...all.filter(c=>normCity(c.name).startsWith(q)),...all.filter(c=>!normCity(c.name).startsWith(q)&&normCity(c.name).includes(q))].slice(0,30);
    list.innerHTML=items.length?items.map((c,i)=>`<li role="option" data-i="${i}" aria-selected="${i===act}"><b>${esc(c.name)}</b><span>${esc(c.region)}</span></li>`).join(''):'<li class="ms-empty" role="presentation">Такого города нет в списке</li>';
    list.hidden=false;input.setAttribute('aria-expanded','true')}
  input.addEventListener('input',()=>{act=-1;drawList()});
  input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;act=(act+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;drawList()}else if(e.key==='Enter'){e.preventDefault();const c=items[act>-1?act:0];if(c)setCity(c.name)}else if(e.key==='Escape'&&!list.hidden){e.stopPropagation();closeList()}});
  list.addEventListener('pointerdown',e=>e.preventDefault());
  list.addEventListener('click',e=>{const li=e.target.closest('[data-i]');if(li)setCity(items[Number(li.dataset.i)].name)});
  document.addEventListener('pointerdown',e=>{if(!list.hidden&&!e.target.closest('.geo-search'))closeList()});
  box.addEventListener('click',e=>{const b=e.target.closest('[data-geo]');if(!b)return;const m=b.dataset.geo;
    if(m==='other'){panel.hidden=!panel.hidden;paint();if(!panel.hidden)input.focus();return}
    GEO.mode=m;store.set('tk-geo-mode',m);panel.hidden=true;closeList();paint();renderListings()});
  panel.querySelector('[data-geo-locate]').addEventListener('click',()=>{
    if(!navigator.geolocation){msg.textContent='Браузер не умеет определять местоположение — выберите город вручную.';return}
    msg.textContent='Определяем…';
    navigator.geolocation.getCurrentPosition(pos=>{const me={lat:pos.coords.latitude,lon:pos.coords.longitude};let best=null,d=1e9;cityInfo.forEach(c=>{const k=distKm(me,c);if(k<d){d=k;best=c}});
      if(best&&d<=300)setCity(best.name);else msg.textContent='Ближайшего города из списка рядом нет — выберите город вручную.'},
      ()=>{msg.textContent='Не удалось определить местоположение — выберите город вручную.'},{timeout:8000,maximumAge:600000});
  });
  paint();
}
// текст в поиске, точно совпавший с моделью (Enter или уход из поля), работает как выбор модели из подсказки: марка, модель и класс подставятся сами
function applyTypedModel(){
  if(KIND!=='moto'||!listingFilters.q)return false;const t=normName(listingFilters.q.value);if(!t)return false;
  const ms=(window.TK_MOTO?.models||[]).filter(m=>normName(m.brand+m.model)===t||normName(m.model)===t);
  const m=ms.find(x=>normName(x.brand+x.model)===t)||(ms.length===1?ms[0]:ms.length&&new Set(ms.map(x=>x.brand)).size===1?ms[0]:null);if(!m)return false;
  setVal('brand',m.brand);setVal('model',m.model);listingFilters.q.value='';syncFilters('model');return true;
}
// перерисовка не чаще одного раза за кадр: одно действие (выбор модели) шлёт несколько событий
let renderQueued=false;
const scheduleRender=()=>{if(renderQueued)return;renderQueued=true;requestAnimationFrame(()=>{renderQueued=false;renderListings()})};
function placeholderForKind(){const q=listingFilters.q;if(q)q.placeholder=KIND==='part'?'Деталь, каталожный номер, город':'Марка или модель, номер, город'}
if(listingFilters){applyFilterKind();syncFilters('init');placeholderForKind();
  if(window.TK&&window.TK.modelPicker&&listingFilters.q)window.TK.modelPicker(listingFilters.q,{clear:true,typeOnly:true,limit:30,source:()=>KIND==='car'?'cars':KIND==='part'?null:'moto'});
  // текст в строке поиска не перерисовывает список: он обновляется после выбора варианта, Enter или ухода из поля
  // фильтры применяются кнопкой «Применить» (или Enter в строке поиска)
  // фильтры работают сразу: выбор в списке или ввод числа пересчитывает связанные поля и список
  const live=n=>{syncFilters(n);scheduleRender()};
  listingFilters.addEventListener('submit',e=>{e.preventDefault();applyTypedModel();if(document.activeElement&&listingFilters.contains(document.activeElement))document.activeElement.blur();live('q')});
  listingFilters.addEventListener('change',e=>{const n=e.target.name;if(!n)return;if(n==='q'){applyTypedModel();live('q');return}live(n)});
  let numTimer=0;listingFilters.addEventListener('input',e=>{const t=e.target;if(t.type!=='number'&&!['chassis','frame','engine_no'].includes(t.name))return;clearTimeout(numTimer);numTimer=setTimeout(()=>live(t.name),450)});
  listingFilters.addEventListener('reset',()=>setTimeout(()=>{syncFilters('reset');scheduleRender()}));
  const activeBox=$('#active-filters');
  activeBox&&activeBox.addEventListener('click',e=>{const b=e.target.closest('[data-clear]');if(!b)return;const names=b.dataset.clear;
    if(names==='*')clearFilters(false);else names.split(',').forEach(n=>setVal(n,''));
    live(names==='*'?'reset':names.split(',')[0])});
  // «Все / Новые / С пробегом» (у запчастей — «Б/у»)
  const condBox=$('#cond-chips');
  const paintCond=()=>{if(!condBox)return;$$('[data-cond]',condBox).forEach(b=>{if(b.dataset.labelPart){if(!b.dataset.labelAll)b.dataset.labelAll=b.textContent;b.textContent=KIND==='part'?b.dataset.labelPart:b.dataset.labelAll}const on=b.dataset.cond===COND;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})};
  window.__paintCond=paintCond;paintCond();
  condBox&&condBox.addEventListener('click',e=>{const b=e.target.closest('[data-cond]');if(!b)return;COND=b.dataset.cond;paintCond();renderListings()});
  initGeo();
  document.addEventListener('click',e=>{if(!e.target.closest('#listing-more'))return;
    const next=LIST.slice(SHOWN,SHOWN+PAGE);SHOWN+=next.length;listingGrid.insertAdjacentHTML('beforeend',next.map(cardHtml).join(''));paintMore()});
  // сортировка — значок рядом с количеством объявлений
  const sortBtn=$('#sort-btn'),sortMenu=$('#sort-menu');
  const paintSort=()=>{$$('[data-sort]',sortMenu).forEach(b=>b.setAttribute('aria-checked',String(b.dataset.sort===SORT)));sortBtn.setAttribute('aria-label','Сортировка: '+SORTS[SORT].toLowerCase());sortBtn.title=SORTS[SORT]};
  const toggleSort=open=>{sortMenu.hidden=!open;sortBtn.setAttribute('aria-expanded',String(open))};
  if(sortBtn&&sortMenu){
    sortBtn.addEventListener('click',e=>{e.stopPropagation();toggleSort(sortMenu.hidden)});
    sortMenu.addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(!b)return;e.stopPropagation();SORT=b.dataset.sort;paintSort();toggleSort(false);renderListings();sortBtn.focus()});
    document.addEventListener('click',e=>{if(!sortMenu.hidden&&!e.target.closest('.sort-wrap'))toggleSort(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sortMenu.hidden){toggleSort(false);sortBtn.focus()}});
    paintSort();
  }
}
window.addEventListener('hashchange',listingFromHash);
bikeDialog.addEventListener('close',()=>{if(/^#listing-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search+'#listings')});

document.addEventListener('click',event=>{
  const favListing=event.target.closest('[data-fav-listing]');
  if(favListing){event.stopPropagation();event.preventDefault();const fid=favListing.dataset.favListing;D.favorites.toggle(fid);const on=D.favorites.has(fid);
    // меняем только сердечко (и подпись кнопки в карточке-диалоге), карточки не перерисовываем
    document.querySelectorAll('[data-fav-listing]').forEach(x=>{if(x.dataset.favListing!==fid)return;x.setAttribute('aria-pressed',on);if(x.classList.contains('favorite')){x.classList.toggle('on',on);x.setAttribute('aria-label',on?'Убрать из избранного':'В избранное')}else x.textContent=on?'В избранном ♥':'В избранное ♥'});
    const fc=$('#fav-count');if(fc)fc.textContent=D.favorites.count();
    if(new URLSearchParams(location.search).get('fav')==='1')renderListings();return}
  const card=event.target.closest('[data-listing]');
  if(card&&event.target.closest('a.salon-link'))return;   // в карточке нажали на название салона
  if(card){location.href=itemHref(card.dataset.listing);return}
  const contact=event.target.closest('[data-contact]');
  if(contact){if(!D.auth.current())return goCabinet();contact.disabled=true;
    new Promise(r=>r(D.listings.contact(contact.dataset.contact))).then(c=>{const box=contact.closest('[data-contact-box]');
      box.innerHTML=c&&c.phone?`<a class="listing-phone" href="tel:${esc(c.phone)}">${esc(fmtPhone(c.phone))}</a>${c.telegram?`<a class="cab-link-inline" href="https://t.me/${esc(String(c.telegram).replace(/^@/,''))}" target="_blank" rel="noopener">Telegram: @${esc(String(c.telegram).replace(/^@/,''))}</a>`:''}`:'<span>Продавец не показывает телефон — напишите ему через сообщения на сайте.</span>'})
      .catch(err=>{contact.disabled=false;alertInDialog(err.userMessage||err.message)});return}
  const write=event.target.closest('[data-write]');
  if(write){if(!D.auth.current())return goCabinet('messages');new Promise(r=>r(D.messages.start(write.dataset.write))).then(c=>{store.set('tk-open-conversation',c.id);goCabinet('messages')}).catch(err=>alertInDialog(err.userMessage||err.message));return}
  const share=event.target.closest('[data-share]');
  if(share){const url=new URL(itemHref(share.dataset.share),location.href).href;navigator.clipboard?.writeText(url).then(()=>{share.textContent='Ссылка скопирована'},()=>{share.textContent=url});return}
  const report=event.target.closest('[data-report]');
  if(report){reportForm(report.dataset.report);return}
  const kt=event.target.closest('[data-kind-tab]');
  if(kt){setKind(kt.dataset.kindTab);return}
  if(event.target.closest('[data-show-results]')){const t=$('.market-toolbar');if(t)t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',block:'start'});return}
  if(event.target.closest('[data-own-all]')){setVal('seller','own');syncFilters('seller');renderListings();$('#listing-filters').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',block:'start'});return}
  if(event.target.closest('[data-create-listing]')){event.preventDefault();goCabinet('new-listing')}
});
function alertInDialog(text){$('#bike-content').innerHTML=`<h2>Не получилось</h2><p>${esc(text)}</p>`;if(!bikeDialog.open)bikeDialog.showModal()}
$$('[data-close]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
$$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()}));
function applyQuery(){const q=new URLSearchParams(location.search);if(!listingFilters)return;const mb=MARKET_META&&MARKET_META.brand,mm=MARKET_META&&MARKET_META.model;if(q.get('brand')||mb)setVal('brand',q.get('brand')||mb);if(q.get('model')||mm)$('[name="q"]',listingFilters).value=q.get('model')||mm;if(q.get('seller'))setVal('seller',q.get('seller'));syncFilters('brand')}
function accountLabel(){const button=$('[data-open-auth]');if(!button)return;const u=D&&D.auth.current();button.textContent=u?'Кабинет':'Войти';button.classList.toggle('authenticated',!!u)}
$('[data-open-auth]')?.addEventListener('click',e=>{e.preventDefault();goCabinet()});
applyQuery();accountLabel();renderListings();renderSalonList();if(SALON)renderSalonPage();
if(ITEM){const id=new URLSearchParams(location.search).get('id')||LISTING_META;const l=D&&D.listings.get(id);if(l&&!LISTING_META){document.title=l.title+' — объявление — Takuhakobu';$('#item-name').textContent=l.title;$('#item-title').textContent=l.title}openListingView(id)}else listingFromHash();
