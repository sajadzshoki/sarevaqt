import { readFileSync } from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import type { PrismaService } from "../prisma.service.js";
import { refreshBusinessMapPoints } from "./map-points.js";

export const IMPORT_MAX_BYTES = 1_000_000;
export const IMPORT_MAX_ROWS = 5_000;

export interface ImportRowError {
  sheet: string;
  row: number;
  message: string;
}

export interface ReferenceImportData {
  provinces: Array<{ id: string; name: string; active: boolean }>;
  cities: Array<{ id: string; provinceId: string; name: string; lat: number | null; lng: number | null; active: boolean }>;
  neighborhoods: Array<{ id: string; cityId: string; name: string; lat: number | null; lng: number | null; active: boolean }>;
  categories: Array<{
    id: string;
    name: string;
    icon: string;
    imageUrl: string | null;
    tone: string | null;
    sortOrder: number;
    showOnHome: boolean;
    active: boolean;
  }>;
}

export interface ImportPreview {
  dryRun: boolean;
  applied: boolean;
  errors: ImportRowError[];
  counts: { provinces: number; cities: number; neighborhoods: number; categories: number };
}

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

function cellText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object" && value !== null && "text" in value) {
    return String((value as { text: unknown }).text ?? "").trim();
  }
  return String(value).trim();
}

function parseActive(value: unknown, fallback = true): boolean | null {
  if (value == null || value === "") return fallback;
  if (value === true || value === "true" || value === "1" || value === 1) return true;
  if (value === false || value === "false" || value === "0" || value === 0) return false;
  return null;
}

function parseIntField(value: unknown, fallback: number): number | null {
  if (value == null || value === "") return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : null;
}

function parseOptionalCoordPair(
  latValue: unknown,
  lngValue: unknown,
  sheet: string,
  row: number,
  errors: ImportRowError[],
): { lat: number | null; lng: number | null } | null {
  const latEmpty = latValue == null || latValue === "";
  const lngEmpty = lngValue == null || lngValue === "";
  if (latEmpty && lngEmpty) return { lat: null, lng: null };
  if (latEmpty || lngEmpty) {
    errors.push({ sheet, row, message: "lat و lng باید با هم باشند." });
    return null;
  }
  const lat = Number(latValue);
  const lng = Number(lngValue);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    errors.push({ sheet, row, message: "مختصات نامعتبر است." });
    return null;
  }
  return { lat, lng };
}

function requireId(value: unknown, sheet: string, row: number, errors: ImportRowError[]): string | null {
  const id = cellText(value);
  if (!id) {
    errors.push({ sheet, row, message: "کد پایدار خالی است." });
    return null;
  }
  if (!ID_RE.test(id)) {
    errors.push({ sheet, row, message: "کد پایدار نامعتبر است." });
    return null;
  }
  return id;
}

function requireName(value: unknown, sheet: string, row: number, errors: ImportRowError[]): string | null {
  const name = cellText(value);
  if (!name) {
    errors.push({ sheet, row, message: "نام خالی است." });
    return null;
  }
  if (name.length > 80) {
    errors.push({ sheet, row, message: "نام بیش از حد بلند است." });
    return null;
  }
  return name;
}

function emptyData(): ReferenceImportData {
  return { provinces: [], cities: [], neighborhoods: [], categories: [] };
}

