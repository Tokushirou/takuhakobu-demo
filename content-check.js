/* Подсказка до отправки: в объявлении нельзя оставлять ссылки, телефоны, почту, ники и рекламу.
   Решающая проверка — на сервере (lib/contentcheck.mjs); здесь та же логика, чтобы автор увидел замечание сразу. */
(function () {
  var TLD = 'ru|su|рф|com|net|org|info|biz|io|co|me|jp|cn|kr|by|kz|ua|uz|ge|am|az|eu|de|us|uk|pro|shop|store|site|online|top|xyz|club|tv|cc|ws|to|ly|vip|app|dev|moto|bike|market|рус|москва|онлайн|сайт';
  var URL_RE = /(?:https?:\/\/|www\.|ftp:\/\/)\S+/i;
  var DOMAIN_RE = new RegExp('(?:^|[^\\p{L}\\p{N}@])(?:[\\p{L}\\p{N}-]{2,}\\.)+(?:' + TLD + ')(?![\\p{L}\\p{N}])', 'iu');
  var EMAIL_RE = /[\p{L}\p{N}._%+-]+\s*(?:@|\(at\)|\[at\]|собака)\s*[\p{L}\p{N}.-]+\.[\p{L}]{2,}/iu;
  var HANDLE_RE = /(?:^|[\s,;:(])@[a-z0-9_]{4,}/i;
  var MESSENGER_RE = /(?:t\.me|telegram|телеграм\S*|тг\b|whats\s?app|вотс\s?ап\S*|ватс\s?ап\S*|вацап\S*|viber|вайбер\S*|\bvk\.com|вконтакте|инстаграм\S*|instagram|drive2|авито|avito|auto\.ru|дром|drom|youla|юла|farpost|фарпост|wechat)/i;
  var PROMO_RE = /(?:подпис(?:ывайтесь|ывайся|ка на)|наш (?:канал|сайт|магазин|салон|аккаунт|профиль)|переходите|заходите на|звоните|пишите (?:в|на|мне в)|в личку|в лс\b|промокод|реклама|партн[её]рск)/i;
  function phone(t) {
    var re = /(?:\+|\d)[\d\s().\-–—]{6,}\d/g, m;
    while ((m = re.exec(t))) {
      var s = m[0].trim(), d = s.replace(/\D/g, ''), plus = s.charAt(0) === '+';
      if (d.length === 11 && /^[78]/.test(d)) return s;
      if (d.length === 10 && /^[3489]/.test(d) && !/^(?:19|20)\d\d/.test(d)) return s;
      if (plus && d.length >= 7 && d.length <= 13) return s;
    }
    var w = t.match(/(?:ноль|нуль|один|два|три|четыре|пять|шесть|семь|восемь|девять)/gi);
    if (w && w.length >= 7) return 'номер словами';
    if (/(?:\+7|\b8)[\s(.\-]*9[\dоОoO]{2}[\s).\-]*[\dоОoO]{3}[\s.\-]*[\dоОoO]{2}[\s.\-]*[\dоОoO]{2}/.test(t)) return 'номер';
    return null;
  }
  window.TK_CHECK = {
    find: function () {
      var t = Array.prototype.slice.call(arguments).filter(Boolean).join('\n'), out = [];
      if (!t.trim()) return out;
      if (URL_RE.test(t)) out.push('ссылка'); else if (DOMAIN_RE.test(t)) out.push('адрес сайта');
      if (EMAIL_RE.test(t)) out.push('почта');
      if (HANDLE_RE.test(t)) out.push('ник в мессенджере');
      if (phone(t)) out.push('телефон');
      if (MESSENGER_RE.test(t)) out.push('упоминание другого сервиса');
      if (PROMO_RE.test(t)) out.push('призыв или реклама');
      return out;
    },
    message: function (kinds, where) {
      return 'Уберите ' + (where || 'в объявлении') + ': ' + kinds.join(', ') + '. Размещать можно только своё объявление о продаже, без ссылок, телефонов, ников и рекламы — связь с вами идёт через сообщения на сайте.';
    }
  };
})();
