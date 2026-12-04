/* Общий код для всех страниц сайта: безопасная работа с localStorage,
   шапка и подвал сайта, цветовая тема, меню, всплывающие формы и анимация появления блоков.
   Подключается после data/site-content.js и data/motorcycles.js, до demo-store.js. */
(function () {
  'use strict';
  // Уровень срабатывания появления блоков: на сколько пикселей блок должен подняться над нижним краем экрана.
  // Считается от высоты экрана, чтобы на низких экранах (телефон в ландшафте) тоже работало: 28 %, но не меньше 90 и не больше 300 px.
  const TRIGGER_PX = window.TK_TRIGGER_PX = Math.round(Math.max(90, Math.min(300, (window.innerHeight || 700) * 0.28)));

  // localStorage может быть недоступен (приватный режим, запрет cookie)
  // или содержать испорченные данные — страница не должна из-за этого падать.
  const storage = {
    get(key, fallback = null) {
      try { const value = localStorage.getItem(key); return value === null ? fallback : value; }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* хранилище недоступно */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch { /* хранилище недоступно */ }
    },
    getJSON(key, fallback) {
      const raw = storage.get(key);
      if (raw === null) return fallback;
      try { return JSON.parse(raw); } catch { return fallback; }
    },
    setJSON(key, value) { storage.set(key, JSON.stringify(value)); }
  };

  // ---------------------------------------------------------------- шапка и подвал
  // Разметка шапки и подвала — в site-shell.js. При сборке (tools/build-site.mjs) она вписывается прямо в HTML
  // каждой страницы; здесь шапка рисуется, только если страница открыта без сборки (пустой <header>).
  const ROOT = (document.currentScript && document.currentScript.src || '').replace(/common\.js(\?.*)?$/, '');
  // Режим ссылок: 'clean' — /moto/honda/ (на хостинге), 'index' — /moto/honda/index.html (открытие с диска и предпросмотр)
  const LINKS = document.documentElement.dataset.links || (location.protocol === 'file:' ? 'index' : 'clean');
  const link = path => LINKS === 'index' ? String(path).replace(/^([^?#]*\/)(?=[?#]|$)/, '$1index.html') : String(path).replace(/(^|\/)index\.html(?=[?#]|$)/, '$1');
  const url = path => ROOT + link(path);
  const escHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const siteContent = () => (window.TKDemo && window.TKDemo.content.get()) || window.TK_SITE_CONTENT || {};
  const fixLinks = el => { if (LINKS === 'index') el.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (h.startsWith(ROOT)) a.setAttribute('href', url(h.slice(ROOT.length))); }); };
  const here = (location.href.startsWith(ROOT) ? location.href.slice(ROOT.length) : '').split(/[?#]/)[0].replace(/index\.html$/, '');

  function renderHeader() {
    const header = document.querySelector('header.header');
    if (!header || header.children.length || !window.TKShell) return;
    header.innerHTML = window.TKShell.header(ROOT, here, siteContent());
    fixLinks(header);
  }
  function renderFooter(force) {
    const footer = document.querySelector('footer');
    if (!footer || !window.TKShell || (footer.children.length && !force)) return;
    footer.className = 'site-footer';
    footer.innerHTML = window.TKShell.footer(ROOT, siteContent());
    fixLinks(footer);
  }
  renderHeader();
  renderFooter();

  // Цветовая тема
  const root = document.documentElement;
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  const savedTheme = () => { let t = storage.get('tk-theme'); if (!t) { try { t = sessionStorage.getItem('tk-theme'); } catch { /* недоступно */ } } if (!t) { const m = document.cookie.match(/(?:^|; )tk-theme=(light|dark)/); if (m) t = m[1]; } return t === 'light' || t === 'dark' ? t : null; };
  root.dataset.theme = savedTheme() || (prefersLight ? 'light' : 'dark');
  const saveTheme = t => { storage.set('tk-theme', t); try { sessionStorage.setItem('tk-theme', t); } catch { /* недоступно */ } try { document.cookie = 'tk-theme=' + t + '; path=/; max-age=31536000; SameSite=Lax'; } catch { /* cookie запрещены */ } };

  const themeToggle = document.querySelector('.theme-toggle');
  function syncTheme() {
    const light = root.dataset.theme === 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = light ? '#f0efeb' : '#090a0c';
    if (!themeToggle) return;
    themeToggle.setAttribute('aria-pressed', String(light));
    const label = themeToggle.querySelector('b');
    if (label) label.textContent = light ? 'Тёмная' : 'Светлая';
  }
  syncTheme();
  themeToggle?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    saveTheme(root.dataset.theme);
    syncTheme();
  });

  // Мобильное меню
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.header nav');
  if (menu && nav) {
    menu.setAttribute('aria-expanded', 'false');
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      menu.setAttribute('aria-expanded', 'false');
    }));
  }
  // Выпадающий список-переход (например, «Тип мотоцикла»): выбор открывает страницу
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('select[data-nav]'); if (s && s.value) location.href = url(s.value); });
  // Выпадающие разделы меню: открываются по клику (и по наведению на компьютере — через CSS)
  document.querySelectorAll('.nav-group > .nav-top').forEach(button => button.addEventListener('click', () => {
    const group = button.parentElement; const open = !group.classList.contains('open');
    document.querySelectorAll('.nav-group.open').forEach(g => { g.classList.remove('open'); g.querySelector('.nav-top').setAttribute('aria-expanded', 'false'); });
    group.classList.toggle('open', open); button.setAttribute('aria-expanded', String(open));
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.nav-group')) document.querySelectorAll('.nav-group.open').forEach(g => { g.classList.remove('open'); g.querySelector('.nav-top').setAttribute('aria-expanded', 'false'); }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.nav-group.open').forEach(g => g.classList.remove('open')); });
  // После загрузки прототипа: обновить контакты (если администратор их правил) и кнопку кабинета
  document.addEventListener('DOMContentLoaded', () => Promise.resolve(window.TKReady).then(() => {
    if (window.TKDemo && window.TKDemo.content.isEdited()) {
      renderFooter(true);
      const phone = (siteContent().contacts || {}).phone; const cta = document.querySelector('.header nav .nav-cta');
      if (phone && cta && !document.querySelector('.nav-phone')) cta.insertAdjacentHTML('beforebegin', `<a class="nav-phone" href="tel:${escHtml(phone.replace(/[^\d+]/g, ''))}">${escHtml(phone)}</a>`);
    }
    const account = document.querySelector('.nav-account');
    if (account && window.TKDemo && window.TKDemo.auth.current()) account.textContent = 'Кабинет';
  }));

  // Плавное появление блоков с классом .reveal
  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      }), { threshold: 0, rootMargin: '0px 0px -' + TRIGGER_PX + 'px 0px' });   // срабатывает, когда блок поднялся над нижним краем экрана на ~28 % высоты (90–300 px)
      revealItems.forEach(item => observer.observe(item));
      // у самого низа страницы блоки не успевают подняться до уровня срабатывания — показываем оставшиеся
      let bottomFrame = 0; addEventListener('scroll', () => { if (bottomFrame) return; bottomFrame = requestAnimationFrame(() => { bottomFrame = 0; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 6) revealItems.forEach(item => { if (!item.classList.contains('visible')) { item.classList.add('visible'); observer.unobserve(item); } }); }); }, { passive: true });
    } else {
      revealItems.forEach(item => item.classList.add('visible'));
    }
  }


  // ---------------------------------------------------------------- выбор модели с подсказками
  // Поле, в которое можно писать модель: под ним появляются подходящие модели из справочника.
  // Ищет по марке, модели и русскому написанию марки («хонда св400», «cb 400», «R1»).
  const norm = v => String(v || '').toLowerCase().replace(/ё/g, 'е').replace(/[\s\-_/.()']+/g, '');
  // Русские написания: «мт 09» → mt 09, «шедоу» → shadow
  const RU_WORDS = { 'шедоу': 'shadow', 'шадоу': 'shadow', 'хорнет': 'hornet', 'бандит': 'bandit', 'хаябуса': 'hayabusa', 'хаябуза': 'hayabusa', 'голд': 'gold', 'винг': 'wing', 'вингс': 'wing', 'африка': 'africa', 'твин': 'twin', 'файрблейд': 'fireblade', 'фаерблейд': 'fireblade', 'интрудер': 'intruder', 'дрэг': 'drag', 'драг': 'drag', 'стар': 'star', 'вирага': 'virago', 'вираго': 'virago', 'стид': 'steed', 'ребел': 'rebel', 'магна': 'magna', 'серов': 'serow', 'сероу': 'serow', 'джебель': 'djebel', 'бургман': 'burgman', 'скайвейв': 'skywave', 'форза': 'forza', 'зефир': 'zephyr', 'вулкан': 'vulcan', 'ниндзя': 'ninja', 'нинзя': 'ninja', 'версис': 'versys', 'тенере': 'tenere', 'трейсер': 'tracer', 'спортстер': 'sportster', 'дайна': 'dyna', 'софтейл': 'softail', 'фэт': 'fat', 'фат': 'fat', 'бой': 'boy', 'монстр': 'monster', 'мультистрада': 'multistrada', 'диавел': 'diavel', 'панигале': 'panigale', 'скрамблер': 'scrambler', 'дюк': 'duke', 'тайгер': 'tiger', 'бонневиль': 'bonneville', 'катана': 'katana', 'стром': 'strom', 'иназума': 'inazuma', 'гладиус': 'gladius', 'десперадо': 'desperado', 'роадстар': 'roadstar', 'макс': 'max', 'тмакс': 'tmax', 'бульдог': 'bulldog', 'валькирия': 'valkyrie' };
  const RU_LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh', ы: 'y', э: 'e', ю: 'yu', я: 'ya', ь: '', ъ: '' };
  const latin = w => RU_WORDS[w] || w.replace(/[а-яё]/g, c => RU_LAT[c] ?? c);
  let carIndex = null;
  function searchModels(q, limit = 8, source) {
    const moto = (source === 'cars' ? window.TK_CARS : window.TK_MOTO) || { models: [], brands: [] };
    let modelIndex = source === 'cars' ? carIndex : window.__motoIndex;
    if (!modelIndex) {
      const alias = Object.fromEntries(moto.brands.map(b => [b.name, (b.aliases || []).join(' ')]));
      modelIndex = moto.models.map(m => ({ m, full: norm(m.brand + m.model), model: norm(m.model), tokens: (m.brand + ' ' + m.model + ' ' + alias[m.brand]).toLowerCase().split(/[\s\-/()]+/).map(norm).filter(Boolean) }));
      if (source === 'cars') carIndex = modelIndex; else window.__motoIndex = modelIndex;
    }
    const raw = String(q || '').toLowerCase().replace(/ё/g, 'е').split(/\s+/).map(norm).filter(Boolean); if (!raw.length) return [];
    const words = raw.map(w => [w, latin(w)]);
    const whole = norm(words.map(w => /[а-я]/.test(w[0]) && !raw.includes(w[0]) ? w[1] : (x => x)(w[0])).join(''));
    const wholeLat = norm(words.map(w => w[1]).join(''));
    return modelIndex.map(x => {
      let score = 0;
      for (const variants of words) {
        let best = 9;
        for (const w of variants) {
          if (x.tokens.includes(w)) best = Math.min(best, 0);
          else if (x.tokens.some(t => t.startsWith(w))) best = Math.min(best, 2);
          else if (x.model.includes(w) || x.full.includes(w)) best = Math.min(best, 4);
        }
        if (best === 9) return null;
        score += best;
      }
      if (x.model.startsWith(wholeLat) || x.model.startsWith(whole)) score -= 1;
      if (x.model === wholeLat) score -= 3;
      if (source !== 'cars' && POPULAR.includes(x.m.model)) score -= 1.5;
      return { m: x.m, score: score * 100 + x.model.length };
    }).filter(Boolean).sort((a, b) => a.score - b.score).slice(0, limit).map(x => x.m);
  }
  /* Поле с подсказками (как «Марка и модель» на auto.ru и drom.ru, по образцу WAI-ARIA Combobox):
     — при фокусе сразу показывает популярные модели (или модели выбранной марки);
     — при вводе ниже появляются подходящие варианты, совпадение подсвечено;
     — нажатие (мышью или пальцем) вставляет модель в поле; стрелки ↑↓ и Enter — с клавиатуры, Esc — закрыть;
     — щелчок вне списка закрывает его, введённый вручную текст остаётся. */
  const POPULAR = ['CB400 Super Four', 'CBR600RR', 'CB1300 Super Four', 'Africa Twin CRF1100L', 'MT-09', 'YZF-R1', 'XJR1300', 'Serow 250', 'Ninja 400', 'Z900RS', 'ZRX1200 DAEG', 'GSX-R1000', 'Hayabusa', 'V-Strom 650', 'Bandit 1250'];
  // Выбор модели из подсказки заполняет остальные поля той же формы: марку, модель, объём, мощность и класс.
  // Поля находятся по имени (brand, model, model_id, cc / engine_cc / volume, hp / power, category / class);
  // у списков с диапазонами («250–500 см³») выбирается подходящий диапазон. Чего в форме нет — пропускается.
  function fillRelated(form, m, source, brandSelect) {
    if (!form) return;
    const field = names => names.map(n => form.elements[n]).find(el => el && el !== source && el.tagName && !(el instanceof RadioNodeList));
    const fire = el => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const setSelect = (sel, val, addIfMissing) => {
      if (!val && val !== 0) return;
      if (![...sel.options].some(o => o.value === String(val))) { if (!addIfMissing) return; sel.add(new Option(val, val)); }
      sel.disabled = false; sel.value = String(val); fire(sel);
    };
    const brand = field(['brand']);
    if (brand && brand !== brandSelect && brand.tagName === 'SELECT') setSelect(brand, m.brand, true);
    const model = field(['model', 'model_id']);
    if (model && model.tagName === 'SELECT') { const byId = [...model.options].some(o => o.value === String(m.id)); setSelect(model, byId ? m.id : m.model); const other = form.querySelector('.cab-other-model'); if (other && byId) other.hidden = true; }
    const cat = field(['category', 'class']), catVal = m.category || m.body;
    if (cat && cat.tagName === 'SELECT') setSelect(cat, catVal, !cat.closest('.market-filters, .qs-form'));
    else if (cat && catVal) { cat.value = catVal; fire(cat); }
    const cc = field(['cc', 'engine_cc', 'engine', 'volume']), hp = field(['hp', 'power']);
    if (cc && cc.tagName === 'SELECT') {
      const v = Number(m.engine) || 0, hit = [...cc.options].find(o => o.value === '0-0' && v === 0) || [...cc.options].find(o => { const r = o.value.match(/^(\d+)-(\d+)$/); return r && !(v === 0 && r[1] === '0' && r[2] !== '0') && v >= +r[1] && v <= +r[2] && !(v === 0 && o.value !== '0-0'); });
      if (hit) { cc.value = hit.value; fire(cc); }
    } else if (cc) { cc.value = m.engine || 0; fire(cc); }
    if (hp && hp.tagName !== 'SELECT') { hp.value = m.hp || 0; fire(hp); }
  }
  function modelPicker(input, { onPick, brandSelect, source: sourceOpt, clear, typeOnly, limit = 12 } = {}) {
    // source может быть функцией (тип объявления меняется на странице): 'cars' | 'moto' | null (подсказок нет)
    const srcNow = () => typeof sourceOpt === 'function' ? sourceOpt() : sourceOpt;
    const dataNow = () => (srcNow() === 'cars' ? window.TK_CARS : window.TK_MOTO) || { models: [] };
    const list = document.createElement('ul'); list.className = 'model-suggest'; list.setAttribute('role', 'listbox'); list.hidden = true;
    const id = 'ms-' + Math.random().toString(36).slice(2, 8); list.id = id;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', id); input.setAttribute('aria-expanded', 'false');
    input.autocomplete = 'off'; input.spellcheck = false;
    const wrap = input.parentElement; wrap.classList.add('has-suggest'); input.insertAdjacentElement('afterend', list);
    let items = [], active = -1, open = false;
    const brandNow = () => brandSelect && brandSelect.value && brandSelect.value !== 'Другая' ? brandSelect.value : '';
    const mark = (text, q) => { const words = String(q).toLowerCase().split(/\s+/).filter(Boolean); let html = escHtml(text);
      words.forEach(w => { const i = html.toLowerCase().indexOf(w); if (w.length > 0 && i > -1 && !/[<>&]/.test(w)) html = html.slice(0, i) + '<mark>' + html.slice(i, i + w.length) + '</mark>' + html.slice(i + w.length); }); return html; };
    function find() {
      const q = input.value.trim(), brand = brandNow(), source = srcNow(), moto = dataNow();
      if (source === null) return { list: [], title: '' };
      if (!q && typeOnly) return { list: [], title: '' }; // список появляется только после начала набора
      if (!q) { // пустое поле — популярные модели или модели выбранной марки
        const pool = brand ? moto.models.filter(m => m.brand === brand) : source === 'cars' ? moto.models.filter((m, i) => i % 11 === 0) : POPULAR.map(n => moto.models.find(m => m.model === n)).filter(Boolean);
        return { list: pool.slice(0, 50), title: brand ? 'Модели ' + brand : 'Часто ищут' };
      }
      const found = searchModels((brand && !norm(q).startsWith(norm(brand)) ? brand + ' ' : '') + q, limit, source);
      return { list: found.length || !brand ? found : searchModels(q, limit, source), title: '' };
    }
    function draw() {
      if (srcNow() === null || (typeOnly && !input.value.trim())) { list.innerHTML = ''; close(); return; }
      const r = find(); items = r.list;
      if (active >= items.length) active = items.length - 1;
      const q = input.value.trim();
      list.innerHTML = (r.title ? `<li class="ms-title" role="presentation">${escHtml(r.title)}</li>` : '')
        + (items.length ? items.map((m, i) => `<li role="option" id="${id}-${i}" data-i="${i}" aria-selected="${i === active}"><b>${mark(m.brand + ' ' + m.model, q)}</b><span>${m.meta !== undefined ? escHtml(m.meta) : `${m.engine ? m.engine + ' см³' : 'электро'} · ${m.hp} л.с. · ${escHtml(m.category || m.body || '')}`}</span></li>`).join('')
          : `<li class="ms-empty" role="presentation">Такой модели нет в списке — можно оставить, как написали</li>`);
      list.style.top = (input.offsetTop + input.offsetHeight + 4) + 'px';
      list.hidden = false; open = true; input.setAttribute('aria-expanded', 'true');
      if (active > -1) { input.setAttribute('aria-activedescendant', id + '-' + active); list.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
    }
    const close = () => { list.hidden = true; open = false; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    function pick(i) {
      const m = items[i]; if (!m) return;
      input.value = clear ? '' : brandSelect ? m.model : m.brand + ' ' + m.model;
      if (brandSelect) { if (![...brandSelect.options].some(o => o.value === m.brand)) brandSelect.add(new Option(m.brand, m.brand)); brandSelect.value = m.brand; brandSelect.dispatchEvent(new Event('change', { bubbles: true })); }
      input.dataset.modelId = m.id; close();
      fillRelated(input.form || input.closest('form'), m, input, brandSelect);
      onPick && onPick(m);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    input.addEventListener('input', () => { delete input.dataset.modelId; active = -1; draw(); });
    input.addEventListener('focus', () => {
      if (!open) draw();
      // на телефоне поднимаем поле к верху экрана, чтобы подсказки не прятались под клавиатурой
      if (window.matchMedia('(max-width: 700px)').matches && !input.closest('dialog')) setTimeout(() => { const y = input.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 250);
    });
    input.addEventListener('click', () => { if (!open) draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) draw(); if (!items.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; draw(); }
      else if (e.key === 'Enter' && open && active > -1) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') close();
    });
    // Нажатие на вариант: pointerdown не даёт полю потерять фокус, click выбирает (работает и мышью, и пальцем)
    list.addEventListener('pointerdown', e => e.preventDefault());
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) pick(Number(li.dataset.i)); });
    list.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && Number(li.dataset.i) !== active) { active = Number(li.dataset.i); list.querySelectorAll('[data-i]').forEach(x => x.setAttribute('aria-selected', String(Number(x.dataset.i) === active))); } });
    document.addEventListener('pointerdown', e => { if (open && !wrap.contains(e.target)) close(); });
    brandSelect && brandSelect.addEventListener('change', e => { if (e.isTrusted && document.activeElement === input) draw(); });
    return { close, pick, open: draw };
  }

  // ---------------------------------------------------------------- заголовки в два цвета
  // Те же правила, что при сборке (tools/build-site.mjs → twoTone): заголовки h1, которые появились на странице позже
  // (кабинет, всплывающие формы, страницы без сборки), тоже получают вторую часть красным.
  // h2 — одной строкой и одним цветом (решение владельца, 01.12.2026): красное только там, где <em> написан в разметке.
  (function twoTone() {
    const fix = h => {
      if (h.dataset.tone || h.querySelector('em')) { h.dataset.tone = '1'; return; }
      if (h.tagName === 'H2') { h.dataset.tone = '1'; h.querySelectorAll('br').forEach(br => br.replaceWith(' ')); return; }
      if ([...h.children].some(c => c.tagName !== 'BR')) { h.dataset.tone = '1'; return; }
      h.dataset.tone = '1';
      const num = h.children.length === 0 && h.textContent.match(/^(\s*\d+[.)])\s+(\S[\s\S]*)$/);
      if (num) { const em = document.createElement('em'); em.textContent = num[2].trim(); h.textContent = num[1] + ' '; h.appendChild(em); return; }
      const nodes = [...h.childNodes], lastBr = nodes.map(n => n.nodeName).lastIndexOf('BR');
      if (lastBr > -1) {
        const tail = nodes.slice(lastBr + 1); if (!tail.length || !tail.map(n => n.textContent).join('').trim() || !nodes.slice(0, lastBr).map(n => n.textContent).join('').trim()) return;
        const em = document.createElement('em'); tail.forEach(n => em.appendChild(n)); h.appendChild(em); return;
      }
      const words = h.textContent.trim().split(/\s+/); if (words.length < 2) return;
      const k = Math.ceil(words.length / 2), em = document.createElement('em');
      em.textContent = words.slice(words.length - k).join(' '); h.textContent = words.slice(0, words.length - k).join(' ') + ' '; h.appendChild(em);
    };
    const scan = root => (root.nodeType === 1 ? [...(root.matches('h1,h2') ? [root] : []), ...root.querySelectorAll('h1,h2')] : []).forEach(fix);
    scan(document.body || document.documentElement);
    let hQueue = [], hFrame = 0;
    new MutationObserver(list => { list.forEach(r => r.addedNodes.forEach(n => { if (n.nodeType === 1) hQueue.push(n); })); if (hQueue.length && !hFrame) hFrame = requestAnimationFrame(() => { hFrame = 0; const q = hQueue; hQueue = []; q.forEach(n => { if (n.isConnected) scan(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  })();
  // ---------------------------------------------------------------- всплывающие формы
  // Любая кнопка с data-modal="order|question|subscribe|review" открывает форму.
  // Можно передать предзаполнение: data-brand, data-model, data-lot (номер лота), data-note.
  const MODALS = {
    order: { kicker: 'Заказать мотоцикл', title: 'Подберём и привезём', text: 'Опишите, что ищете. Менеджер уточнит детали и предложит варианты с аукционов и из салонов Японии.', fields: ['brand', 'model', 'budget', 'year', 'comment', 'name', 'contact'], button: 'Отправить заявку' },
    question: { kicker: 'Вопрос', title: 'Задайте вопрос', text: 'Ответим в рабочее время по телефону или в мессенджере.', fields: ['name', 'contact', 'question'], button: 'Отправить вопрос' },
    subscribe: { kicker: 'Подписка на торги', title: 'Сообщим о новом лоте', text: 'Как только на аукционе Японии появится мотоцикл по вашим параметрам, придёт сообщение в Telegram или письмо со ссылкой на лот. Подписка действует месяц, отписаться можно в любой момент.', fields: ['brand', 'model', 'year', 'mileage', 'channel', 'contact'], button: 'Подписаться' },
    review: { kicker: 'Отзыв', title: 'Расскажите о покупке', text: 'Отзыв появится на сайте после проверки модератором.', fields: ['brand', 'model', 'name', 'city', 'review', 'photo'], button: 'Отправить отзыв' }
  };
  function fieldHtml(key, preset) {
    const brands = (window.TK_MOTO?.brands || []).map(b => `<option ${preset.brand === b.name ? 'selected' : ''}>${escHtml(b.name)}</option>`).join('');
    const years = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i);
    return ({
      brand: `<label>Марка<select name="brand"><option value="">Любая</option>${brands}<option>Другая</option></select></label>`,
      model: `<label>Модель<input name="model" maxlength="80" value="${escHtml(preset.model || '')}" placeholder="Начните писать: CB400, MT-09, R1…"></label>`,
      budget: `<label>Бюджет до, ₽<input name="budget" type="number" min="0" step="10000" value="${escHtml(preset.budget || '')}" placeholder="Необязательно"></label>`,
      year: `<label>Год выпуска от<select name="year"><option value="">Любой</option>${years.map(y => `<option>${y}</option>`).join('')}</select></label>`,
      mileage: `<label>Пробег до, км<select name="mileage"><option value="">Любой</option>${[5000, 10000, 20000, 30000, 50000, 100000].map(m => `<option value="${m}">${m.toLocaleString('ru-RU')}</option>`).join('')}</select></label>`,
      comment: `<label>Пожелания<textarea name="comment" maxlength="2000" placeholder="Состояние, цвет, количество, сроки">${escHtml(preset.note || '')}</textarea></label>`,
      question: `<label>Вопрос<textarea name="question" required maxlength="3000"></textarea></label>`,
      review: `<label>Отзыв<textarea name="review" required maxlength="3000" placeholder="Что покупали, как прошла поставка, впечатления"></textarea></label>`,
      name: `<label>Имя<input name="name" required maxlength="80" autocomplete="name"></label>`,
      city: `<label>Город<input name="city" maxlength="80"></label>`,
      contact: `<label>Телефон или Telegram<input name="contact" required maxlength="80" autocomplete="tel" placeholder="+7 900 000 00 00"></label>`,
      photo: `<label>Фото (необязательно)<input name="photo" type="file" accept="image/*"></label>`,
      channel: `<fieldset class="channel-pick"><legend>Куда присылать</legend><label><input type="radio" name="channel" value="telegram" checked><span><b>Telegram</b><small>Фото, цена и кнопка «Открыть лот»</small></span></label><label><input type="radio" name="channel" value="email"><span><b>E-mail</b><small>Письмо с описанием и ссылкой на лот</small></span></label></fieldset>`
    })[key];
  }
  let modal;
  // Строка о приложенном расчёте: менеджер увидит его в заявке вместе с курсом и датой
  function calcLine(id) {
    const D = window.TKDemo; const c = id && D && D.calc && D.calc.get(id);
    if (!c) return '';
    const rub = v => new Intl.NumberFormat('ru-RU').format(Math.round(v)) + ' ₽';
    return `<div class="modal-lot">К заявке приложен расчёт: <b>≈ ${rub(c.result.total)}</b>${c.input.model ? ' · ' + escHtml(c.input.model) : ''}${c.rate_date ? ' · курс на ' + escHtml(c.rate_date.split('-').reverse().join('.')) : ''}</div>`;
  }
  function openModal(kind, preset = {}) {
    const m = MODALS[kind]; if (!m) return;
    if (!modal) {
      modal = document.createElement('dialog'); modal.className = 'market-dialog site-modal';
      modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-modal-close]')) modal.close(); });
      document.body.appendChild(modal);
    }
    const pair = (a, b) => `<div class="form-row">${fieldHtml(a, preset)}${fieldHtml(b, preset)}</div>`;
    let body = ''; const f = [...m.fields];
    while (f.length) { const a = f.shift(); if (['brand', 'year', 'name'].includes(a) && f.length && !['comment', 'question', 'review'].includes(f[0])) body += pair(a, f.shift()); else body += fieldHtml(a, preset); }
    modal.innerHTML = `<button class="dialog-close" type="button" data-modal-close aria-label="Закрыть">×</button><div class="dialog-kicker">/ ${m.kicker}</div><h2>${m.title}</h2><p>${m.text}</p>
      ${preset.lot ? `<div class="modal-lot">Лот: <b>${escHtml(preset.lot)}</b>${preset.title ? ' · ' + escHtml(preset.title) : ''}</div>` : ''}
      ${calcLine(preset.calculation)}
      <form class="market-form" novalidate>${body}
        <label class="modal-consent"><input type="checkbox" name="consent" required><span>Согласен на <a href="${url('legal/consent/')}" target="_blank">обработку персональных данных</a></span></label>
        ${kind === 'review' ? `<label class="modal-consent"><input type="checkbox" name="public_consent" required><span>Согласен на публикацию имени, города и фото вместе с отзывом — <a href="${url('legal/consent-public/')}" target="_blank">согласие на распространение</a></span></label>` : ''}
        <p class="modal-error" role="alert"></p><button class="button primary" type="submit">${m.button}</button></form>
      <div class="form-hint" data-dev="remove">Прототип: данные сохраняются только в этом браузере и видны модератору в личном кабинете.</div>`;
    const form = modal.querySelector('form');
    if (form.model) modelPicker(form.model, { brandSelect: form.brand });
    if (kind === 'subscribe') {
      const contact = form.querySelector('[name="contact"]'); const label = contact.parentElement.firstChild;
      const sync = () => { const mail = form.channel.value === 'email'; label.textContent = mail ? 'Электронная почта' : 'Телефон или Telegram для связи'; contact.placeholder = mail ? 'name@example.ru' : '+7 900 000 00 00 или @username'; contact.type = mail ? 'email' : 'text'; contact.autocomplete = mail ? 'email' : 'tel'; };
      form.addEventListener('change', sync); sync();
    }
    form.onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form)); const err = form.querySelector('.modal-error');
      if (!form.checkValidity()) { err.textContent = 'Заполните обязательные поля.'; return; }
      if (!d.consent) { err.textContent = 'Нужно согласие на обработку данных.'; return; }
      if (kind === 'review' && !d.public_consent) { err.textContent = 'Нужно согласие на публикацию отзыва.'; return; }
      const D = window.TKDemo; if (!D) { err.textContent = 'Форма временно недоступна.'; return; }
      const btn = form.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      try {
        if (kind === 'order') await D.imports.createGuest({ client: 'private', request: [d.brand, d.model].filter(Boolean).join(' ') + (d.comment ? '. ' + d.comment : '') || 'Подбор мотоцикла', contact: d.contact, consent: true, name: d.name, brand: d.brand, model: d.model, budget: d.budget, year: d.year, lot: preset.lot, source: preset.lot ? 'auction_lot' : (preset.calculation ? 'calculator' : 'order_form'), calculation_id: preset.calculation || null });
        if (kind === 'question') await D.inbox.question({ name: d.name, contact: d.contact, text: d.question, page: location.pathname });
        let sub;
        if (kind === 'subscribe') sub = await D.inbox.subscribe({ brand: d.brand, model: d.model, year: d.year, mileage: d.mileage, contact: d.contact, email: d.channel === 'email' ? d.contact : '', channel: d.channel });
        if (kind === 'review') {
          let photo = null; const file = form.querySelector('[name="photo"]').files[0];
          if (file) photo = await shrinkImage(file);
          await D.inbox.review({ brand: d.brand, model: d.model, name: d.name, city: d.city, text: d.review, photo, invite: preset.invite });
        }
        modal.querySelector('form').outerHTML = kind === 'subscribe' ? subscribeDone(sub) : `<div class="modal-done"><b>Спасибо!</b><p>${({ order: 'Заявка принята — менеджер свяжется с вами.', question: 'Вопрос отправлен — ответим в рабочее время.', review: preset.invite ? 'Отзыв о покупке отправлен. После проверки он появится на сайте с отметкой «Покупка подтверждена».' : 'Отзыв отправлен на проверку. После неё он появится на сайте.' })[kind]}</p><button class="button ghost" type="button" data-modal-close>Закрыть</button></div>`;
        if (kind === 'subscribe') bindSubscribeDone(sub);
        document.dispatchEvent(new CustomEvent('tk:submitted', { detail: { kind } }));
      } catch (ex) { err.textContent = ex.userMessage || ex.message; } finally { if (btn && btn.isConnected) btn.disabled = false; }
    };
    if (!modal.open) modal.showModal();
  }
  // Подписка оформлена: для Telegram — один шаг, нажать «Старт» у бота (так бот получает право писать подписчику)
  function subscribeDone(sub) {
    const what = window.TKNotify ? window.TKNotify.describe(sub) : [sub.brand, sub.model].filter(Boolean).join(' ');
    if (sub.channel === 'email') return `<div class="modal-done"><b>Подписка оформлена</b><p>${escHtml(what)}. Когда появится подходящий лот, пришлём письмо на ${escHtml(sub.email)} — с описанием и ссылкой на лот. Отписаться можно по ссылке в каждом письме.</p><button class="button ghost" type="button" data-modal-close>Закрыть</button></div>`;
    const bot = (window.SITE_CONFIG || {}).telegramBot;
    return `<div class="modal-done"><b>Остался один шаг</b><p>${escHtml(what)}. Откройте нашего бота в Telegram и нажмите «Старт» — после этого сообщения о новых лотах будут приходить туда.</p>
      ${bot ? `<a class="button primary" href="https://t.me/${escHtml(bot.replace(/^@/, ''))}?start=${escHtml(sub.link_token)}" target="_blank" rel="noopener">Открыть бота в Telegram</a>` : `<span class="button primary" data-dev="replace">Кнопка «Открыть бота» — после создания бота</span>`}
      <button class="button ghost" type="button" data-demo-link data-dev="remove">Прототип: имитировать «Старт» у бота</button><p class="cab-muted" data-sub-result></p></div>`;
  }
  function bindSubscribeDone(sub) {
    const b = modal.querySelector('[data-demo-link]'); if (!b) return;
    b.onclick = () => { const D = window.TKDemo; try { D.inbox.linkTelegram(sub.link_token); } catch (ex) { modal.querySelector('[data-sub-result]').textContent = ex.userMessage || ex.message; return; } const n = D.inbox.outboxFor(sub.id).length;
      modal.querySelector('[data-sub-result]').innerHTML = `Telegram подключён. ${n ? `Уже нашлось лотов: <b>${n}</b> — сообщения о них отправлены в Telegram. <span data-dev="remove">Прототип: тексты сообщений — в кабинете модератора → «Вопросы и отзывы» → «Отправленные сообщения».</span>` : 'Подходящих лотов пока нет — напишем, когда появятся.'}`; b.remove(); };
  }
  async function shrinkImage(file) {
    const src = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
      const k = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.7);
    } finally { URL.revokeObjectURL(src); }
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-modal]'); if (!t) return;
    e.preventDefault(); openModal(t.dataset.modal, { ...t.dataset });
  });

  // Служебный режим разработки.
  // LAUNCH_MODE = 'production' — служебные пометки скрываются, панель не показывается.
  const LAUNCH_MODE = (window.SITE_CONFIG || {}).launchMode === 'production' ? 'production' : 'development';
  if (LAUNCH_MODE === 'production') {
    root.classList.add('launch-production');
  } else {
    if (storage.get('tk-dev-final') === '1') root.classList.add('dev-final');
    const panel = document.createElement('div');
    panel.className = 'dev-panel';
    panel.setAttribute('role', 'note');
    panel.title = 'Скрытое показывается жёлтой пунктирной рамкой с пометкой «служебное» и пропадает в режиме «Как будет на сайте». Пример: подпункт меню «Модели и марки» (флаг hid в NAV, site-shell.js).';
    panel.innerHTML = '<b>Служебное</b><span class="dev-legend"><i class="dev-remove">уберём</i> <i class="dev-replace">заменим</i></span>' +
      '<button type="button" data-dev-toggle></button><button type="button" class="dev-min" aria-label="Свернуть панель">–</button>';
    const toggle = panel.querySelector('[data-dev-toggle]');
    const minimize = panel.querySelector('.dev-min');
    const sync = () => {
      const final = root.classList.contains('dev-final');
      toggle.textContent = final ? 'Показать служебное' : 'Как будет на сайте';
      toggle.setAttribute('aria-pressed', String(final));
    };
    toggle.addEventListener('click', () => {
      root.classList.toggle('dev-final');
      storage.set('tk-dev-final', root.classList.contains('dev-final') ? '1' : '0');
      sync();
    });
    if (storage.get('tk-dev-panel') === 'min') panel.classList.add('collapsed');
    minimize.addEventListener('click', () => {
      panel.classList.toggle('collapsed');
      minimize.textContent = panel.classList.contains('collapsed') ? '+' : '–';
      storage.set('tk-dev-panel', panel.classList.contains('collapsed') ? 'min' : 'full');
    });
    minimize.textContent = panel.classList.contains('collapsed') ? '+' : '–';
    sync();
    // Нумерация разделов страницы (только в служебном режиме): на странице — 1, 2, 3…; во вкладках — «вкладка.раздел» (2.1, 2.2…)
    const numberSections = () => {
      const main = document.querySelector('main'); if (!main) return;
      const tag = (el, text) => {
        if (!el || el.querySelector(':scope > .dev-num')) return;
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        const b = document.createElement('i'); b.className = 'dev-num'; b.textContent = text; b.setAttribute('aria-hidden', 'true');
        el.insertBefore(b, el.firstChild);
      };
      let n = 0;
      [...main.children].forEach(el => {
        if (el.classList.contains('tab-panel')) return;
        if (el.tagName === 'SECTION' || el.classList.contains('metrics-strip')) { n += 1; tag(el, '№ ' + n); }
      });
      const names = [...document.querySelectorAll('.sect-tabs [data-tab]')].map(a => a.textContent.trim());
      [...main.querySelectorAll(':scope > .tab-panel')].forEach((pnl, i) => {
        const secs = [...pnl.children].filter(c => c.tagName === 'SECTION');
        secs.forEach((sec, j) => tag(sec, 'Вкладка ' + (i + 1) + ' · раздел ' + (i + 1) + '.' + (j + 1)));
        if (!secs.length) tag(pnl, 'Вкладка ' + (i + 1));
      });
      const label = panel.querySelector('.dev-pages') || (() => { const x = document.createElement('span'); x.className = 'dev-pages'; panel.insertBefore(x, panel.querySelector('[data-dev-toggle]')); return x; })();
      const h1 = document.querySelector('main h1');
      label.textContent = (h1 ? h1.textContent.trim().slice(0, 40) + ' · ' : '') + 'разделов: ' + n + (names.length ? ', вкладок: ' + names.length : '');
    };
    document.addEventListener('DOMContentLoaded', numberSections);
    if (document.readyState !== 'loading') numberSections();
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(panel));
    if (document.body) document.body.appendChild(panel);
  }

  // Уведомление о cookie: выбор запоминается ('1' — принять аналитику, '0' — только необходимые).
  // Счётчики (analytics.js) подключаются только после «Принять». Отказ — такой же заметной кнопкой.
  if (storage.get('tk-cookie') !== '1' && storage.get('tk-cookie') !== '0') {
    const bar = document.createElement('div'); bar.className = 'cookie-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Cookie');
    bar.innerHTML = `<p>Сайт использует необходимые cookie, без которых он не работает. С вашего согласия мы также подключим Яндекс Метрику, чтобы понимать, какие разделы полезны. Подробнее — в разделе <a href="${url('legal/cookies/')}">«Файлы cookie»</a> и <a href="${url('legal/privacy/')}">политике обработки данных</a>.</p><button class="button ghost" type="button" data-cookie="1">Принять</button><button class="button ghost" type="button" data-cookie="0">Только необходимые</button>`;
    bar.querySelectorAll('[data-cookie]').forEach(b => b.onclick = () => { storage.set('tk-cookie', b.dataset.cookie); bar.remove(); if (b.dataset.cookie === '1') document.dispatchEvent(new CustomEvent('tk:consent')); });
    const put = () => { document.body.appendChild(bar); const sz = () => document.documentElement.style.setProperty('--cookie-h', bar.offsetHeight + 'px'); sz(); addEventListener('resize', sz); };
    if (document.body) put(); else document.addEventListener('DOMContentLoaded', put);
  }
  // Кнопка «Изменить настройки cookie» (legal/cookies/): сбросить выбор и показать уведомление снова
  document.addEventListener('click', e => { if (e.target.closest('[data-cookie-reset]')) { storage.remove('tk-cookie'); location.reload(); } });

  // Адрес объявления. На сервере — постоянный: /market/auto/subaru/levorg/100245/ (правила слагов — как в server/lib/urls.mjs).
  // В превью без сервера и у черновиков без номера — market/item/?id=…
  const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
    с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  const marketSlug = s => String(s || '').toLowerCase().replace(/[а-яё]/g, ch => TR[ch] ?? '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'model';
  const KIND_SLUG = { car: 'auto', moto: 'moto' };
  const serverMode = document.documentElement.dataset.backend === 'server';
  const marketPath = (kind, brand, model) => '/market/' + (KIND_SLUG[kind] ? KIND_SLUG[kind] + '/' : '') + (brand ? marketSlug(brand) + '/' : '') + (brand && model ? marketSlug(model) + '/' : '');
  const listingUrl = l => serverMode && l && l.public_no && KIND_SLUG[l.kind || 'moto'] && l.brand && l.model && l.status === 'published'
    ? marketPath(l.kind || 'moto', l.brand, l.model) + l.public_no + '/'
    : url('market/item/') + '?id=' + encodeURIComponent(l ? l.id : '');

  // Страница салона: на сервере — /market/salon/<название>-<начало id>/ (как salonPath в server/lib/urls.mjs), в превью — market/salon/?id=…
  const salonUrl = d => serverMode ? '/market/salon/' + marketSlug(d.public_name || 'salon') + '-' + String(d.id).slice(0, 8) + '/' : url('market/salon/') + '?id=' + encodeURIComponent(d.id);

  window.TK = { salonUrl, searchModels, modelPicker, fillRelated, storage, devMode: LAUNCH_MODE !== 'production', url, link, esc: escHtml, openModal, root: ROOT, listingUrl, marketPath, serverMode, KIND_SLUG };
})();

