/* ДАННЫЕ САЙТА С СЕРВЕРА (marketplace-app/server).
   Тот же набор методов, что у прототипа (demo-store.js), поэтому страницы работают с ним одинаково:
   чтение — сразу из снимка данных, который сервер присылает при открытии страницы и после каждого действия;
   действия (сохранить, отправить, одобрить…) — запросы к серверу, возвращают Promise.
   Сборка сайта с --backend server подключает этот файл вместо demo-store.js, а скрипты страницы
   запускает только после получения данных (см. loadPageScripts). */
(function () {
  'use strict';
  const store = window.TK.storage;
  const API = ((window.SITE_CONFIG || {}).apiBase || '/api').replace(/\/$/, '');
  const now = () => new Date().toISOString();
  const fail = message => { const e = new Error(message); e.userMessage = message; throw e; };
  const empty = () => ({ version: 'server', me: null, settings: { listing_fee_enabled: false, listing_lifetime_days: 30, min_images: 5, min_images_part: 1, max_images: 20 }, site_content: null,
    users: [], dealers: [], dealer_members: [], dealer_invites: [], dealer_documents: [], listings: [], favorites: [], conversations: [], messages: [], notifications: [],
    reports: [], import_requests: [], questions: [], subscriptions: [], reviews: [], outbox: [], review_invites: [], audit_log: [], moderation_events: [], dealer_feeds: [], dealer_api: null });
  let db = empty();
  let online = false;
  const byId = (table, id) => (db[table] || []).find(row => row.id === id);
  const invite = (location.hash.match(/^#invite-([\w-]+)$/) || [])[1] || null;

  // ---------------------------------------------------------------- связь с сервером
  async function post(path, body) {
    let res;
    try {
      res = await fetch(API + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-TK': '1' }, body: JSON.stringify({ ...body, invite }) });
    } catch { fail('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.'); }
    let data = null;
    try { data = await res.json(); } catch { /* не JSON */ }
    if (!data) fail(res.status === 413 ? 'Слишком большие фотографии — уменьшите их число.' : 'Сервер не ответил. Попробуйте ещё раз или позвоните нам.');
    if (data.state) { db = data.state; online = true; document.dispatchEvent(new CustomEvent('tk:data')); }
    if (!data.ok) fail(data.error || 'Не получилось выполнить действие.');
    return data.result;
  }
  const rpc = (name, ...args) => post('/rpc/' + name, { args });
  // Действие, после которого страница перерисовывается по новым данным
  const act = (name, ...args) => rpc(name, ...args);

  // ---------------------------------------------------------------- вход
  const GUEST_FAV = 'tk-guest-favorites';
  const guestFav = () => { const a = store.getJSON(GUEST_FAV, []); return Array.isArray(a) ? a : []; };
  const current = () => (db.me ? byId('users', db.me) || null : null);
  const auth = {
    requestCode: ({ kind, value, purpose }) => rpc('auth.requestCode', { kind, value, purpose }),
    async verifyCode({ contact, purpose, code, profile }) {
      const r = await rpc('auth.verifyCode', { contact, purpose, code, profile, guestFavorites: guestFav() });
      store.remove(GUEST_FAV);
      return { ...(byId('users', r.id) || { id: r.id }), created: !!r.created };
    },
    demoLogin() { fail('На настоящем сайте вход — только по коду.'); },
    current,
    logout: () => act('auth.logout')
  };
  const isStaff = u => !!u && (u.role === 'moderator' || u.role === 'admin');
  const membership = u => u && db.dealer_members.find(m => m.user_id === u.id);
  const dealerOf = u => { const m = membership(u); return m ? byId('dealers', m.dealer_id) : null; };
  const requireUser = () => current() || fail('Войдите в кабинет.');
  const requireStaff = () => { const u = requireUser(); if (!isStaff(u)) fail('Недостаточно прав.'); return u; };

  const profile = {
    update: patch => act('profile.update', patch),
    remove: () => act('profile.remove')
  };
  // Telegram-бот: состояние приходит с сервером, ссылка подключения — по запросу
  const telegram = {
    info: () => db.telegram || { enabled: false, linked: false },
    link: () => rpc('profile.telegramLink'),
    unlink: () => act('profile.telegramUnlink')
  };
  // Бот в мессенджере MAX — так же, как Telegram
  const max = {
    info: () => db.max || { enabled: false, linked: false },
    link: consent => rpc('profile.maxLink', { consent: consent === true }),
    unlink: () => act('profile.maxUnlink'),
    codes: on => act('profile.maxCodes', on === true)
  };

  // ---------------------------------------------------------------- объявления
  const STATUS = { draft: 'Черновик', pending_moderation: 'На модерации', published: 'Опубликовано', rejected: 'Отклонено', archived: 'В архиве', sold: 'Продано' };
  // Витрина: краткий список опубликованных объявлений (GET /api/storefront, общий кэш на сервере).
  // Полные объявления (описание, все фото, видео) подгружаются по одному — listings.load / listings.one.
  let storefront = null;
  const full = new Map(), sellers = new Map();
  async function loadStorefront() {
    try { const r = await fetch(API + '/storefront', { credentials: 'same-origin' }); const d = await r.json(); if (d && d.ok && Array.isArray(d.items)) storefront = d.items; }
    catch (e) { console.error('Витрина не загружена:', e.message); }
  }
  const isPublic = l => {
    if (l.status !== 'published' || (l.expires_at && l.expires_at < now())) return false;
    if (l.dealer_id && byId('dealers', l.dealer_id)?.verification_status !== 'verified') return false;
    return true;
  };
  const listings = {
    STATUS,
    addVideo: (listingId, file, onProgress) => upload('/upload/video', file, { listing: listingId }, onProgress),
    removeVideo: id => act('listingVideos.remove', id),
    mine() { const u = requireUser(); const m = membership(u); return db.listings.filter(l => l.seller_user_id === u.id || (m && l.dealer_id === m.dealer_id)).sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))); },
    get: id => byId('listings', id) || full.get(id) || (storefront && storefront.find(l => l.id === id)) || (() => { const m = String(id || '').toUpperCase().replace(/[\s\-№#]/g, '').match(/^([MAS])(\d{1,9})$/); const no = m ? m[1] + '-' + m[2].padStart(6, '0') : ''; return no ? db.listings.find(l => l.public_no === no) : null; })() || null,
    publicList: () => (storefront || db.listings.filter(isPublic)).slice().sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || ''))),
    // Полное объявление: своё уже есть в снимке, чужое — запросом (один раз за визит)
    contact: id => rpc('listings.contact', id),
    async load(id) {
      const own = byId('listings', id); if (own) return own;
      if (full.has(id)) return full.get(id);
      try { const r = await rpc('listings.one', id); full.set(r.listing.id, r.listing); if (r.seller) sellers.set(r.seller.id, r.seller); return r.listing; }
      catch { return null; }
    },
    async save(data, opts = {}) { const r = await rpc('listings.save', data, { submit: !!opts.submit, publicConsent: !!opts.publicConsent }); return byId('listings', r.id) || { ...data, id: r.id }; },
    setStatus: (id, status) => act('listings.setStatus', id, status),
    renew: id => act('listings.renew', id),
    republish: id => act('listings.republish', id),
    remove: id => act('listings.remove', id),
    view(id) { const k = 'tk-viewed-' + id; if (sessionStorage.getItem(k)) return; try { sessionStorage.setItem(k, '1'); } catch { } fetch(API + '/rpc/listings.view', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-TK': '1' }, body: JSON.stringify({ args: [id] }) }).catch(() => {}); }
  };

  // ---------------------------------------------------------------- избранное (гость — в браузере, после входа — на сервере)
  const favorites = {
    has(listingId) { const u = current(); return u ? db.favorites.some(f => f.listing_id === listingId) : guestFav().includes(listingId); },
    count() { const u = current(); return u ? db.favorites.length : guestFav().length; },
    mergeGuest() { },
    toggle(listingId) {
      if (!current()) { const a = guestFav().filter(x => x !== listingId); const on = a.length === guestFav().length; if (on) a.unshift(listingId); store.set(GUEST_FAV, JSON.stringify(a.slice(0, 200))); return on; }
      // Сразу меняем снимок, чтобы сердечко переключилось без ожидания; сервер подтвердит
      const i = db.favorites.findIndex(f => f.listing_id === listingId); const on = i < 0;
      if (on) db.favorites.push({ user_id: db.me, listing_id: listingId, created_at: now() }); else db.favorites.splice(i, 1);
      rpc('favorites.toggle', listingId).catch(e => console.error('Избранное не сохранено:', e.message));
      return on;
    },
    list() { const ids = current() ? db.favorites.map(f => f.listing_id) : guestFav(); return ids.map(id => byId('listings', id)).filter(Boolean); }
  };

  // ---------------------------------------------------------------- сообщения и уведомления
  const messages = {
    conversations() {
      const u = requireUser();
      return db.conversations.map(c => {
        const other = byId('users', c.buyer_user_id === u.id ? c.seller_user_id : c.buyer_user_id);
        const list = db.messages.filter(m => m.conversation_id === c.id);
        return { ...c, other, listing: byId('listings', c.listing_id), last: list[list.length - 1], unread: list.filter(m => m.sender_user_id !== u.id && !m.read_at).length };
      }).sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
    },
    thread(conversationId) {
      const u = requireUser(); const c = byId('conversations', conversationId); if (!c) fail('Диалог не найден.');
      const list = db.messages.filter(m => m.conversation_id === c.id);
      if (list.some(m => m.sender_user_id !== u.id && !m.read_at)) { list.forEach(m => { if (m.sender_user_id !== u.id && !m.read_at) m.read_at = now(); }); rpc('messages.read', c.id).catch(() => {}); }
      return list;
    },
    async start(listingId) { const r = await rpc('messages.start', listingId); return byId('conversations', r.id) || { id: r.id }; },
    send: (conversationId, body) => act('messages.send', conversationId, body),
    unreadCount() { const u = current(); if (!u) return 0; return db.messages.filter(m => m.sender_user_id !== u.id && !m.read_at).length; }
  };
  const notifications = {
    list: () => { requireUser(); return db.notifications; },
    unread: () => (current() ? db.notifications.filter(n => !n.read_at).length : 0),
    readAll() { db.notifications.forEach(n => { if (!n.read_at) n.read_at = now(); }); return rpc('notifications.readAll'); }
  };
  const REASONS = { fraud: 'Мошенничество', wrong_info: 'Неверные сведения', prohibited: 'Запрещённый товар', spam: 'Спам', abuse: 'Оскорбления', duplicate: 'Дубликат', other: 'Другое' };
  const reports = { REASONS, create: (listingId, reason, comment) => act('reports.create', listingId, reason, comment) };

  // ---------------------------------------------------------------- заявки
  const IMPORT_STATUS = { new: 'Новая', in_progress: 'В работе', offer_sent: 'Предложение отправлено', won: 'Сделка', lost: 'Не состоялась', cancelled: 'Отменена' };
  const imports = {
    STATUS: IMPORT_STATUS,
    mine: () => { const u = requireUser(); return db.import_requests.filter(r => r.user_id === u.id); },
    create: data => act('imports.create', data),
    createGuest: data => act('imports.createGuest', data),
    cancel: id => act('imports.cancel', id)
  };

  // ---------------------------------------------------------------- мотосалон
  const dealer = {
    mine: () => dealerOf(current()),
    role: () => membership(current())?.member_role || null,
    update: patch => act('dealer.update', patch),
    submit: () => act('dealer.submit'),
    addDocument: name => act('dealer.addDocument', name),
    documents: () => { const d = dealerOf(current()); return d ? db.dealer_documents.filter(x => x.dealer_id === d.id) : []; },
    team() { const d = dealerOf(current()); if (!d) return { members: [], invites: [] }; return { members: db.dealer_members.filter(m => m.dealer_id === d.id).map(m => ({ ...m, user: byId('users', m.user_id) })), invites: db.dealer_invites.filter(i => i.dealer_id === d.id) }; },
    invite: (kind, value) => act('dealer.invite', kind, value),
    importRows: (rows, opts) => rpc('dealer.importRows', rows, opts || {}),
    feeds: () => db.dealer_feeds || [],
    saveFeed: f => act('dealer.saveFeed', f),
    removeFeed: id => act('dealer.removeFeed', id),
    runFeed: id => rpc('dealer.runFeed', id),
    apiInfo: () => db.dealer_api || null,
    createApiKey: () => rpc('dealer.createApiKey'),
    revokeApiKey: () => act('dealer.revokeApiKey'),
    revokeInvite: id => act('dealer.revokeInvite', id),
    removeMember: userId => act('dealer.removeMember', userId)
  };

  // ---------------------------------------------------------------- модерация
  const staff = {
    queue() { requireStaff(); return db.listings.filter(l => l.status === 'pending_moderation').sort((a, b) => String(a.updated_at).localeCompare(String(b.updated_at))); },
    approve: id => act('staff.approve', id),
    listingFlags: ids => rpc('staff.listingFlags', ids),   // подсказки модератору: дубль VIN, чужие фото, цена
    revealContact: (type, id) => rpc('staff.revealContact', type, id),
    reject: (id, note) => act('staff.reject', id, note),
    reports() { requireStaff(); return db.reports.map(r => ({ ...r, listing: byId('listings', r.listing_id), reporter: byId('users', r.reporter_user_id) })); },
    resolveReport: (id, action, note) => act('staff.resolveReport', id, action, note),
    dealers() { requireStaff(); return db.dealers.map(d => ({ ...d, owner: byId('users', d.owner_user_id), documents: db.dealer_documents.filter(x => x.dealer_id === d.id) })); },
    verifyDealer: (id, ok, note) => act('staff.verifyDealer', id, ok, note),
    imports() { requireStaff(); return db.import_requests.map(r => ({ ...r, user: byId('users', r.user_id), calculation: (db.calculations || []).find(c => c.request_id === r.id) || null, deal: (db.deals || []).find(d => d.request_id === r.id) || null })); },
    updateImport: (id, status, note) => act('staff.updateImport', id, status, note),
    inviteFor(importId) { requireStaff(); return db.review_invites.find(i => i.import_request_id === importId) || null; },
    markInviteSent: tok => act('staff.markInviteSent', tok),
    users() { requireStaff(); return db.users.filter(u => !u.deleted_at); },
    setRole: (userId, role) => act('staff.setRole', userId, role),
    setBlocked: (userId, blocked) => act('staff.setBlocked', userId, blocked),
    settings: () => db.settings,
    updateSettings: patch => act('staff.updateSettings', patch),
    audit() { requireStaff(); return db.audit_log.map(e => ({ ...e, actor: byId('users', e.actor_user_id) })); },
    counts: () => ({ queue: db.listings.filter(l => l.status === 'pending_moderation').length, reports: db.reports.filter(r => r.status === 'open').length, dealers: db.dealers.filter(d => d.verification_status === 'pending').length, imports: db.import_requests.filter(r => r.status === 'new').length })
  };

  // ---------------------------------------------------------------- вопросы, подписки, отзывы
  const inbox = {
    question: data => act('inbox.question', data),
    subscribe: data => rpc('inbox.subscribe', data),
    linkTelegram() { fail('Откройте бота в Telegram и нажмите «Старт».'); },
    subscription: id => byId('subscriptions', id),
    mySubscriptions: () => (current() ? db.subscriptions : []),
    stopSubscription: id => act('inbox.stopSubscription', id),
    runMatching: () => 0,   // подбор лотов делает сервер (workers/notify-subscriptions.mjs)
    outboxFor: subId => db.outbox.filter(o => o.subscription_id === subId),
    outbox: () => { requireStaff(); return db.outbox; },
    review: data => act('inbox.review', data),
    invite: tok => db.review_invites.find(i => i.token === tok) || null,
    invites: () => { requireStaff(); return db.review_invites; },
    publishedReviews: () => db.reviews.filter(r => r.status === 'published').sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || ''))),
    all: () => { requireStaff(); return { questions: db.questions, subscriptions: db.subscriptions, reviews: db.reviews, outbox: db.outbox, invites: db.review_invites }; },
    setReview: (id, status) => act('inbox.setReview', id, status),
    setQuestion: (id, status) => act('inbox.setQuestion', id, status),
    counts: () => ({ questions: db.questions.filter(q => q.status === 'new').length, reviews: db.reviews.filter(r => r.status === 'pending').length }),
    inviteForImport(importId) { const u = current(); const r = byId('import_requests', importId); if (!u || !r || r.user_id !== u.id) return null; return db.review_invites.find(i => i.import_request_id === importId) || null; }
  };

  // ---------------------------------------------------------------- контент сайта
  const content = {
    get: () => (function (v) { const d = JSON.parse(JSON.stringify(window.TK_SITE_CONTENT || {})); if (!v) return d; const l = Object.assign({}, d.legal || {}); Object.entries(v.legal || {}).forEach(([k, x]) => { if (x) l[k] = x; }); v.legal = l; return v; })(db.site_content),
    isEdited: () => !!db.site_content,
    save: next => act('content.save', next),
    reset: () => act('content.reset')
  };

  // ---------------------------------------------------------------- прочее
  function innValid(inn) {
    if (!/^(\d{10}|\d{12})$/.test(inn)) return false;
    const d = inn.split('').map(Number); const check = w => (w.reduce((s, k, i) => s + k * d[i], 0) % 11) % 10;
    if (d.length === 10) return check([2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[9];
    return check([7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[10] && check([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) === d[11];
  }
  // Заглушка-рисунок для лотов торгов, пока нет фото от поставщика данных
  function demoPhoto(brand, model, hue, index) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},18%,16%)"/><stop offset="1" stop-color="hsl(${hue},12%,7%)"/></linearGradient></defs><rect width="800" height="560" fill="url(#g)"/><g fill="none" stroke="hsl(${hue},40%,62%)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><circle cx="230" cy="320" r="90"/><circle cx="580" cy="320" r="90"/><path d="M230 320 L330 190 L470 190 L580 320 M330 190 L300 140 L250 140 M470 190 L520 130 L580 130 M380 190 L420 270 L480 270"/></g><text x="40" y="500" fill="#ffffffcc" font-family="Arial,sans-serif" font-size="30" font-weight="700">${String(brand).replace(/[<&]/g, '')} ${String(model).replace(/[<&]/g, '')}</text><text x="40" y="535" fill="#ffffff80" font-family="Arial,sans-serif" font-size="20">ФОТО ${index}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  const util = {
    normNo: v => { const m = String(v ?? '').toUpperCase().replace(/[\s\-№#]/g, '').match(/^([MAS])(\d{1,9})$/); return m ? m[1] + '-' + m[2].padStart(6, '0') : ''; },
    STOCK: { stock: 'В наличии', transit: 'В пути', japan: 'В Японии' },
    stockStatus: l => l.stock_status || (l.in_russia === false ? 'japan' : 'stock'),
    user: id => byId('users', id) || sellers.get(id),
    dealerById: id => byId('dealers', id),
    salons: () => db.dealers.filter(d => d.kind !== 'company' && d.verification_status === 'verified'),
    demoUsers: () => [],
    demoPhotos: (brand, model, hue, count = 5) => Array.from({ length: count }, (_, i) => demoPhoto(brand, model, (hue + i * 23) % 360, i + 1)),
    innValid,
    reset() { fail('Недоступно на настоящем сайте.'); },
    isStaff,
    isCompany: l => !!(l && l.dealer_id && byId('dealers', l.dealer_id)?.kind === 'company'),
    sellerLabel(l) { if (l.dealer_id) return byId('dealers', l.dealer_id)?.public_name || 'Мотосалон'; return byId('users', l.seller_user_id)?.display_name || 'Частное лицо'; },
    online: () => online,
    refresh: () => post('/bootstrap', {})
  };

  // ---------------------------------------------------------------- расчёты калькулятора
  // Гостевые расчёты сервер в снимок не кладёт (у гостя нет кабинета), поэтому сохранённые из этого
  // браузера держим под рукой локально — чтобы показать их в форме заявки и приложить к ней.
  const GUEST_CALC = 'tk-guest-calcs';
  const guestCalcs = () => { const a = store.getJSON(GUEST_CALC, []); return Array.isArray(a) ? a : []; };
  const calc = {
    async save(data) {
      const c = await rpc('calc.save', data);
      if (!current()) store.setJSON(GUEST_CALC, [c, ...guestCalcs()].slice(0, 20));
      return c;
    },
    mine() { const u = current(); return u ? (db.calculations || []).filter(c => c.user_id === u.id) : guestCalcs().filter(c => !c.request_id); },
    get(id) { return (db.calculations || []).find(c => c.id === id) || guestCalcs().find(c => c.id === id) || null; },
    remove: id => act('calc.remove', id)
  };

  // ---------------------------------------------------------------- сделки
  const DEAL_STAGES = { request: 'Заявка', selection: 'Подбор', purchase: 'Покупка', shipping: 'В пути', customs: 'Таможня', delivery: 'Доставка по России', handover: 'Передана владельцу', cancelled: 'Не состоялась' };
  const DEAL_DOCS = { contract: 'Договор', invoice: 'Инвойс', export_cert: 'Экспортный сертификат', customs: 'Таможенные документы', pts: 'ПТС / ЭПТС', act: 'Акт передачи', other: 'Другое' };
  const dealView = d => ({ ...d, client: byId('users', d.client_user_id), manager: byId('users', d.manager_user_id), request: byId('import_requests', d.request_id),
    events: (db.deal_events || []).filter(e => e.deal_id === d.id), documents: (db.deal_documents || []).filter(x => x.deal_id === d.id),
    calculation: (db.calculations || []).find(c => c.deal_id === d.id || (d.request_id && c.request_id === d.request_id)) || null });

  // ---------------------------------------------------------------- загрузка файлов (видео, документы архива): потоком, с индикатором
  function upload(path, file, params, onProgress) {
    return new Promise((ok, bad) => {
      const q = new URLSearchParams(Object.entries(params || {}).filter(([, v]) => v != null && v !== '')).toString();
      const x = new XMLHttpRequest();
      x.open('POST', API + path + (q ? '?' + q : ''));
      x.withCredentials = true;
      x.setRequestHeader('X-TK', '1'); x.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'файл'));
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      if (onProgress && x.upload) x.upload.onprogress = e => { if (e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100)); };
      const err = m => { const e = new Error(m); e.userMessage = m; bad(e); };
      x.onerror = () => err('Нет связи с сервером. Проверьте интернет и повторите загрузку.');
      x.onload = () => {
        let d = null; try { d = JSON.parse(x.responseText); } catch { /* не JSON */ }
        if (!d) return err(x.status === 413 ? 'Файл слишком большой.' : 'Сервер не ответил. Попробуйте ещё раз.');
        if (!d.ok) return err(d.error || 'Не получилось загрузить файл.');
        post('/bootstrap', {}).catch(() => {}).then(() => ok(d));
      };
      x.send(file);
    });
  }
  const archive = {
    KINDS: { contract: 'Договор', invoice: 'Инвойс', export_cert: 'Экспортный сертификат', customs: 'Таможня', pts: 'ПТС / ЭПТС', act: 'Акт', payment: 'Платёж', correspondence: 'Переписка', photo: 'Фото и видео', other: 'Другое' },
    list: opts => rpc('archive.list', opts || {}),
    accounts: q => rpc('archive.accounts', { q: q || '' }),
    conversations: userId => rpc('archive.conversations', userId),
    saveConversation: id => rpc('archive.saveConversation', id),
    upload: (file, params, onProgress) => upload('/upload/archive', file, params, onProgress),
    url: (id, inline) => API + '/archive/file/' + encodeURIComponent(id) + (inline ? '?inline=1' : '')
  };
  const deals = {
    STAGES: DEAL_STAGES, DOCS: DEAL_DOCS,
    list() { requireStaff(); return (db.deals || []).map(dealView); },
    mine() { const u = current(); return u ? (db.deals || []).filter(d => d.client_user_id === u.id).map(dealView) : []; },
    get(id) { const d = byId('deals', id); if (!d) fail('Сделка не найдена.'); return dealView(d); },
    createFromRequest: id => act('deals.createFromRequest', id),
    update: (id, patch) => act('deals.update', id, patch),
    setStage: (id, stage, text) => act('deals.setStage', id, stage, text),
    addNote: (id, text) => act('deals.addNote', id, text),
    addDocument: (id, doc) => act('deals.addDocument', id, doc),
    counts() { return { open: (db.deals || []).filter(d => !d.closed_at).length }; }
  };

  // ---------------------------------------------------------------- лоты японских аукционов: выгрузка Aleado из файла (только сотрудники)
  const auctionImport = {
    state: () => rpc('staff.aleadoState'),
    upload: (file, onProgress) => upload('/upload/aleado', file, {}, onProgress),
    keyCreate: () => rpc('staff.uploadKeyCreate'),     // личный ключ для «Загрузить Aleado.cmd» (миграция 027)
    keyRevoke: () => rpc('staff.uploadKeyRevoke')
  };

  // ---------------------------------------------------------------- «Мото отдых»: заявки организаторов и проверка
  const rest = {
    list: () => db.rest || [],                       // всем — опубликованные, сотрудникам — все заявки (решает сервер)
    submit: data => act('rest.submit', data),
    moderate: (id, patch) => act('rest.moderate', id, patch),
    remove: id => act('rest.remove', id),
    // заявки клиентов организаторам (миграция 024)
    lead: (id, data) => act('rest.lead', id, data),
    leads: () => rpc('rest.leads'),
    leadStatus: (id, status, note) => act('rest.leadStatus', id, status, note),
    setOwner: (id, contact) => act('rest.setOwner', id, contact),
    mine: () => (db.rest || []).filter(r => r.mine)
  };
  // ---------------------------------------------------------------- статистика (lib/stats.mjs): учёт без ожидания ответа
  const stats = {
    listing: id => (byId('listings', id) || {}).stats30 || null,   // своё объявление: за 30 дней, приходит с данными сайта
    restSeen: ids => { if (ids && ids.length) rpc('stats.restSeen', ids).catch(() => {}); },
    restClick: (id, what) => { rpc('stats.restClick', id, what).catch(() => {}); },
    overview: days => rpc('stats.overview', days)
  };
  // ---------------------------------------------------------------- объявление «за продавца» (миграция 025)
  const staffSellers = {
    create: data => act('sellers.create', data),
    list: () => rpc('sellers.list'),
    saveListing: (sellerId, data, opts) => act('sellers.saveListing', sellerId, data, opts || {}),
    remove: id => act('sellers.remove', id),
    setEmail: (id, email) => act('sellers.setEmail', id, email),
    claim: data => act('sellers.claim', data)
  };
  // ---------------------------------------------------------------- пульт (lib/ops.mjs)
  const ops = {
    state: () => rpc('ops.state'),
    digest: () => act('ops.digest')
  };
  window.TKDemo = { server: true, archive, auctionImport, rest, stats, staffSellers, ops, uploadContentVideo: (file, onProgress) => upload('/upload/content-video', file, {}, onProgress).then(d => d.video), auth, profile, telegram, max, listings, favorites, messages, notifications, reports, imports, dealer, staff, content, inbox, calc, deals, util, settings: () => db.settings };

  // ---------------------------------------------------------------- запуск страницы
  // Скрипты страницы помечены при сборке type="text/x-after-boot": запускаем их по порядку, когда данные получены.
  function loadPageScripts() {
    const list = [...document.querySelectorAll('script[type="text/x-after-boot"]')];
    return list.reduce((p, s) => p.then(() => new Promise(ok => {
      const el = document.createElement('script'); el.src = s.dataset.src; el.async = false;
      el.onload = ok; el.onerror = () => { console.error('Не загрузился ' + s.dataset.src); ok(); };
      s.replaceWith(el);
    })), Promise.resolve());
  }
  const domReady = new Promise(ok => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok, { once: true }) : ok()));
  // Витрина нужна только страницам с объявлениями: главная (техника в наличии), объявления, карточка, страницы марок и моделей.
  // Страницу смотрим, когда документ разобран: этот файл подключён в <head>, до <body> и скриптов страницы.
  const extra = domReady.then(() => {
    const page = (document.body && document.body.dataset.page) || '';
    const needStorefront = /^(market|market\/item|model|brand)$/.test(page) || !!document.querySelector('script[data-src*="marketplace.js"],script[data-src*="app.js"]');
    const itemId = page === 'market/item' ? new URLSearchParams(location.search).get('id') || document.querySelector('meta[name="tk-listing-id"]')?.content || null : null;
    return Promise.all([needStorefront ? loadStorefront() : null, itemId ? listings.load(itemId) : null]);
  });
  const boot = Promise.all([post('/bootstrap', {}), extra]).catch(e => {
    db = empty();
    console.error('Данные сайта не получены:', e.message);
    domReady.then(() => { const b = document.createElement('div'); b.className = 'offline-banner'; b.setAttribute('role', 'alert'); b.textContent = 'Нет связи с сервером: объявления и личный кабинет временно недоступны. Обновите страницу чуть позже.'; document.body.prepend(b); });
  });
  window.TKReady = Promise.all([boot, domReady]).then(loadPageScripts);
})();
