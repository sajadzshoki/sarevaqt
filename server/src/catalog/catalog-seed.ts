import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BusinessMode, BusinessStatus, DepositKind, PaymentMode, Prisma } from "@prisma/client";
import { loadEnv } from "../env.js";
import type { PrismaService } from "../prisma.service.js";
import { approximateBusinessPosition, publicAddressLabel } from "./privacy.js";
import { searchDocument } from "./persian-search.js";
import { deterministicReferralCode } from "./referral.js";
import { seedReferenceData } from "./reference-seed.js";

interface MockService {
  id: string;
  name: string;
  durationMinutes?: number;
  price?: number;
  imageUrl?: string;
  paymentMode?: PaymentMode;
  depositKind?: DepositKind;
  depositValue?: number;
  active?: boolean;
}

interface MockBusiness {
  id: string;
  ownerId?: string;
  name: string;
  logoUrl?: string | null;
  category: string;
  isVerified?: boolean;
  rating: number;
  reviewCount: number;
  address: string;
  addressText?: string;
  mapPin?: string;
  distanceKm: number;
  isOpen?: boolean;
  gallery: { coverUrl: string; images?: string[] };
  about: string;
  serviceCount?: number;
  services: MockService[];
  amenities?: string[];
  mode?: BusinessMode;
  phone?: string;
  lat?: number;
  lng?: number;
  status?: BusinessStatus;
  rejectionReason?: string;
  provinceId?: string;
  cityId?: string;
  neighborhoodId?: string;
  bookingHorizonDays?: number;
}

interface DiscoveryRow {
  id: string;
  cityId: string;
  neighborhoodId: string;
  categoryId: string;
  mode: BusinessMode;
}

interface SeedBusiness extends MockBusiness {
  ownerId: string;
  ownerPhone: string;
  ownerName: string;
  cityId: string;
  neighborhoodId: string;
  provinceId: string;
  categoryId: string;
}

const GENERATED_NAMES = [
  "مرکز ماساژ آوید", "سالن زیبایی ماهور", "استودیو پیلاتس رها", "مرکز دیتیلینگ سپهر",
  "کلینیک لبخند مهر", "پیرایش کاوه", "باشگاه آسمان", "تعمیرگاه راد",
  "مطب تغذیه بهار", "سالن لیلیوم", "یوگا مانا", "سرویس خودرو البرز",
  "کلینیک افق", "آرایشگاه ارکیده", "باشگاه تندر", "کارواش الماس",
  "فیزیوتراپی پویا", "پیرایش دامون", "استخر نیلوفر", "اتوگالری آریا",
  "درمانگاه سینا", "سالن زیبایی نوا", "مجموعه ورزشی رویال", "تعمیرگاه شایان",
  "کلینیک آرامش", "سالن مروارید", "استودیو حرکت", "مرکز خودرو پارس",
  "باشگاه سلامت", "مطب تغذیه سما", "سالن هنر", "کلینیک طبیعت",
];
const GENERATED_SERVICE_NAMES = ["ماساژ سوئدی", "شینیون مجلسی", "پیلاتس خصوصی", "پولیش بدنه", "جرم‌گیری دندان", "اصلاح و پیرایش", "تمرین خصوصی", "سرویس دوره‌ای", "مشاوره تغذیه", "پاکسازی پوست", "یوگا مقدماتی", "تعویض روغن"];
const GENERATED_CATEGORIES = ["ماساژ و اسپا", "خدمات زیبایی و آرایشی", "ورزش و تناسب‌اندام", "خدمات خودرو", "سلامت و تغذیه"];
const GENERATED_CATEGORY_IDS = ["health", "barber", "sport", "car", "health"];
const COVERS = ["/media/businesses/aria-cover.jpg", "/media/businesses/sportlife-cover.jpg"];
const LOGOS = ["/media/businesses/aria-logo.png", "/media/businesses/sportlife-logo.png", "/media/businesses/healthplus-logo.png", "/media/businesses/autocare-logo.png"];
const SERVICE_IMAGES = ["/media/services/makeup.jpg", "/media/services/nails.jpg", "/media/services/hair.jpg"];

