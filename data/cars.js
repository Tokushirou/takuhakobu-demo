/* Справочник автомобилей для раздела «Автомобили» (cars/). Из него при сборке (tools/build-site.mjs)
   создаются страницы cars/, cars/<марка>/ и cars/<марка>/<модель>/.
   Данные ориентировочные: объём — в см³ (0 — электромобиль), hp — мощность, л.с., для японского рынка, у разных поколений и версий отличается.
   Новую марку или модель добавляйте только сюда и пересоберите сайт. id не меняйте и не используйте повторно.
   body — тип кузова (обязателен у каждой модели, из списка CARCAT в tools/build-site.mjs), fuel — тип топлива.
   Кей-кар определяется автоматически: двигатель до 660 см³ (электрический кей-кар — поле kei: true).
   aliases у марки — написания для поиска (в том числе по-русски). */
window.TK_CARS = {
  brands: [
    {
      "name": "Toyota",
      "title": "Toyota",
      "country": "Япония",
      "aliases": [
        "тойота"
      ]
    },
    {
      "name": "Honda",
      "title": "Honda",
      "country": "Япония",
      "aliases": [
        "хонда"
      ]
    },
    {
      "name": "Nissan",
      "title": "Nissan",
      "country": "Япония",
      "aliases": [
        "ниссан"
      ]
    },
    {
      "name": "Mazda",
      "title": "Mazda",
      "country": "Япония",
      "aliases": [
        "мазда"
      ]
    },
    {
      "name": "Subaru",
      "title": "Subaru",
      "country": "Япония",
      "aliases": [
        "субару"
      ]
    },
    {
      "name": "Mitsubishi",
      "title": "Mitsubishi",
      "country": "Япония",
      "aliases": [
        "митсубиси",
        "мицубиси"
      ]
    },
    {
      "name": "Suzuki",
      "title": "Suzuki",
      "country": "Япония",
      "aliases": [
        "сузуки"
      ]
    },
    {
      "name": "Daihatsu",
      "title": "Daihatsu",
      "country": "Япония",
      "aliases": [
        "дайхатсу"
      ]
    },
    {
      "name": "Lexus",
      "title": "Lexus",
      "country": "Япония",
      "aliases": [
        "лексус"
      ]
    },
    {
      "name": "Isuzu",
      "title": "Isuzu",
      "country": "Япония",
      "aliases": [
        "исудзу",
        "исузу"
      ]
    },
    {
      "name": "Mercedes-Benz",
      "title": "Mercedes-Benz",
      "country": "Германия",
      "aliases": [
        "мерседес",
        "mercedes",
        "benz"
      ]
    },
    {
      "name": "BMW",
      "title": "BMW",
      "country": "Германия",
      "aliases": [
        "бмв"
      ]
    },
    {
      "name": "Volkswagen",
      "title": "Volkswagen",
      "country": "Германия",
      "aliases": [
        "фольксваген",
        "vw"
      ]
    },
    {
      "name": "Audi",
      "title": "Audi",
      "country": "Германия",
      "aliases": [
        "ауди"
      ]
    },
    {
      "name": "Volvo",
      "title": "Volvo",
      "country": "Швеция",
      "aliases": [
        "вольво"
      ]
    },
    {
      "name": "Porsche",
      "title": "Porsche",
      "country": "Германия",
      "aliases": [
        "порше"
      ]
    },
    {
      "name": "Mini",
      "title": "Mini",
      "country": "Великобритания",
      "aliases": [
        "мини"
      ]
    },
    {
      "name": "Land Rover",
      "title": "Land Rover",
      "country": "Великобритания",
      "aliases": [
        "ленд ровер",
        "рендж ровер",
        "range rover"
      ]
    },
    {
      "name": "Jeep",
      "title": "Jeep",
      "country": "США",
      "aliases": [
        "джип"
      ]
    },
    {
      "name": "Tesla",
      "title": "Tesla",
      "country": "США",
      "aliases": [
        "тесла"
      ]
    }
  ],
  models: [{"id": 1001, "brand": "Toyota", "model": "Land Cruiser Prado", "body": "Внедорожник", "engine": 2755, "hp": 177, "fuel": "дизель"},
    {"id": 1002, "brand": "Toyota", "model": "Land Cruiser 300", "body": "Внедорожник", "engine": 3346, "hp": 309, "fuel": "дизель"},
    {"id": 1003, "brand": "Toyota", "model": "RAV4", "body": "Кроссовер", "engine": 1986, "hp": 171, "fuel": "бензин"},
    {"id": 1004, "brand": "Toyota", "model": "Harrier", "body": "Кроссовер", "engine": 1986, "hp": 171, "fuel": "бензин"},
    {"id": 1005, "brand": "Toyota", "model": "Alphard", "body": "Минивэн", "engine": 2493, "hp": 182, "fuel": "бензин"},
    {"id": 1006, "brand": "Toyota", "model": "Prius", "body": "Хэтчбек", "engine": 1797, "hp": 122, "fuel": "гибрид"},
    {"id": 1007, "brand": "Toyota", "model": "Aqua", "body": "Хэтчбек", "engine": 1490, "hp": 100, "fuel": "гибрид"},
    {"id": 1008, "brand": "Toyota", "model": "Corolla Fielder", "body": "Универсал", "engine": 1496, "hp": 109, "fuel": "бензин"},
    {"id": 1009, "brand": "Toyota", "model": "Hiace", "body": "Фургон", "engine": 2754, "hp": 151, "fuel": "дизель"},
    {"id": 1010, "brand": "Toyota", "model": "GR86", "body": "Купе", "engine": 2387, "hp": 234, "fuel": "бензин"},
    {"id": 1057, "brand": "Toyota", "model": "Crown", "body": "Седан", "engine": 2499, "hp": 226, "fuel": "гибрид"},
    {"id": 1058, "brand": "Toyota", "model": "Camry", "body": "Седан", "engine": 2487, "hp": 218, "fuel": "гибрид"},
    {"id": 1059, "brand": "Toyota", "model": "Corolla", "body": "Седан", "engine": 1797, "hp": 122, "fuel": "гибрид"},
    {"id": 1060, "brand": "Toyota", "model": "Corolla Cross", "body": "Кроссовер", "engine": 1797, "hp": 122, "fuel": "гибрид"},
    {"id": 1061, "brand": "Toyota", "model": "Yaris", "body": "Хэтчбек", "engine": 1490, "hp": 120, "fuel": "бензин"},
    {"id": 1062, "brand": "Toyota", "model": "GR Yaris", "body": "Хэтчбек", "engine": 1618, "hp": 272, "fuel": "бензин"},
    {"id": 1063, "brand": "Toyota", "model": "C-HR", "body": "Кроссовер", "engine": 1797, "hp": 122, "fuel": "гибрид"},
    {"id": 1064, "brand": "Toyota", "model": "Sienta", "body": "Минивэн", "engine": 1490, "hp": 111, "fuel": "бензин"},
    {"id": 1065, "brand": "Toyota", "model": "Voxy", "body": "Минивэн", "engine": 1986, "hp": 170, "fuel": "бензин"},
    {"id": 1066, "brand": "Toyota", "model": "Noah", "body": "Минивэн", "engine": 1986, "hp": 170, "fuel": "бензин"},
    {"id": 1067, "brand": "Toyota", "model": "Vellfire", "body": "Минивэн", "engine": 2493, "hp": 182, "fuel": "бензин"},
    {"id": 1068, "brand": "Toyota", "model": "Estima", "body": "Минивэн", "engine": 2362, "hp": 170, "fuel": "бензин"},
    {"id": 1069, "brand": "Toyota", "model": "Supra", "body": "Купе", "engine": 2998, "hp": 340, "fuel": "бензин"},
    {"id": 1070, "brand": "Toyota", "model": "Mark X", "body": "Седан", "engine": 2499, "hp": 203, "fuel": "бензин"},
    {"id": 1071, "brand": "Toyota", "model": "Allion", "body": "Седан", "engine": 1797, "hp": 132, "fuel": "бензин"},
    {"id": 1072, "brand": "Toyota", "model": "Probox", "body": "Универсал", "engine": 1496, "hp": 109, "fuel": "бензин"},
    {"id": 1073, "brand": "Toyota", "model": "Passo", "body": "Хэтчбек", "engine": 996, "hp": 69, "fuel": "бензин"},
    {"id": 1074, "brand": "Toyota", "model": "Raize", "body": "Кроссовер", "engine": 996, "hp": 98, "fuel": "бензин"},
    {"id": 1075, "brand": "Toyota", "model": "Hilux", "body": "Пикап", "engine": 2755, "hp": 204, "fuel": "дизель"},
    {"id": 1076, "brand": "Toyota", "model": "Land Cruiser 70", "body": "Внедорожник", "engine": 2755, "hp": 204, "fuel": "дизель"},
    {"id": 1077, "brand": "Toyota", "model": "Land Cruiser 200", "body": "Внедорожник", "engine": 4608, "hp": 318, "fuel": "бензин"},
    {"id": 1078, "brand": "Toyota", "model": "Century", "body": "Седан", "engine": 4968, "hp": 431, "fuel": "гибрид"},
    {"id": 1011, "brand": "Honda", "model": "N-BOX", "body": "Минивэн", "engine": 658, "hp": 58, "fuel": "бензин"},
    {"id": 1012, "brand": "Honda", "model": "Fit", "body": "Хэтчбек", "engine": 1496, "hp": 110, "fuel": "гибрид"},
    {"id": 1013, "brand": "Honda", "model": "Vezel", "body": "Кроссовер", "engine": 1496, "hp": 131, "fuel": "гибрид"},
    {"id": 1014, "brand": "Honda", "model": "Freed", "body": "Минивэн", "engine": 1496, "hp": 118, "fuel": "бензин"},
    {"id": 1015, "brand": "Honda", "model": "Stepwgn", "body": "Минивэн", "engine": 1496, "hp": 150, "fuel": "бензин"},
    {"id": 1016, "brand": "Honda", "model": "Civic Type R", "body": "Хэтчбек", "engine": 1996, "hp": 330, "fuel": "бензин"},
    {"id": 1017, "brand": "Honda", "model": "CR-V", "body": "Кроссовер", "engine": 1498, "hp": 190, "fuel": "бензин"},
    {"id": 1079, "brand": "Honda", "model": "Odyssey", "body": "Минивэн", "engine": 2354, "hp": 175, "fuel": "бензин"},
    {"id": 1080, "brand": "Honda", "model": "Accord", "body": "Седан", "engine": 1993, "hp": 215, "fuel": "гибрид"},
    {"id": 1081, "brand": "Honda", "model": "Civic", "body": "Хэтчбек", "engine": 1498, "hp": 182, "fuel": "бензин"},
    {"id": 1082, "brand": "Honda", "model": "S660", "body": "Родстер", "engine": 658, "hp": 64, "fuel": "бензин"},
    {"id": 1083, "brand": "Honda", "model": "S2000", "body": "Родстер", "engine": 1997, "hp": 250, "fuel": "бензин"},
    {"id": 1084, "brand": "Honda", "model": "NSX", "body": "Купе", "engine": 3493, "hp": 581, "fuel": "гибрид"},
    {"id": 1085, "brand": "Honda", "model": "Legend", "body": "Седан", "engine": 3471, "hp": 377, "fuel": "гибрид"},
    {"id": 1086, "brand": "Honda", "model": "Shuttle", "body": "Универсал", "engine": 1496, "hp": 110, "fuel": "гибрид"},
    {"id": 1087, "brand": "Honda", "model": "Insight", "body": "Седан", "engine": 1496, "hp": 107, "fuel": "гибрид"},
    {"id": 1088, "brand": "Honda", "model": "Grace", "body": "Седан", "engine": 1496, "hp": 110, "fuel": "гибрид"},
    {"id": 1089, "brand": "Honda", "model": "N-WGN", "body": "Хэтчбек", "engine": 658, "hp": 58, "fuel": "бензин"},
    {"id": 1090, "brand": "Honda", "model": "N-ONE", "body": "Хэтчбек", "engine": 658, "hp": 58, "fuel": "бензин"},
    {"id": 1091, "brand": "Honda", "model": "ZR-V", "body": "Кроссовер", "engine": 1498, "hp": 190, "fuel": "бензин"},
    {"id": 1018, "brand": "Nissan", "model": "Note e-Power", "body": "Хэтчбек", "engine": 1198, "hp": 116, "fuel": "гибрид"},
    {"id": 1019, "brand": "Nissan", "model": "Serena", "body": "Минивэн", "engine": 1997, "hp": 150, "fuel": "бензин"},
    {"id": 1020, "brand": "Nissan", "model": "X-Trail", "body": "Кроссовер", "engine": 1997, "hp": 147, "fuel": "бензин"},
    {"id": 1021, "brand": "Nissan", "model": "Elgrand", "body": "Минивэн", "engine": 2488, "hp": 177, "fuel": "бензин"},
    {"id": 1022, "brand": "Nissan", "model": "Leaf", "body": "Хэтчбек", "engine": 0, "hp": 150, "fuel": "электро"},
    {"id": 1023, "brand": "Nissan", "model": "GT-R", "body": "Купе", "engine": 3799, "hp": 570, "fuel": "бензин"},
    {"id": 1024, "brand": "Nissan", "model": "Fairlady Z", "body": "Купе", "engine": 2997, "hp": 405, "fuel": "бензин"},
    {"id": 1092, "brand": "Nissan", "model": "Skyline", "body": "Седан", "engine": 2997, "hp": 304, "fuel": "бензин"},
    {"id": 1093, "brand": "Nissan", "model": "Skyline GT-R", "body": "Купе", "engine": 2568, "hp": 280, "fuel": "бензин"},
    {"id": 1094, "brand": "Nissan", "model": "Silvia", "body": "Купе", "engine": 1998, "hp": 250, "fuel": "бензин"},
    {"id": 1095, "brand": "Nissan", "model": "Cube", "body": "Хэтчбек", "engine": 1498, "hp": 109, "fuel": "бензин"},
    {"id": 1096, "brand": "Nissan", "model": "March", "body": "Хэтчбек", "engine": 1198, "hp": 79, "fuel": "бензин"},
    {"id": 1097, "brand": "Nissan", "model": "Juke", "body": "Кроссовер", "engine": 1498, "hp": 114, "fuel": "бензин"},
    {"id": 1098, "brand": "Nissan", "model": "Dayz", "body": "Хэтчбек", "engine": 659, "hp": 52, "fuel": "бензин"},
    {"id": 1099, "brand": "Nissan", "model": "Roox", "body": "Минивэн", "engine": 659, "hp": 52, "fuel": "бензин"},
    {"id": 1100, "brand": "Nissan", "model": "Sakura", "body": "Хэтчбек", "kei": true, "engine": 0, "hp": 64, "fuel": "электро"},
    {"id": 1101, "brand": "Nissan", "model": "Patrol", "body": "Внедорожник", "engine": 5552, "hp": 405, "fuel": "бензин"},
    {"id": 1102, "brand": "Nissan", "model": "Murano", "body": "Кроссовер", "engine": 3498, "hp": 252, "fuel": "бензин"},
    {"id": 1103, "brand": "Nissan", "model": "Kicks", "body": "Кроссовер", "engine": 1198, "hp": 136, "fuel": "гибрид"},
    {"id": 1104, "brand": "Nissan", "model": "Ariya", "body": "Кроссовер", "engine": 0, "hp": 214, "fuel": "электро"},
    {"id": 1105, "brand": "Nissan", "model": "NV350 Caravan", "body": "Фургон", "engine": 2488, "hp": 129, "fuel": "дизель"},
    {"id": 1025, "brand": "Mazda", "model": "CX-5", "body": "Кроссовер", "engine": 1998, "hp": 156, "fuel": "бензин"},
    {"id": 1026, "brand": "Mazda", "model": "CX-8", "body": "Кроссовер", "engine": 2188, "hp": 200, "fuel": "дизель"},
    {"id": 1027, "brand": "Mazda", "model": "Mazda3", "body": "Хэтчбек", "engine": 1496, "hp": 111, "fuel": "бензин"},
    {"id": 1028, "brand": "Mazda", "model": "Roadster", "body": "Родстер", "engine": 1496, "hp": 132, "fuel": "бензин"},
    {"id": 1029, "brand": "Mazda", "model": "Mazda6", "body": "Седан", "engine": 2488, "hp": 190, "fuel": "бензин"},
    {"id": 1106, "brand": "Mazda", "model": "Mazda2", "body": "Хэтчбек", "engine": 1496, "hp": 110, "fuel": "бензин"},
    {"id": 1107, "brand": "Mazda", "model": "CX-3", "body": "Кроссовер", "engine": 1756, "hp": 114, "fuel": "дизель"},
    {"id": 1108, "brand": "Mazda", "model": "CX-30", "body": "Кроссовер", "engine": 1997, "hp": 156, "fuel": "бензин"},
    {"id": 1109, "brand": "Mazda", "model": "CX-60", "body": "Кроссовер", "engine": 3283, "hp": 254, "fuel": "дизель"},
    {"id": 1110, "brand": "Mazda", "model": "MX-30", "body": "Кроссовер", "engine": 0, "hp": 145, "fuel": "электро"},
    {"id": 1111, "brand": "Mazda", "model": "Bongo", "body": "Фургон", "engine": 1798, "hp": 99, "fuel": "бензин"},
    {"id": 1112, "brand": "Mazda", "model": "Flair", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1113, "brand": "Mazda", "model": "RX-7", "body": "Купе", "engine": 1308, "hp": 255, "fuel": "бензин"},
    {"id": 1114, "brand": "Mazda", "model": "RX-8", "body": "Купе", "engine": 1308, "hp": 250, "fuel": "бензин"},
    {"id": 1030, "brand": "Subaru", "model": "Forester", "body": "Кроссовер", "engine": 2498, "hp": 184, "fuel": "бензин"},
    {"id": 1031, "brand": "Subaru", "model": "Impreza", "body": "Хэтчбек", "engine": 1995, "hp": 154, "fuel": "бензин"},
    {"id": 1032, "brand": "Subaru", "model": "Levorg", "body": "Универсал", "engine": 1795, "hp": 170, "fuel": "бензин"},
    {"id": 1033, "brand": "Subaru", "model": "Outback", "body": "Универсал", "engine": 2498, "hp": 175, "fuel": "бензин"},
    {"id": 1034, "brand": "Subaru", "model": "WRX STI", "body": "Седан", "engine": 2457, "hp": 308, "fuel": "бензин"},
    {"id": 1035, "brand": "Subaru", "model": "BRZ", "body": "Купе", "engine": 2387, "hp": 234, "fuel": "бензин"},
    {"id": 1115, "brand": "Subaru", "model": "Legacy", "body": "Седан", "engine": 2498, "hp": 175, "fuel": "бензин"},
    {"id": 1116, "brand": "Subaru", "model": "XV", "body": "Кроссовер", "engine": 1995, "hp": 154, "fuel": "бензин"},
    {"id": 1117, "brand": "Subaru", "model": "Sambar", "body": "Фургон", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1118, "brand": "Subaru", "model": "Stella", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1119, "brand": "Subaru", "model": "Exiga", "body": "Минивэн", "engine": 1994, "hp": 148, "fuel": "бензин"},
    {"id": 1120, "brand": "Subaru", "model": "Solterra", "body": "Кроссовер", "engine": 0, "hp": 215, "fuel": "электро"},
    {"id": 1036, "brand": "Mitsubishi", "model": "Delica D:5", "body": "Минивэн", "engine": 2268, "hp": 145, "fuel": "дизель"},
    {"id": 1037, "brand": "Mitsubishi", "model": "Outlander PHEV", "body": "Кроссовер", "engine": 2359, "hp": 135, "fuel": "гибрид"},
    {"id": 1038, "brand": "Mitsubishi", "model": "Pajero", "body": "Внедорожник", "engine": 3200, "hp": 190, "fuel": "дизель"},
    {"id": 1039, "brand": "Mitsubishi", "model": "Eclipse Cross", "body": "Кроссовер", "engine": 1498, "hp": 150, "fuel": "бензин"},
    {"id": 1040, "brand": "Mitsubishi", "model": "Lancer Evolution", "body": "Седан", "engine": 1998, "hp": 300, "fuel": "бензин"},
    {"id": 1121, "brand": "Mitsubishi", "model": "Colt", "body": "Хэтчбек", "engine": 1298, "hp": 95, "fuel": "бензин"},
    {"id": 1122, "brand": "Mitsubishi", "model": "Mirage", "body": "Хэтчбек", "engine": 1193, "hp": 78, "fuel": "бензин"},
    {"id": 1123, "brand": "Mitsubishi", "model": "eK Wagon", "body": "Хэтчбек", "engine": 659, "hp": 52, "fuel": "бензин"},
    {"id": 1124, "brand": "Mitsubishi", "model": "Pajero Mini", "body": "Внедорожник", "engine": 659, "hp": 64, "fuel": "бензин"},
    {"id": 1125, "brand": "Mitsubishi", "model": "Delica Mini", "body": "Минивэн", "engine": 659, "hp": 52, "fuel": "бензин"},
    {"id": 1126, "brand": "Mitsubishi", "model": "RVR", "body": "Кроссовер", "engine": 1798, "hp": 139, "fuel": "бензин"},
    {"id": 1127, "brand": "Mitsubishi", "model": "Pajero Sport", "body": "Внедорожник", "engine": 2442, "hp": 181, "fuel": "дизель"},
    {"id": 1128, "brand": "Mitsubishi", "model": "Triton", "body": "Пикап", "engine": 2442, "hp": 181, "fuel": "дизель"},
    {"id": 1129, "brand": "Mitsubishi", "model": "GTO", "body": "Купе", "engine": 2972, "hp": 282, "fuel": "бензин"},
    {"id": 1041, "brand": "Suzuki", "model": "Jimny", "body": "Внедорожник", "engine": 658, "hp": 64, "fuel": "бензин"},
    {"id": 1042, "brand": "Suzuki", "model": "Jimny Sierra", "body": "Внедорожник", "engine": 1462, "hp": 102, "fuel": "бензин"},
    {"id": 1043, "brand": "Suzuki", "model": "Hustler", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1044, "brand": "Suzuki", "model": "Spacia", "body": "Минивэн", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1045, "brand": "Suzuki", "model": "Swift", "body": "Хэтчбек", "engine": 1242, "hp": 91, "fuel": "гибрид"},
    {"id": 1046, "brand": "Suzuki", "model": "Every", "body": "Фургон", "engine": 658, "hp": 49, "fuel": "бензин"},
    {"id": 1047, "brand": "Suzuki", "model": "Alto", "body": "Хэтчбек", "engine": 658, "hp": 49, "fuel": "бензин"},
    {"id": 1130, "brand": "Suzuki", "model": "Wagon R", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1131, "brand": "Suzuki", "model": "Solio", "body": "Минивэн", "engine": 1242, "hp": 91, "fuel": "гибрид"},
    {"id": 1132, "brand": "Suzuki", "model": "Lapin", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1133, "brand": "Suzuki", "model": "Cappuccino", "body": "Родстер", "engine": 657, "hp": 64, "fuel": "бензин"},
    {"id": 1134, "brand": "Suzuki", "model": "Carry", "body": "Пикап", "engine": 658, "hp": 49, "fuel": "бензин"},
    {"id": 1135, "brand": "Suzuki", "model": "Xbee", "body": "Кроссовер", "engine": 1242, "hp": 91, "fuel": "гибрид"},
    {"id": 1136, "brand": "Suzuki", "model": "Ignis", "body": "Хэтчбек", "engine": 1242, "hp": 91, "fuel": "бензин"},
    {"id": 1137, "brand": "Suzuki", "model": "Escudo", "body": "Кроссовер", "engine": 1373, "hp": 140, "fuel": "бензин"},
    {"id": 1138, "brand": "Suzuki", "model": "Kizashi", "body": "Седан", "engine": 2393, "hp": 178, "fuel": "бензин"},
    {"id": 1139, "brand": "Suzuki", "model": "Swift Sport", "body": "Хэтчбек", "engine": 1371, "hp": 140, "fuel": "бензин"},
    {"id": 1048, "brand": "Daihatsu", "model": "Tanto", "body": "Минивэн", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1049, "brand": "Daihatsu", "model": "Move", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1050, "brand": "Daihatsu", "model": "Taft", "body": "Кроссовер", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1051, "brand": "Daihatsu", "model": "Hijet", "body": "Фургон", "engine": 658, "hp": 53, "fuel": "бензин"},
    {"id": 1140, "brand": "Daihatsu", "model": "Copen", "body": "Родстер", "engine": 658, "hp": 64, "fuel": "бензин"},
    {"id": 1141, "brand": "Daihatsu", "model": "Mira", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1142, "brand": "Daihatsu", "model": "Cast", "body": "Хэтчбек", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1143, "brand": "Daihatsu", "model": "Wake", "body": "Минивэн", "engine": 658, "hp": 52, "fuel": "бензин"},
    {"id": 1144, "brand": "Daihatsu", "model": "Atrai", "body": "Фургон", "engine": 658, "hp": 64, "fuel": "бензин"},
    {"id": 1145, "brand": "Daihatsu", "model": "Hijet Truck", "body": "Пикап", "engine": 658, "hp": 53, "fuel": "бензин"},
    {"id": 1146, "brand": "Daihatsu", "model": "Rocky", "body": "Кроссовер", "engine": 996, "hp": 98, "fuel": "бензин"},
    {"id": 1147, "brand": "Daihatsu", "model": "Thor", "body": "Минивэн", "engine": 996, "hp": 98, "fuel": "бензин"},
    {"id": 1148, "brand": "Daihatsu", "model": "Sirion", "body": "Хэтчбек", "engine": 1298, "hp": 91, "fuel": "бензин"},
    {"id": 1052, "brand": "Lexus", "model": "LX 570", "body": "Внедорожник", "engine": 5663, "hp": 383, "fuel": "бензин"},
    {"id": 1053, "brand": "Lexus", "model": "RX", "body": "Кроссовер", "engine": 1998, "hp": 238, "fuel": "бензин"},
    {"id": 1054, "brand": "Lexus", "model": "NX", "body": "Кроссовер", "engine": 1998, "hp": 238, "fuel": "бензин"},
    {"id": 1055, "brand": "Lexus", "model": "LS 500", "body": "Седан", "engine": 3445, "hp": 422, "fuel": "бензин"},
    {"id": 1056, "brand": "Lexus", "model": "LC 500", "body": "Купе", "engine": 4969, "hp": 477, "fuel": "бензин"},
    {"id": 1149, "brand": "Lexus", "model": "IS", "body": "Седан", "engine": 1998, "hp": 245, "fuel": "бензин"},
    {"id": 1150, "brand": "Lexus", "model": "GS", "body": "Седан", "engine": 3456, "hp": 311, "fuel": "бензин"},
    {"id": 1151, "brand": "Lexus", "model": "ES", "body": "Седан", "engine": 2487, "hp": 215, "fuel": "гибрид"},
    {"id": 1152, "brand": "Lexus", "model": "UX", "body": "Кроссовер", "engine": 1986, "hp": 146, "fuel": "гибрид"},
    {"id": 1153, "brand": "Lexus", "model": "LBX", "body": "Кроссовер", "engine": 1490, "hp": 136, "fuel": "гибрид"},
    {"id": 1154, "brand": "Lexus", "model": "RC", "body": "Купе", "engine": 3456, "hp": 318, "fuel": "бензин"},
    {"id": 1155, "brand": "Lexus", "model": "LFA", "body": "Купе", "engine": 4805, "hp": 552, "fuel": "бензин"},
    {"id": 1156, "brand": "Lexus", "model": "GX", "body": "Внедорожник", "engine": 3956, "hp": 301, "fuel": "бензин"},
    {"id": 1157, "brand": "Lexus", "model": "LM", "body": "Минивэн", "engine": 2487, "hp": 250, "fuel": "гибрид"},
    {"id": 1158, "brand": "Lexus", "model": "CT", "body": "Хэтчбек", "engine": 1798, "hp": 136, "fuel": "гибрид"},
    {"id": 1159, "brand": "Isuzu", "model": "D-Max", "body": "Пикап", "engine": 1898, "hp": 150, "fuel": "дизель"},
    {"id": 1160, "brand": "Isuzu", "model": "MU-X", "body": "Внедорожник", "engine": 1898, "hp": 150, "fuel": "дизель"},
    {"id": 1161, "brand": "Isuzu", "model": "Bighorn", "body": "Внедорожник", "engine": 3053, "hp": 159, "fuel": "дизель"},
    {"id": 1162, "brand": "Mercedes-Benz", "model": "A-Class", "body": "Хэтчбек", "engine": 1332, "hp": 163, "fuel": "бензин"},
    {"id": 1163, "brand": "Mercedes-Benz", "model": "C-Class", "body": "Седан", "engine": 1496, "hp": 204, "fuel": "гибрид"},
    {"id": 1164, "brand": "Mercedes-Benz", "model": "E-Class", "body": "Седан", "engine": 1991, "hp": 258, "fuel": "бензин"},
    {"id": 1165, "brand": "Mercedes-Benz", "model": "S-Class", "body": "Седан", "engine": 2999, "hp": 435, "fuel": "бензин"},
    {"id": 1166, "brand": "Mercedes-Benz", "model": "G-Class", "body": "Внедорожник", "engine": 3982, "hp": 422, "fuel": "бензин"},
    {"id": 1167, "brand": "Mercedes-Benz", "model": "GLC", "body": "Кроссовер", "engine": 1991, "hp": 258, "fuel": "бензин"},
    {"id": 1168, "brand": "Mercedes-Benz", "model": "V-Class", "body": "Минивэн", "engine": 1950, "hp": 239, "fuel": "дизель"},
    {"id": 1169, "brand": "BMW", "model": "1 Series", "body": "Хэтчбек", "engine": 1499, "hp": 140, "fuel": "бензин"},
    {"id": 1170, "brand": "BMW", "model": "3 Series", "body": "Седан", "engine": 1998, "hp": 184, "fuel": "бензин"},
    {"id": 1171, "brand": "BMW", "model": "5 Series", "body": "Седан", "engine": 1998, "hp": 252, "fuel": "бензин"},
    {"id": 1172, "brand": "BMW", "model": "7 Series", "body": "Седан", "engine": 2998, "hp": 381, "fuel": "бензин"},
    {"id": 1173, "brand": "BMW", "model": "M3", "body": "Седан", "engine": 2993, "hp": 510, "fuel": "бензин"},
    {"id": 1174, "brand": "BMW", "model": "X1", "body": "Кроссовер", "engine": 1499, "hp": 136, "fuel": "бензин"},
    {"id": 1175, "brand": "BMW", "model": "X3", "body": "Кроссовер", "engine": 1998, "hp": 184, "fuel": "бензин"},
    {"id": 1176, "brand": "BMW", "model": "X5", "body": "Кроссовер", "engine": 2993, "hp": 340, "fuel": "бензин"},
    {"id": 1177, "brand": "BMW", "model": "Z4", "body": "Родстер", "engine": 1998, "hp": 197, "fuel": "бензин"},
    {"id": 1178, "brand": "BMW", "model": "i3", "body": "Хэтчбек", "engine": 0, "hp": 170, "fuel": "электро"},
    {"id": 1179, "brand": "Volkswagen", "model": "Up!", "body": "Хэтчбек", "engine": 999, "hp": 75, "fuel": "бензин"},
    {"id": 1180, "brand": "Volkswagen", "model": "Polo", "body": "Хэтчбек", "engine": 999, "hp": 95, "fuel": "бензин"},
    {"id": 1181, "brand": "Volkswagen", "model": "Golf", "body": "Хэтчбек", "engine": 1395, "hp": 150, "fuel": "бензин"},
    {"id": 1182, "brand": "Volkswagen", "model": "Passat", "body": "Универсал", "engine": 1395, "hp": 150, "fuel": "бензин"},
    {"id": 1183, "brand": "Volkswagen", "model": "T-Roc", "body": "Кроссовер", "engine": 1498, "hp": 150, "fuel": "бензин"},
    {"id": 1184, "brand": "Volkswagen", "model": "Tiguan", "body": "Кроссовер", "engine": 1984, "hp": 180, "fuel": "бензин"},
    {"id": 1185, "brand": "Volkswagen", "model": "Touareg", "body": "Кроссовер", "engine": 2967, "hp": 286, "fuel": "дизель"},
    {"id": 1186, "brand": "Audi", "model": "A1", "body": "Хэтчбек", "engine": 999, "hp": 95, "fuel": "бензин"},
    {"id": 1187, "brand": "Audi", "model": "A3", "body": "Хэтчбек", "engine": 1395, "hp": 150, "fuel": "бензин"},
    {"id": 1188, "brand": "Audi", "model": "A4", "body": "Седан", "engine": 1984, "hp": 190, "fuel": "бензин"},
    {"id": 1189, "brand": "Audi", "model": "A6", "body": "Седан", "engine": 1984, "hp": 245, "fuel": "бензин"},
    {"id": 1190, "brand": "Audi", "model": "Q3", "body": "Кроссовер", "engine": 1395, "hp": 150, "fuel": "бензин"},
    {"id": 1191, "brand": "Audi", "model": "Q5", "body": "Кроссовер", "engine": 1984, "hp": 252, "fuel": "бензин"},
    {"id": 1192, "brand": "Audi", "model": "Q7", "body": "Кроссовер", "engine": 2995, "hp": 340, "fuel": "бензин"},
    {"id": 1193, "brand": "Audi", "model": "TT", "body": "Купе", "engine": 1984, "hp": 230, "fuel": "бензин"},
    {"id": 1194, "brand": "Volvo", "model": "S60", "body": "Седан", "engine": 1969, "hp": 250, "fuel": "бензин"},
    {"id": 1195, "brand": "Volvo", "model": "V60", "body": "Универсал", "engine": 1969, "hp": 190, "fuel": "бензин"},
    {"id": 1196, "brand": "Volvo", "model": "V90", "body": "Универсал", "engine": 1969, "hp": 250, "fuel": "бензин"},
    {"id": 1197, "brand": "Volvo", "model": "XC40", "body": "Кроссовер", "engine": 1477, "hp": 129, "fuel": "бензин"},
    {"id": 1198, "brand": "Volvo", "model": "XC60", "body": "Кроссовер", "engine": 1969, "hp": 250, "fuel": "бензин"},
    {"id": 1199, "brand": "Volvo", "model": "XC90", "body": "Кроссовер", "engine": 1969, "hp": 250, "fuel": "бензин"},
    {"id": 1200, "brand": "Porsche", "model": "911", "body": "Купе", "engine": 2981, "hp": 385, "fuel": "бензин"},
    {"id": 1201, "brand": "Porsche", "model": "Boxster", "body": "Родстер", "engine": 2497, "hp": 300, "fuel": "бензин"},
    {"id": 1202, "brand": "Porsche", "model": "Cayman", "body": "Купе", "engine": 2497, "hp": 300, "fuel": "бензин"},
    {"id": 1203, "brand": "Porsche", "model": "Macan", "body": "Кроссовер", "engine": 1984, "hp": 265, "fuel": "бензин"},
    {"id": 1204, "brand": "Porsche", "model": "Cayenne", "body": "Кроссовер", "engine": 2995, "hp": 340, "fuel": "бензин"},
    {"id": 1205, "brand": "Mini", "model": "Cooper", "body": "Хэтчбек", "engine": 1499, "hp": 136, "fuel": "бензин"},
    {"id": 1206, "brand": "Mini", "model": "Clubman", "body": "Универсал", "engine": 1499, "hp": 136, "fuel": "бензин"},
    {"id": 1207, "brand": "Mini", "model": "Countryman", "body": "Кроссовер", "engine": 1499, "hp": 136, "fuel": "бензин"},
    {"id": 1208, "brand": "Land Rover", "model": "Defender", "body": "Внедорожник", "engine": 1997, "hp": 300, "fuel": "бензин"},
    {"id": 1209, "brand": "Land Rover", "model": "Discovery", "body": "Внедорожник", "engine": 2996, "hp": 360, "fuel": "бензин"},
    {"id": 1210, "brand": "Land Rover", "model": "Range Rover", "body": "Внедорожник", "engine": 2996, "hp": 400, "fuel": "бензин"},
    {"id": 1211, "brand": "Land Rover", "model": "Range Rover Sport", "body": "Внедорожник", "engine": 2996, "hp": 400, "fuel": "бензин"},
    {"id": 1212, "brand": "Land Rover", "model": "Range Rover Evoque", "body": "Кроссовер", "engine": 1997, "hp": 200, "fuel": "бензин"},
    {"id": 1213, "brand": "Jeep", "model": "Wrangler", "body": "Внедорожник", "engine": 1995, "hp": 270, "fuel": "бензин"},
    {"id": 1214, "brand": "Jeep", "model": "Renegade", "body": "Кроссовер", "engine": 1332, "hp": 150, "fuel": "бензин"},
    {"id": 1215, "brand": "Jeep", "model": "Grand Cherokee", "body": "Внедорожник", "engine": 3604, "hp": 286, "fuel": "бензин"},
    {"id": 1216, "brand": "Tesla", "model": "Model 3", "body": "Седан", "engine": 0, "hp": 283, "fuel": "электро"},
    {"id": 1217, "brand": "Tesla", "model": "Model Y", "body": "Кроссовер", "engine": 0, "hp": 299, "fuel": "электро"}]
};