/* ===== Версия для телефона (до 700 px). Компьютерная версия не меняется. =====
   • «Показать ещё» у длинных списков: лишние элементы получают класс m-hide (он действует только на телефоне).
   • Подвал: колонки ссылок сворачиваются.
   • Нижняя панель «Позвонить · Заявка», кнопка «Наверх», плавающее меню разделов на странице модели. */
(function () {
  const MQ = window.matchMedia('(max-width: 700px)');
  const C = (window.TK_SITE_CONTENT || {}).contacts || {};
  const MORE = [
    // [контейнер, сколько показывать за раз, подпись, что считать элементом, после чего ставить кнопку]
    ['#lot-grid', 6, 'Показать ещё лоты'],
    ['#budget-list', 10, 'Показать ещё модели'],
    ['#listing-grid', 6, 'Показать ещё объявления'],
    ['.model-tiles', 4, 'Ещё модели этого класса'],
    ['.price-table tbody', 5, 'Показать все годы', null, '.table-wrap'],
    ['#moto-list', 20, 'Показать ещё модели', '[data-row]'],
    ['#review-grid', 4, 'Показать ещё отзывы']
  ];
  const state = new Map();
  function items(el, cfg) { return [...el.children].filter(c => (cfg.item ? c.matches(cfg.item) : true) && !c.hidden && !c.hasAttribute('data-more-btn')); }
  function apply(el) {
    const cfg = state.get(el); if (!cfg) return;
    const list = items(el, cfg);
    [...el.children].forEach(c => c.classList.remove('m-hide'));
    list.forEach((c, i) => { if (i >= cfg.shown) c.classList.add('m-hide'); });
    if (el.id === 'moto-list') [...el.querySelectorAll('[data-brand-head]')].forEach(h => h.classList.toggle('m-hide', !list.some(r => !r.classList.contains('m-hide') && r.dataset.brandOf === h.dataset.brandHead)));
    const rest = list.length - cfg.shown;
    cfg.btn.hidden = rest <= 0;
    cfg.btn.textContent = `${cfg.label} · ещё ${rest > cfg.step ? cfg.step + ' из ' + rest : rest}`;
  }
  function setup(el, [_, step, label, item, anchor]) {
    if (state.has(el)) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'button ghost m-more'; btn.setAttribute('data-more-btn', '');
    const after = (anchor && el.closest(anchor)) || el; after.insertAdjacentElement('afterend', btn);
    const cfg = { step, label, item, shown: step, btn }; state.set(el, cfg);
    btn.addEventListener('click', () => { cfg.shown += step; apply(el); });
    new MutationObserver(muts => { if (muts.some(m => m.type === 'childList')) { cfg.shown = step; apply(el); } }).observe(el, { childList: true });
    apply(el);
  }
  function scan() { MORE.forEach(c => document.querySelectorAll(c[0]).forEach(el => setup(el, c))); }
  // Списки, которые страница фильтрует атрибутом hidden (без перерисовки), вызывают это сами.
  function refresh(el) { const cfg = state.get(el); if (cfg) { cfg.shown = cfg.step; apply(el); } }

  function footer() {
    document.querySelectorAll('.footer-top > div:not(.footer-brand):not(.footer-contacts) > h4').forEach(h => {
      if (h.dataset.fold) return; h.dataset.fold = '1';
      h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', 'false');
      const toggle = () => { const open = h.parentElement.classList.toggle('m-open'); h.setAttribute('aria-expanded', String(open)); };
      h.addEventListener('click', () => { if (MQ.matches) toggle(); });
      h.addEventListener('keydown', e => { if (MQ.matches && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(); } });
    });
  }
  const telHref = v => { const d = String(v || '').replace(/[^\d+]/g, ''); return 'tel:' + (d.startsWith('8') ? '+7' + d.slice(1) : d); };
  function bar() {
    if (document.querySelector('.m-bar') || document.body.classList.contains('cabinet-page')) return;
    const phone = C.phone || ((C.managers || [])[0] || {}).phone;
    const tg = String(C.telegram || '').replace(/^@/, '');
    const nav = document.createElement('nav'); nav.className = 'm-bar'; nav.setAttribute('aria-label', 'Быстрая связь');
    nav.innerHTML = (phone ? `<a href="${telHref(phone)}"><b>☎</b>Позвонить</a>` : '')
      + (tg ? `<a href="https://t.me/${tg}" target="_blank" rel="noopener"><b>✈</b>Telegram</a>` : '')
      + `<button type="button" data-modal="order"><b>✎</b>Заявка</button>`;
    document.body.appendChild(nav);
    const up = document.createElement('a'); up.className = 'm-top'; up.href = '#top'; up.setAttribute('aria-label', 'Наверх'); up.textContent = '↑';
    up.addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    document.body.appendChild(up);
    const onScroll = () => up.classList.toggle('on', window.scrollY > window.innerHeight * 1.5);
    let upFrame = 0; window.addEventListener('scroll', () => { if (!upFrame) upFrame = requestAnimationFrame(() => { upFrame = 0; onScroll(); }); }, { passive: true }); onScroll();
  }
  function tabs() {
    const nav = document.querySelector('.page-tabs'); if (!nav || document.querySelector('.page-tabs.m-float')) return;
    const fl = nav.cloneNode(true); fl.classList.add('m-float'); fl.removeAttribute('aria-label'); fl.setAttribute('aria-hidden', 'true');
    fl.querySelectorAll('a').forEach(a => a.tabIndex = -1);
    document.body.appendChild(fl);
    new IntersectionObserver(([e]) => fl.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(nav);
  }
  function init() { scan(); footer(); bar(); tabs(); setTimeout(scan, 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TK = Object.assign(window.TK || {}, { moreRefresh: refresh, moreScan: scan });
})();

/* ДОРОГА-ПРОКРУТКА (компьютер, шире 700px).
   Справа — асфальтовая дорога с разметкой, вместо обычной полосы прокрутки; мотоцикл — ползунок.
   Мотоцикл едет туда, куда листают (вниз — носом вниз, вверх — разворачивается), разметка бежит навстречу.
   Его можно тянуть мышью, щелчок по дороге переносит в это место. Мотоцикл — assets/bike-down-*.png (едет вниз) и bike-up-*.png (едет вверх), white — тёмная тема, dark — светлая;
   свет фары — assets/bike-light.png (тёмная тема, пока листают), стоп-сигнал — когда прокрутка остановилась. */
(function () {
  'use strict';
  const WIDE = window.matchMedia('(min-width: 701px)');
  const CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
  let road = null, bike = null, dash = null, lastY = window.scrollY, dir = 1, ticking = false, drag = null, idle = 0;
  let marks = null, sections = [], active = -1;
  const max = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  let prevY = window.scrollY;
  function place() {
    ticking = false;
    if (!road) return;
    const m = max();
    road.hidden = m < 40;
    document.documentElement.classList.toggle('has-road', !road.hidden);
    if (road.hidden) return;
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 1) dir = y > lastY ? 1 : -1;
    lastY = y;
    const travel = road.clientHeight - bike.offsetHeight;
    prevY = y;
    bike.style.transform = `translateY(${Math.round(travel * Math.min(1, y / m))}px)`;
    bike.classList.toggle('up', dir < 0);
    if (!CALM.matches) dash.style.backgroundPositionY = `${Math.round(-y * 0.6)}px`;
    // подсветка ближайшего раздела
    if (marks && sections.length) {
      let n = 0;
      for (let i = 0; i < sections.length; i++) if (sections[i].top <= y + window.innerHeight * 0.35) n = i;
      if (n !== active) {
        active = n;
        const kids = marks.children;
        for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('on', i === n);
      }
    }
  }
  // метки разделов на полосе: где мы сейчас по длине страницы
  function placeMarks() {
    if (!marks) return;
    const m = max(); if (!m) return;
    sections = Array.prototype.slice.call(document.querySelectorAll('main > section[id], main > div[id].section'))
      .map(function (s) { return { top: s.getBoundingClientRect().top + window.scrollY }; })
      .filter(function (s) { return s.top > 80; });
    // положение задаётся через CSSOM, а не атрибутом style: так его не блокирует политика безопасности (CSP)
    marks.innerHTML = sections.map(function () { return '<i></i>'; }).join('');
    Array.prototype.forEach.call(marks.children, function (el, i) {
      el.style.top = (Math.min(1, sections[i].top / (m + window.innerHeight)) * 100).toFixed(2) + '%';
    });
    active = -1;
  }
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(place); } };
  // Едем — горит фара; остановились — загорается стоп-сигнал
  const onScroll = () => { queue(); if (!road) return; road.classList.add('moving'); clearTimeout(idle); idle = setTimeout(() => road && road.classList.remove('moving'), 220); };
  const scrollToPointer = (clientY, smooth) => {
    const r = road.getBoundingClientRect(), h = bike.offsetHeight;
    const p = Math.min(1, Math.max(0, (clientY - r.top - h / 2) / (r.height - h)));
    window.scrollTo({ top: p * max(), behavior: smooth && !CALM.matches ? 'smooth' : 'instant' });
  };
  function build() {
    if (road || !WIDE.matches || document.body.classList.contains('cabinet-print')) return;
    road = document.createElement('div');
    road.className = 'road'; road.setAttribute('aria-hidden', 'true');
    road.innerHTML = '<div class="road-dash"></div><div class="road-marks"></div><div class="road-bike"><i class="bike-glow"></i><i class="bike-shape"></i><i class="bike-tail"></i></div>';
    document.body.appendChild(road);
    bike = road.querySelector('.road-bike'); dash = road.querySelector('.road-dash'); marks = road.querySelector('.road-marks');
    placeMarks();
    bike.addEventListener('pointerdown', e => { drag = { id: e.pointerId }; bike.setPointerCapture(e.pointerId); road.classList.add('drag'); e.preventDefault(); });
    bike.addEventListener('pointermove', e => { if (drag && drag.id === e.pointerId) scrollToPointer(e.clientY, false); });
    const end = e => { if (drag && drag.id === e.pointerId) { drag = null; road.classList.remove('drag'); } };
    bike.addEventListener('pointerup', end); bike.addEventListener('pointercancel', end);
    road.addEventListener('click', e => { if (!bike.contains(e.target)) scrollToPointer(e.clientY, true); });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { placeMarks(); queue(); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { placeMarks(); queue(); }).observe(document.body);
    place();
  }
  function remove() {
    if (!road) return;
    road.remove(); road = bike = dash = null;
    document.documentElement.classList.remove('has-road');
    window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', queue);
  }
  const sync = () => (WIDE.matches ? build() : remove());
  (WIDE.addEventListener ? WIDE.addEventListener('change', sync) : WIDE.addListener(sync));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();

/* Мобильная версия: этапы работы раскрываются по нажатию */
document.addEventListener('click', function (e) {
  var li = e.target.closest && e.target.closest('.steps li');
  if (!li || !window.matchMedia('(max-width:700px)').matches) return;
  var open = li.classList.toggle('open');
  li.setAttribute('aria-expanded', open ? 'true' : 'false');
});

/* Параллакс слоёв: элементы с data-par двигаются медленнее страницы, поэтому сцена кажется глубокой.
   data-par      — коэффициент отставания (0.18 = отстаёт на 18 % прокрутки);
   data-par-max  — предел смещения в пикселях, чтобы слой не уехал из своей сцены;
   data-par-mode — "top" (считаем от верха страницы: первый экран) или "pass" (пока сцена проходит экран);
   сцена         — ближайший [data-par-scene] или родитель.
   Один пересчёт на страницу внутри requestAnimationFrame, только для видимых сцен.
   При системной настройке «уменьшить движение» слои стоят на месте, на узких экранах амплитуда вдвое меньше. */
(function () {
  const nodes = Array.prototype.slice.call(document.querySelectorAll('[data-par]'));
  if (!nodes.length || !window.matchMedia) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const layers = nodes.map(function (el) {
    return {
      el: el,
      scene: el.closest('[data-par-scene]') || el.parentElement,
      k: parseFloat(el.dataset.par) || 0.1,
      max: parseFloat(el.dataset.parMax) || 120,
      mode: el.dataset.parMode === 'pass' ? 'pass' : 'top',
      base: el.dataset.parScale ? parseFloat(el.dataset.parScale) : 0,
      zoom: el.dataset.parZoom ? parseFloat(el.dataset.parZoom) : 0,
      zoomMs: parseFloat(el.dataset.parZoomMs) || 1400,
      fade: parseFloat(el.dataset.parFade) || 0,
      scale: el.dataset.parScale ? ' scale(' + parseFloat(el.dataset.parScale) + ')' : ''
    };
  });
  let frame = 0, running = false, zoomStart = 0, zooming = false, zoomMs = 1400;

  function draw() {
    frame = 0;
    const vh = window.innerHeight;
    // при загрузке кадр за 1,4 с отъезжает от лёгкого приближения к обычному размеру и дальше стоит
    let t = 1;
    if (zooming) {
      t = Math.min(1, (performance.now() - zoomStart) / zoomMs);
      if (t >= 1) zooming = false;
    }
    const ease = 1 - Math.pow(1 - t, 3);
    const scale = window.innerWidth < 700 ? 0.5 : 1;
    for (const l of layers) {
      if (!l.scene) continue;
      const box = l.scene.getBoundingClientRect();
      if (box.bottom < -240 || box.top > vh + 240) continue;      // сцена далеко — не трогаем
      const h = box.height || vh;
      let shift;
      if (l.mode === 'top') {
        // движение начинается с первого пикселя прокрутки
        // k > 0 — слой отстаёт (едет вниз), k < 0 — уходит быстрее страницы (едет вверх)
        const scrolled = Math.max(0, -box.top);
        shift = Math.min(l.max, scrolled * Math.abs(l.k)) * (l.k < 0 ? -1 : 1);
        // data-par-fade: слой гаснет, пока сцена уходит (0.75 — полностью к 75 % её высоты)
        if (l.fade) l.el.style.opacity = Math.max(0, 1 - scrolled / (h * l.fade)).toFixed(3);
      } else {
        const passed = (vh - box.top) / (vh + h);               // 0 — только появилась снизу, 1 — ушла вверх
        shift = Math.max(-l.max, Math.min(l.max, (Math.min(1, Math.max(0, passed)) - 0.5) * 2 * l.k * h));
      }
      shift *= scale;
      const sc = l.zoom ? ' scale(' + ((l.base || 1) + l.zoom * (1 - ease)).toFixed(4) + ')' : l.scale;
      l.el.style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)' + sc;
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(draw); }
  function zoomLoop() { if (!zooming) return; schedule(); requestAnimationFrame(zoomLoop); }
  function stop() {
    if (!running) return;
    running = false;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    layers.forEach(function (l) { l.el.style.transform = l.scale ? l.scale.trim() : ''; l.el.style.willChange = ''; l.el.style.opacity = ''; });
  }
  function start() {
    if (running) return;
    running = true;
    layers.forEach(function (l) { l.el.style.willChange = 'transform'; });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    if (layers.some(function (l) { return l.zoom; })) { zoomMs = Math.max.apply(null, layers.map(function (l) { return l.zoom ? l.zoomMs : 0; })); zoomStart = performance.now(); zooming = true; zoomLoop(); }
    schedule();
  }
  function apply() { calm.matches ? stop() : start(); }
  (calm.addEventListener ? calm.addEventListener('change', apply) : calm.addListener(apply));
  apply();
})();

/* Полоса прогресса страницы и счётчики.
   Линия вверху показывает, сколько страницы пройдено (появляется после 120 px прокрутки).
   Числа в сводках досчитываются один раз, когда блок входит в экран.
   И то и другое отключается при системном «уменьшить движение». */
(function () {
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (document.body.classList.contains('cabinet-print')) return;

  const line = document.createElement('i');
  line.className = 'scroll-progress'; line.setAttribute('aria-hidden', 'true');
  document.body.appendChild(line);
  let frame = 0;
  function draw() {
    frame = 0;
    const m = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    line.style.transform = 'scaleX(' + Math.min(1, y / m).toFixed(4) + ')';
    line.style.opacity = y > 120 ? '1' : '0';
  }
  window.addEventListener('scroll', function () { if (!frame) frame = requestAnimationFrame(draw); }, { passive: true });
  window.addEventListener('resize', draw);
  draw();

  // Счётчики: 0 → настоящее значение за 900 мс, один раз на элемент
  if (!('IntersectionObserver' in window) || (calm && calm.matches)) return;
  const fmt = new Intl.NumberFormat('ru-RU');
  const seen = new WeakSet();
  const io = new IntersectionObserver(function (items) {
    items.forEach(function (it) {
      if (!it.isIntersecting || seen.has(it.target)) return;
      const el = it.target;
      const raw = el.textContent.replace(/ /g, ' ').trim();
      const m = raw.match(/^([\d  ]+)(.*)$/);              // только то, что начинается с числа
      if (!m) return;
      const end = Number(m[1].replace(/[^\d]/g, '')); const tail = m[2];
      if (!end || end < 10) return;
      seen.add(el);
      const t0 = performance.now();
      (function step(now) {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = fmt.format(Math.round(end * (1 - Math.pow(1 - p, 3)))) + tail;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.6 });
  function watch() { document.querySelectorAll('.lot-summary b, .market-metrics b').forEach(function (el) { io.observe(el); }); }
  watch();
  // значения появляются после загрузки данных — пересматриваем ещё раз
  setTimeout(watch, 1200);
})();


/* Карточки мотоциклов (лоты, объявления, склад): раскрываются сверху вниз, как откидная крышка,
   когда поднимаются на 12 % экрана. Карточки, которые сайт дорисовывает позже (фильтры, подгрузка),
   подхватываются наблюдателем DOM. Соседи по ряду идут с задержкой — волной слева направо. */
(function () {
  if (!('IntersectionObserver' in window) || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const CARD_START_MS = 260;   // пауза перед началом анимации карточки
  const SEL = '.lot-card,.listing-card,.stock-card,.photo-grid figure,.audience-photo,main figure';
  function show(shown) {
    shown.sort(function (a, b) { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    shown.forEach(function (el, i) {
      io.unobserve(el);
      el.style.transitionDelay = (CARD_START_MS + Math.min(i, 5) * 90) + 'ms';
      el.classList.add('card-in');
      const done = function (e) { if (e && (e.propertyName !== 'transform' || (e.target !== el && !(el.matches('figure,.audience-photo') && el.contains(e.target))))) return; el.classList.remove('card-fx', 'card-in'); el.style.transitionDelay = ''; el.removeEventListener('transitionend', done); };
      el.addEventListener('transitionend', done);
      setTimeout(done, 2400 + CARD_START_MS + i * 120);
    });
  }
  const io = new IntersectionObserver(function (entries) {
    show(entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; }));
  }, { threshold: 0, rootMargin: '0px 0px -' + (window.TK_TRIGGER_PX || 160) + 'px 0px' });
  function arm(root) {
    const list = root.matches && root.matches(SEL) ? [root] : root.querySelectorAll ? root.querySelectorAll(SEL) : [];
    Array.prototype.forEach.call(list, function (el) {
      if (el.dataset.fx) return;
      el.dataset.fx = '1';
      el.classList.add('card-fx');
      io.observe(el);
    });
    // всё, что уже на экране при загрузке/перерисовке списка, показываем сразу (не ждём прокрутки)
    requestAnimationFrame(function () {
      show(Array.prototype.filter.call(document.querySelectorAll('.card-fx:not(.card-in)'), function (el) {
        const r = el.getBoundingClientRect(); return r.top < innerHeight - 8 && r.bottom > 0;
      }));
    });
  }
  arm(document);
  var cardBottomFrame = 0;
  addEventListener('scroll', function () {
    if (cardBottomFrame) return;
    cardBottomFrame = requestAnimationFrame(function () { cardBottomFrame = 0; cardBottom(); });
  }, { passive: true });
  function cardBottom() {
    if (innerHeight + scrollY < document.documentElement.scrollHeight - 6) return;
    document.querySelectorAll('.card-fx:not(.card-in)').forEach(function (el, i) { io.unobserve(el); el.style.transitionDelay = (CARD_START_MS + Math.min(i, 6) * 120) + 'ms'; el.classList.add('card-in'); setTimeout(function () { el.classList.remove('card-fx', 'card-in'); el.style.transitionDelay = ''; }, 2400 + CARD_START_MS + i * 120); });
  }
  var armQueue = [], armFrame = 0;
  new MutationObserver(function (muts) {
    muts.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) armQueue.push(n); }); });
    if (armQueue.length && !armFrame) armFrame = requestAnimationFrame(function () {
      armFrame = 0; var q = armQueue; armQueue = [];
      q.forEach(function (n) { if (n.isConnected) arm(n); });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();

/* Знак в шапке поворачивается при прокрутке; реклама (см. SITE_CONFIG.ads) */
(function () {
  var mark = document.querySelector('.brand-mark');
  if (mark && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var t = 0;
    var upd = function () { t = 0; mark.style.setProperty('--tk-ang', (window.scrollY * 0.12).toFixed(1)); };
    addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.ads) || {};
  var demo = /[?&]ads=demo\b/.test(location.search);
  if (!cfg.enabled && !demo) return;
  var items = (cfg.items || []).slice();
  if (demo) items.push({ slot: 'home-mid', advertiser: 'ООО «Пример»', inn: '0000000000', erid: 'demo', title: 'Здесь может быть реклама партнёра', text: 'Одна строка текста и ссылка. Аккуратно, без анимации и всплывающих окон.', cta: 'Подробнее', href: '#', demo: true });
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var today = new Date().toISOString().slice(0, 10);
  Array.prototype.forEach.call(document.querySelectorAll('[data-ad-slot]'), function (el) {
    var it = items.filter(function (i) { return i.slot === el.getAttribute('data-ad-slot') && (!i.until || i.until >= today) && i.advertiser && i.inn && i.erid && i.href; })[0];
    if (!it) return;
    /* без рекламодателя, ИНН, erid и ссылки объявление не показывается: так требует закон о рекламе */
    var meta = '<div class="ad-meta">Реклама · ' + esc(it.advertiser) + (it.inn ? ' · ИНН ' + esc(it.inn) : '') + (it.erid ? ' · erid: ' + esc(it.erid) : '') + '</div>';
    var cta = '<i>' + esc(it.cta || 'Подробнее') + '</i>';
    var link = function (inner) { return '<a class="ad-body" href="' + esc(it.href) + '" target="_blank" rel="sponsored noopener nofollow">' + inner + '</a>'; };
    var txt = '<span><b>' + esc(it.title) + '</b>' + (it.text ? '<small>' + esc(it.text) + '</small>' : '') + '</span>';
    if (it.video) {
      /* видео: без автозапуска и без звука по умолчанию, играет только по нажатию */
      el.className = (el.className + ' ad-has-video').trim();
      el.innerHTML = meta + '<div class="ad-video"><video src="' + esc(it.video) + '"' + (it.poster ? ' poster="' + esc(it.poster) + '"' : '') + ' controls preload="none" playsinline></video></div>' + link(txt + cta);
    } else {
      el.innerHTML = meta + link((it.image ? '<img src="' + esc(it.image) + '" alt="" loading="lazy">' : '') + txt + cta);
    }
    el.hidden = false;
  });
})();

/* Вкладки внутри страницы (nav[data-tabs] + .tab-panel[data-panel]), скрытие разделов без материалов, фото раскрепления */
(function () {
  var C = window.TK_SITE_CONTENT || {};
  var prot = (C.protection || []).filter(function (x) { return x && x.photo; });
  if (prot.length) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-protection]'), function (sec) {
      var grid = sec.querySelector('.photo-grid'); if (!grid) return;
      var u = (window.TK && window.TK.url) || function (p) { return p; };
      // подписи из разметки страницы сохраняем: на «Как работаем» в них пояснения к фото
      var caps = Array.prototype.map.call(grid.querySelectorAll('figcaption'), function (c) { return c.outerHTML; });
      grid.innerHTML = prot.map(function (x, i) {
      var src = u(x.photo), m = /^(.*)\.(jpe?g|png)$/i.exec(src), alt = String(x.title || '').replace(/"/g, '&quot;');
      var img = '<img src="' + src + '" alt="' + alt + '" width="1076" height="592" loading="lazy">';
      var cap = caps[i] || '';
      if (!m) return '<figure class="reveal visible">' + img + cap + '</figure>';
      var set = function (ext) { return m[1] + '-480.' + ext + ' 480w, ' + m[1] + '-800.' + ext + ' 800w, ' + m[1] + '.' + ext + ' 1200w'; };
      var sizes = '(max-width:700px) 92vw, 33vw';
      return '<figure class="reveal visible"><picture><source type="image/avif" srcset="' + set('avif') + '" sizes="' + sizes + '"><source type="image/webp" srcset="' + set('webp') + '" sizes="' + sizes + '">' + img + '</picture>' + cap + '</figure>';
    }).join('');
      sec.removeAttribute('data-dev-empty');
    });
  }
  var bar = document.querySelector('nav[data-tabs]');
  if (!bar) return;
  var tabs = Array.prototype.slice.call(bar.querySelectorAll('[data-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.tab-panel'));
  var keys = tabs.map(function (t) { return t.getAttribute('data-tab'); });
  document.documentElement.classList.add('has-tabs');
  function pick() {
    var h = decodeURIComponent(location.hash.slice(1)), key = keys[0];
    if (h.indexOf('invite-') === 0 && keys.indexOf('reviews') > -1) key = 'reviews';
    else if (keys.indexOf(h) > -1) key = h;
    else if (h) { var el = document.getElementById(h); var pn = el && el.closest('.tab-panel'); if (pn) key = pn.getAttribute('data-panel'); }
    tabs.forEach(function (t) { var on = t.getAttribute('data-tab') === key; t.classList.toggle('active', on); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'); });
    panels.forEach(function (p) { p.classList.toggle('active', p.getAttribute('data-panel') === key); });
    if (h && keys.indexOf(h) < 0) { var t2 = document.getElementById(h); if (t2) setTimeout(function () { t2.scrollIntoView(); }, 30); }
  }
  bar.addEventListener('click', function (e) {
    var a = e.target.closest('[data-tab]'); if (!a) return; e.preventDefault();
    history.replaceState(null, '', '#' + a.getAttribute('data-tab')); pick();
  });
  window.addEventListener('hashchange', pick);
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute('data-tab')) return;
    var id = a.getAttribute('href').slice(1); if (id && (keys.indexOf(id) > -1 || document.getElementById(id))) setTimeout(pick, 0);
  });
  pick();
})();

/* «Наверх» в подвале: шапка закреплена (position:fixed), поэтому переход по якорю #top ничего не прокручивал — крутим страницу сами */
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href="#top"],a.to-top'); if (!a) return;
  e.preventDefault();
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  var h = document.getElementById('top'); if (h && h.focus) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
});

/* Фон страницы (бумага васи) — отдельный закреплённый слой, который едет медленнее страницы (55 % скорости).
   Двигается только transform на видеокарте, без перерисовки фона, поэтому без рывков. */
(function () {
  if (!document.body || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var layer = document.createElement('div'); layer.className = 'bg-washi'; layer.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(layer, document.body.firstChild); document.body.classList.add('has-bg-layer');
  var K = 0.55, TILE = 640, frame = 0;   // K — доля скорости страницы
  function draw() { frame = 0; var y = (-window.scrollY * K) % TILE; if (y < 0) y += TILE; layer.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)'; }
  addEventListener('scroll', function () { if (!frame) frame = requestAnimationFrame(draw); }, { passive: true });
  draw();
})();


/* Плавная прокрутка колёсиком: мелкие «щелчки» колёсика складываются в цель,
   а страница к ней плавно приближается — микродвижения не дёргают страницу. */
(function () {
  'use strict';
  if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;
  const root = document.documentElement;
  let target = window.scrollY, cur = window.scrollY, raf = 0, last = 0, prevT = 0;
  const EASE = 0.075, MAXSTEP = 160;   // доля пути за кадр при 60 Гц; потолок одного «щелчка»
  function maxY() { return Math.max(0, root.scrollHeight - window.innerHeight); }
  function inScrollable(el, dy) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
      if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
    }
    return false;
  }
  function tick(t) {
    const dt = Math.min(64, prevT ? t - prevT : 16.7); prevT = t;
    const k = 1 - Math.pow(1 - EASE, dt / 16.7);          // не зависит от частоты кадров
    const d = target - cur;
    if (Math.abs(d) < 0.5) { cur = target; raf = 0; prevT = 0; } else { cur += d * k; raf = requestAnimationFrame(tick); }
    window.scrollTo({ top: Math.round(cur), behavior: 'instant' });
    last = window.scrollY;
  }
  window.addEventListener('wheel', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (document.querySelector('dialog[open]')) return;
    if (inScrollable(e.target, e.deltaY)) return;
    let dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1);
    dy = Math.max(-MAXSTEP, Math.min(MAXSTEP, dy));
    if (!raf) { cur = target = window.scrollY; }
    target = Math.max(0, Math.min(maxY(), target + dy));
    e.preventDefault();
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - last) > (raf ? 120 : 2)) { cur = target = window.scrollY; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  }, { passive: true });
})();