const FIXTURE_OWNERS: Record<string, { ownerId: string; phone: string; name: string }> = {
  "aria-beauty": { ownerId: "owner-aria", phone: "09120000002", name: "مالک آریا" },
  "sport-life": { ownerId: "owner-sport-life", phone: "09120001001", name: "مالک اسپرت لایف" },
  "health-plus": { ownerId: "owner-health-plus", phone: "09120001002", name: "مالک سلامت پلاس" },
  "auto-care": { ownerId: "owner-auto-care", phone: "09120001003", name: "مالک آتوکار" },
  "aria-shiraz": { ownerId: "owner-aria-shiraz", phone: "09120001004", name: "مالک آریای شیراز" },
};

function mocksDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../src/mocks");
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(mocksDir(), name), "utf8")) as T;
}

function provinceForCity(cityId: string): string {
  if (cityId === "shiraz") return "province-shiraz";
  if (cityId === "isfahan") return "province-isfahan";
  return "province-tehran";
}

function generatedStatus(index: number): BusinessStatus {
  if (index % 11 === 0) return "pending";
  if (index % 11 === 1) return "rejected";
  if (index % 11 === 2) return "suspended";
  return "approved";
}

function generatedCity(index: number): { cityId: string; provinceId: string; neighborhoodId: string; city: string } {
  return index % 2 === 0
    ? { cityId: "shiraz", provinceId: "province-shiraz", neighborhoodId: "shiraz-central", city: "شیراز" }
    : { cityId: "isfahan", provinceId: "province-isfahan", neighborhoodId: "isfahan-central", city: "اصفهان" };
}

function generatedService(businessId: string, index: number): MockService {
  const price = 280_000 + (index % 8) * 95_000;
  const deposit = index % 3 === 0;
  return {
    id: `svc-${businessId}-${index}`,
    name: GENERATED_SERVICE_NAMES[index % GENERATED_SERVICE_NAMES.length]!,
    durationMinutes: 45 + (index % 4) * 15,
    price,
    imageUrl: SERVICE_IMAGES[index % SERVICE_IMAGES.length],
    paymentMode: deposit ? "deposit" : "none",
    ...(deposit ? { depositKind: index % 2 === 0 ? "percent" as const : "fixed" as const, depositValue: index % 2 === 0 ? 20 : 100_000 } : {}),
    active: true,
  };
}

function generatedBusinesses(): SeedBusiness[] {
  return GENERATED_NAMES.map((name, index) => {
    const id = `admin-business-${String(index + 1).padStart(2, "0")}`;
    const location = generatedCity(index);
    const status = generatedStatus(index);
    const services = [generatedService(id, index), generatedService(id, index + 3)];
    const street = `${location.city}، خیابان ${["بهار", "فردوسی", "سعدی", "شریعتی"][index % 4]}، پلاک ${index + 2}`;
    const address = `${location.city}، مرکزی`;
    const ownerNumber = String(index + 1).padStart(2, "0");
    return {
      id,
      ownerId: `admin-owner-${ownerNumber}`,
      ownerPhone: `0912${String(1000000 + index).padStart(7, "0")}`,
      ownerName: `مالک ${name}`,
      name,
      logoUrl: LOGOS[index % LOGOS.length],
      category: GENERATED_CATEGORIES[index % GENERATED_CATEGORIES.length]!,
      isVerified: false,
      rating: Number((3.8 + (index % 12) * 0.1).toFixed(1)),
      reviewCount: 8 + index * 3,
      address,
      addressText: street,
      mapPin: street,
      distanceKm: Number((0.8 + (index % 9) * 0.7).toFixed(1)),
      isOpen: index % 5 !== 0,
      gallery: { coverUrl: COVERS[index % COVERS.length]!, images: [COVERS[index % COVERS.length]!, ...SERVICE_IMAGES.slice(0, 2)] },
      about: `${name} با تیمی باتجربه و خدمات باکیفیت، آمادهٔ پذیرش شماست.`,
      serviceCount: services.length,
      services,
      amenities: index % 3 === 0 ? ["online_booking", "wifi"] : ["online_booking"],
      mode: "booking",
      provinceId: location.provinceId,
      cityId: location.cityId,
      neighborhoodId: location.neighborhoodId,
      lat: location.cityId === "shiraz" ? 29.6 + index * 0.002 : 32.6 + index * 0.002,
      lng: location.cityId === "shiraz" ? 52.5 + index * 0.002 : 51.6 + index * 0.002,
      phone: `021${String(88000000 + index).padStart(8, "0")}`,
      status,
      rejectionReason: status === "rejected" ? "اطلاعات تماس و مدارک کسب‌وکار نیاز به بازبینی دارد." : undefined,
      bookingHorizonDays: 30,
      categoryId: GENERATED_CATEGORY_IDS[index % GENERATED_CATEGORY_IDS.length]!,
    };
  });
}

