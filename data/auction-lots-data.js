/* Лоты аукционов: пустой набор (демо-лотов нет). Его заменяют реальные данные:
   - на своём сервере вместо этого файла подключается /api/lots.js (tools/build-site.mjs, --backend server);
   - в превью — снимок из базы: node marketplace-app/server/export-lots.mjs <файл>, затем build-site --auction-data <файл>. */
window.TK_AUCTION_DATA = window.TK_AUCTION_DATA || { generated: null, lots: [] };
