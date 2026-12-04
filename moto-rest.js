/* «Мото отдых»: каталог (moto-otdyh/) — фильтр и карточки организаторов, анкета организатора (moto-otdyh/add/).
   Записи каталога: data/moto-rest.js (добавленные вручную) + анкеты, одобренные модератором (D.rest). */
(function () {
  'use strict';
  const R = window.TK_REST, D = window.TKDemo;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (R && document.getElementById('rest-add')) return addForm(document.getElementById('rest-add'));
  const form = document.getElementById('rest-filters'), grid = document.getElementById('rest-grid');
  if (!R || !form || !grid) return;
  // одобренные анкеты — к записям из файла
  R.items = R.items.concat(D && D.rest ? D.rest.list().filter(i => i.status === 'published') : []);
  const num = n => Number(n || 0).toLocaleString('ru-RU');
  const safeUrl = u => (/^https:\/\//.test(u) ? u : '');
  const isDbId = id => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  const regions = [...new Set(R.regions.concat(R.items.map(i => i.region)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ru'));
  regions.forEach(r => form.region.add(new Option(r, r)));
  Object.entries(R.kinds).forEach(([k, v]) => form.kind.add(new Option(v, k)));
  Object.entries(R.seasons).forEach(([k, v]) => form.season.add(new Option(v, k)));
  Object.entries(R.levels).forEach(([k, v]) => form.level.add(new Option(v, k)));
  const has = (x, q) => String(x || '').toLowerCase().includes(String(q).toLowerCase().trim());
  function filtered() {
    const f = Object.fromEntries(new FormData(form));
    return R.items.filter(i => (!f.region || i.region === f.region) && (!f.kind || i.kind === f.kind)
      && (!f.season || i.season === f.season || i.season === 'year') && (!f.level || i.level === f.level || i.level === 'any')
      && (!f.rental || i.rental) && (!f.verified || i.verified)
      && (!f.q || has([i.name, i.city, i.region, i.summary].join(' '), f.q)));
  }
  const card = i => {
    const site = safeUrl(i.site), tg = safeUrl(i.tg);
    return `<article class="lot-card rest-card">${i.photos && i.photos[0] ? `<div class="lot-photo"><img src="${esc(i.photos[0])}" alt="${esc(i.name)}" loading="lazy"></div>` : ''}<div class="lot-body"><span class="lot-badge">${esc(R.kinds[i.kind] || '')}</span>${i.verified ? ' <span class="lot-badge rest-verified" title="Данные сверены с организатором">✓ Проверено</span>' : ''}
<h3>${esc(i.name)}</h3><p>${esc([i.city, i.region].filter(Boolean).join(', '))}</p><p>${esc(i.summary || '')}</p>
${i.price_from ? `<b>от ${num(i.price_from)} ₽</b>` : ''}
<p class="rest-links">${site ? `<a href="${esc(site)}" rel="nofollow noopener" target="_blank" data-rest-click="site" data-rest-id="${esc(i.id)}">Сайт</a>` : ''}${tg ? `<a href="${esc(tg)}" rel="nofollow noopener" target="_blank" data-rest-click="tg" data-rest-id="${esc(i.id)}">Telegram</a>` : ''}${i.phone ? `<a href="tel:${esc(String(i.phone).replace(/[^\d+]/g, ''))}" data-rest-click="phone" data-rest-id="${esc(i.id)}">${esc(i.phone)}</a>` : ''}</p>${isDbId(i.id) && D && D.rest && D.rest.lead ? `<button class="button primary rest-lead-btn" type="button" data-rest-lead="${esc(i.id)}">Оставить заявку</button>` : ''}</div></article>`;
  };
  // статистика: показы карточек (каждая — один раз за открытие страницы) и переходы по контактам
  const shown = new Set();
  const countShown = list => { const fresh = list.map(i => i.id).filter(id => id && !shown.has(id)); fresh.forEach(id => shown.add(id)); if (fresh.length && D && D.stats) D.stats.restSeen(fresh); };
  grid.addEventListener('click', e => { const a = e.target.closest('[data-rest-click]'); if (a && D && D.stats) D.stats.restClick(a.dataset.restId, a.dataset.restClick); });
  // ------------------------------------------------------------ заявка организатору: уходит в его кабинет на сайте и сотрудникам
  let dlg = null;
  function leadDialog(item) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'market-dialog rest-lead-dialog'; document.body.appendChild(dlg); }
    const me = D.auth && D.auth.current ? D.auth.current() : null;
    const privacy = window.TK && TK.url ? TK.url('legal/privacy/') : '../legal/privacy/';
    dlg.innerHTML = `<button class="dialog-close" type="button" data-close aria-label="Закрыть">×</button>
      <p class="dialog-kicker">Мото отдых · заявка</p><h2>${esc(item.name)}</h2>
      <p>Организатор получит заявку в своём кабинете на сайте Takuhakobu и свяжется с вами по телефону. Мы тоже видим заявку и поможем, если ответа не будет.</p>
      <form class="market-form" novalidate>
        <div class="form-row"><label>Имя<input name="name" autocomplete="name" maxlength="80" required value="${esc(me && me.display_name || '')}"></label>
        <label>Телефон<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 9…" required value="${esc(me && me.phone || '')}"></label></div>
        <div class="form-row"><label>Даты или месяц<input name="dates" maxlength="120" placeholder="например, 10–15 июля"></label>
        <label>Сколько человек<input name="people" type="number" min="1" max="100" inputmode="numeric" placeholder="1"></label></div>
        <label>Вопрос или пожелания<textarea name="message" maxlength="1000" placeholder="Маршрут, нужен ли прокат мотоцикла, опыт езды"></textarea></label>
        <label class="check-field consent-field"><input name="consent" type="checkbox" value="1"><span>Согласен на обработку имени и телефона и на их передачу организатору «${esc(item.name)}» для ответа на заявку (<a href="${esc(privacy)}" target="_blank">политика обработки данных</a>)</span></label>
        <p class="cab-error" role="alert"></p>
        <button class="button primary" type="submit">Отправить заявку</button>
      </form>`;
    const fm = dlg.querySelector('form'), err = dlg.querySelector('.cab-error');
    dlg.querySelector('[data-close]').onclick = () => dlg.close();
    fm.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const f = Object.fromEntries(new FormData(fm));
      if (!f.consent) { err.textContent = 'Поставьте галочку согласия, чтобы отправить заявку.'; return; }
      const btn = fm.querySelector('[type="submit"]'); btn.disabled = true;
      try {
        await D.rest.lead(item.id, { name: f.name, phone: f.phone, dates: f.dates, people: f.people, message: f.message, consent: true });
        dlg.querySelector('form').outerHTML = '<p class="rest-lead-done"><b>Заявка отправлена.</b> Организатор свяжется с вами по телефону. Если ответа не будет пару дней — напишите нам.</p>';
      } catch (x) { err.textContent = x.userMessage || x.message; btn.disabled = false; }
    };
    dlg.showModal();
  }
  grid.addEventListener('click', e => { const b = e.target.closest('[data-rest-lead]'); if (!b) return; const item = R.items.find(i => i.id === b.dataset.restLead); if (item) leadDialog(item); });
  function render() {
    const list = filtered();
    grid.innerHTML = list.map(card).join('');
    countShown(list);
    document.getElementById('rest-count').textContent = list.length;
    document.getElementById('rest-empty').style.display = list.length ? 'none' : 'block';
  }
  form.addEventListener('submit', e => { e.preventDefault(); render(); });
  form.addEventListener('reset', () => setTimeout(render));
  form.addEventListener('change', render);
  render();

  // ------------------------------------------------------------ анкета организатора
  function addForm(fm) {
    Object.entries(R.kinds).forEach(([k, v]) => fm.kind.add(new Option(v, k)));
    Object.entries(R.seasons).forEach(([k, v]) => fm.season.add(new Option(v, k)));
    Object.entries(R.levels).forEach(([k, v]) => fm.level.add(new Option(v, k)));
    const regions = [...new Set((R.regions || []).concat((window.TK_GEO && window.TK_GEO.regions) || []))];
    document.getElementById('rest-regions').innerHTML = regions.map(r => `<option value="${esc(r)}">`).join('');
    const thumbs = document.getElementById('rest-thumbs'), err = fm.querySelector('.cab-error'), status = fm.querySelector('.form-status');
    let photos = [];
    // фото уменьшаются в браузере: без входа на сервер можно отправить до 1 МБ
    const shrink = file => new Promise((ok, no) => {
      if (!/^image\//.test(file.type)) return no(new Error('Можно загрузить только фото.'));
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 1100 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.72)); };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Не получилось открыть фото ' + file.name + '.')); };
      img.src = url;
    });
    const draw = () => { thumbs.innerHTML = photos.map((p, i) => `<figure><img src="${p}" alt="Фото ${i + 1}"><button type="button" class="cab-link-inline" data-del-photo="${i}">Убрать</button></figure>`).join(''); };
    fm.photos.addEventListener('change', async () => {
      for (const file of [...fm.photos.files].slice(0, 5 - photos.length)) { try { photos.push(await shrink(file)); } catch (e) { err.textContent = e.message; } }
      fm.photos.value = ''; draw();
    });
    thumbs.addEventListener('click', e => { const b = e.target.closest('[data-del-photo]'); if (b) { photos.splice(Number(b.dataset.delPhoto), 1); draw(); } });
    fm.addEventListener('submit', async e => {
      e.preventDefault(); err.textContent = ''; status.textContent = '';
      const f = Object.fromEntries(new FormData(fm));
      if (!f.consent) { err.textContent = 'Поставьте галочку согласия, чтобы отправить анкету.'; return; }
      if (!D || !D.rest) { err.textContent = 'Отправка временно недоступна. Напишите нам — добавим вручную.'; return; }
      const btn = fm.querySelector('[type="submit"]'); btn.disabled = true;
      try {
        await D.rest.submit({ ...f, rental: !!f.rental, consent: true, photos });
        fm.reset(); photos = []; draw();
        status.innerHTML = '<b>Спасибо! Анкета отправлена.</b> Мы проверим данные и свяжемся с вами по указанному контакту. <span data-dev="remove">Прототип: анкета видна модератору в кабинете → «Мото отдых».</span>';
        status.scrollIntoView({ block: 'center' });
      } catch (x) { err.textContent = x.userMessage || x.message; }
      finally { btn.disabled = false; }
    });
  }
})();
