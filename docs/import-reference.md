# ورود دادهٔ مکان و دسته‌بندی

دادهٔ سراسری ایران را خودتان نسازید. فقط فایل تأییدشده یا فایلی که مالک می‌دهد وارد شود.
تا آن زمان seed تولید همان ۳ استان/شهر mock را نگه می‌دارد.

## قالب

- JSON: `server/import-templates/locations.json` و `categories.json`
- XLSX: برگه‌های `provinces`، `cities`، `neighborhoods`، `categories` با ردیف عنوان

ستون‌ها:

- استان: `id`، `name`، `active`
- شهر: `id`، `provinceId`، `name`، `active`
- محله: `id`، `cityId`، `name`، `active`
- دسته: `id`، `name`، `icon`، `imageUrl`، `tone`، `sortOrder`، `showOnHome`، `active`

`id` کد پایدار است. ورود دوباره ردیف تکراری نمی‌سازد. ردیف غایب حذف نمی‌شود.

## اجرا

از ریشهٔ مخزن، با `.env` معتبر:

```sh
npm run import:reference --prefix server -- --file server/import-templates/locations.json --dry-run
npm run import:reference --prefix server -- --file path/to/file.xlsx
```

اگر حتی یک ردیف نامعتبر باشد چیزی اعمال نمی‌شود و شماره ردیف گزارش می‌شود.
سقف فعلی: ۱ مگابایت و ۵۰۰۰ ردیف.
