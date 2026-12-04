/* Расчёт стоимости мотоцикла «под ключ» и таможенных платежей.
   Один движок для калькулятора, подбора по бюджету, карточек лотов и страниц моделей.
   Ставки — data/customs-rules.js, расходы и комиссии — data/site-content.js (budget),
   курс иены — ЦБ РФ на выбранную дату (с запасным значением из data/rates.js). */
(function () {
  'use strict';
  const R = window.TK_CUSTOMS;
  const store = window.TK && window.TK.storage;
  const content = () => (window.TKDemo && window.TKDemo.content.get()) || window.TK_SITE_CONTENT || {};
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  // ---------------------------------------------------------------- курс ЦБ на дату
  // Порядок: 1) сервер сайта (SITE_CONFIG.ratesEndpoint), 2) зеркало ЦБ cbr-xml-daily.ru, 3) data/rates.js.
  // В выходные и праздники ЦБ курс не устанавливает — берём последний установленный до этой даты.
  async function fetchJson(url, ms = 4000) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
    try { const r = await fetch(url, { signal: ctrl.signal, cache: 'force-cache' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  async function getRate(dateStr) {
    const today = iso(new Date());
    const want = !dateStr || dateStr > today ? today : dateStr;
    const cacheKey = 'tk-rate-JPY-' + want;
    const cached = store && store.getJSON(cacheKey, null);
    if (cached && cached.rate) return { ...cached, cached: true };
    const cfg = window.SITE_CONFIG || {};
    try {
      if (cfg.ratesEndpoint) {
        const j = await fetchJson(cfg.ratesEndpoint + '?currency=JPY&date=' + want);
        const res = { rate: j.rate, date: j.date, source: 'ЦБ РФ', live: true };
        store && store.setJSON(cacheKey, res); return res;
      }
      const d = new Date(want + 'T12:00:00');
      for (let back = 0; back < 8; back++) {
        const day = new Date(d.getTime() - back * 86400000);
        const url = want === today && back === 0 ? 'https://www.cbr-xml-daily.ru/daily_json.js'
          : `https://www.cbr-xml-daily.ru/archive/${day.getFullYear()}/${String(day.getMonth() + 1).padStart(2, '0')}/${String(day.getDate()).padStart(2, '0')}/daily_json.js`;
        try {
          const j = await fetchJson(url);
          const v = j.Valute && j.Valute.JPY;
          if (v) { const res = { rate: v.Value / v.Nominal, date: String(j.Date).slice(0, 10), source: 'ЦБ РФ', live: true }; store && store.setJSON(cacheKey, res); return res; }
        } catch (e) { if (back === 0 && e.name === 'AbortError') break; }
      }
    } catch { /* нет связи — ниже запасной курс */ }
    const f = window.TK_RATES || {};
    return { rate: f.JPY || (content().budget || {}).jpy_rub || 0.5, date: f.date || null, source: f.source || 'сохранённый', live: false };
  }

  // ---------------------------------------------------------------- таможенные платежи
  function dutyFor(cc, electric) {
    if (electric || !cc) return R.dutyElectric;
    return R.duty.find(b => cc <= b.max);
  }
  function exciseRate(year) {
    const years = Object.keys(R.excise.byYear).map(Number).sort();
    const y = years.filter(x => x <= year).pop() || years[0];
    return R.excise.byYear[y];
  }
  const feeFor = value => R.fees.find(f => value <= f.upTo).fee;

  /* Полный расчёт.
     priceJpy — цена покупки (лот, ¥); cc — объём, см³; hp — мощность, л.с.; electric — электромотоцикл;
     rate — ₽ за 1 ¥; date — дата расчёта (для ставки акциза); container — 40 или 20 (футов);
     client — 'private' (частный клиент, по умолчанию) или 'company' (компания, партия).
     Расходы и комиссии — из контента сайта (budget):
       а) комиссия аукциона, б) доставка по Японии, в) погрузка, таможенный и портовые сборы — в иенах;
       г) инвойс = цена лота + расходы в Японии (а–в);
       д) комиссия — % от инвойса: Япония + Корея + Takuhakobu, показывается одной строкой;
       е) частному клиенту — ещё агентский взнос (₽), компании — нет;
       ж) фрахт до Москвы за один мотоцикл, в иенах: контейнер 40 футов (16 шт.) или 20 футов (8 шт.);
       з) банковский перевод и конвертация — в иенах.
     Таможенная стоимость = лот + расходы в Японии + фрахт. Комиссии посредников по закупке в неё не входят
     (ТК ЕАЭС, ст. 40, п. 1, пп. 1 «а»: вознаграждение за закупку товаров не добавляется). */
  function compute(o) {
    const b = { ...((window.TK_SITE_CONTENT || {}).budget || {}), ...(content().budget || {}) };
    const n = (v, d = 0) => (v === undefined || v === null || v === '' || isNaN(Number(v))) ? d : Number(v);
    const rate = o.rate || b.jpy_rub || 0.5;
    const company = o.client === 'company';
    const japanJpy = o.japanCostsJpy ?? (n(b.auction_fee_jpy) + n(b.japan_delivery_jpy) + n(b.port_fees_jpy));
    const container = Number(o.container) === 20 ? 20 : 40;
    const freightJpy = o.freightJpy ?? n(container === 20 ? b.freight_20_jpy : b.freight_40_jpy);
    const russia = o.russiaCostsRub ?? n(b.russia_costs_rub);
    const fxPct = n(b.fx_markup_pct), bankJpy = n(b.bank_fee_jpy);
    const pJp = n(b.commission_japan_pct), pKr = n(b.commission_korea_pct), pOur = n(b.commission_ours_pct);
    const commPct = pJp + pKr + pOur;
    const agencyFee = company ? 0 : n(b.private_agency_fee_rub);
    const price = Math.max(0, Number(o.priceJpy) || 0);
    const invoiceJpy = price + japanJpy;
    const commJpy = invoiceJpy * commPct / 100, foreignCommJpy = invoiceJpy * (pJp + pKr) / 100;
    const lotRub = price * rate, japanRub = japanJpy * rate, freight = freightJpy * rate;
    const commission = commJpy * rate, bank = bankJpy * rate;
    const customsValue = lotRub + japanRub + freight;
    const d = dutyFor(Number(o.cc) || 0, o.electric);
    const duty = customsValue * d.rate / 100;
    const hp = Number(o.hp) || 0;
    const exRate = exciseRate(new Date(o.date || Date.now()).getFullYear());
    const excise = hp > R.excise.thresholdHp && !o.electric ? hp * exRate : 0;
    const vat = (customsValue + duty + excise) * R.vat / 100;
    const fee = feeFor(customsValue);
    const customs = duty + excise + vat + fee;
    // Иены покупаются в банке по курсу «ЦБ + наценка» (всё, что оплачивается в Японии и Корее); таможня — по чистому курсу ЦБ.
    const fxMarkup = (invoiceJpy + freightJpy + foreignCommJpy) * rate * fxPct / 100;
    const services = russia + commission + agencyFee + bank + fxMarkup;
    const total = customsValue + customs + services;
    const pct = v => String(Math.round(v * 100) / 100).replace('.', ',');
    const parts = [
      ['Цена покупки на аукционе', lotRub, `${num(price)} ¥ × ${rate.toFixed(4)}`],
      ['Расходы в Японии (комиссия аукциона, доставка, порт)', japanRub, `${num(japanJpy)} ¥`],
      ['Фрахт до Москвы', freight, `${num(freightJpy)} ¥ — ` + (container === 20 ? 'контейнер 20 футов, 8 мотоциклов' : 'контейнер 40 футов, 16 мотоциклов')],
      [`Пошлина ${d.rate}% (${d.label})`, duty, 'от таможенной стоимости'],
      ['Акциз' + (excise ? ` (${hp} л.с. × ${exRate} ₽)` : ''), excise, excise ? '' : `не платится: мощность до ${R.excise.thresholdHp} л.с.`],
      [`НДС ${R.vat}%`, vat, 'от стоимости, пошлины и акциза'],
      ['Таможенный сбор', fee, 'по шкале 2026 года'],
      ['Оформление и расходы в России', russia, 'СВХ, брокер, документы'],
      [`Комиссия ${pct(commPct)}%`, commission, `от инвойса (лот и расходы в Японии): ${num(invoiceJpy)} ¥`]
    ];
    if (!company) parts.push(['Агентский взнос', agencyFee, 'частный клиент: оплачивается при заключении договора']);
    parts.push(['Банковский перевод и конвертация', bank, `${num(bankJpy)} ¥`],
      ['Наценка банка при покупке иен', fxMarkup, `курс ЦБ + ${pct(fxPct)}% на оплату в Японию (пошлины — по курсу ЦБ)`]);
    return {
      rate, client: company ? 'company' : 'private', customsValue, duty, dutyRate: d.rate, dutyCode: d.code, dutyLabel: d.label, excise, exciseRate: exRate, hp, vat, vatRate: R.vat, fee, customs, total,
      container, invoiceJpy, commission, commPct, agencyFee, services, goods: customsValue, bank, fxMarkup, fxPct,
      split: [3, 7], // parts[0..3) — таможенная стоимость, [3..7) — платежи таможне, дальше — комиссия, взнос и услуги
      parts
    };
  }
  const num = n => Math.round(Number(n) || 0).toLocaleString('ru-RU');
  const rub = n => num(Math.round(n / 100) * 100) + ' ₽';
  // Короткий расчёт без ожидания курса — для списков (курс из запаса или последнего загруженного)
  let lastRate = null;
  function quick(o) { return compute({ ...o, rate: o.rate || (lastRate && lastRate.rate) || (window.TK_RATES || {}).JPY }); }
  getRate().then(r => { lastRate = r; document.dispatchEvent(new CustomEvent('tk:rate', { detail: r })); });


  // ---------------------------------------------------------------- автомобиль: таможенные платежи физлица (ориентир)
  /* customsValueRub — таможенная стоимость, ₽; eurRub — курс ЦБ, ₽ за 1 €; cc — объём, см³; hp — мощность, л.с.;
     year — год выпуска; date — дата декларации (по умолчанию сегодня); electric / hybrid — единая ставка не применяется.
     Возвращает manual:true, если считать по таблицам нельзя — тогда цену называет менеджер. */
  function computeCar(o) {
    const C = window.TK_CUSTOMS_CAR;
    const cc = Number(o.cc) || 0, hp = Number(o.hp) || 0, value = Math.max(0, Number(o.customsValueRub) || 0), eur = Number(o.eurRub) || 0, year = Number(o.year) || 0;
    if (o.electric || o.hybrid) return { manual: true, reason: 'Электромобили и гибриды считаем по заявке: единая ставка на них не распространяется.' };
    if (!cc || !hp || !year || !eur) return { manual: true, reason: 'Для расчёта нужны объём, мощность, год выпуска и курс евро.' };
    const decl = new Date((o.date || iso(new Date())) + 'T12:00:00');
    const made = new Date(year, 11, 31, 12); // нет точной даты выпуска — считаем с 31 декабря года выпуска
    const years = (decl - made) / (365.25 * 86400000);
    const age = years < 3 ? 'new' : years <= 5 ? 'mid' : 'old';
    const valueEur = value / eur;
    let single, rule;
    if (age === 'new') {
      const t = C.singleNew.find(b => valueEur <= b.upToEur);
      const byPct = value * t.pct / 100, byCc = t.minEurPerCc * cc * eur;
      single = Math.max(byPct, byCc);
      rule = `${t.pct}% от стоимости, но не менее ${String(t.minEurPerCc).replace('.', ',')} € за 1 см³`;
    } else {
      const t = C.singleAged.find(b => cc <= b.maxCc), r = age === 'mid' ? t.mid : t.old;
      single = r * cc * eur;
      rule = `${String(r).replace('.', ',')} € за 1 см³ (${age === 'mid' ? 'от 3 до 5 лет' : 'старше 5 лет'})`;
    }
    const fee = C.fees.find(f => value <= f.upTo).fee;
    const R2 = C.recycling, band = R2.bands.find(b => cc <= b.maxCc), row = band.rows.find(r => hp <= r[0]);
    const coef = row[age === 'new' ? 1 : 2];
    const personal = hp <= R2.personal.maxHp && cc <= R2.personal.maxCc;
    const recycling = Math.round(R2.base * coef);
    const total = single + fee + recycling;
    return { manual: false, age, valueEur, single, singleRule: rule, fee, recycling, recyclingCoef: coef, personal, total,
      notes: [personal ? 'Льготный утильсбор: личное пользование, один автомобиль в год, без продажи 12 месяцев.' : 'Мощность выше 160 л.с. или объём больше 3 л — льгота по утильсбору не применяется.'] };
  }

  // ------------------------------------------------------- профиль «Запчасти» (заглушка)
  // Тарифы по весу и объёму пока не утверждены. Когда появятся цифры — заполнить PARTS_RATES
  // (рубли, кроме volumetricDivisor и customsPct): расчёт включится сам, computeParts() начнёт
  // возвращать ready: true, а блок «Расчёт доставки запчастей» на /parts/ перестанет быть заглушкой.
  const PARTS_RATES = {
    perKg: null,             // ₽ за кг оплаченного веса
    minRub: null,            // минимальная стоимость отправления
    volumetricDivisor: null, // делитель объёмного веса, см³/кг
    packingRub: null,        // упаковка и маркировка
    customsPct: null,        // таможенный платёж, % от стоимости детали
    customsMinRub: null,     // минимальный таможенный платёж
    feeRub: null             // наша работа: поиск, проверка, выкуп
  };
  const partsReady = () => Object.values(PARTS_RATES).every(v => typeof v === 'number' && v >= 0);
  // o: { priceJpy, weightKg, dims: { l, w, h } в см, rate }
  function computeParts(o) {
    o = o || {};
    if (!partsReady()) return { ready: false, reason: 'Тарифы по весу и объёму ещё не утверждены' };
    const rate = o.rate || (lastRate && lastRate.rate) || (window.TK_RATES || {}).JPY || 0;
    const d = o.dims || {};
    const volKg = d.l && d.w && d.h ? (Number(d.l) * Number(d.w) * Number(d.h)) / PARTS_RATES.volumetricDivisor : 0;
    const paidKg = Math.max(Number(o.weightKg) || 0, volKg);
    const goods = (Number(o.priceJpy) || 0) * rate;
    const freight = Math.max(paidKg * PARTS_RATES.perKg, PARTS_RATES.minRub);
    const customs = Math.max(goods * PARTS_RATES.customsPct / 100, PARTS_RATES.customsMinRub);
    const total = goods + freight + PARTS_RATES.packingRub + customs + PARTS_RATES.feeRub;
    return { ready: true, paidKg, volKg, goods, freight, packing: PARTS_RATES.packingRub, customs, fee: PARTS_RATES.feeRub, total, rate };
  }

  window.TKCalc = { getRate, compute, computeCar, quick, computeParts, partsReady, PARTS_RATES, rules: R, rub, num, lastRate: () => lastRate, iso };
})();