function parseJsonPayload(raw: unknown, errors: ImportRowError[]): ReferenceImportData {
  const data = emptyData();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    errors.push({ sheet: "json", row: 1, message: "ریشه فایل باید شیء باشد." });
    return data;
  }
  const root = raw as Record<string, unknown>;
  const seen = {
    provinces: new Set<string>(),
    cities: new Set<string>(),
    neighborhoods: new Set<string>(),
    categories: new Set<string>(),
  };

  const provinces = Array.isArray(root.provinces) ? root.provinces : [];
  if (root.provinces != null && !Array.isArray(root.provinces)) {
    errors.push({ sheet: "provinces", row: 1, message: "provinces باید آرایه باشد." });
  }
  provinces.forEach((item, index) => {
    const row = index + 1;
    if (!item || typeof item !== "object") {
      errors.push({ sheet: "provinces", row, message: "ردیف نامعتبر است." });
      return;
    }
    const record = item as Record<string, unknown>;
    const id = requireId(record.id, "provinces", row, errors);
    const name = requireName(record.name, "provinces", row, errors);
    const active = parseActive(record.active);
    if (active == null) errors.push({ sheet: "provinces", row, message: "active نامعتبر است." });
    if (!id || !name || active == null) return;
    if (seen.provinces.has(id)) {
      errors.push({ sheet: "provinces", row, message: "کد تکراری در فایل است." });
      return;
    }
    seen.provinces.add(id);
    data.provinces.push({ id, name, active });
  });

  const cities = Array.isArray(root.cities) ? root.cities : [];
  if (root.cities != null && !Array.isArray(root.cities)) {
    errors.push({ sheet: "cities", row: 1, message: "cities باید آرایه باشد." });
  }
  cities.forEach((item, index) => {
    const row = index + 1;
    if (!item || typeof item !== "object") {
      errors.push({ sheet: "cities", row, message: "ردیف نامعتبر است." });
      return;
    }
    const record = item as Record<string, unknown>;
    const id = requireId(record.id, "cities", row, errors);
    const provinceId = requireId(record.provinceId, "cities", row, errors);
    const name = requireName(record.name, "cities", row, errors);
    const active = parseActive(record.active);
    const coords = parseOptionalCoordPair(record.lat, record.lng, "cities", row, errors);
    if (active == null) errors.push({ sheet: "cities", row, message: "active نامعتبر است." });
    if (!id || !provinceId || !name || active == null || !coords) return;
    if (seen.cities.has(id)) {
      errors.push({ sheet: "cities", row, message: "کد تکراری در فایل است." });
      return;
    }
    seen.cities.add(id);
    data.cities.push({ id, provinceId, name, lat: coords.lat, lng: coords.lng, active });
  });

  const neighborhoods = Array.isArray(root.neighborhoods) ? root.neighborhoods : [];
  if (root.neighborhoods != null && !Array.isArray(root.neighborhoods)) {
    errors.push({ sheet: "neighborhoods", row: 1, message: "neighborhoods باید آرایه باشد." });
  }
  neighborhoods.forEach((item, index) => {
    const row = index + 1;
    if (!item || typeof item !== "object") {
      errors.push({ sheet: "neighborhoods", row, message: "ردیف نامعتبر است." });
      return;
    }
    const record = item as Record<string, unknown>;
    const id = requireId(record.id, "neighborhoods", row, errors);
    const cityId = requireId(record.cityId, "neighborhoods", row, errors);
    const name = requireName(record.name, "neighborhoods", row, errors);
    const active = parseActive(record.active);
    const coords = parseOptionalCoordPair(record.lat, record.lng, "neighborhoods", row, errors);
    if (active == null) errors.push({ sheet: "neighborhoods", row, message: "active نامعتبر است." });
    if (!id || !cityId || !name || active == null || !coords) return;
    if (seen.neighborhoods.has(id)) {
      errors.push({ sheet: "neighborhoods", row, message: "کد تکراری در فایل است." });
      return;
    }
    seen.neighborhoods.add(id);
    data.neighborhoods.push({ id, cityId, name, lat: coords.lat, lng: coords.lng, active });
  });

  const categories = Array.isArray(root.categories) ? root.categories : [];
  if (root.categories != null && !Array.isArray(root.categories)) {
    errors.push({ sheet: "categories", row: 1, message: "categories باید آرایه باشد." });
  }
  categories.forEach((item, index) => {
    const row = index + 1;
    if (!item || typeof item !== "object") {
      errors.push({ sheet: "categories", row, message: "ردیف نامعتبر است." });
      return;
    }
    const record = item as Record<string, unknown>;
    const id = requireId(record.id, "categories", row, errors);
    const name = requireName(record.name, "categories", row, errors);
    const icon = cellText(record.icon);
    const active = parseActive(record.active);
    const showOnHome = parseActive(record.showOnHome, true);
    const sortOrder = parseIntField(record.sortOrder, 0);
    if (!icon) errors.push({ sheet: "categories", row, message: "icon خالی است." });
    if (active == null) errors.push({ sheet: "categories", row, message: "active نامعتبر است." });
    if (showOnHome == null) errors.push({ sheet: "categories", row, message: "showOnHome نامعتبر است." });
    if (sortOrder == null) errors.push({ sheet: "categories", row, message: "sortOrder نامعتبر است." });
    if (!id || !name || !icon || active == null || showOnHome == null || sortOrder == null) return;
    if (seen.categories.has(id)) {
      errors.push({ sheet: "categories", row, message: "کد تکراری در فایل است." });
      return;
    }
    seen.categories.add(id);
    data.categories.push({
      id,
      name,
      icon,
      imageUrl: cellText(record.imageUrl) || null,
      tone: cellText(record.tone) || null,
      sortOrder,
      showOnHome,
      active,
    });
  });

  return data;
}

async function parseXlsx(buffer: Buffer, errors: ImportRowError[]): Promise<ReferenceImportData> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const json: Record<string, unknown[]> = {
    provinces: [],
    cities: [],
    neighborhoods: [],
    categories: [],
  };
  const sheets: Array<keyof typeof json> = ["provinces", "cities", "neighborhoods", "categories"];
  for (const sheetName of sheets) {
    const sheet = workbook.getWorksheet(sheetName);
    if (!sheet) continue;
    const header = sheet.getRow(1);
    const keys: string[] = [];
    header.eachCell((cell, col) => {
      keys[col] = cellText(cell.value);
    });
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const record: Record<string, unknown> = { __row: rowNumber };
      let empty = true;
      keys.forEach((key, col) => {
        if (!key) return;
        const value = row.getCell(col).value;
        if (cellText(value)) empty = false;
        record[key] = value;
      });
      if (!empty) json[sheetName]!.push(record);
    });
  }
  const parsed = parseJsonPayload(json, errors);
  // Spreadsheet rows keep Excel row numbers instead of 1-based array indexes.
  for (const error of errors) {
    const list = json[error.sheet as keyof typeof json];
    const source = list?.[error.row - 1] as { __row?: number } | undefined;
    if (source?.__row) error.row = source.__row;
  }
  return parsed;
}

