# ورود دادهٔ مکان و دسته‌بندی

دادهٔ سراسری ایران را خودتان نسازید. فقط فایل تأییدشده یا فایلی که مالک می‌دهد وارد شود.
تا آن زمان seed تولید همان ۳ استان/شهر فعلی را از فایل‌های `server/reference/` می‌سازد و ردیف موجود را به‌روز نمی‌کند.

## قالب

- JSON: `server/import-templates/locations.json` و `categories.json`
- XLSX: برگه‌های `provinces`، `cities`، `neighborhoods`، `categories` با ردیف عنوان

ستون‌ها:

- استان: `id`، `name`، `active`
- شهر: `id`، `provinceId`، `name`، `lat` (اختیاری)، `lng` (اختیاری)، `active`
- محله: `id`، `cityId`، `name`، `lat` (اختیاری)، `lng` (اختیاری)، `active`
- دسته: `id`، `name`، `icon`، `imageUrl`، `tone`، `sortOrder`، `showOnHome`، `active`

`lat` و `lng` یا هر دو خالی‌اند یا هر دو عدد معتبر. موقعیت تقریبی عمومی از مختصات محله، وگرنه شهر، ساخته می‌شود. شهر بدون مختصات هم کار می‌کند.

`id` کد پایدار است. ورود دوباره ردیف تکراری نمی‌سازد. ردیف غایب حذف نمی‌شود.

### نمونه ردیف (ساختگی؛ داده واقعی ایران نیست)

استان:

```json
{ "id": "province-example", "name": "استان نمونه", "active": true }
```

شهر:

```json
{ "id": "city-example", "provinceId": "province-example", "name": "شهر نمونه", "lat": 35.7, "lng": 51.4, "active": true }
```

محله:

```json
{ "id": "hood-example", "cityId": "city-example", "name": "محله نمونه", "lat": 35.71, "lng": 51.41, "active": true }
```

دسته:

```json
{ "id": "category-example", "name": "دسته نمونه", "icon": "grid", "imageUrl": "/media/categories/grid.png", "tone": "violet", "sortOrder": 1, "showOnHome": true, "active": true }
```

## اجرا

از ریشهٔ مخزن، با `.env` معتبر:

```sh
npm run import:reference --prefix server -- --file server/import-templates/locations.json --dry-run
npm run import:reference --prefix server -- --file path/to/file.xlsx
```

اگر حتی یک ردیف نامعتبر باشد چیزی اعمال نمی‌شود و شماره ردیف گزارش می‌شود.
سقف فعلی: ۱ مگابایت و ۵۰۰۰ ردیف.
