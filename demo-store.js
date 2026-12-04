/* ДЕМО-ХРАНИЛИЩЕ ПРОТОТИПА (служебное — в готовом сайте его не будет).
   Имитирует будущий сервер: те же сущности, что в базе (marketplace-app/database),
   но все данные лежат только в этом браузере (localStorage).
   При переходе на настоящий сервер каждый метод заменяется запросом к API с тем же смыслом.
   Подключается после common.js и data/motorcycles.js. */
(function () {
  'use strict';
  const KEY = 'tk-demo-db-v1';
  // Корень сайта (папка этого файла) — для настоящих фото объявлений из assets/listings/
  const ASSET_ROOT = ((document.currentScript && document.currentScript.src) || '').replace(/demo-store\.js(\?.*)?$/, '');
  const SESSION = 'tk-demo-session';
  const store = window.TK.storage;
  const moto = window.TK_MOTO || { brands: [], models: [] };

  const now = () => new Date().toISOString();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const days = n => new Date(Date.now() + n * 86400000).toISOString();

  // ---------------------------------------------------------------- демо-фото
  function demoPhoto(brand, model, hue, index, kind) {
    // подпись по центру: карточка обрезает картинку по краям (object-fit: cover), у левого края текст срезало
    const name = `${brand} ${model}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},18%,16%)"/><stop offset="1" stop-color="hsl(${hue},12%,7%)"/></linearGradient></defs>
<rect width="800" height="560" fill="url(#g)"/>
<g fill="none" stroke="hsl(${hue},40%,62%)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".85">
${kind === 'car' ? '<circle cx="250" cy="350" r="58"/><circle cx="560" cy="350" r="58"/><path d="M192 350 L150 350 L150 290 Q150 262 190 254 L290 242 L350 176 Q362 165 385 165 L500 165 Q522 165 538 182 L590 242 L650 254 Q672 260 672 290 L672 350 L618 350 M308 350 L502 350"/>' : kind === 'part' ? '<circle cx="400" cy="270" r="95"/><circle cx="400" cy="270" r="38"/><path d="M400 150 L400 120 M400 390 L400 420 M280 270 L250 270 M520 270 L550 270 M315 185 L294 164 M485 355 L506 376 M485 185 L506 164 M315 355 L294 376"/>' : '<circle cx="230" cy="320" r="90"/><circle cx="580" cy="320" r="90"/><path d="M230 320 L330 190 L470 190 L580 320 M330 190 L300 140 L250 140 M470 190 L520 130 L580 130 M380 190 L420 270 L480 270"/>'}</g>
<text x="400" y="498" text-anchor="middle" fill="#ffffffcc" font-family="Arial,sans-serif" font-size="${name.length > 22 ? 24 : 30}" font-weight="700">${name}</text>
<text x="400" y="534" text-anchor="middle" fill="#ffffff80" font-family="Arial,sans-serif" font-size="20">ДЕМО-ФОТО ${index}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  const demoPhotos = (brand, model, hue, count = 5, kind) => Array.from({ length: count }, (_, i) => demoPhoto(brand, model, (hue + i * 23) % 360, i + 1, kind));

  // ---------------------------------------------------------------- начальные данные
  function seed() {
    const t = now();
    const users = [
      { id: 'u-moderator', role: 'moderator', display_name: 'Модератор Takuhakobu', phone: '+79000000001', email: null },
      { id: 'u-admin', role: 'admin', display_name: 'Администратор Takuhakobu', phone: '+79000000002', email: null },
      { id: 'u-private', role: 'user', display_name: 'Алексей', phone: '+79000000003', email: 'alexey@example.ru', city: 'Владивосток', telegram: 'alexey_moto', show_phone: true },
      { id: 'u-dealer', role: 'dealer', display_name: 'Ирина (представитель салона)', phone: '+79000000004', email: 'irina@example.ru', city: 'Хабаровск' },
      { id: 'u-manager', role: 'dealer', display_name: 'Олег (представитель салона)', phone: '+79000000005', email: null, city: 'Хабаровск' }
    ].map(u => ({ city: null, telegram: null, show_phone: false, notify_prefs: { messages: true, moderation: true, import_requests: true, saved_searches: false }, created_at: t, last_login_at: null, blocked_at: null, deleted_at: null, demo: true, ...u }));
    const dealers = [{ id: 'd-jr', kind: 'company', owner_user_id: 'u-admin', legal_name: 'Takuhakobu', public_name: 'Takuhakobu', inn: '', city: 'Владивосток', address: '', phone: '', email: '', website: '', working_hours: '', description: 'Техника, привезённая компанией Takuhakobu и находящаяся в наличии.', verification_status: 'verified', verification_note: null, verified_at: t, created_at: t, demo: true }, { id: 'd-demo', kind: 'dealer', owner_user_id: 'u-dealer', legal_name: 'ООО «Мото Пример»', public_name: 'Мотосалон «Пример»', inn: '7707083893', city: 'Хабаровск', address: 'ул. Примерная, 1', phone: '+79000000004', email: 'salon@example.ru', website: '', working_hours: 'Пн–Сб 10:00–19:00', description: 'Демонстрационный салон для показа прототипа.', verification_status: 'verified', verification_note: null, verified_at: t, created_at: t, demo: true }];
    const dealer_members = [{ dealer_id: 'd-demo', user_id: 'u-dealer', member_role: 'representative' }, { dealer_id: 'd-demo', user_id: 'u-manager', member_role: 'representative' }, { dealer_id: 'd-jr', user_id: 'u-admin', member_role: 'representative' }];
    const listings = [];   // демо-объявлений нет — только настоящие (добавленные в кабинете прототипа или ниже)
    return {
      version: 2, created_at: t, site_content: null,
      settings: { listing_fee_enabled: false, listing_lifetime_days: 30, min_images: 5, min_images_part: 1, max_images: 20 },
      users, dealers, dealer_members, dealer_invites: [], dealer_documents: [], listings,
      favorites: [],
      conversations: [], messages: [],
      notifications: [],
      reports: [],
      import_requests: [{ id: uid(), user_id: 'u-private', source: 'cabinet', client_kind: 'private', request_text: 'Honda CB400 Super Four, 2018+, пробег до 20 000 км', quantity: 1, budget_to: 700000, status: 'in_progress', contact: '+79000000003', created_at: t, updated_at: t, internal_note: '' }],
      moderation_events: [], audit_log: [], codes: [], consents: []
    };
  }

  // ---------------------------------------------------------------- загрузка и сохранение
  let db = store.getJSON(KEY, null);
  if (db && db.version === 1) {
    // Миграция данных прототипа: «владелец» и «менеджер» салона → «представитель салона», компания Takuhakobu
    db.users.forEach(u => { if (u.role === 'dealer_owner' || u.role === 'dealer_manager') u.role = 'dealer'; if (u.id === 'u-dealer') u.display_name = 'Ирина (представитель салона)'; if (u.id === 'u-manager') u.display_name = 'Олег (представитель салона)'; });
    db.dealer_members.forEach(m => { m.member_role = 'representative'; });
    db.dealers.forEach(d => { d.kind = d.kind || 'dealer'; });
    const fresh = seed();
    if (!db.dealers.some(d => d.id === 'd-jr')) { db.dealers.unshift(fresh.dealers[0]); db.dealer_members.push({ dealer_id: 'd-jr', user_id: 'u-admin', member_role: 'representative' }); db.listings.push(...fresh.listings.filter(l => l.dealer_id === 'd-jr')); }
    db.import_requests.forEach(r => { r.source = r.source || 'cabinet'; });
    db.site_content = null; db.version = 2;
  }
  if (!db || db.version !== 2) { db = seed(); }
  ['questions', 'subscriptions', 'reviews', 'outbox', 'review_invites', 'deals', 'deal_events', 'deal_documents', 'calculations'].forEach(k => { if (!Array.isArray(db[k])) db[k] = []; });
  // Демо: одна сделка по заявке Алексея, чтобы раздел «Сделки» не был пустым
  if (!db.demo_deals) {
    const req = (db.import_requests || []).find(r => r.user_id === 'u-private');
    if (req) {
      const t0 = new Date(Date.now() - 12 * 864e5).toISOString(), t1 = new Date(Date.now() - 5 * 864e5).toISOString();
      const d = { id: 'deal-demo', demo: true, request_id: req.id, client_user_id: 'u-private', manager_user_id: 'u-moderator', brand_text: 'Honda', model_text: 'CB400 Super Four', year: 2019, vin_or_frame: null, city: 'Владивосток',
        stage: 'shipping', contract_no: null, contract_date: null, purchase_jpy: null, expenses_rub: null, total_rub: null, rate_jpy_rub: null, rate_date: null,
        purchased_at: t1, shipped_at: t1, customs_at: null, handed_at: null, closed_at: null, outcome: null, note: 'Демо-сделка: так выглядит карточка после выигранной заявки.', created_at: t0, updated_at: t1 };
      db.deals.unshift(d);
      db.deal_events.unshift(
        { id: 'de-1', deal_id: d.id, actor_user_id: 'u-moderator', kind: 'stage', stage: 'selection', text: 'Подобрали три лота, согласовали с клиентом.', created_at: t0 },
        { id: 'de-2', deal_id: d.id, actor_user_id: 'u-moderator', kind: 'stage', stage: 'purchase', text: 'Лот выкуплен на аукционе.', created_at: t1 },
        { id: 'de-3', deal_id: d.id, actor_user_id: 'u-moderator', kind: 'stage', stage: 'shipping', text: 'Мотоцикл погружен в контейнер.', created_at: t1 });
      req.status = 'won';
    }
    db.demo_deals = true;
  }
  // Настоящее объявление: Subaru Levorg 2020, продавец Миша (согласие на показ телефона подтвердил владелец сайта, 01.12.2026)
  if (!db.listing_levorg_2020 && db.users) {
    const t = now();
    if (!db.users.some(u => u.id === 'u-misha')) db.users.push({ id: 'u-misha', role: 'user', display_name: 'Миша', phone: '+79146577705', email: null, city: 'Владивосток', telegram: null, show_phone: true, public_consent: true, notify_prefs: { messages: true, moderation: true, import_requests: true, saved_searches: false }, created_at: t, last_login_at: null, blocked_at: null, deleted_at: null });
    (db.consents = db.consents || []).push({ user_id: 'u-misha', contact_kind: 'phone', kind: 'public_contact', text_version: 'draft-2026-11-08', granted_at: t, note: 'согласие получено владельцем сайта' });
    // В превью-артефакте не больше 512 файлов, поэтому здесь 8 из 20 фото (все 20 — в assets/listings/subaru-levorg-2020/)
    const photos = ['01', '03', '07', '10', '11', '13', '18', '20'].map(n => ASSET_ROOT + 'assets/listings/subaru-levorg-2020/' + n + '.jpg');
    db.listings.push({ id: uid(), kind: 'car', seller_user_id: 'u-misha', dealer_id: null, external_id: null, source: 'manual', model_id: null,
      brand: 'Subaru', model: 'Levorg', year: 2020, mileage_km: 4000, engine_cc: 1795, hp: 177, body: 'Универсал', fuel: 'Бензин', transmission: 'Вариатор', drive: 'Полный', steering: 'Правый',
      trim: '1.8 GT-H', generation: '2 поколение (VN5)', chassis: 'VN5', no_rf_mileage: true, color: 'Красный', condition: 'used', documents: 'epts', customs_cleared: true, in_russia: true, stock_status: 'stock',
      city: 'Владивосток', price: 2350000, price_negotiable: false, title: 'Subaru Levorg, 2020',
      description: 'Subaru Levorg второго поколения (кузов VN5), комплектация 1.8 GT-H 4WD. Бензин 1,8 л, 177 л. с., вариатор, полный привод, правый руль. Пробег 4 000 км, без пробега по РФ. Оценка аукционного листа — 5, салон — A. Смарт-ключ, светодиодные фары.',
      photos, videos: [], moderation_note: null, views: 0, created_at: t, updated_at: t, published_at: t, expires_at: days(30), status: 'published' });
    db.listing_levorg_2020 = true;
  }
  if (!db.listing_levorg_2020_v3) { (db.listings || []).forEach(l => { if (l.seller_user_id === 'u-misha' && l.model === 'Levorg') l.description = String(l.description || '').replace(/\s*Аукционный лист — на последнем фото\./, ''); }); db.listing_levorg_2020_v3 = true; }
  if (!db.listing_levorg_2020_v2) { (db.listings || []).forEach(l => { if (l.seller_user_id === 'u-misha' && l.model === 'Levorg') Object.assign(l, { no_rf_mileage: true, chassis: 'VN5' }); }); db.listing_levorg_2020_v2 = true; }
  // Миграция: «Без ДТП» заменено выбором «Ремонт: не требуется / требуется»
  if (!db.demo_repair_v1) { (db.listings || []).forEach(l => { if ('no_accident' in l) { if (l.no_accident && !l.repair) l.repair = 'no'; delete l.no_accident; } }); db.demo_repair_v1 = true; }
  // Демо-объявления удалены (01.12.2026): из данных, сохранённых в браузере, убираем их и всё, что на них ссылается.
  // Настоящие объявления (без метки demo, например Subaru Levorg) и добавленные в кабинете остаются.
  if (!db.demo_listings_removed) {
    const gone = new Set((db.listings || []).filter(l => l.demo).map(l => l.id));
    db.listings = (db.listings || []).filter(l => !gone.has(l.id));
    const convGone = new Set((db.conversations || []).filter(c => gone.has(c.listing_id)).map(c => c.id));
    db.conversations = (db.conversations || []).filter(c => !convGone.has(c.id));
    db.messages = (db.messages || []).filter(m => !convGone.has(m.conversation_id));
    db.favorites = (db.favorites || []).filter(x => !gone.has(x.listing_id));
    db.reports = (db.reports || []).filter(r => !gone.has(r.listing_id));
    db.notifications = (db.notifications || []).filter(x => !(x.kind === 'message' && /Мотосалона «Пример»/.test(x.text || '')));
    db.demo_listings_removed = true;
  }
  // Компания переименована в Takuhakobu — поправить сохранённые в браузере демо-данные
  (db.dealers || []).forEach(d => { if (d.kind === 'company') { d.public_name = 'Takuhakobu'; d.legal_name = 'Takuhakobu'; } });
  (db.users || []).forEach(u => { if (u.display_name) u.display_name = u.display_name.replace('J/R', 'Takuhakobu'); });
  (db.listings || []).forEach(l => { if (l.description) l.description = l.description.replace(/J\/R/g, 'Takuhakobu'); });
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (error) { throw new Error('Хранилище браузера переполнено — удалите часть фотографий или сбросьте демо-данные.'); }
  }
  try { save(); } catch { /* например, приватный режим */ }

  const fail = message => { const e = new Error(message); e.userMessage = message; throw e; };
  const byId = (table, id) => db[table].find(row => row.id === id);
  const audit = (actor, action, entity, id, meta = {}) => db.audit_log.unshift({ id: uid(), actor_user_id: actor, action, entity_type: entity, entity_id: id, metadata: meta, created_at: now() });
  const notify = (userId, kind, text, link) => db.notifications.unshift({ id: uid(), user_id: userId, kind, text, link, created_at: now(), read_at: null });

  // ---------------------------------------------------------------- контакты
  function normalizeContact(kind, value) {
    if (kind === 'phone') {
      const digits = String(value).replace(/\D/g, '');
      const ten = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
      if (!/^9\d{9}$/.test(ten)) fail('Введите мобильный номер: 10 цифр после +7, начиная с 9.');
      return '+7' + ten;
    }
    const email = String(value).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(email)) fail('Проверьте адрес электронной почты.');
    return email;
  }
  const findUserByContact = (kind, contact) => db.users.find(u => !u.deleted_at && (kind === 'phone' ? u.phone === contact : (u.email || '').toLowerCase() === contact));

  // ---------------------------------------------------------------- проверка ИНН (контрольные цифры)
  function innValid(inn) {
    if (!/^(\d{10}|\d{12})$/.test(inn)) return false;
    const d = inn.split('').map(Number);
    const check = (w) => (w.reduce((s, k, i) => s + k * d[i], 0) % 11) % 10;
    if (d.length === 10) return check([2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[9];
    return check([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[10] && check([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[11];
  }

  // ---------------------------------------------------------------- вход и регистрация
  const CODE_TTL = 5 * 60 * 1000, RESEND = 60 * 1000, MAX_ATTEMPTS = 5;
  const CONSENT_VERSION = 'draft-2026-11-08';

  // Как на сервере: согласие на распространение (ст. 10.1 152-ФЗ) — отдельной галочкой при первой подаче объявления
  function givePublicConsent(u, given) {
    if (['admin', 'moderator'].includes(u.role) || u.public_consent) return;
    if (!given) fail('Отметьте согласие на показ имени, города и телефона в объявлениях — без него объявление не опубликовать.');
    u.public_consent = true;
    db.consents.push({ user_id: u.id, contact_kind: u.phone ? 'phone' : 'email', kind: 'public_contact', text_version: CONSENT_VERSION, granted_at: now() });
  }
  const auth = {
    // Шаг 1. Запросить код. В готовом сайте код уходит по SMS/почте, здесь — возвращается для показа.
    requestCode({ kind, value, purpose }) {
      const contact = normalizeContact(kind, value);
      // Как на сервере: ответ не выдаёт, есть ли профиль. Для входа без профиля код не показывается.
      const user = findUserByContact(kind, contact);
      const silent = purpose === 'login' && !user;
      const last = db.codes.find(c => c.contact === contact && c.purpose === purpose && !c.consumed_at);
      if (last && Date.now() - last.sent_at < RESEND) fail(`Новый код можно запросить через ${Math.ceil((RESEND - (Date.now() - last.sent_at)) / 1000)} с.`);
      db.codes = db.codes.filter(c => c.contact !== contact);
      const code = String(Math.floor(1000 + Math.random() * 9000));
      db.codes.push({ contact, kind, purpose, code, sent_at: Date.now(), expires_at: Date.now() + CODE_TTL, attempts: 0, consumed_at: null });
      save();
      return { contact, ...(silent ? {} : { demoCode: code }), resendIn: RESEND / 1000 };
    },
    // Шаг 2. Проверить код и войти (или создать профиль).
    verifyCode({ contact, purpose, code, profile }) {
      const entry = db.codes.find(c => c.contact === contact && c.purpose === purpose && !c.consumed_at);
      if (!entry) fail('Запросите код заново.');
      if (Date.now() > entry.expires_at) fail('Срок действия кода истёк. Запросите новый.');
      if (entry.attempts >= MAX_ATTEMPTS) fail('Слишком много попыток. Запросите новый код.');
      if (String(code).trim() !== entry.code) {
        entry.attempts++; save();
        fail(entry.attempts >= MAX_ATTEMPTS ? 'Слишком много попыток. Запросите новый код.' : `Неверный код. Осталось попыток: ${MAX_ATTEMPTS - entry.attempts}.`);
      }
      entry.consumed_at = Date.now();
      let user = findUserByContact(entry.kind, contact);
      const created = purpose === 'register' && !user;   // контакт уже занят — просто вход
      if (created) {
        const t = now();
        user = { id: uid(), role: profile.type === 'dealer' ? 'dealer' : 'user', display_name: profile.name.trim(), phone: entry.kind === 'phone' ? contact : null, email: entry.kind === 'email' ? contact : null, city: profile.city || null, telegram: null, show_phone: false, notify_prefs: { messages: true, moderation: true, import_requests: true, saved_searches: false }, created_at: t, last_login_at: null, blocked_at: null, deleted_at: null };
        db.users.push(user);
        if (!profile.consent) fail('Нужно согласие на обработку персональных данных.');
        if (!profile.terms) fail('Нужно принять пользовательское соглашение и правила.');
        ['personal_data', 'terms'].concat(profile.marketing ? ['marketing'] : []).forEach(kind => db.consents.push({ user_id: user.id, contact_kind: entry.kind, kind, text_version: CONSENT_VERSION, granted_at: t }));
        if (profile.type === 'dealer') {
          const dealer = { id: uid(), kind: 'dealer', owner_user_id: user.id, legal_name: '', public_name: profile.company || '', inn: '', city: profile.city || '', address: '', phone: user.phone, email: user.email, website: '', working_hours: '', description: '', verification_status: 'draft', verification_note: null, created_at: t };
          db.dealers.push(dealer);
          db.dealer_members.push({ dealer_id: dealer.id, user_id: user.id, member_role: 'representative' });
        }
        audit(user.id, 'register', 'user', user.id, { kind: entry.kind });
      }
      if (!user) fail('Запросите код заново.');
      if (user.blocked_at) fail('Профиль заблокирован. Обратитесь в поддержку.');
      // приглашение в салон, если оно ждёт этот контакт
      const invite = db.dealer_invites.find(i => i.contact === contact && !i.accepted_at && !i.revoked_at);
      if (invite && user.role === 'user') {
        invite.accepted_at = now();
        user.role = 'dealer';
        db.dealer_members.push({ dealer_id: invite.dealer_id, user_id: user.id, member_role: 'representative' });
        notify(user.id, 'dealer', 'Вас добавили представителем салона ' + (byId('dealers', invite.dealer_id)?.public_name || ''), 'dealer');
      }
      user.last_login_at = now();
      store.set(SESSION, user.id);
      favorites.mergeGuest(user);
      audit(user.id, 'login', 'user', user.id);
      save();
      return { ...user, created };
    },
    // Только для прототипа: войти под готовым демо-профилем без кода
    demoLogin(userId) { const u = byId('users', userId); if (!u) fail('Нет такого демо-профиля'); store.set(SESSION, u.id); favorites.mergeGuest(u); u.last_login_at = now(); save(); return u; },
    current() { const id = store.get(SESSION); const u = id && byId('users', id); return u && !u.deleted_at && !u.blocked_at ? u : null; },
    logout() { store.remove(SESSION); }
  };

  // ---------------------------------------------------------------- права
  const isStaff = u => u && (u.role === 'moderator' || u.role === 'admin');
  const membership = u => u && db.dealer_members.find(m => m.user_id === u.id);
  const dealerOf = u => { const m = membership(u); return m ? byId('dealers', m.dealer_id) : null; };
  function canEditListing(u, l) {
    if (!u || !l) return false;
    if (l.seller_user_id === u.id) return true;
    const m = membership(u);
    return !!(m && l.dealer_id && m.dealer_id === l.dealer_id);
  }
  const requireUser = () => auth.current() || fail('Войдите в кабинет.');
  const requireStaff = () => { const u = requireUser(); if (!isStaff(u)) fail('Недостаточно прав.'); return u; };

  // ---------------------------------------------------------------- профиль
  const profile = {
    update(patch) {
      const u = requireUser();
      if (patch.display_name !== undefined && !patch.display_name.trim()) fail('Укажите имя.');
      if (patch.telegram && !/^[A-Za-z0-9_]{5,32}$/.test(patch.telegram)) fail('Telegram: 5–32 символа, латиница, цифры и «_», без @.');
      Object.assign(u, patch); save(); return u;
    },
    // Обезличивание вместо удаления — как anonymize_user() в базе
    remove() {
      const u = requireUser();
      Object.assign(u, { display_name: 'Удалённый пользователь', phone: null, email: null, telegram: null, city: null, deleted_at: now() });
      db.listings.filter(l => l.seller_user_id === u.id && ['draft', 'pending_moderation', 'published'].includes(l.status)).forEach(l => { l.status = 'archived'; });
      audit(u.id, 'anonymize', 'user', u.id);
      save(); auth.logout();
    }
  };

  // ---------------------------------------------------------------- объявления

  // ---- номера объявлений и защита от дубликатов
  // Номер короткий и читаемый по телефону: буква вида техники + 6 цифр. M — мотоциклы, A — автомобили, Z — запчасти.
  // Счётчик у каждой буквы свой и только растёт (номер удалённого объявления не используется повторно); больше 999 999 — цифр просто станет больше.
  const KIND_PREFIX = { moto: 'M', car: 'A', part: 'S' };
  const LOOK = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'У': 'Y' };
  const latin = v => String(v ?? '').toUpperCase().replace(/[А-ЯЁ]/g, c => LOOK[c] || c);
  function nextNo(kind) {
    const p = KIND_PREFIX[kind] || 'M';
    db.counters = db.counters || {};
    db.counters[p] = (db.counters[p] || 0) + 1;
    return p + '-' + String(db.counters[p]).padStart(6, '0');
  }
  // «m123», «М-000123», «M 123» → «M-000123»
  function normNo(v) {
    const m = latin(v).replace(/[\s\-№#]/g, '').match(/^([MAS])(\d{1,9})$/);
    return m ? m[1] + '-' + m[2].padStart(6, '0') : '';
  }
  // VIN или номер рамы: без пробелов и дефисов, латиницей (русские буквы-двойники заменяются), чтобы «RN34-1234567» и «rn34 1234567» считались одним номером
  const normVin = v => latin(v).replace(/[^A-Z0-9]/g, '');
  function checkVin(vin) {
    if (!vin) return;
    if (vin.length < 5 || vin.length > 20 || /^(.)\1+$/.test(vin) || !/\d/.test(vin)) fail('Номер рамы или VIN указан неверно: он должен содержать от 5 до 20 букв и цифр (например, RN34-1234567).');
  }
  const ACTIVE_OWN = ['draft', 'pending_moderation', 'published'];   // свои незавершённые и действующие
  const ACTIVE_ANY = ['pending_moderation', 'published'];            // чужие занимают номер, только когда объявление уже подано или опубликовано
  const sameSeller = (a, b) => a.seller_user_id === b.seller_user_id || (!!a.dealer_id && a.dealer_id === b.dealer_id);
  // next — объявление, которое сохраняют; scope — {seller_user_id, dealer_id} его владельца; selfId — его собственный id (если уже есть)
  // Выдать номера тем объявлениям, у которых их ещё нет (по порядку создания), и привести номер рамы к единому виду
  function numberAll() {
    db.counters = db.counters || {};
    (db.listings || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).forEach(l => { l.kind = l.kind || 'moto'; if (!l.public_no) l.public_no = nextNo(l.kind); if (l.vin) l.vin = normVin(l.vin); });
  }
  function checkDuplicates(next, scope, selfId) {
    const vin = next.vin;
    const what = next.kind === 'car' ? 'автомобиль' : 'мотоцикл';
    const mine = db.listings.filter(x => x.id !== selfId && sameSeller(x, scope) && ACTIVE_OWN.includes(x.status));
    if (vin) {
      const own = mine.find(x => x.vin === vin);
      if (own) fail(`У вас уже есть объявление с таким номером рамы или VIN: ${own.public_no} (${own.title}). Откройте его и измените, а новое не создавайте.`);
      const other = db.listings.find(x => x.id !== selfId && !sameSeller(x, scope) && x.vin === vin && ACTIVE_ANY.includes(x.status));
      if (other) {
        audit(scope.seller_user_id, 'listing_duplicate_vin', 'listing', other.id, { vin });
        fail('Объявление с таким номером рамы или VIN уже размещено на сайте. Если это ваш ' + what + ', напишите в поддержку — мы проверим документы и разберёмся.');
      }
    }
    if (next.kind === 'part') {
      const same = mine.find(x => x.kind === 'part' && String(x.part_name || '').toLowerCase() === String(next.part_name || '').toLowerCase() && (x.oem_no || '') === (next.oem_no || '') && Number(x.price) === Number(next.price) && (x.fits_brand || '') === (next.fits_brand || '') && (x.fits_model || '') === (next.fits_model || ''));
      if (same) fail(`У вас уже есть такое же объявление: ${same.public_no} (${same.title}). Если это ещё одна деталь, измените количество в существующем объявлении.`);
      return;
    }
    const pair = mine.find(x => x.kind === next.kind && x.brand === next.brand && x.model === next.model && Number(x.year) === Number(next.year) && Number(x.price) === Number(next.price) && !(x.vin && vin && x.vin !== vin));
    if (pair) fail(`У вас уже есть такое же объявление: ${pair.public_no} (${pair.title}). Если это другой ${what}, укажите его ${next.kind === 'car' ? 'VIN' : 'номер рамы или VIN'} — по нему мы отличаем одинаковые модели.`);
  }
  const STATUS = { draft: 'Черновик', pending_moderation: 'На модерации', published: 'Опубликовано', rejected: 'Отклонено', archived: 'В архиве', sold: 'Продано' };
  function validateListing(l, forSubmit) {
    const errors = [];
    if (l.kind === 'part') {
      if (!String(l.part_name || '').trim()) errors.push('название запчасти');
      if (!l.part_category) errors.push('категорию запчасти');
      if (l.fits_year_from && l.fits_year_to && Number(l.fits_year_from) > Number(l.fits_year_to)) errors.push('годы применимости (начальный год больше конечного)');
    } else {
      if (!l.brand) errors.push('марку');
      if (!l.model) errors.push('модель');
      if (!(l.year >= 1950 && l.year <= new Date().getFullYear() + 1)) errors.push('год выпуска');
      if (l.kind === 'car') {
        if (!l.body) errors.push('тип кузова');
        if (!l.fuel) errors.push('топливо');
        if (!l.transmission) errors.push('коробку передач');
        if (!l.drive) errors.push('привод');
        if (!l.steering) errors.push('расположение руля');
      }
    }
    if (!(l.price > 0)) errors.push('цену');
    if (!l.city) errors.push('город');
    if (forSubmit && (!l.description || l.description.trim().length < 20)) errors.push('описание (от 20 символов)');
    if (errors.length) fail('Укажите ' + errors.join(', ') + '.');
    const minImg = l.kind === 'part' ? Math.min(db.settings.min_images_part ?? 1, db.settings.min_images) : db.settings.min_images;
    if (forSubmit && l.photos.length < minImg) fail(`Добавьте не меньше ${minImg} ${minImg === 1 ? 'фотографии' : 'фотографий'} (сейчас ${l.photos.length}).`);
    if (l.photos.length > db.settings.max_images) fail(`Не больше ${db.settings.max_images} фотографий.`);
  }
  numberAll(); try { save(); } catch { }
  const listings = {
    STATUS,
    mine() {
      const u = requireUser(); const m = membership(u);
      return db.listings.filter(l => l.seller_user_id === u.id || (m && l.dealer_id === m.dealer_id)).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    },
    get(id) { return byId('listings', id) || (normNo(id) ? db.listings.find(l => l.public_no === normNo(id)) : null) || null; },
    // в прототипе все объявления уже в браузере — «загрузка» полного объявления мгновенная
    load(id) { return Promise.resolve(this.get(id)); },
    // Как на сервере: телефон — только вошедшим и если продавец его открыл; у салона — телефон салона
    contact(id) {
      requireUser();
      const l = this.get(id); if (!l) fail('Объявление снято с публикации.');
      statBump('listing', id, 'contact'); save();
      const d = l.dealer_id && byId('dealers', l.dealer_id); if (d && d.phone) return { phone: d.phone, telegram: null };
      const s = byId('users', l.seller_user_id);
      return s && s.show_phone ? { phone: s.phone, telegram: s.telegram || null } : { phone: null, telegram: null };
    },
    publicList() {
      return db.listings.filter(l => {
        if (l.status !== 'published') return false;
        if (l.expires_at && l.expires_at < now()) return false;
        const seller = byId('users', l.seller_user_id);
        if (!seller || seller.blocked_at || seller.deleted_at) return false;
        if (l.dealer_id && byId('dealers', l.dealer_id)?.verification_status !== 'verified') return false;
        return true;
      }).sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
    },
    save(data, { submit = false, publicConsent = false } = {}) {
      const u = requireUser();
      if (submit) givePublicConsent(u, publicConsent);
      let l = data.id ? byId('listings', data.id) : null;
      if (l && !canEditListing(u, l)) fail('Нет доступа к объявлению.');
      const t = now();
      const fields = ['brand', 'model', 'model_id', 'category', 'year', 'mileage_km', 'engine_cc', 'color', 'condition', 'documents', 'customs_cleared', 'in_russia', 'stock_status', 'storage', 'commission', 'old_price', 'city', 'price', 'price_negotiable', 'title', 'description', 'photos', 'vin', 'body', 'fuel', 'transmission', 'drive', 'steering', 'owners', 'hp', 'trim', 'part_name', 'oem_no', 'chassis', 'frame_no', 'engine_no', 'part_fb', 'part_lr', 'repair', 'ship_rf', 'part_category', 'part_condition', 'part_origin', 'quantity', 'fits_vehicle', 'fits_brand', 'fits_model', 'fits_year_from', 'fits_year_to'];
      const next = { ...(l || {}), ...Object.fromEntries(fields.map(f => [f, data[f]])) };
      next.kind = l ? (l.kind || 'moto') : (KIND_PREFIX[data.kind] ? data.kind : 'moto');
      next.oem_no = String(next.oem_no || '').toUpperCase().replace(/[^A-Z0-9\-]/g, '');
      next.title = (next.title || '').trim() || (next.kind === 'part' ? [next.part_name, next.fits_brand && 'для ' + [next.fits_brand, next.fits_model].filter(Boolean).join(' ')].filter(Boolean).join(' ') : `${next.brand} ${next.model}, ${next.year}`);
      next.vin = next.kind === 'part' ? '' : normVin(next.vin); checkVin(next.vin);
      validateListing(next, submit);
      const d0 = l ? null : (data.as_dealer ? dealerOf(u) : null);
      checkDuplicates(next, l ? { seller_user_id: l.seller_user_id, dealer_id: l.dealer_id } : { seller_user_id: u.id, dealer_id: d0 ? d0.id : null }, l && l.id);
      if (!l) {
        const d = d0;
        l = { id: uid(), kind: next.kind, public_no: nextNo(next.kind), seller_user_id: u.id, dealer_id: d ? d.id : null, status: 'draft', moderation_note: null, views: 0, created_at: t, published_at: null, expires_at: null };
        db.listings.push(l);
      }
      Object.assign(l, next, { updated_at: t });
      if (submit) {
        l.status = 'pending_moderation'; l.moderation_note = null;
        db.moderation_events.unshift({ listing_id: l.id, moderator_user_id: null, action: 'submitted', created_at: t });
      } else if (l.status === 'published' || l.status === 'rejected') {
        l.status = 'draft';
      }
      audit(u.id, submit ? 'listing_submit' : 'listing_save', 'listing', l.id);
      save(); return l;
    },
    republish(id) {
      const u = requireUser(); const l = byId('listings', id);
      if (!canEditListing(u, l)) fail('Нет доступа к объявлению.');
      const exp = l.expires_at ? new Date(l.expires_at) : null;
      if (l.status !== 'archived' || !exp || exp > new Date() || Date.now() - exp > 90 * 864e5) fail('Вернуть в показ можно объявление, снятое по сроку в последние 90 дней. Иначе — «Восстановить» и отправить на проверку.');
      l.status = 'published'; l.published_at = now(); l.expires_at = new Date(Date.now() + ((db.settings && db.settings.listing_lifetime_days) || 30) * 864e5).toISOString(); save(); return l;
    },
    renew(id) {
      const u = requireUser(); const l = byId('listings', id);
      if (!canEditListing(u, l)) fail('Нет доступа к объявлению.');
      if (l.status !== 'published') fail('Продлить можно только опубликованное объявление.');
      if (l.expires_at && new Date(l.expires_at) - Date.now() > 7 * 864e5) fail('Продлить можно за неделю до окончания срока.');
      l.expires_at = new Date(Date.now() + ((db.settings && db.settings.listing_lifetime_days) || 30) * 864e5).toISOString(); save(); return l;
    },
    setStatus(id, status) {
      const u = requireUser(); const l = byId('listings', id);
      if (!canEditListing(u, l)) fail('Нет доступа к объявлению.');
      const allowed = { archived: ['published', 'draft', 'rejected', 'pending_moderation'], sold: ['published'], draft: ['archived', 'rejected'] };
      if (!allowed[status]?.includes(l.status)) fail('Это действие сейчас недоступно.');
      l.status = status; l.updated_at = now(); audit(u.id, 'listing_' + status, 'listing', id); save(); return l;
    },
    remove(id) {
      const u = requireUser(); const l = byId('listings', id);
      if (!canEditListing(u, l) || l.status !== 'draft') fail('Удалить можно только черновик.');
      db.listings = db.listings.filter(x => x.id !== id); save();
    },
    view(id) { const l = byId('listings', id); if (l) { l.views = (l.views || 0) + 1; statBump('listing', id, 'view'); try { save(); } catch { } } }
  };

  // ---------------------------------------------------------------- избранное
  // Избранное работает и без входа: хранится в браузере, при входе переносится в кабинет.
  const GUEST_FAV = 'tk-guest-favorites';
  const guestFav = () => { const a = store.getJSON(GUEST_FAV, []); return Array.isArray(a) ? a : []; };
  const favorites = {
    has(listingId) { const u = auth.current(); return u ? db.favorites.some(f => f.user_id === u.id && f.listing_id === listingId) : guestFav().includes(listingId); },
    count() { const u = auth.current(); return u ? db.favorites.filter(f => f.user_id === u.id).length : guestFav().length; },
    mergeGuest(u) { const ids = guestFav(); if (!u || !ids.length) return; ids.forEach(id => { if (!db.favorites.some(f => f.user_id === u.id && f.listing_id === id) && byId('listings', id)) db.favorites.push({ user_id: u.id, listing_id: id, created_at: now() }); }); store.remove(GUEST_FAV); },
    toggle(listingId) {
      const u = auth.current();
      if (!u) { const a = guestFav().filter(x => x !== listingId); const on = a.length === guestFav().length; if (on) a.unshift(listingId); store.set(GUEST_FAV, JSON.stringify(a.slice(0, 200))); save(); return on; }
      const i = db.favorites.findIndex(f => f.user_id === u.id && f.listing_id === listingId);
      if (i >= 0) db.favorites.splice(i, 1); else { db.favorites.push({ user_id: u.id, listing_id: listingId, created_at: now() }); statBump('listing', listingId, 'favorite'); }
      save(); return i < 0;
    },
    list() { const u = auth.current(); return (u ? db.favorites.filter(f => f.user_id === u.id).map(f => f.listing_id) : guestFav()).map(id => byId('listings', id)).filter(Boolean); }
  };

  // ---------------------------------------------------------------- сообщения
  const messages = {
    conversations() {
      const u = requireUser();
      return db.conversations.filter(c => c.buyer_user_id === u.id || c.seller_user_id === u.id)
        .map(c => {
          const other = byId('users', c.buyer_user_id === u.id ? c.seller_user_id : c.buyer_user_id);
          const list = db.messages.filter(m => m.conversation_id === c.id);
          return { ...c, other, listing: byId('listings', c.listing_id), last: list[list.length - 1], unread: list.filter(m => m.sender_user_id !== u.id && !m.read_at).length };
        }).sort((a, b) => (b.last_message_at || '').localeCompare(a.last_message_at || ''));
    },
    thread(conversationId) {
      const u = requireUser(); const c = byId('conversations', conversationId);
      if (!c || (c.buyer_user_id !== u.id && c.seller_user_id !== u.id)) fail('Диалог не найден.');
      const list = db.messages.filter(m => m.conversation_id === c.id);
      list.forEach(m => { if (m.sender_user_id !== u.id && !m.read_at) m.read_at = now(); });
      save(); return list;
    },
    start(listingId) {
      const u = requireUser(); const l = byId('listings', listingId);
      if (!l) fail('Объявление не найдено.');
      if (l.seller_user_id === u.id) fail('Это ваше объявление.');
      let c = db.conversations.find(x => x.listing_id === listingId && x.buyer_user_id === u.id);
      if (!c) { c = { id: uid(), listing_id: listingId, buyer_user_id: u.id, seller_user_id: l.seller_user_id, created_at: now(), last_message_at: now() }; db.conversations.push(c); statBump('listing', listingId, 'message'); save(); }
      return c;
    },
    send(conversationId, body) {
      const u = requireUser(); const c = byId('conversations', conversationId);
      const text = String(body || '').trim();
      if (!text) fail('Напишите сообщение.');
      if (text.length > 5000) fail('Сообщение длиннее 5000 символов.');
      const m = { id: uid(), conversation_id: c.id, sender_user_id: u.id, body: text, created_at: now(), read_at: null };
      db.messages.push(m); c.last_message_at = m.created_at;
      const to = c.buyer_user_id === u.id ? c.seller_user_id : c.buyer_user_id;
      notify(to, 'message', 'Новое сообщение от ' + u.display_name, 'messages');
      const sv = byId('users', c.seller_user_id);   // продавец, за которого выложил модератор, ещё не входил — модераторам
      if (to === c.seller_user_id && sv && sv.created_by_staff && !sv.claimed_at) { const l = byId('listings', c.listing_id);
        db.users.filter(isStaff).forEach(x => notify(x.id, 'message', `Покупатель пишет по объявлению «${l ? l.title : ''}», продавец ${sv.display_name} ${sv.phone} ещё не входил — позвоните ему. Сообщение: ${text.slice(0, 150)}`, 'sellers-admin')); }
      save(); return m;
    },
    unreadCount() { const u = auth.current(); if (!u) return 0; const ids = db.conversations.filter(c => c.buyer_user_id === u.id || c.seller_user_id === u.id).map(c => c.id); return db.messages.filter(m => ids.includes(m.conversation_id) && m.sender_user_id !== u.id && !m.read_at).length; }
  };

  // ---------------------------------------------------------------- уведомления
  const notifications = {
    list() { const u = requireUser(); return db.notifications.filter(n => n.user_id === u.id); },
    unread() { const u = auth.current(); return u ? db.notifications.filter(n => n.user_id === u.id && !n.read_at).length : 0; },
    readAll() { const u = requireUser(); db.notifications.forEach(n => { if (n.user_id === u.id && !n.read_at) n.read_at = now(); }); save(); }
  };

  // ---------------------------------------------------------------- жалобы
  const REASONS = { fraud: 'Мошенничество', wrong_info: 'Неверные сведения', prohibited: 'Запрещённый товар', spam: 'Спам', abuse: 'Оскорбления', duplicate: 'Дубликат', other: 'Другое' };
  const reports = {
    REASONS,
    create(listingId, reason, comment) {
      const u = requireUser();
      if (!REASONS[reason]) fail('Выберите причину.');
      if (db.reports.some(r => r.reporter_user_id === u.id && r.listing_id === listingId && ['open', 'in_review'].includes(r.status))) fail('Вы уже отправили жалобу на это объявление.');
      db.reports.unshift({ id: uid(), reporter_user_id: u.id, listing_id: listingId, reason, comment: String(comment || '').slice(0, 2000), status: 'open', created_at: now() });
      save();
    }
  };

  // ---------------------------------------------------------------- заявки на импорт
  const IMPORT_STATUS = { new: 'Новая', in_progress: 'В работе', offer_sent: 'Предложение отправлено', won: 'Сделка', lost: 'Не состоялась', cancelled: 'Отменена' };
  const imports = {
    STATUS: IMPORT_STATUS,
    mine() { const u = requireUser(); return db.import_requests.filter(r => r.user_id === u.id); },
    create(data) {
      const u = requireUser();
      if (!data.request_text || data.request_text.trim().length < 5) fail('Опишите, какую технику ищете.');
      const r = { id: uid(), user_id: u.id, source: 'cabinet', client_kind: dealerOf(u) ? 'business' : 'private', request_text: data.request_text.trim(), quantity: Math.max(1, Number(data.quantity) || 1), budget_to: Number(data.budget_to) || null, contact: u.phone || u.email, status: 'new', internal_note: '', created_at: now(), updated_at: now() };
      db.import_requests.unshift(r); linkCalc(data.calculation_id, r); save(); return r;
    },
    // Заявка посетителя без регистрации — форма на главной странице
    createGuest({ client, request, contact, consent, name, brand, model, budget, year, lot, source, kind, oem, frame, calculation_id }) {
      if (!consent) fail('Нужно согласие на обработку данных.');
      const text = String(request || '').trim(); const c = String(contact || '').trim();
      if (text.length < 3) fail('Опишите, что ищете.');
      if (c.length < 5) fail('Укажите телефон или Telegram для связи.');
      const r = { id: uid(), user_id: auth.current()?.id || null, kind: kind || 'vehicle', source: source || 'site_form', client_kind: client === 'business' ? 'business' : 'private', request_text: text, name: name || null, brand: brand || null, model: model || null, year_from: Number(year) || null, budget_to: Number(budget) || null, lot: lot || null, oem: oem || null, frame: frame || null, quantity: Math.max(1, parseInt((text.match(/(\d+)\s*(шт|мотоцикл|единиц)/i) || [])[1], 10) || 1), contact: c, status: 'new', internal_note: '', consent_at: now(), consent_text_version: CONSENT_VERSION, created_at: now(), updated_at: now() };
      db.import_requests.unshift(r); linkCalc(calculation_id, r);
      const label = { parts: 'Запрос запчастей', vehicle: lot ? 'Заявка на лот ' + lot : 'Новая заявка на подбор' }[r.kind];
      db.users.filter(isStaff).forEach(s => notify(s.id, 'import', label + ': ' + text.slice(0, 60), 'imports-admin'));
      save(); return r;
    },
    cancel(id) { const u = requireUser(); const r = byId('import_requests', id); if (!r || r.user_id !== u.id) fail('Заявка не найдена.'); r.status = 'cancelled'; r.updated_at = now(); save(); }
  };

  // ---------------------------------------------------------------- мотосалон
  const dealer = {
    mine() { return dealerOf(auth.current()); },
    role() { return membership(auth.current())?.member_role || null; },
    update(patch) {
      const u = requireUser(); const d = dealerOf(u);
      if (!d) fail('Вы не представитель салона.');
      if (d.kind === 'company') fail('Карточку компании Takuhakobu меняет администратор в разделе «Контент сайта».');
      if (patch.inn && !innValid(patch.inn)) fail('ИНН не прошёл проверку контрольных цифр.');
      const requisitesChanged = (patch.inn !== undefined && patch.inn !== d.inn) || (patch.legal_name !== undefined && patch.legal_name !== d.legal_name);
      Object.assign(d, patch);
      if (requisitesChanged && d.verification_status !== 'draft') {
        d.verification_status = 'draft';
        d.verification_note = 'Реквизиты изменены — отправьте салон на проверку заново.';
      }
      save(); return d;
    },
    submit() {
      const u = requireUser(); const d = dealerOf(u);
      if (!d.legal_name || !d.public_name || !d.inn || !d.city) fail('Заполните юридическое название, название на витрине, ИНН и город.');
      if (!innValid(d.inn)) fail('ИНН не прошёл проверку контрольных цифр.');
      d.verification_status = 'pending'; d.verification_note = null; save();
    },
    addDocument(name) { const d = dealerOf(requireUser()); db.dealer_documents.push({ id: uid(), dealer_id: d.id, kind: 'other', name, created_at: now() }); save(); },
    documents() { const d = dealerOf(auth.current()); return d ? db.dealer_documents.filter(x => x.dealer_id === d.id) : []; },
    team() {
      const d = dealerOf(auth.current()); if (!d) return { members: [], invites: [] };
      return { members: db.dealer_members.filter(m => m.dealer_id === d.id).map(m => ({ ...m, user: byId('users', m.user_id) })), invites: db.dealer_invites.filter(i => i.dealer_id === d.id && !i.accepted_at && !i.revoked_at) };
    },
    invite(kind, value) {
      const u = requireUser(); const d = dealerOf(u);
      const contact = normalizeContact(kind, value);
      const existing = findUserByContact(kind, contact);
      if (existing && membership(existing)) fail('Этот пользователь уже представляет салон.');
      if (existing && existing.role !== 'user') fail('Этого пользователя нельзя добавить представителем.');
      if (db.dealer_invites.some(i => i.dealer_id === d.id && i.contact === contact && !i.accepted_at && !i.revoked_at)) fail('Приглашение уже отправлено.');
      db.dealer_invites.push({ id: uid(), dealer_id: d.id, contact, kind, created_at: now(), accepted_at: null, revoked_at: null });
      if (existing) notify(existing.id, 'dealer', 'Вас пригласили представителем в ' + (d.public_name || 'салон') + '. Войдите заново, чтобы принять.', 'overview');
      save();
    },
    // Загрузка объявлений из файла салона. Строки сопоставляются по external_id (номер в учёте салона):
    // есть — обновляем, нет — создаём. removeMissing: снять с публикации то, чего нет в файле.
    importRows(rows, { submit = true, removeMissing = false, publicConsent = false } = {}) {
      const u = requireUser(); const d = dealerOf(u);
      if (submit) givePublicConsent(u, publicConsent);
      if (!d) fail('Загрузка из файла доступна представителям салонов.');
      const report = { created: 0, updated: 0, drafts: 0, archived: 0, errors: [] };
      const seen = new Set(); const t = now();
      rows.forEach((row, index) => {
        const line = index + 2;
        try {
          if (!row.external_id) fail('нет номера в учёте (external_id)');
          if (seen.has(row.external_id)) fail('номер ' + row.external_id + ' повторяется в файле');
          seen.add(row.external_id);
          let l = db.listings.find(x => x.dealer_id === d.id && x.external_id === row.external_id);
          const data = { ...row, photos: row.photos && row.photos.length ? row.photos : (l?.photos || []) };
          const kind = KIND_PREFIX[row.kind] ? row.kind : 'moto'; data.kind = kind;
          if (l && (l.kind || 'moto') !== kind) fail('номер ' + row.external_id + ' уже занят объявлением другого типа техники');
          data.title = (data.title || '').trim() || (kind === 'part' ? [data.part_name, data.fits_brand && 'для ' + [data.fits_brand, data.fits_model].filter(Boolean).join(' ')].filter(Boolean).join(' ') : `${data.brand} ${data.model}, ${data.year}`);
          data.vin = kind === 'part' ? '' : normVin(data.vin); checkVin(data.vin);
          validateListing(data, false);
          checkDuplicates(data, { seller_user_id: u.id, dealer_id: d.id }, l && l.id);
          const enough = data.photos.length >= (kind === 'part' ? Math.min(db.settings.min_images_part ?? 1, db.settings.min_images) : db.settings.min_images) && (data.description || '').trim().length >= 20;
          const isNew = !l;
          if (isNew) { l = { id: uid(), kind, public_no: nextNo(kind), seller_user_id: u.id, dealer_id: d.id, external_id: row.external_id, source: 'import', status: 'draft', moderation_note: null, views: 0, created_at: t, published_at: null, expires_at: null }; db.listings.push(l); }
          const changed = isNew || ['price', 'description', 'mileage_km', 'year', 'title', 'quantity'].some(k => String(l[k] ?? '') !== String(data[k] ?? '')) || (row.photos && row.photos.length && JSON.stringify(row.photos) !== JSON.stringify(l.photos));
          const priceOnly = !isNew && l.status === 'published' && changed && ['description', 'mileage_km', 'year', 'title'].every(k => String(l[k] ?? '') === String(data[k] ?? '')) && !(row.photos && row.photos.length && JSON.stringify(row.photos) !== JSON.stringify(l.photos));
          { const { kind: _k, external_id: _e, ...fields } = data; Object.assign(l, fields, { updated_at: t }); }
          if (['sold', 'archived'].includes(l.status) && changed) l.status = 'draft';
          if (changed && !priceOnly) {
            if (submit && enough) l.status = 'pending_moderation';
            else if (l.status !== 'pending_moderation') { l.status = 'draft'; report.drafts++; }
          }
          isNew ? report.created++ : report.updated++;
        } catch (e) { report.errors.push(`Строка ${line}: ${e.userMessage || e.message}`); }
      });
      if (removeMissing && !report.errors.length) {
        db.listings.filter(l => l.dealer_id === d.id && l.external_id && !seen.has(l.external_id) && ['published', 'pending_moderation', 'draft'].includes(l.status)).forEach(l => { l.status = 'archived'; l.updated_at = t; report.archived++; });
      }
      audit(u.id, 'dealer_import', 'dealer', d.id, { created: report.created, updated: report.updated, errors: report.errors.length });
      save(); return report;
    },
    revokeInvite(id) { const i = byId('dealer_invites', id); if (i) { i.revoked_at = now(); save(); } },
    removeMember(userId) {
      const u = requireUser(); const d = dealerOf(u);
      if (!d || userId === u.id) fail('Себя исключить нельзя.');
      db.dealer_members = db.dealer_members.filter(m => !(m.dealer_id === d.id && m.user_id === userId));
      const x = byId('users', userId); if (x && x.role === 'dealer') x.role = 'user';
      save();
    }
  };

  // ---------------------------------------------------------------- модерация и администрирование
  const staff = {
    // в прототипе контакты не маскируются — открывать нечего
    revealContact() { requireStaff(); return { contact: '' }; },
    queue() { requireStaff(); return db.listings.filter(l => l.status === 'pending_moderation').sort((a, b) => a.updated_at.localeCompare(b.updated_at)); },
    listingFlags() { return Promise.resolve({}); },   // в превью без сервера проверок нет
    approve(id) {
      const m = requireStaff(); const l = byId('listings', id);
      l.status = 'published'; l.published_at = now(); l.expires_at = days(db.settings.listing_lifetime_days); l.moderation_note = null; l.updated_at = now();
      db.moderation_events.unshift({ listing_id: id, moderator_user_id: m.id, action: 'approved', created_at: now() });
      notify(l.seller_user_id, 'moderation', `Объявление «${l.title}» опубликовано`, 'listings');
      audit(m.id, 'listing_approve', 'listing', id); save();
    },
    reject(id, note) {
      const m = requireStaff(); const l = byId('listings', id);
      if (!note || !note.trim()) fail('Укажите причину отклонения — её увидит продавец.');
      l.status = 'rejected'; l.moderation_note = note.trim(); l.updated_at = now();
      db.moderation_events.unshift({ listing_id: id, moderator_user_id: m.id, action: 'rejected', note, created_at: now() });
      notify(l.seller_user_id, 'moderation', `Объявление «${l.title}» отклонено: ${note}`, 'listings');
      audit(m.id, 'listing_reject', 'listing', id); save();
    },
    reports() { requireStaff(); return db.reports.map(r => ({ ...r, listing: byId('listings', r.listing_id), reporter: byId('users', r.reporter_user_id) })); },
    resolveReport(id, action, note) {
      const m = requireStaff(); const r = byId('reports', id);
      r.status = action === 'hide' ? 'resolved' : 'rejected'; r.resolution_note = note || ''; r.resolved_by_user_id = m.id; r.resolved_at = now();
      if (action === 'hide') { const l = byId('listings', r.listing_id); if (l) { l.status = 'archived'; notify(l.seller_user_id, 'moderation', `Объявление «${l.title}» снято по жалобе${note ? ': ' + note : ''}`, 'listings'); } }
      audit(m.id, 'report_' + r.status, 'report', id); save();
    },
    dealers() { requireStaff(); return db.dealers.map(d => ({ ...d, owner: byId('users', d.owner_user_id), documents: db.dealer_documents.filter(x => x.dealer_id === d.id) })); },
    verifyDealer(id, ok, note) {
      const m = requireStaff(); const d = byId('dealers', id);
      if (!ok && !(note || '').trim()) fail('Укажите причину — её увидит владелец салона.');
      d.verification_status = ok ? 'verified' : 'rejected'; d.verification_note = ok ? null : note; d.verified_at = ok ? now() : null;
      notify(d.owner_user_id, 'dealer', ok ? 'Салон проверен — объявления салона видны на витрине' : 'Проверка салона не пройдена: ' + note, 'dealer');
      audit(m.id, ok ? 'dealer_verify' : 'dealer_reject', 'dealer', id); save();
    },
    imports() { requireStaff(); return db.import_requests.map(r => ({ ...r, user: byId('users', r.user_id), calculation: db.calculations.find(c => c.request_id === r.id) || null, deal: db.deals.find(d => d.request_id === r.id) || null })); },
    updateImport(id, status, note) {
      const m = requireStaff(); const r = byId('import_requests', id);
      const changed = r.status !== status;
      r.status = status; r.internal_note = note; r.updated_at = now();
      if (changed) notify(r.user_id, 'import', `Заявка на подбор: ${IMPORT_STATUS[status]}`, 'imports');
      // Сделка состоялась → приглашение оставить отзыв (одна ссылка на сделку). Отправляется клиенту после передачи мотоцикла.
      if (status === 'won' && r.kind !== 'parts' && !db.review_invites.some(i => i.import_request_id === r.id)) {
        db.review_invites.unshift({ token: uid().replace(/-/g, '').slice(0, 12), import_request_id: r.id, brand: r.brand || null, model: r.model || null, title: [r.brand, r.model].filter(Boolean).join(' ') ? 'Отзыв о покупке ' + [r.brand, r.model].filter(Boolean).join(' ') : 'Расскажите о покупке', contact: r.contact, created_at: now(), sent_at: null, used_at: null });
        if (r.user_id) notify(r.user_id, 'review', 'Поделитесь впечатлениями о покупке — ссылка в разделе «Мои заявки»', 'imports');
      }
      audit(m.id, 'import_update', 'import_request', id, { status }); save();
    },
    inviteFor(importId) { requireStaff(); return db.review_invites.find(i => i.import_request_id === importId) || null; },
    markInviteSent(token) { requireStaff(); const i = db.review_invites.find(x => x.token === token); if (i) { i.sent_at = now(); save(); } },
    users() { requireStaff(); return db.users.filter(u => !u.deleted_at); },
    setRole(userId, role) { const a = requireStaff(); if (a.role !== 'admin') fail('Только администратор.'); const u = byId('users', userId); if (u.id === a.id) fail('Нельзя изменить свою роль.'); u.role = role; audit(a.id, 'role_change', 'user', userId, { role }); save(); },
    setBlocked(userId, blocked) { const a = requireStaff(); if (a.role !== 'admin') fail('Только администратор.'); const u = byId('users', userId); if (u.id === a.id) fail('Нельзя заблокировать себя.'); u.blocked_at = blocked ? now() : null; audit(a.id, blocked ? 'block' : 'unblock', 'user', userId); save(); },
    settings() { return db.settings; },
    updateSettings(patch) {
      const a = requireStaff(); if (a.role !== 'admin') fail('Только администратор.');
      const next = { ...db.settings, ...patch };
      if (!(next.listing_lifetime_days >= 1 && next.listing_lifetime_days <= 365)) fail('Срок публикации: от 1 до 365 дней.');
      if (!(next.min_images >= 0 && next.max_images >= 1 && next.min_images <= next.max_images && next.max_images <= 50 && next.min_images_part >= 0 && next.min_images_part <= next.max_images)) fail('Проверьте число фотографий.');
      db.settings = next; audit(a.id, 'settings_update', 'settings', 'marketplace', patch); save();
    },
    audit() { requireStaff(); return db.audit_log.slice(0, 200).map(e => ({ ...e, actor: byId('users', e.actor_user_id) })); },
    counts() { return { queue: db.listings.filter(l => l.status === 'pending_moderation').length, reports: db.reports.filter(r => r.status === 'open').length, dealers: db.dealers.filter(d => d.verification_status === 'pending').length, imports: db.import_requests.filter(r => r.status === 'new').length }; }
  };

  // ---------------------------------------------------------------- вопросы, подписки на торги, отзывы
  const inbox = {
    question({ name, contact, text, page }) {
      if (!String(text || '').trim()) fail('Напишите вопрос.');
      db.questions.unshift({ id: uid(), name, contact, text: String(text).trim(), page, status: 'new', created_at: now() });
      db.users.filter(isStaff).forEach(s => notify(s.id, 'question', 'Новый вопрос: ' + String(text).slice(0, 60), 'inbox'));
      save();
    },
    /* Подписка на торги. channel: telegram — сообщение в Telegram (подписчик один раз нажимает «Старт» у бота),
       email — письмо со ссылкой на лот. Подбор лотов и рассылку на сервере делает
       marketplace-app/workers/notify-subscriptions.mjs по тем же правилам (notify-format.js). */
    subscribe({ brand, model, year, mileage, grade, contact, channel, email }) {
      channel = channel === 'email' ? 'email' : 'telegram';
      const mail = String(email || (channel === 'email' ? contact : '') || '').trim().toLowerCase();
      if (channel === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) fail('Укажите адрес электронной почты.');
      if (channel === 'telegram' && !String(contact || '').trim() && !auth.current()) fail('Укажите телефон или Telegram — на случай, если менеджеру нужно уточнить подписку.');
      const sub = { id: uid(), user_id: auth.current()?.id || null, brand: brand || null, model: String(model || '').trim() || null, year_from: Number(year) || null, mileage_to: Number(mileage) || null, grade_from: Number(grade) || null,
        channel, email: channel === 'email' ? mail : null, contact: String(contact || mail || '').trim(), telegram_chat_id: null, link_token: uid(), unsubscribe_token: uid(),
        active: true, expires_at: days(30), created_at: now(), last_checked_at: null };
      db.subscriptions.unshift(sub);
      save();
      if (window.TK_AUCTIONS) inbox.runMatching(window.TK_AUCTIONS.online);
      return sub;
    },
    // Прототип: имитация нажатия «Старт» у Telegram-бота по ссылке t.me/<бот>?start=<link_token>
    linkTelegram(token) { const s = db.subscriptions.find(x => x.link_token === token); if (!s) fail('Подписка не найдена.'); s.telegram_chat_id = 'demo-' + s.id.slice(0, 6); save(); if (window.TK_AUCTIONS) inbox.runMatching(window.TK_AUCTIONS.online); return s; },
    subscription(id) { return byId('subscriptions', id); },
    mySubscriptions() { const u = auth.current(); if (!u) return []; return db.subscriptions.filter(s => s.user_id === u.id || (u.email && s.email === u.email)); },
    stopSubscription(id) { const s = byId('subscriptions', id); if (!s) fail('Подписка не найдена.'); const u = auth.current(); if (s.user_id && (!u || (u.id !== s.user_id && !isStaff(u)))) fail('Это не ваша подписка.'); s.active = false; save(); },
    /* Подбор новых лотов для всех активных подписок. Каждому подписчику лот приходит один раз
       (в базе — уникальный ключ subscription_id + lot_id в notification_outbox). */
    runMatching(lots) {
      const N = window.TKNotify; if (!N || !lots) return 0;
      let created = 0; const t = now();
      db.subscriptions.filter(s => s.active !== false && s.expires_at > t).forEach(s => {
        if (s.channel === 'telegram' && !s.telegram_chat_id) return; // ждём, пока подписчик нажмёт «Старт» у бота
        lots.filter(l => l.status !== 'sold' && N.matches(s, l)).slice(0, 5).forEach(l => {
          if (db.outbox.some(o => o.subscription_id === s.id && o.lot_id === l.id)) return;
          const link = (window.TK ? window.TK.url(N.lotPath(l)) : N.lotPath(l));
          const mail = s.channel === 'email' ? N.email(l, link, '…/unsubscribe/' + s.unsubscribe_token) : null;
          db.outbox.unshift({ id: uid(), subscription_id: s.id, lot_id: l.id, channel: s.channel, to: s.channel === 'email' ? s.email : s.telegram_chat_id,
            text: mail ? mail.subject + '\n\n' + mail.text : N.telegram(l), link, status: 'sent', demo: true, created_at: t });
          created++;
        });
        s.last_checked_at = t;
      });
      if (created) { const u = auth.current(); if (u) notify(u.id, 'subscription', 'Новые лоты по подписке: ' + created, 'subscriptions'); }
      save(); return created;
    },
    outboxFor(subId) { return db.outbox.filter(o => o.subscription_id === subId); },
    outbox() { requireStaff(); return db.outbox; },
    // invite — код из ссылки-приглашения после сделки: такой отзыв помечается «Покупка подтверждена»
    review({ brand, model, name, city, text, photo, invite }) {
      if (String(text || '').trim().length < 20) fail('Напишите отзыв подробнее — хотя бы пару предложений.');
      const inv = invite ? db.review_invites.find(i => i.token === invite && !i.used_at) : null;
      if (invite && !inv) fail('Ссылка-приглашение недействительна или уже использована. Можно оставить обычный отзыв.');
      const r = { id: uid(), user_id: auth.current()?.id || null, brand: brand || inv?.brand || null, model: model || inv?.model || null, name, city, text: String(text).trim(), photo: photo || null,
        verified: !!inv, import_request_id: inv?.import_request_id || null, status: 'pending', created_at: now(), published_at: null };
      db.reviews.unshift(r);
      if (inv) inv.used_at = now();
      db.users.filter(isStaff).forEach(s => notify(s.id, 'review', (inv ? 'Отзыв по сделке от ' : 'Новый отзыв на проверку от ') + name, 'inbox'));
      save();
    },
    invite(token) { return db.review_invites.find(i => i.token === token) || null; },
    invites() { requireStaff(); return db.review_invites; },
    publishedReviews() { return db.reviews.filter(r => r.status === 'published').sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')); },
    all() { requireStaff(); return { questions: db.questions, subscriptions: db.subscriptions, reviews: db.reviews, outbox: db.outbox, invites: db.review_invites }; },
    setReview(id, status) { const m = requireStaff(); const r = byId('reviews', id); r.status = status; r.published_at = status === 'published' ? now() : null; audit(m.id, 'review_' + status, 'review', id); save(); },
    setQuestion(id, status) { requireStaff(); const q = byId('questions', id); q.status = status; save(); },
    counts() { return { questions: db.questions.filter(q => q.status === 'new').length, reviews: db.reviews.filter(r => r.status === 'pending').length }; },
    inviteForImport(importId) { const u = auth.current(); const r = byId('import_requests', importId); if (!u || !r || r.user_id !== u.id) return null; return db.review_invites.find(i => i.import_request_id === importId) || null; }
  };

  // ---------------------------------------------------------------- расчёты калькулятора
  // Расчёт можно сохранить без входа: он лежит в этом браузере и прикрепляется к заявке,
  // которую посетитель отправит следующей. После входа видны в «Моих расчётах».
  function linkCalc(calcId, request) {
    if (!calcId) return;
    const c = byId('calculations', calcId);
    if (!c || (c.user_id && c.user_id !== request.user_id)) return;
    c.request_id = request.id; if (!c.user_id && request.user_id) c.user_id = request.user_id;
  }
  const calc = {
    save({ profile, title, input, result, rate, rate_date }) {
      if (!input || !result) fail('Нечего сохранять: сначала посчитайте.');
      const u = auth.current();
      const own = db.calculations.filter(c => (u ? c.user_id === u.id : !c.user_id));
      if (own.length >= 50) fail('Сохранено уже 50 расчётов — удалите лишние в кабинете.');
      const c = { id: uid(), user_id: u?.id || null, request_id: null, deal_id: null, profile: profile === 'parts' ? 'parts' : 'moto', title: String(title || '').slice(0, 120) || 'Расчёт',
        input, result, rate_jpy_rub: Number(rate) || null, rate_date: rate_date || null, created_at: now() };
      db.calculations.unshift(c); save(); return c;
    },
    mine() { const u = auth.current(); return db.calculations.filter(c => (u ? c.user_id === u.id : !c.user_id && !c.request_id)); },
    get(id) { return byId('calculations', id) || null; },
    remove(id) {
      const u = auth.current(); const c = byId('calculations', id);
      if (!c || (c.user_id && (!u || c.user_id !== u.id))) fail('Расчёт не найден.');
      if (c.request_id) fail('Расчёт приложен к заявке — его видит менеджер, удалить нельзя.');
      db.calculations = db.calculations.filter(x => x.id !== id); save();
    }
  };

  // ---------------------------------------------------------------- сделки
  // Сделка начинается с выигранной заявки и ведётся сотрудником по этапам до передачи техники.
  // Клиент видит этапы и даты, внутренние заметки — только сотрудники.
  const DEAL_STAGES = { request: 'Заявка', selection: 'Подбор', purchase: 'Покупка', shipping: 'В пути', customs: 'Таможня', delivery: 'Доставка по России', handover: 'Передана владельцу', cancelled: 'Не состоялась' };
  const DEAL_DOCS = { contract: 'Договор', invoice: 'Инвойс', export_cert: 'Экспортный сертификат', customs: 'Таможенные документы', pts: 'ПТС / ЭПТС', act: 'Акт передачи', other: 'Другое' };
  const STAGE_DATE = { purchase: 'purchased_at', shipping: 'shipped_at', customs: 'customs_at', handover: 'handed_at' };
  const dealView = d => ({ ...d, client: byId('users', d.client_user_id), manager: byId('users', d.manager_user_id), request: byId('import_requests', d.request_id),
    events: db.deal_events.filter(e => e.deal_id === d.id), documents: db.deal_documents.filter(x => x.deal_id === d.id),
    calculation: db.calculations.find(c => c.deal_id === d.id || (d.request_id && c.request_id === d.request_id)) || null });
  const num = v => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v));
  const deals = {
    STAGES: DEAL_STAGES, DOCS: DEAL_DOCS,
    list() { requireStaff(); return db.deals.map(dealView); },
    get(id) { const u = requireUser(); const d = byId('deals', id); if (!d || (!isStaff(u) && d.client_user_id !== u.id)) fail('Сделка не найдена.'); return dealView(d); },
    // клиент: свои сделки без внутренних заметок
    mine() {
      const u = requireUser();
      return db.deals.filter(d => d.client_user_id === u.id).map(d => {
        const v = dealView(d);
        return { ...v, note: null, events: v.events.filter(e => e.kind === 'stage'), purchase_jpy: null, expenses_rub: null };
      });
    },
    createFromRequest(requestId) {
      const m = requireStaff(); const r = byId('import_requests', requestId);
      if (!r) fail('Заявка не найдена.');
      const ex = db.deals.find(d => d.request_id === r.id); if (ex) return dealView(ex);
      const d = { id: uid(), request_id: r.id, client_user_id: r.user_id || null, manager_user_id: m.id, brand_text: r.brand || null, model_text: r.model || null, year: r.year_from || null, vin_or_frame: r.frame || null, city: null,
        stage: 'selection', contract_no: null, contract_date: null, purchase_jpy: null, expenses_rub: null, total_rub: null, rate_jpy_rub: null, rate_date: null,
        purchased_at: null, shipped_at: null, customs_at: null, handed_at: null, closed_at: null, outcome: null, note: '', created_at: now(), updated_at: now() };
      db.deals.unshift(d);
      const c = db.calculations.find(x => x.request_id === r.id); if (c) c.deal_id = d.id;
      db.deal_events.unshift({ id: uid(), deal_id: d.id, actor_user_id: m.id, kind: 'stage', stage: 'selection', text: 'Сделка открыта по заявке.', created_at: now() });
      if (r.status !== 'won') { r.status = 'won'; r.updated_at = now(); }
      if (r.user_id) notify(r.user_id, 'import', 'По вашей заявке открыта сделка — этапы видны в кабинете', 'deals');
      audit(m.id, 'deal_create', 'deal', d.id, { request: r.id }); save(); return dealView(d);
    },
    update(id, patch) {
      const m = requireStaff(); const d = byId('deals', id); if (!d) fail('Сделка не найдена.');
      ['brand_text', 'model_text', 'vin_or_frame', 'city', 'contract_no', 'note'].forEach(k => { if (patch[k] !== undefined) d[k] = String(patch[k] || '').trim().slice(0, k === 'note' ? 2000 : 120) || null; });
      if (patch.contract_date !== undefined) d.contract_date = patch.contract_date || null;
      if (patch.year !== undefined) { const y = num(patch.year); if (y !== null && (y < 1900 || y > 2100)) fail('Год указан неверно.'); d.year = y; }
      ['purchase_jpy', 'expenses_rub', 'total_rub', 'rate_jpy_rub'].forEach(k => { if (patch[k] !== undefined) { const v = num(patch[k]); if (v !== null && v < 0) fail('Суммы не могут быть отрицательными.'); d[k] = v; } });
      d.updated_at = now(); audit(m.id, 'deal_update', 'deal', id); save(); return dealView(d);
    },
    setStage(id, stage, text) {
      const m = requireStaff(); const d = byId('deals', id); if (!d) fail('Сделка не найдена.');
      if (!DEAL_STAGES[stage]) fail('Неизвестный этап.');
      if (d.stage === stage) return dealView(d);
      d.stage = stage; d.updated_at = now();
      if (STAGE_DATE[stage] && !d[STAGE_DATE[stage]]) d[STAGE_DATE[stage]] = now();
      if (stage === 'handover' || stage === 'cancelled') { d.closed_at = now(); d.outcome = stage === 'handover' ? 'done' : 'cancelled'; } else { d.closed_at = null; d.outcome = null; }
      db.deal_events.unshift({ id: uid(), deal_id: d.id, actor_user_id: m.id, kind: 'stage', stage, text: String(text || '').trim().slice(0, 500) || null, created_at: now() });
      if (d.client_user_id) notify(d.client_user_id, 'import', 'Сделка: ' + DEAL_STAGES[stage].toLowerCase(), 'deals');
      audit(m.id, 'deal_stage', 'deal', id, { stage }); save(); return dealView(d);
    },
    addNote(id, text) {
      const m = requireStaff(); const d = byId('deals', id); if (!d) fail('Сделка не найдена.');
      const s = String(text || '').trim(); if (s.length < 2) fail('Напишите заметку.');
      db.deal_events.unshift({ id: uid(), deal_id: d.id, actor_user_id: m.id, kind: 'note', stage: null, text: s.slice(0, 2000), created_at: now() });
      d.updated_at = now(); save(); return dealView(d);
    },
    addDocument(id, { kind, name }) {
      const m = requireStaff(); const d = byId('deals', id); if (!d) fail('Сделка не найдена.');
      if (!DEAL_DOCS[kind]) fail('Выберите вид документа.');
      const n = String(name || '').trim(); if (!n) fail('Укажите название или имя файла.');
      db.deal_documents.unshift({ id: uid(), deal_id: d.id, kind, name: n.slice(0, 160), media_key: null, uploaded_by: m.id, created_at: now() });
      db.deal_events.unshift({ id: uid(), deal_id: d.id, actor_user_id: m.id, kind: 'document', stage: null, text: DEAL_DOCS[kind] + ': ' + n.slice(0, 120), created_at: now() });
      d.updated_at = now(); save(); return dealView(d);
    },
    counts() { return { open: db.deals.filter(d => !d.closed_at).length }; }
  };

  // ---------------------------------------------------------------- контент сайта
  // Тексты, контакты, вопросы и кейсы главной страницы. Исходник — data/site-content.js,
  // правки администратора в прототипе хранятся в браузере и показываются вместо исходника.
  const content = {
    // пустые поля реквизитов в сохранённом контенте берутся из data/site-content.js
    get() { return (function (v) { const d = JSON.parse(JSON.stringify(window.TK_SITE_CONTENT || {})); if (!v) return d; const l = Object.assign({}, d.legal || {}); Object.entries(v.legal || {}).forEach(([k, x]) => { if (x) l[k] = x; }); v.legal = l; return v; })(db.site_content); },
    isEdited() { return !!db.site_content; },
    save(next) { const a = requireStaff(); if (a.role !== 'admin') fail('Только администратор.'); db.site_content = next; audit(a.id, 'content_update', 'site_content', 'main'); save(); },
    reset() { const a = requireStaff(); if (a.role !== 'admin') fail('Только администратор.'); db.site_content = null; save(); }
  };

  // ---------------------------------------------------------------- прочее
  const util = {
    // Где техника: в наличии в России, в пути из Японии, в Японии
    STOCK: { stock: 'В наличии', transit: 'В пути', japan: 'В Японии' },
    stockStatus: l => l.stock_status || (l.in_russia === false ? 'japan' : 'stock'),
    user: id => byId('users', id),
    dealerById: id => byId('dealers', id),
    salons: () => db.dealers.filter(d => d.kind !== 'company' && d.verification_status === 'verified'),
    demoUsers: () => db.users.filter(u => u.demo && !u.deleted_at),
    demoPhotos,
    innValid,
    reset() { db = seed(); numberAll(); save(); auth.logout(); },
    isStaff,
    normNo, normVin, listingNo: l => (l && l.public_no) || '',
    isCompany: l => !!(l && l.dealer_id && byId('dealers', l.dealer_id)?.kind === 'company'),
    sellerLabel(l) { if (l.dealer_id) return byId('dealers', l.dealer_id)?.public_name || 'Мотосалон'; return byId('users', l.seller_user_id)?.display_name || 'Частное лицо'; }
  };

  // ---------------------------------------------------------------- статистика по дням (как на сервере: lib/stats.mjs)
  // db.stat: { 'тип:номер:вид:ГГГГ-ММ-ДД': количество }
  function statBump(type, id, kind) { const k = `${type}:${id}:${kind}:${now().slice(0, 10)}`; db.stat = db.stat || {}; db.stat[k] = (db.stat[k] || 0) + 1; }
  const statSum = (type, id, days = 30) => { const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10), out = {};
    Object.entries(db.stat || {}).forEach(([k, n]) => { const [t, i, kind, day] = k.split(':'); if (t === type && i === id && day > from) out[kind] = (out[kind] || 0) + n; }); return out; };
  const stats = {
    listing: id => ({ view: 0, contact: 0, message: 0, favorite: 0, ...statSum('listing', id) }),
    restSeen(ids) { (ids || []).forEach(id => statBump('rest', id, 'view')); save(); },
    restClick(id, what) { const kind = { site: 'click_site', tg: 'click_tg', phone: 'click_phone' }[what]; if (kind) { statBump('rest', id, kind); save(); } },
    overview(days = 30) {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      const groups = new Map();
      db.listings.forEach(l => { const key = l.dealer_id ? 'd:' + l.dealer_id : 'u:' + l.seller_user_id;
        const g = groups.get(key) || { key, name: l.dealer_id ? (byId('dealers', l.dealer_id)?.public_name || 'Салон') : (byId('users', l.seller_user_id)?.display_name || 'Без имени'), dealer: !!l.dealer_id, published: 0, view: 0, contact: 0, message: 0, favorite: 0 };
        if (l.status === 'published') g.published++;
        const s = statSum('listing', l.id, days); ['view', 'contact', 'message', 'favorite'].forEach(k => { g[k] += s[k] || 0; });
        groups.set(key, g); });
      const rest = (db.rest || []).filter(r => r.status === 'published').map(r => ({ id: r.id, name: r.name, status: r.status, view: 0, click_site: 0, click_tg: 0, click_phone: 0, ...statSum('rest', r.id, days) }));
      return Promise.resolve({ days, sellers: [...groups.values()].sort((a, b) => b.view - a.view), rest: rest.sort((a, b) => b.view - a.view) });
    }
  };
  // ---------------------------------------------------------------- объявление «за продавца» (как на сервере, миграция 025)
  const staffSellers = {
    create({ name, phone, city, email } = {}) {
      const m = auth.current(); if (!isStaff(m)) fail('Недостаточно прав.');
      const n = String(name || '').trim(); if (n.length < 2) fail('Укажите имя продавца.');
      const digits = String(phone || '').replace(/\D/g, ''), ten = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
      if (!/^9\d{9}$/.test(ten)) fail('Введите мобильный номер: 10 цифр после +7, начиная с 9.');
      if (db.users.some(u => u.phone === '+7' + ten)) fail('Этот номер уже зарегистрирован на сайте — продавец может подать объявление сам из своего кабинета.');
      const em = String(email || '').trim().toLowerCase();
      if (em && !/^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(em)) fail('Проверьте адрес электронной почты.');
      if (em && db.users.some(u => String(u.email || '').toLowerCase() === em)) fail('Эта почта уже есть у другого профиля на сайте.');
      const u = { id: uid(), role: 'user', display_name: n.slice(0, 80), phone: '+7' + ten, email: em || null, city: String(city || '').trim() || null, telegram: null, show_phone: false,
        notify_prefs: { messages: true, moderation: true, import_requests: true, saved_searches: false }, created_at: now(), last_login_at: null, blocked_at: null, deleted_at: null,
        created_by_staff: m.id, claimed_at: null, needs_claim: true };
      db.users.push(u); audit(m.id, 'seller_create', 'user', u.id); save(); return { id: u.id };
    },
    list() {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      return Promise.resolve({ sellers: db.users.filter(u => u.created_by_staff && !u.deleted_at).map(u => {
        const ls = db.listings.filter(l => l.seller_user_id === u.id && l.status !== 'archived');
        return { id: u.id, name: u.display_name, phone: u.phone, email: u.email, city: u.city, created_at: u.created_at, claimed_at: u.claimed_at, last_login_at: u.last_login_at,
          created_by_name: byId('users', u.created_by_staff)?.display_name || null, listings: ls.length, published: ls.filter(l => l.status === 'published').length,
          items: ls.map(l => ({ id: l.id, title: l.title, status: l.status })),
          messages: u.claimed_at ? [] : db.conversations.filter(cv => cv.seller_user_id === u.id).flatMap(cv => db.messages.filter(ms => ms.conversation_id === cv.id && ms.sender_user_id !== u.id)
            .map(ms => ({ text: ms.body, at: ms.created_at, buyer: byId('users', ms.sender_user_id)?.display_name || '', title: byId('listings', cv.listing_id)?.title || '' }))).sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 10) };
      }).sort((a, b) => (a.claimed_at ? 1 : 0) - (b.claimed_at ? 1 : 0)) });
    },
    saveListing(sellerId, data = {}, opts = {}) {
      const m = auth.current(); if (!isStaff(m)) fail('Недостаточно прав.');
      const s = byId('users', sellerId); if (!s || !s.created_by_staff) fail('Профиль продавца не найден.');
      if (s.claimed_at) fail('Продавец уже подтвердил профиль — дальше он ведёт объявления сам.');
      const min = (db.settings && db.settings.min_images) || 5;
      if ((data.photos || []).length < min) fail(`Добавьте не меньше ${min} фотографий (сейчас ${(data.photos || []).length}).`);
      if (String(data.description || '').trim().length < 20) fail('Укажите описание (от 20 символов).');
      const was = db.me; db.me = s.id;   // черновик сохраняется от имени продавца, как на сервере
      let r; try { r = listings.save({ ...data, as_dealer: false }, { submit: false }); } finally { db.me = was; }
      const l = byId('listings', r.id); if (l) { l.prepared_by = m.id; if (opts.publish === true) { l.status = 'published'; l.published_at = l.published_at || now(); } }
      audit(m.id, opts.publish === true ? 'seller_listing_publish' : 'seller_listing', 'listing', r.id, { seller: s.id }); save(); return { ...r, published: opts.publish === true };
    },
    setEmail(sellerId, email) {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      const s = byId('users', sellerId); if (!s || !s.created_by_staff) fail('Профиль продавца не найден.');
      if (s.claimed_at) fail('Продавец подтвердил профиль — почту он меняет сам.');
      const em = String(email || '').trim().toLowerCase();
      if (em && !/^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(em)) fail('Проверьте адрес электронной почты.');
      if (em && db.users.some(u => u.id !== s.id && String(u.email || '').toLowerCase() === em)) fail('Эта почта уже есть у другого профиля на сайте.');
      s.email = em || null; save(); return { ok: true };
    },
    remove(sellerId) {
      const m = auth.current(); if (!isStaff(m)) fail('Недостаточно прав.');
      const s = byId('users', sellerId); if (!s || !s.created_by_staff) fail('Профиль продавца не найден.');
      if (s.claimed_at) fail('Продавец подтвердил профиль — удалить его может только он сам или администратор.');
      db.listings = db.listings.filter(l => l.seller_user_id !== s.id);
      db.users = db.users.filter(u => u.id !== s.id); audit(m.id, 'seller_remove', 'user', s.id); save(); return { ok: true };
    },
    claim({ consent, terms, publicContact, showPhone } = {}) {
      const u = auth.current(); if (!u) fail('Войдите в кабинет.');
      if (consent !== true) fail('Нужно согласие на обработку персональных данных.');
      if (terms !== true) fail('Нужно принять пользовательское соглашение и правила.');
      const s = byId('users', u.id); if (!s.created_by_staff || s.claimed_at) fail('Профиль уже подтверждён.');
      ['personal_data', 'terms'].concat(publicContact === true ? ['public_contact'] : []).forEach(kind => db.consents.push({ user_id: s.id, contact_kind: 'phone', kind, text_version: CONSENT_VERSION, granted_at: now() }));
      s.claimed_at = now(); s.needs_claim = false; s.show_phone = publicContact === true && showPhone === true;
      if (publicContact === true) s.public_consent = true;
      let published = 0;
      if (publicContact === true) db.listings.forEach(l => { if (l.seller_user_id === s.id && l.status === 'draft' && l.prepared_by) { l.status = 'published'; l.published_at = now(); published++; } });
      db.users.filter(isStaff).forEach(x => notify(x.id, 'moderation', `Продавец ${s.display_name} подтвердил профиль` + (published ? `, опубликовано объявлений: ${published}` : ' (без согласия на показ контактов — объявления остались черновиками)'), 'sellers-admin'));
      save(); return { ok: true, published };
    }
  };
  // ---------------------------------------------------------------- «Мото отдых»: как на сервере (lib/rest.mjs)
  const REST_KINDS = ['tour', 'rental', 'school', 'base', 'club'];
  const rest = {
    list() {
      const me = auth.current(), all = (db.rest || []).map(r => ({ ...r, mine: !!(me && r.owner_user_id === me.id),
        owner: r.owner_user_id ? (u => u ? { id: u.id, name: u.display_name, contact: u.phone || u.email } : null)(byId('users', r.owner_user_id)) : null }));
      return isStaff(me) ? all : all.filter(r => r.status === 'published' || r.mine);
    },
    mine() { return this.list().filter(r => r.mine); },
    // Заявка клиента организатору: в кабинет владельца карточки и сотрудникам (как lib/rest.mjs)
    lead(id, d = {}) {
      if (d.consent !== true) fail('Нужно согласие на передачу имени и телефона организатору.');
      const s = v => String(v || '').trim();
      if (s(d.name).length < 2) fail('Укажите имя.');
      const digits = s(d.phone).replace(/\D/g, ''), ten = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
      if (!/^9\d{9}$/.test(ten)) fail('Введите мобильный номер: 10 цифр после +7, начиная с 9.');
      const p = (db.rest || []).find(x => x.id === id && x.status === 'published'); if (!p) fail('Организатор не найден.');
      const me = auth.current();
      (db.rest_leads = db.rest_leads || []).unshift({ id: uid(), provider_id: p.id, user_id: me ? me.id : null, name: s(d.name).slice(0, 80), phone: '+7' + ten, dates: s(d.dates).slice(0, 120) || null,
        people: Number(d.people) > 0 ? Math.min(100, Math.round(Number(d.people))) : null, message: s(d.message).slice(0, 1000) || null, status: 'new', owner_note: null, consent_at: now(), created_at: now(), updated_at: now(), seen_at: null });
      if (p.owner_user_id) notify(p.owner_user_id, 'rest_lead', 'Новая заявка с сайта Takuhakobu — ' + p.name + '. Откройте кабинет, раздел «Заявки клиентов».', 'rest-leads');
      db.users.filter(isStaff).forEach(u => notify(u.id, 'rest', 'Мото отдых: заявка клиента — ' + p.name + (p.owner_user_id ? '' : ' (кабинет организатора не привязан — передайте вручную)'), 'rest-leads'));
      save(); return { ok: true };
    },
    leads() {
      const me = auth.current(); if (!me) fail('Войдите в профиль.');
      const staff = isStaff(me), provs = db.rest || [];
      const rows = (db.rest_leads || []).map(l => ({ l, p: provs.find(x => x.id === l.provider_id) })).filter(x => x.p && (staff || x.p.owner_user_id === me.id));
      if (!staff) rows.forEach(x => { if (x.l.status === 'new') { x.l.status = 'seen'; x.l.seen_at = now(); } });
      save();
      return Promise.resolve({ leads: rows.map(({ l, p }) => ({ ...l, provider_name: p.name, ...(staff ? { owner_linked: !!p.owner_user_id } : {}) })) });
    },
    leadStatus(id, status, note) {
      const me = auth.current(); const l = (db.rest_leads || []).find(x => x.id === id); const p = l && (db.rest || []).find(x => x.id === l.provider_id);
      if (!l || !p || !me || !(isStaff(me) || p.owner_user_id === me.id)) fail('Заявка не найдена.');
      if (!['new', 'seen', 'contacted', 'booked', 'declined'].includes(status)) fail('Неизвестный статус.');
      l.status = status; if (note !== undefined) l.owner_note = String(note || '').slice(0, 500) || null; l.updated_at = now(); l.seen_at = l.seen_at || now();
      save(); return { ok: true };
    },
    setOwner(id, contact) {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      const p = (db.rest || []).find(x => x.id === id); if (!p) fail('Заявка не найдена.');
      const s = String(contact || '').trim(); let owner = null;
      if (s) { const digits = s.replace(/\D/g, ''), ten = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
        owner = db.users.find(u => !u.deleted_at && !u.blocked_at && (s.includes('@') ? String(u.email || '').toLowerCase() === s.toLowerCase() : u.phone === '+7' + ten));
        if (!owner) fail('Пользователь с таким контактом не зарегистрирован. Попросите организатора зарегистрироваться на сайте.'); }
      p.owner_user_id = owner ? owner.id : null;
      if (owner) notify(owner.id, 'rest_lead', 'Карточка «' + p.name + '» в разделе «Мото отдых» привязана к вашему кабинету. Заявки клиентов будут приходить сюда.', 'rest-leads');
      save(); return { ok: true };
    },
    submit(d = {}) {
      if (d.consent !== true) fail('Нужно согласие на обработку данных и публикацию сведений о компании.');
      const s = v => String(v || '').trim();
      const miss = [];
      if (s(d.name).length < 2) miss.push('название'); if (!REST_KINDS.includes(d.kind)) miss.push('формат');
      if (!s(d.region)) miss.push('регион'); if (s(d.summary).length < 30) miss.push('описание (от 30 символов)');
      if (miss.length) fail('Укажите ' + miss.join(', ') + '.');
      if (s(d.contact).length < 3) fail('Укажите телефон или почту для связи с модератором.');
      const t = now();
      (db.rest = db.rest || []).unshift({ id: uid(), status: 'pending', name: s(d.name), kind: d.kind, region: s(d.region), city: s(d.city) || null, summary: s(d.summary).slice(0, 1000),
        season: d.season || 'summer', level: d.level || 'any', rental: !!d.rental, price_from: Number(d.price_from) > 0 ? Number(d.price_from) : null,
        site: s(d.site) || null, phone: s(d.phone) || null, tg: s(d.tg) ? 'https://t.me/' + s(d.tg).replace(/^https?:\/\/t\.me\//, '').replace(/^@/, '') : null,
        photos: (d.photos || []).slice(0, 5), contact_name: s(d.contact_name) || null, contact: s(d.contact), submitted_by: auth.current() ? auth.current().id : null, verified: false, moderation_note: null, created_at: t, published_at: null });
      db.users.filter(isStaff).forEach(u => notify(u.id, 'rest', 'Мото отдых: новая заявка — ' + s(d.name), 'rest-admin'));
      save(); return { ok: true };
    },
    moderate(id, patch = {}) {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      const r = (db.rest || []).find(x => x.id === id); if (!r) fail('Заявка не найдена.');
      if (patch.status) { r.status = patch.status; r.published_at = patch.status === 'published' ? (r.published_at || now()) : null; if (patch.status === 'published' && !r.owner_user_id && r.submitted_by) r.owner_user_id = r.submitted_by; }
      if (patch.verified !== undefined) r.verified = !!patch.verified;
      if (patch.note !== undefined) r.moderation_note = patch.note || null;
      if (patch.fields) Object.assign(r, patch.fields);
      save(); return { ok: true };
    },
    remove(id) { if (!isStaff(auth.current())) fail('Недостаточно прав.'); db.rest = (db.rest || []).filter(x => x.id !== id); save(); return { ok: true }; }
  };
  // ---------------------------------------------------------------- пульт: в превью сервера нет — показываем, как он выглядит
  const ops = {
    state() {
      if (!isStaff(auth.current())) fail('Недостаточно прав.');
      const t = now();
      return Promise.resolve({ at: t, alerts: [], runs: [],
        jobs: { backup: 'Резервная копия базы и фото', maintenance: 'Очистка данных по срокам (152-ФЗ)', rates: 'Курсы ЦБ', notify: 'Рассылка подписок на торги', monitor: 'Проверка сайта (этот пульт)' },
        checks: [
          { key: 'demo', label: 'Это превью без сервера', level: 'off', text: 'на настоящем сайте здесь будут фоновые задачи, загрузка лотов, курсы, диск и очереди' },
          { key: 'queue:moderation', label: 'Объявления на модерации', level: db.listings.some(l => l.status === 'pending_moderation') ? 'warn' : 'ok', text: db.listings.filter(l => l.status === 'pending_moderation').length + ' в очереди' },
          { key: 'queue:requests', label: 'Новые заявки на подбор', level: db.import_requests.some(r => r.status === 'new') ? 'warn' : 'ok', text: db.import_requests.filter(r => r.status === 'new').length + ' без ответа' }
        ] });
    },
    digest() { fail('Сводка отправляется только на настоящем сайте.'); }
  };
  window.TKDemo = { rest, stats, staffSellers, ops, auth, profile, listings, favorites, messages, notifications, reports, imports, dealer, staff, content, inbox, calc, deals, util, settings: () => db.settings };
})();