async function validateParents(
  prisma: PrismaService,
  data: ReferenceImportData,
  errors: ImportRowError[],
): Promise<void> {
  const provinceIds = new Set([
    ...data.provinces.map((item) => item.id),
    ...(await prisma.province.findMany({ select: { id: true } })).map((item) => item.id),
  ]);
  const cityIds = new Set([
    ...data.cities.map((item) => item.id),
    ...(await prisma.city.findMany({ select: { id: true } })).map((item) => item.id),
  ]);
  data.cities.forEach((city, index) => {
    if (!provinceIds.has(city.provinceId)) {
      errors.push({ sheet: "cities", row: index + 1, message: "استان والد پیدا نشد." });
    }
  });
  data.neighborhoods.forEach((neighborhood, index) => {
    if (!cityIds.has(neighborhood.cityId)) {
      errors.push({ sheet: "neighborhoods", row: index + 1, message: "شهر والد پیدا نشد." });
    }
  });
}

async function applyImport(prisma: PrismaService, data: ReferenceImportData): Promise<void> {
  await prisma.$transaction(async (tx) => {
    for (const province of data.provinces) {
      await tx.province.upsert({
        where: { id: province.id },
        update: { name: province.name, active: province.active },
        create: province,
      });
    }
    for (const city of data.cities) {
      await tx.city.upsert({
        where: { id: city.id },
        update: { name: city.name, provinceId: city.provinceId, lat: city.lat, lng: city.lng, active: city.active },
        create: city,
      });
    }
    for (const neighborhood of data.neighborhoods) {
      await tx.neighborhood.upsert({
        where: { id: neighborhood.id },
        update: {
          name: neighborhood.name,
          cityId: neighborhood.cityId,
          lat: neighborhood.lat,
          lng: neighborhood.lng,
          active: neighborhood.active,
        },
        create: neighborhood,
      });
    }
    for (const category of data.categories) {
      await tx.category.upsert({
        where: { id: category.id },
        update: {
          name: category.name,
          icon: category.icon,
          imageUrl: category.imageUrl,
          tone: category.tone,
          sortOrder: category.sortOrder,
          showOnHome: category.showOnHome,
          active: category.active,
        },
        create: category,
      });
    }
  });
  const cityIds = [...new Set([
    ...data.cities.map((city) => city.id),
    ...data.neighborhoods.map((neighborhood) => neighborhood.cityId),
  ])];
  if (cityIds.length) await refreshBusinessMapPoints(prisma, cityIds);
}

export async function importReferenceBuffer(
  prisma: PrismaService,
  buffer: Buffer,
  filename: string,
  dryRun: boolean,
): Promise<ImportPreview> {
  const errors: ImportRowError[] = [];
  if (buffer.byteLength > IMPORT_MAX_BYTES) {
    errors.push({ sheet: "file", row: 1, message: "حجم فایل بیش از سقف مجاز است." });
  }
  const ext = path.extname(filename).toLowerCase();
  let data = emptyData();
  if (!errors.length) {
    if (ext === ".json") {
      try {
        data = parseJsonPayload(JSON.parse(buffer.toString("utf8")) as unknown, errors);
      } catch {
        errors.push({ sheet: "json", row: 1, message: "JSON نامعتبر است." });
      }
    } else if (ext === ".xlsx") {
      try {
        data = await parseXlsx(buffer, errors);
      } catch {
        errors.push({ sheet: "xlsx", row: 1, message: "فایل XLSX خوانده نشد." });
      }
    } else {
      errors.push({ sheet: "file", row: 1, message: "فقط JSON یا XLSX پذیرفته می‌شود." });
    }
  }
  const rowCount = data.provinces.length + data.cities.length + data.neighborhoods.length + data.categories.length;
  if (rowCount > IMPORT_MAX_ROWS) {
    errors.push({ sheet: "file", row: 1, message: "تعداد ردیف‌ها بیش از سقف مجاز است." });
  }
  if (!errors.length) await validateParents(prisma, data, errors);
  const preview: ImportPreview = {
    dryRun,
    applied: false,
    errors,
    counts: {
      provinces: data.provinces.length,
      cities: data.cities.length,
      neighborhoods: data.neighborhoods.length,
      categories: data.categories.length,
    },
  };
  if (errors.length || dryRun) return preview;
  await applyImport(prisma, data);
  preview.applied = true;
  return preview;
}

export async function importReferenceFile(
  prisma: PrismaService,
  filePath: string,
  dryRun: boolean,
): Promise<ImportPreview> {
  const buffer = readFileSync(filePath);
  return importReferenceBuffer(prisma, buffer, filePath, dryRun);
}
