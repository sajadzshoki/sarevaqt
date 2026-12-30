import { loadEnv } from "../env.js";
import { PrismaService } from "../prisma.service.js";
import { importReferenceFile } from "../catalog/reference-import.js";

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index < 0) return undefined;
  return process.argv[index + 1];
}

async function main(): Promise<void> {
  const file = argValue("--file");
  const dryRun = process.argv.includes("--dry-run");
  if (!file) {
    console.error("استفاده: npm run import:reference --prefix server -- --file مسیر [--dry-run]");
    process.exitCode = 1;
    return;
  }
  const env = loadEnv();
  process.env.DATABASE_URL = env.databaseUrl;
  const prisma = new PrismaService();
  await prisma.$connect();
  try {
    const result = await importReferenceFile(prisma, file, dryRun);
    if (result.errors.length) {
      for (const error of result.errors) {
        console.error(`${error.sheet} ردیف ${error.row}: ${error.message}`);
      }
      process.exitCode = 1;
      return;
    }
    const mode = dryRun ? "dry-run" : "اعمال شد";
    console.log(
      `${mode}: استان ${result.counts.provinces}، شهر ${result.counts.cities}، محله ${result.counts.neighborhoods}، دسته ${result.counts.categories}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main();
