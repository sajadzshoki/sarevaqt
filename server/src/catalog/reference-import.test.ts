import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { PrismaService } from "../prisma.service.js";
import { importReferenceFile } from "./reference-import.js";
import { seedReferenceData } from "./reference-seed.js";

describe("reference data import", () => {
  let prisma: PrismaService;
  const dir = mkdtempSync(path.join(tmpdir(), "sarevaqt-import-"));

  beforeAll(async () => {
    process.env.DATABASE_URL ??= "postgresql://sarevaqt:sarevaqt@127.0.0.1:5432/sarevaqt";
    process.env.REDIS_URL ??= "redis://127.0.0.1:6379";
    process.env.SESSION_SECRET ??= "test-secret";
    process.env.NODE_ENV = "test";
    prisma = new PrismaService();
    await prisma.$connect();
    await seedReferenceData(prisma);
  });

  afterAll(async () => {
    await prisma.neighborhood.deleteMany({ where: { id: { in: ["import-hood"] } } });
    await prisma.city.deleteMany({ where: { id: { in: ["import-city", "import-city-2"] } } });
    await prisma.province.deleteMany({ where: { id: "province-import" } });
    await prisma.category.deleteMany({ where: { id: "import-category" } });
    await prisma.$disconnect();
  });

  it("dry-runs, reports invalid rows, and applies nothing on error", async () => {
    const file = path.join(dir, "bad.json");
    writeFileSync(file, JSON.stringify({
      provinces: [{ id: "province-import", name: "استان آزمایش" }],
      cities: [{ id: "import-city", provinceId: "missing-province", name: "شهر آزمایش" }],
    }));
    const before = await prisma.province.count();
    const result = await importReferenceFile(prisma, file, false);
    expect(result.applied).toBe(false);
    expect(result.errors.some((error) => error.sheet === "cities" && error.row === 1)).toBe(true);
    expect(await prisma.province.count()).toBe(before);
    expect(await prisma.province.findUnique({ where: { id: "province-import" } })).toBeNull();
  });

  it("upserts stable codes, keeps missing rows, and re-imports without duplicates", async () => {
    const file = path.join(dir, "ok.json");
    writeFileSync(file, JSON.stringify({
      provinces: [{ id: "province-import", name: "استان آزمایش" }],
      cities: [{ id: "import-city", provinceId: "province-import", name: "شهر آزمایش" }],
      neighborhoods: [{ id: "import-hood", cityId: "import-city", name: "محله آزمایش" }],
      categories: [{ id: "import-category", name: "دسته آزمایش", icon: "grid" }],
    }));
    const dry = await importReferenceFile(prisma, file, true);
    expect(dry.dryRun).toBe(true);
    expect(dry.applied).toBe(false);
    expect(await prisma.city.findUnique({ where: { id: "import-city" } })).toBeNull();

    const first = await importReferenceFile(prisma, file, false);
    expect(first.applied).toBe(true);
    const second = await importReferenceFile(prisma, file, false);
    expect(second.applied).toBe(true);
    expect(await prisma.province.count({ where: { id: "province-import" } })).toBe(1);
    expect(await prisma.city.count({ where: { id: "import-city" } })).toBe(1);

    const tehran = await prisma.city.findUnique({ where: { id: "tehran" } });
    expect(tehran).toBeTruthy();
  });

  it("imports optional city and neighborhood coordinates and rejects a lone lat", async () => {
    const file = path.join(dir, "coords.json");
    writeFileSync(file, JSON.stringify({
      provinces: [{ id: "province-import", name: "استان آزمایش" }],
      cities: [{ id: "import-city", provinceId: "province-import", name: "شهر آزمایش", lat: 35.7, lng: 51.4 }],
      neighborhoods: [{ id: "import-hood", cityId: "import-city", name: "محله آزمایش", lat: 35.71, lng: 51.41 }],
    }));
    const applied = await importReferenceFile(prisma, file, false);
    expect(applied.applied).toBe(true);
    expect(await prisma.city.findUnique({ where: { id: "import-city" } })).toMatchObject({ lat: 35.7, lng: 51.4 });
    expect(await prisma.neighborhood.findUnique({ where: { id: "import-hood" } })).toMatchObject({ lat: 35.71, lng: 51.41 });

    const bad = path.join(dir, "bad-coords.json");
    writeFileSync(bad, JSON.stringify({
      cities: [{ id: "import-city-2", provinceId: "province-import", name: "شهر ناقص", lat: 35.7 }],
    }));
    const rejected = await importReferenceFile(prisma, bad, false);
    expect(rejected.applied).toBe(false);
    expect(rejected.errors.some((error) => error.sheet === "cities" && error.row === 1)).toBe(true);
    expect(await prisma.city.findUnique({ where: { id: "import-city-2" } })).toBeNull();
  });

  it("reads XLSX templates and reports spreadsheet row numbers", async () => {
    const file = path.join(dir, "bad.xlsx");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("provinces");
    sheet.addRow(["id", "name", "active"]);
    sheet.addRow(["", "بدون کد", true]);
    await workbook.xlsx.writeFile(file);
    const result = await importReferenceFile(prisma, file, true);
    expect(result.applied).toBe(false);
    expect(result.errors.some((error) => error.sheet === "provinces" && error.row === 2)).toBe(true);
  });
});
