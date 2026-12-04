/* Настройки сайта. Читаются и в браузере, и при сборке (tools/build-site.mjs).
   Перед запуском заполните publicOrigin и переключите launchMode на "production", затем пересоберите сайт. */
window.SITE_CONFIG = {
  // development — служебные пометки видны, поисковикам запрещено индексировать (noindex, robots.txt: Disallow).
  // production  — пометки скрыты, сайт открыт для поисковиков, создаются sitemap.xml и канонические адреса.
  launchMode: "production",
  // Адрес сайта без косой черты в конце, например "https://takuhakobu.ru". Нужен для canonical, sitemap.xml и Open Graph.
  publicOrigin: "https://takuhakobu.ru",
  siteName: "Takuhakobu",
  // Имя Telegram-бота для подписок на торги (без @). Создаётся у @BotFather, токен хранится только на сервере.
  telegramBot: "Takuhakobu_Bot",
  // Адрес API сайта: курс ЦБ на дату (/api/rates?date=YYYY-MM-DD) и приём форм. Пусто — прототип без сервера.
  ratesEndpoint: "",
  formEndpoint: "",
  // Счётчики: номер Яндекс Метрики и ID Google Analytics. Подключаются только в production и только после согласия на cookie.
  yandexMetrika: "",
  googleAnalytics: "",
  // Коды подтверждения прав в Яндекс Вебмастере и Google Search Console (meta-тег в <head> главной).
  yandexVerification: "",
  googleVerification: "",
  // Реклама. Пока enabled:false — на сайте её нет и место под неё не занято.
  // Площадки (slot): "home-mid" — главная, под блогом; "blog-end" — конец статьи; "market-grid" — карточка в ленте объявлений.
  // Формат определяется полями: только title/text — текстовая строка; + image — с маленькой картинкой; + video (mp4/webm) и poster — с видео
  // (без автозапуска и без звука, воспроизводится только по нажатию). until: "ГГГГ-ММ-ДД" — дата окончания показа, после неё объявление исчезает.
  // Для показа обязательны пометка «Реклама» (ставится сама), рекламодатель, ИНН, токен erid (выдаёт ОРД) и ссылка: без любого из них объявление не показывается.
  ads: {
    enabled: false,
    items: [
      // { slot: "home-mid", advertiser: "ООО «Название»", inn: "0000000000", erid: "", title: "Заголовок", text: "Одна строка текста", cta: "Подробнее", href: "https://…", image: "assets/ads/name.jpg", until: "2026-12-31" }
    ]
  }
};