function fixtureBusinesses(): SeedBusiness[] {
  const details: MockBusiness[] = [
    readJson<MockBusiness>("business.json"),
    readJson<MockBusiness>("business-showcase.json"),
    ...readJson<MockBusiness[]>("business-extra.json"),
  ];
  const directory = readJson<DiscoveryRow[]>("discovery.json");
  return details.map((detail) => {
    const row = directory.find((item) => item.id === detail.id);
    const owner = FIXTURE_OWNERS[detail.id];
    if (!row || !owner) throw new Error(`Missing catalog seed mapping for ${detail.id}`);
    return {
      ...detail,
      ownerId: detail.ownerId ?? owner.ownerId,
      ownerPhone: owner.phone,
      ownerName: owner.name,
      cityId: row.cityId,
      neighborhoodId: row.neighborhoodId,
      provinceId: provinceForCity(row.cityId),
      categoryId: row.categoryId,
      mode: detail.mode ?? row.mode,
      status: "approved",
    };
  });
}

async function upsertOwner(prisma: PrismaService, business: SeedBusiness, taken: Set<string>): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { id: business.ownerId } });
  if (existing) {
    taken.add(existing.referralCode);
    return;
  }
  const referralCode = deterministicReferralCode(`user:${business.ownerId}`, taken);
  taken.add(referralCode);
  await prisma.user.create({
    data: {
      id: business.ownerId,
      phone: business.ownerPhone,
      name: business.ownerName,
      role: "business",
      cityId: business.cityId,
      citySelected: true,
      referralCode,
    },
  });
}