/* Курсор «мото»: винглет, тормозной диск на ссылках/кнопках, свеча на тексте, звезда при прокрутке. Только для мыши; цвета по теме — в brand.css (v54). */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var box = document.createElement('div');
  box.id = 'moto-cursor'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<svg width="0" height="0" class="svg-defs" aria-hidden="true"><defs><linearGradient id="mcSteel" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#F8FAFC"/><stop offset="50%" stop-color="#94A3B8"/><stop offset="100%" stop-color="#475569"/></linearGradient><linearGradient id="mcGold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FDE047"/><stop offset="50%" stop-color="#EAB308"/><stop offset="100%" stop-color="#A16207"/></linearGradient><linearGradient id="mcRed" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FB7185"/><stop offset="50%" stop-color="#E11D48"/><stop offset="100%" stop-color="#9F1239"/></linearGradient></defs></svg><svg class="mc-state mc-default mc-hotspot active" viewBox="0 0 32 32" fill="none"><path class="mc-wing-base" d="M3 3L26 12.5L16 16.5L12 26.5L3 3Z" stroke-width="1.4" stroke-linejoin="round"/><path class="mc-wing-sub" d="M3 3L16 16.5L12 26.5L3 3Z"/><path d="M4.5 4.2L23.5 12.2L16.2 15.2L4.5 4.2Z" fill="url(#mcRed)"/><circle cx="13.5" cy="14" r="1.1" fill="#CBD5E1"/></svg><svg class="mc-state mc-pointer" viewBox="0 0 32 32" fill="none"><circle class="mc-halo" cx="16" cy="16" r="13.5" stroke-width="2"/><circle cx="16" cy="16" r="12.5" fill="#1E293B" stroke="url(#mcSteel)" stroke-width="3.2"/><g fill="#09090B"><circle cx="16" cy="3.5" r="0.75"/><circle cx="22.2" cy="5.2" r="0.75"/><circle cx="26.8" cy="9.8" r="0.75"/><circle cx="28.5" cy="16" r="0.75"/><circle cx="26.8" cy="22.2" r="0.75"/><circle cx="22.2" cy="26.8" r="0.75"/><circle cx="16" cy="28.5" r="0.75"/><circle cx="9.8" cy="26.8" r="0.75"/><circle cx="5.2" cy="22.2" r="0.75"/><circle cx="3.5" cy="16" r="0.75"/><circle cx="5.2" cy="9.8" r="0.75"/><circle cx="9.8" cy="5.2" r="0.75"/></g><circle cx="16" cy="16" r="6.5" stroke="#64748B" stroke-width="1.5"/><path d="M16 9.5V22.5M9.5 16H22.5M11.4 11.4L20.6 20.6M20.6 11.4L11.4 20.6" stroke="#94A3B8" stroke-width="1.2"/><circle cx="16" cy="8.2" r="1.1" fill="url(#mcGold)"/><circle cx="23.8" cy="16" r="1.1" fill="url(#mcGold)"/><circle cx="16" cy="23.8" r="1.1" fill="url(#mcGold)"/><circle cx="8.2" cy="16" r="1.1" fill="url(#mcGold)"/><circle cx="16" cy="16" r="2.8" fill="#09090B" stroke="#CBD5E1" stroke-width="1"/><g class="mc-caliper"><path d="M18.5 1.8C24.5 3.2 28.8 7.5 30.2 13.5L24.2 15C23.2 10.8 20.8 8.4 16.8 7.4L18.5 1.8Z" fill="url(#mcRed)" stroke="#09090B" stroke-width="0.9"/><circle cx="21.5" cy="6.2" r="1.4" fill="#18181B" stroke="#FCA5A5" stroke-width="0.6"/><circle cx="25.8" cy="10.5" r="1.4" fill="#18181B" stroke="#FCA5A5" stroke-width="0.6"/></g></svg><svg class="mc-state mc-text" viewBox="0 0 32 32" fill="none"><rect x="14.5" y="2" width="3" height="3.5" rx="0.8" fill="url(#mcSteel)" stroke="#09090B" stroke-width="0.7"/><rect x="13.2" y="5.5" width="5.6" height="9.5" rx="1.2" fill="#F8FAFC" stroke="#334155" stroke-width="0.8"/><line x1="13.2" y1="8" x2="18.8" y2="8" stroke="#94A3B8" stroke-width="1"/><line x1="13.2" y1="10.5" x2="18.8" y2="10.5" stroke="#94A3B8" stroke-width="1"/><line x1="13.2" y1="13" x2="18.8" y2="13" stroke="#E11D48" stroke-width="1.1"/><rect x="12" y="15" width="8" height="4.5" rx="0.6" fill="url(#mcSteel)" stroke="#09090B" stroke-width="0.8"/><rect x="13.8" y="19.5" width="4.4" height="6" fill="#64748B" stroke="#09090B" stroke-width="0.7"/><path d="M13.8 21L18.2 21.8M13.8 23L18.2 23.8M13.8 25L18.2 25.5" stroke="#CBD5E1" stroke-width="0.8"/><path d="M17.5 25.5V28.5H15.2" stroke="#94A3B8" stroke-width="1.3" stroke-linecap="round"/><circle class="mc-spark" cx="16" cy="27.2" r="2.4" fill="#38BDF8"/></svg><svg class="mc-state mc-scroll" id="mc-scroll-icon" viewBox="0 0 32 32" fill="none"><path d="M16 1.5L17.4 4.2L20.3 2.3L20.8 5.3L24.1 4.4L23.6 7.4L27 7.6L25.6 10.3L28.8 11.6L26.6 13.7L29.2 16L26.6 18.3L28.8 20.4L25.6 21.7L27 24.4L23.6 24.6L24.1 27.6L20.8 26.7L20.3 29.7L17.4 27.8L16 30.5L14.6 27.8L11.7 29.7L11.2 26.7L7.9 27.6L8.4 24.6L5 24.4L6.4 21.7L3.2 20.4L5.4 18.3L2.8 16L5.4 13.7L3.2 11.6L6.4 10.3L5 7.6L8.4 7.4L7.9 4.4L11.2 5.3L11.7 2.3L14.6 4.2L16 1.5Z" fill="url(#mcGold)" stroke="#09090B" stroke-width="0.9"/><circle cx="16" cy="16" r="10.2" fill="#18181B" stroke="#EAB308" stroke-width="1"/><circle cx="16" cy="9.5" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="21.6" cy="12.8" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="21.6" cy="19.2" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="16" cy="22.5" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="10.4" cy="19.2" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="10.4" cy="12.8" r="2.1" fill="#09090B" stroke="#94A3B8" stroke-width="0.8"/><circle cx="16" cy="16" r="3.4" fill="#09090B" stroke="url(#mcSteel)" stroke-width="1.2"/></svg>';
  document.body.appendChild(box);
  document.documentElement.classList.add('moto-cursor-on');
  // Всплывающие окна (<dialog>.showModal) рисуются в «верхнем слое» браузера — выше любого z-index, и курсор прятался под ними.
  // Поэтому курсор тоже кладём в верхний слой (popover) и после каждого открытия окна поднимаем заново, чтобы он был выше него.
  var lift = function () { try { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } catch (e) {} };
  if (box.showPopover) {
    box.setAttribute('popover', 'manual'); lift();
    var openModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () { var r = openModal.apply(this, arguments); lift(); return r; };
    if (HTMLElement.prototype.showPopover) { var showPop = HTMLElement.prototype.showPopover; HTMLElement.prototype.showPopover = function () { var r = showPop.apply(this, arguments); if (this !== box) lift(); return r; }; }
  }
  var icon = box.querySelector('#mc-scroll-icon'), state = 'default', angle = 0, timer;
  function setState(s) {
    if (state === s) return; state = s;
    box.querySelectorAll('.mc-state').forEach(function (el) { el.classList.toggle('active', el.classList.contains('mc-' + s)); });
  }
  // Позиция — по pointermove, а не mousemove: «дорога» справа вызывает preventDefault() на pointerdown, после чего браузер перестаёт слать mousemove, и курсор замирал при перетаскивании мотоцикла
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    box.style.opacity = '1'; box.style.left = e.clientX + 'px'; box.style.top = e.clientY + 'px';
    if (state === 'scroll') return;
    var t = document.querySelector('.road.drag') ? document.querySelector('.road-bike') : e.target;
    // поле ввода внутри подписи (label) — это поле, а не ссылка: сначала проверяем ввод текста, потом «руку»
    if (t && t.closest && t.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="file"]):not([type="date"]):not([type="time"]):not([type="month"]):not([type="week"]):not([type="datetime-local"]):not([type="color"]):not([type="range"]),textarea')) setState('text');
    else if (t && t.closest && t.closest('a,button,[role="button"],[role="tab"],[role="option"],input[type="submit"],input[type="checkbox"],input[type="radio"],select,option,label,summary,.road,.card-fx[data-href],[data-listing],[data-lot-href]')) setState('pointer');
    else setState('default');
  }, { passive: true });
  // Курсор пропадает, когда указатель ушёл из окна браузера
  var root = document.documentElement, native = 0;
  var hideBox = function () { box.style.opacity = '0'; };
  root.addEventListener('mouseleave', hideBox);
  window.addEventListener('blur', hideBox);
  // Окна выбора даты и подсказки браузера у полей ввода (выбор учётной записи, сохранённые телефон, почта, пароль)
  // рисует сам браузер — поверх всей страницы, и пока они открыты, страница не получает движений мыши: наш курсор
  // оставался под ними. Поэтому, пока такое поле в фокусе, показываем системный курсор; наш возвращается, когда поле
  // потеряло фокус. Выпадающие списки (select) рисует сайт (стили appearance:base-select или запасной список ниже),
  // поэтому у них остаётся наш курсор — его только поднимаем над открытым списком.
  var NATIVE = 'input[type="date"],input[type="time"],input[type="month"],input[type="week"],input[type="datetime-local"],input[type="color"]';
  var AUTOFILL = 'input:not([type]):not([autocomplete="off"]),input[type="text"]:not([autocomplete="off"]),input[type="tel"]:not([autocomplete="off"]),input[type="email"]:not([autocomplete="off"]),input[type="search"]:not([autocomplete="off"]),input[type="url"]:not([autocomplete="off"]),input[type="password"]';
  var FIELD = NATIVE + ',' + AUTOFILL;
  var isField = function (el) { return !!(el && el.matches && el.matches(FIELD)); };
  var nativeOn = function () { native = 1; root.classList.add('mc-native'); hideBox(); };
  var nativeOff = function () { if (!native) return; native = 0; root.classList.remove('mc-native'); };
  // список select со стилем base-select открывается в «верхнем слое» браузера — поднимаем курсор над ним
  var liftIfOpen = function () { [0, 60, 200].forEach(function (ms) { setTimeout(function () { try { if (document.querySelector('select:open')) lift(); } catch (e) {} }, ms); }); };
  document.addEventListener('pointerdown', function (e) {
    box.classList.add('clicking');
    if (e.target && e.target.closest && e.target.closest(NATIVE)) nativeOn();
    else if (e.target && e.target.closest && e.target.closest('select')) liftIfOpen();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.target && e.target.matches && e.target.matches('select')) liftIfOpen(); }, true);
  document.addEventListener('focusin', function (e) { if (isField(e.target)) nativeOn(); }, true);
  document.addEventListener('focusout', function () { setTimeout(function () { if (!isField(document.activeElement)) nativeOff(); }, 50); }, true);
  var up = function () { box.classList.remove('clicking'); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  window.addEventListener('wheel', function (e) {
    setState('scroll'); angle += e.deltaY * 0.45;
    icon.style.transform = 'rotate(' + angle + 'deg)';
    clearTimeout(timer); timer = setTimeout(function () { setState('default'); }, 340);
  }, { passive: true });
})();

