import { hash } from "@node-rs/argon2";
import type { PrismaService } from "../prisma.service.js";

const SEED_USERS = [
  { id: "customer-ali", phone: "09120000001", name: "علی", role: "customer" as const },
  { id: "owner-aria", phone: "09120000002", name: "مالک آریا", role: "business" as const },
  { id: "staff-aria", phone: "09120000003", name: "کارمند آریا", role: "staff" as const },
  { id: "admin-1", phone: "09120000004", name: "مدیر", role: "admin" as const, password: "admin-test" },
];

export async function seedDevUsers(prisma: PrismaService): Promise<void> {
  const env = process.env.NODE_ENV?.trim() || "development";
  if (env === "production") return;

  for (const item of SEED_USERS) {
    const passwordHash = item.password ? await hash(item.password) : null;
    await prisma.user.upsert({
      where: { id: item.id },
      update: { name: item.name, role: item.role, phone: item.phone, citySelected: true },
      create: {
        id: item.id,
        phone: item.phone,
        name: item.name,
        role: item.role,
        citySelected: true,
        referralCode: item.role === "admin" ? "ADM22" : item.role === "staff" ? "STF33" : item.role === "business" ? "OWN44" : "CUS55",
        passwordHash,
      },
    });
    if (item.role === "admin") {
      await prisma.adminAccount.upsert({
        where: { userId: item.id },
        update: {},
        create: { userId: item.id, active: true, permissions: {} },
      });
    }
  }
}