async function upsertBusiness(prisma: PrismaService, business: SeedBusiness, taken: Set<string>): Promise<void> {
  const referralCode = deterministicReferralCode(`business:${business.id}`, taken);
  taken.add(referralCode);
  const status = business.status ?? "approved";
  const city = await prisma.city.findUnique({
    where: { id: business.cityId },
    select: { lat: true, lng: true, name: true },
  });
  const neighborhood = business.neighborhoodId
    ? await prisma.neighborhood.findUnique({
      where: { id: business.neighborhoodId },
      select: { lat: true, lng: true, name: true },
    })
    : null;
  const approximate = approximateBusinessPosition({
    cityId: business.cityId,
    neighborhoodId: business.neighborhoodId,
    cityLat: city?.lat ?? null,
    cityLng: city?.lng ?? null,
    neighborhoodLat: neighborhood?.lat ?? null,
    neighborhoodLng: neighborhood?.lng ?? null,
  });
  const data: Prisma.BusinessUncheckedCreateInput = {
    id: business.id,
    ownerId: business.ownerId,
    name: business.name,
    categoryId: business.categoryId,
    categoryLabel: business.category,
    mode: business.mode ?? "booking",
    status,
    phone: business.phone ?? "",
    about: business.about,
    address: (business.mode ?? "booking") === "booking"
      ? publicAddressLabel(city?.name ?? "", neighborhood?.name)
      : business.address,
    addressText: business.addressText ?? business.address,
    mapPin: business.mapPin ?? "",
    provinceId: business.provinceId,
    cityId: business.cityId,
    neighborhoodId: business.neighborhoodId,
    lat: business.lat ?? null,
    lng: business.lng ?? null,
    mapLat: approximate?.mapLat ?? null,
    mapLng: approximate?.mapLng ?? null,
    searchText: searchDocument(business.name, business.services.filter((service) => service.active !== false).map((service) => service.name)),
    logoUrl: business.logoUrl ?? null,
    coverUrl: business.gallery.coverUrl,
    bookingHorizonDays: business.bookingHorizonDays ?? 30,
    rating: business.rating,
    reviewCount: business.reviewCount,
    referralCode,
    rejectionReason: business.rejectionReason ?? null,
    approvedAt: status === "approved" ? new Date("2026-01-01T00:00:00.000Z") : null,
    isVerified: business.isVerified === true,
    isOpen: business.isOpen !== false,
    distanceKm: business.distanceKm,
    serviceCount: business.services.filter((service) => service.active !== false).length,
  };
  await prisma.business.upsert({
    where: { id: business.id },
    update: {
      name: data.name,
      categoryId: data.categoryId,
      categoryLabel: data.categoryLabel,
      mode: data.mode,
      status: data.status,
      phone: data.phone,
      about: data.about,
      address: data.address,
      addressText: data.addressText,
      mapPin: data.mapPin,
      provinceId: data.provinceId,
      cityId: data.cityId,
      neighborhoodId: data.neighborhoodId,
      lat: data.lat,
      lng: data.lng,
      mapLat: data.mapLat,
      mapLng: data.mapLng,
      searchText: data.searchText,
      logoUrl: data.logoUrl,
      coverUrl: data.coverUrl,
      rating: data.rating,
      reviewCount: data.reviewCount,
      isVerified: data.isVerified,
      isOpen: data.isOpen,
      distanceKm: data.distanceKm,
      serviceCount: data.serviceCount,
      rejectionReason: data.rejectionReason,
    },
    create: data,
  });

  await prisma.businessGalleryImage.deleteMany({ where: { businessId: business.id } });
  const images = business.gallery.images?.length ? business.gallery.images : [business.gallery.coverUrl];
  await prisma.businessGalleryImage.createMany({
    data: images.map((url, index) => ({
      id: `${business.id}-img-${index}`,
      businessId: business.id,
      url,
      sortOrder: index,
    })),
  });

  await prisma.businessAmenity.deleteMany({ where: { businessId: business.id } });
  if (business.amenities?.length) {
    await prisma.businessAmenity.createMany({
      data: business.amenities.map((amenityKey) => ({ businessId: business.id, amenityKey })),
    });
  }

  for (const service of business.services) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {
        name: service.name,
        durationMinutes: service.durationMinutes ?? null,
        price: service.price == null ? null : BigInt(service.price),
        imageUrl: service.imageUrl ?? null,
        active: service.active !== false,
        paymentMode: service.paymentMode ?? "none",
        depositKind: service.depositKind ?? null,
        depositValue: service.depositValue ?? null,
      },
      create: {
        id: service.id,
        businessId: business.id,
        name: service.name,
        durationMinutes: service.durationMinutes ?? null,
        price: service.price == null ? null : BigInt(service.price),
        imageUrl: service.imageUrl ?? null,
        active: service.active !== false,
        paymentMode: service.paymentMode ?? "none",
        depositKind: service.depositKind ?? null,
        depositValue: service.depositValue ?? null,
      },
    });
  }
}

export async function seedCatalog(prisma: PrismaService): Promise<void> {
  await seedReferenceData(prisma);
  if (!loadEnv().seedDevUsers) return;

  const home = readJson<{
    promotion: { id: string; discountPercent: number; subtitle: string; imageUrl: string };
  }>("home.json");

  await prisma.homeBanner.upsert({
    where: { id: home.promotion.id },
    update: {
      discountPercent: home.promotion.discountPercent,
      subtitle: home.promotion.subtitle,
      imageUrl: home.promotion.imageUrl,
      active: true,
    },
    create: {
      id: home.promotion.id,
      discountPercent: home.promotion.discountPercent,
      subtitle: home.promotion.subtitle,
      imageUrl: home.promotion.imageUrl,
      active: true,
    },
  });

  const taken = new Set(
    (await prisma.user.findMany({ select: { referralCode: true } })).map((row) => row.referralCode),
  );
  for (const row of await prisma.business.findMany({ select: { referralCode: true } })) {
    taken.add(row.referralCode);
  }

  const businesses = [...fixtureBusinesses(), ...generatedBusinesses()];
  for (const business of businesses) {
    await upsertOwner(prisma, business, taken);
  }
  for (const business of businesses) {
    await upsertBusiness(prisma, business, taken);
  }

  await prisma.user.updateMany({
    where: { id: "owner-aria" },
    data: { businessId: "aria-beauty", businessMode: "booking" },
  });
  await prisma.user.updateMany({
    where: { id: "staff-aria" },
    data: { businessId: "aria-beauty", businessMode: "booking" },
  });
}