/* Выпадающие списки (select), которые рисует сайт, а не система: в Chrome/Edge 135+ это делают стили appearance:base-select
   (brand.css, v33). В остальных браузерах с мышью (Firefox, Safari) — этот запасной список: тот же вид, наш курсор поверх него.
   Сам <select> остаётся на месте (значение, формы и обработчики страниц работают как раньше), список только выбирает в нём пункт.
   На телефонах и планшетах остаётся системный выбор — он там удобнее. */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.CSS && CSS.supports && CSS.supports('appearance', 'base-select')) return;
  var list = null, sel = null, items = [], active = -1, typed = '', typedAt = 0;
  var usable = function (s) { return s && !s.multiple && !(s.size > 1) && !s.disabled; };
  function close(focus) {
    if (!list) return;
    try { if (list.matches(':popover-open')) list.hidePopover(); } catch (e) {}
    list.remove(); list = null; items = []; active = -1;
    if (sel) { sel.removeAttribute('aria-expanded'); if (focus) sel.focus(); }
    sel = null;
  }
  function mark(i, scroll) {
    if (active >= 0 && items[active]) items[active].el.classList.remove('active');
    active = i;
    if (i >= 0 && items[i]) { items[i].el.classList.add('active'); if (scroll) items[i].el.scrollIntoView({ block: 'nearest' }); }
  }
  function choose(i) {
    var it = items[i], s = sel; if (!it || !s) return;
    close(true);
    if (s.selectedIndex !== it.index) {
      s.selectedIndex = it.index;
      s.dispatchEvent(new Event('input', { bubbles: true }));
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  function place() {
    var r = sel.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
    list.style.minWidth = Math.round(r.width) + 'px';
    var maxH = Math.min(360, Math.round(vh * 0.55)), below = vh - r.bottom - 12, above = r.top - 12, top;
    list.style.maxHeight = maxH + 'px';
    var w = list.offsetWidth;
    // вниз, если список помещается или внизу хотя бы 240 px (тогда он короче, с прокруткой); иначе — вверх
    if (list.offsetHeight <= below || below >= 240 || below >= above) { list.style.maxHeight = Math.max(120, Math.min(maxH, below)) + 'px'; top = r.bottom + 4; }
    else { list.style.maxHeight = Math.min(maxH, above) + 'px'; top = Math.max(8, r.top - 4 - list.offsetHeight); }
    list.style.top = Math.round(top) + 'px';
    list.style.left = Math.round(Math.max(8, Math.min(r.left, vw - w - 8))) + 'px';
  }
  function open(s) {
    close(false); sel = s;
    list = document.createElement('div');
    list.className = 'site-select-list'; list.setAttribute('role', 'listbox');
    var lab = s.getAttribute('aria-label') || (s.labels && s.labels[0] ? s.labels[0].textContent.trim() : '');
    if (lab) list.setAttribute('aria-label', lab);
    Array.prototype.forEach.call(s.children, function (node) {
      var add = function (o, grouped) {
        if (o.hidden) return;
        var el = document.createElement('div');
        el.className = 'site-select-option' + (grouped ? ' grouped' : '') + (o.disabled ? ' disabled' : '') + (o.selected ? ' selected' : '');
        el.setAttribute('role', 'option'); el.setAttribute('aria-selected', o.selected ? 'true' : 'false');
        if (o.disabled) el.setAttribute('aria-disabled', 'true');
        el.textContent = o.label || o.text || ' ';
        if (!o.disabled) items.push({ el: el, index: o.index, text: (o.label || o.text || '').toLowerCase() });
        list.appendChild(el);
      };
      if (node.tagName === 'OPTGROUP') {
        var g = document.createElement('div'); g.className = 'site-select-group'; g.textContent = node.label; list.appendChild(g);
        Array.prototype.forEach.call(node.children, function (o) { add(o, true); });
      } else if (node.tagName === 'OPTION') add(node, false);
    });
    list.addEventListener('pointerdown', function (e) { e.preventDefault(); });   // фокус остаётся на select
    list.addEventListener('click', function (e) {
      var el = e.target.closest('.site-select-option'); if (!el) return;
      for (var i = 0; i < items.length; i++) if (items[i].el === el) return choose(i);
    });
    list.addEventListener('pointermove', function (e) {
      var el = e.target.closest('.site-select-option');
      for (var i = 0; i < items.length; i++) if (items[i].el === el) { if (i !== active) mark(i, false); return; }
    });
    // внутри открытого окна (dialog) список кладём в само окно, иначе — в body; «верхний слой» (popover) — где он есть
    var host = s.closest('dialog[open]') || document.body;
    list.style.position = 'fixed';
    host.appendChild(list);
    if (list.showPopover) { list.setAttribute('popover', 'manual'); try { list.showPopover(); } catch (e) {} }
    s.setAttribute('aria-expanded', 'true');
    place();
    var cur = -1; for (var i = 0; i < items.length; i++) if (items[i].index === s.selectedIndex) cur = i;
    mark(cur >= 0 ? cur : 0, true);
  }
  // нажатие мышью на select: системный список не открываем — открываем свой
  document.addEventListener('mousedown', function (e) {
    var s = e.target && e.target.closest ? e.target.closest('select') : null;
    if (list && !list.contains(e.target) && e.target !== sel) close(false);
    if (!usable(s) || e.button !== 0) return;
    e.preventDefault();
    if (sel === s) { close(true); return; }
    s.focus(); open(s);
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!list) {
      // с клавиатуры: пробел, Enter, Alt+стрелка, F4 — открыть свой список; простые стрелки меняют значение как обычно
      if (usable(t) && t.matches('select') && (e.key === ' ' || e.key === 'Enter' || e.key === 'F4' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')))) { e.preventDefault(); open(t); }
      return;
    }
    if (t !== sel) return;
    var k = e.key;
    if (k === 'ArrowDown') { e.preventDefault(); mark(Math.min(items.length - 1, active + 1), true); }
    else if (k === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, active - 1), true); }
    else if (k === 'Home' || k === 'PageUp') { e.preventDefault(); mark(0, true); }
    else if (k === 'End' || k === 'PageDown') { e.preventDefault(); mark(items.length - 1, true); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (active >= 0) choose(active); }
    else if (k === 'Escape') { e.preventDefault(); close(true); }
    else if (k === 'Tab') close(false);
    else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      var now = Date.now(); typed = (now - typedAt < 700 ? typed : '') + k.toLowerCase(); typedAt = now;
      for (var i = 0; i < items.length; i++) if (items[i].text.indexOf(typed) === 0) { mark(i, true); break; }
    }
  }, true);
  document.addEventListener('focusout', function (e) { if (list && e.target === sel) setTimeout(function () { if (sel && document.activeElement !== sel) close(false); }, 0); }, true);
  window.addEventListener('resize', function () { close(false); });
  window.addEventListener('scroll', function (e) { if (list && !(e.target && e.target.nodeType === 1 && list.contains(e.target))) close(false); }, true);
})();

/* избранные лоты аукционов: значок-сердечко на карточке, хранится в браузере; для объявлений рынка — свой обработчик (marketplace.js / pages.js) */
(function () {
  const KEY = 'tk-fav-lots';
  function read() { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function write(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 300))); } catch (e) {} }
  const api = window.TK = window.TK || {};
  api.lotFav = {
    has: function (id) { return read().indexOf(String(id)) >= 0; },
    toggle: function (id) { id = String(id); const a = read(), i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.unshift(id); write(a); return i < 0; }
  };
  function paint(btn, on) { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Убрать из избранного' : 'В избранное'); }
  document.addEventListener('click', function (e) {
    const b = e.target.closest && e.target.closest('[data-fav-lot]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const on = api.lotFav.toggle(b.dataset.favLot);
    document.querySelectorAll('[data-fav-lot="' + b.dataset.favLot + '"]').forEach(function (x) { paint(x, on); });
  }, true);
})();
