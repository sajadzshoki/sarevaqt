import { scenarioNow } from "./scenario";
import { mockBookingStatus } from "./bookingFixtures";
import type { MockAccount } from "./authAccounts";
import type { Booking, BookingStatus, BusinessDetail, BusinessStatus, Service } from "@/types/models";

const businessNames = [
  "مرکز ماساژ آوید", "سالن زیبایی ماهور", "استودیو پیلاتس رها", "مرکز دیتیلینگ سپهر",
  "کلینیک لبخند مهر", "پیرایش کاوه", "باشگاه آسمان", "تعمیرگاه راد",
  "مطب تغذیه بهار", "سالن لیلیوم", "یوگا مانا", "سرویس خودرو البرز",
  "کلینیک افق", "آرایشگاه ارکیده", "باشگاه تندر", "کارواش الماس",
  "فیزیوتراپی پویا", "پیرایش دامون", "استخر نیلوفر", "اتوگالری آریا",
  "درمانگاه سینا", "سالن زیبایی نوا", "مجموعه ورزشی رویال", "تعمیرگاه شایان",
  "کلینیک آرامش", "سالن مروارید", "استودیو حرکت", "مرکز خودرو پارس",
  "باشگاه سلامت", "مطب تغذیه سما", "سالن هنر", "کلینیک طبیعت",
];
const firstNames = ["الهام", "امیرحسین", "مریم", "پارسا", "غزاله", "پیمان", "باران", "شروین", "نرگس", "کامران", "پرنیا", "رضا", "سارا", "حسین", "ستاره", "یاسین", "آرزو", "پوریا", "پگاه", "مهران"];
const lastNames = ["بهرامی", "نادری", "عباسی", "مرادی", "محمدی", "صادقی", "رحیمی", "امینی", "موسوی", "یزدانی", "افشار", "رضایی"];
const serviceNames = ["ماساژ سوئدی", "شینیون مجلسی", "پیلاتس خصوصی", "پولیش بدنه", "جرم‌گیری دندان", "اصلاح و پیرایش", "تمرین خصوصی", "سرویس دوره‌ای", "مشاوره تغذیه", "پاکسازی پوست", "یوگا مقدماتی", "تعویض روغن"];
const categories = ["ماساژ و اسپا", "خدمات زیبایی و آرایشی", "ورزش و تناسب‌اندام", "خدمات خودرو", "سلامت و تغذیه"];
const covers = ["/media/businesses/aria-cover.jpg", "/media/businesses/sportlife-cover.jpg"];
const logos = ["/media/businesses/aria-logo.png", "/media/businesses/sportlife-logo.png", "/media/businesses/healthplus-logo.png", "/media/businesses/autocare-logo.png"];
const serviceImages = ["/media/services/makeup.jpg", "/media/services/nails.jpg", "/media/services/hair.jpg"];
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" });

function dayKey(date: Date): string {
  return dayFormat.format(date);
}

function relativeDay(offset: number): string {
  const now = scenarioNow();
  const today = new Date(`${dayKey(now)}T12:00:00+03:30`);
  return new Date(today.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
}

function relativeIso(offset: number, hour = 10): string {
  return `${relativeDay(offset)}T${String(hour).padStart(2, "0")}:00:00+03:30`;
}

function statusFor(index: number): BusinessStatus {
  if (index % 11 === 0) return "pending";
  if (index % 11 === 1) return "rejected";
  if (index % 11 === 2) return "suspended";
  return "approved";
}

function cityFor(index: number): { cityId: string; provinceId: string; neighborhoodId: string; city: string } {
  return index % 2 === 0
    ? { cityId: "shiraz", provinceId: "province-shiraz", neighborhoodId: "shiraz-central", city: "شیراز" }
    : { cityId: "isfahan", provinceId: "province-isfahan", neighborhoodId: "isfahan-central", city: "اصفهان" };
}

function makeService(businessId: string, index: number): Service {
  const price = 280_000 + (index % 8) * 95_000;
  const deposit = index % 3 === 0;
  return {
    id: `svc-${businessId}-${index}`,
    businessId,
    name: serviceNames[index % serviceNames.length],
    durationMinutes: 45 + (index % 4) * 15,
    price,
    imageUrl: serviceImages[index % serviceImages.length],
    paymentMode: deposit ? "deposit" : "none",
    ...(deposit ? { depositKind: index % 2 === 0 ? "percent" as const : "fixed" as const, depositValue: index % 2 === 0 ? 20 : 100_000 } : {}),
    active: true,
  };
}

/** A deterministic, non-persisted cohort keeps the legacy seed fixtures intact. */
export function generatedBusinesses(): BusinessDetail[] {
  return businessNames.map((name, index) => {
    const id = `admin-business-${String(index + 1).padStart(2, "0")}`;
    const ownerId = `admin-owner-${String(index + 1).padStart(2, "0")}`;
    const location = cityFor(index);
    const status = statusFor(index);
    const services = [makeService(id, index), makeService(id, index + 3)];
    const address = `${location.city}، خیابان ${["بهار", "فردوسی", "سعدی", "شریعتی"][index % 4]}، پلاک ${index + 2}`;
    return {
      id,
      ownerId,
      name,
      logoUrl: logos[index % logos.length],
      category: categories[index % categories.length],
      isVerified: false,
      rating: Number((3.8 + (index % 12) * 0.1).toFixed(1)),
      reviewCount: 8 + index * 3,
      address,
      addressText: address,
      mapPin: address,
      distanceKm: Number((0.8 + (index % 9) * 0.7).toFixed(1)),
      isOpen: index % 5 !== 0,
      gallery: { coverUrl: covers[index % covers.length], count: 3, images: [covers[index % covers.length], ...serviceImages.slice(0, 2)] },
      about: `${name} با تیمی باتجربه و خدمات باکیفیت، آمادهٔ پذیرش شماست.`,
      serviceCount: services.filter((service) => service.active !== false).length,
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
      createdAt: relativeIso(-120 + index, 12),
      updatedAt: relativeIso(-index, 12),
      bookingHorizonDays: 30,
      scheduleRules: [{ id: `schedule-${id}`, businessId: id, weekday: index % 7, startMinute: 600, endMinute: 1200, active: true }],
      staff: [{ id: `staff-${id}`, businessId: id, userId: `admin-staff-${String(index + 1).padStart(2, "0")}`, name: `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`, active: true, serviceIds: services.map((service) => service.id), permissions: ["own_bookings"] }],
      bookings: [],
      reviews: [],
    };
  });
}

/** Generated accounts plus unassigned owner prospects for admin-created businesses. */
export function generatedUsers(): MockAccount[] {
  const accounts = Array.from({ length: 210 }, (_, index): MockAccount => {
    const isOwner = index < 32;
    const isStaff = index >= 32 && index < 64;
    const role = isOwner ? "business" : isStaff ? "staff" : "customer";
    const businessNumber = isOwner ? index + 1 : isStaff ? index - 31 : 0;
    const businessId = businessNumber ? `admin-business-${String(businessNumber).padStart(2, "0")}` : null;
    const name = `${firstNames[index % firstNames.length]} ${lastNames[(index * 3) % lastNames.length]}`;
    return {
      id: isOwner || isStaff
        ? `${isOwner ? "admin-owner" : "admin-staff"}-${String(businessNumber).padStart(2, "0")}`
        : `admin-customer-${String(index + 1).padStart(3, "0")}`,
      name,
      role,
      cityId: index % 2 === 0 ? "shiraz" : "isfahan",
      citySelected: true,
      phone: `0912${String(1000000 + index).padStart(7, "0")}`,
      businessId,
      businessMode: businessId ? "booking" : null,
      active: index % 17 !== 0,
      createdAt: relativeIso(-240 + index, 12),
    };
  });
  const ownerProspects = Array.from({ length: 8 }, (_, index): MockAccount => ({
    id: `admin-owner-prospect-${String(index + 1).padStart(2, "0")}`,
    name: `صاحب کسب‌وکار جدید ${index + 1}`,
    role: "business",
    cityId: index % 2 === 0 ? "tehran" : "shiraz",
    citySelected: true,
    phone: `0912${String(8000000 + index).padStart(7, "0")}`,
    businessId: null,
    businessMode: null,
    active: true,
    createdAt: relativeIso(-20 + index, 12),
  }));
  return [...accounts, ...ownerProspects];
}

function bookingStatus(index: number): BookingStatus {
  return (["completed", "confirmed", "in_progress", "cancelled", "checkout", "completed", "no_show", "confirmed"] as BookingStatus[])[index % 8];
}

/** 520 realistic booking snapshots, shared by admin tables, trends and finance. */
export function generatedBookings(): Booking[] {
  const businesses = generatedBusinesses().filter((business) => business.status === "approved" || business.status === "suspended");
  const users = generatedUsers().filter((user) => user.role === "customer");
  return Array.from({ length: 520 }, (_, index) => {
    const business = businesses[index % businesses.length]!;
    const customer = users[(index * 7) % users.length]!;
    const service = business.services[index % business.services.length]!;
    const status = bookingStatus(index);
    const price = service.price ?? 500_000;
    const duration = service.durationMinutes ?? 60;
    const deposit = service.paymentMode === "deposit"
      ? service.depositKind === "percent"
        ? Math.round(price * (service.depositValue ?? 20) / 100)
        : service.depositValue ?? 0
      : 0;
    const paid = deposit > 0 && status !== "checkout" ? deposit : 0;
    const refunded = status === "cancelled" || status === "no_show" ? paid : undefined;
    const startOffset = -55 + (index % 85);
    const start = relativeIso(startOffset, 9 + (index % 8));
    const end = new Date(new Date(start).getTime() + duration * 60_000).toISOString();
    const snapshot = { ...service, businessId: business.id };
    return {
      id: `admin-booking-${String(index + 1).padStart(3, "0")}`,
      businessId: business.id,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      serviceId: service.id,
      serviceIds: [service.id],
      items: [{ serviceId: service.id, serviceName: service.name, serviceSnapshot: snapshot, durationMinutes: duration, servicePrice: price, depositAmount: deposit, balanceDueAtBusiness: Math.max(0, price - deposit) }],
      staffId: business.staff?.[0]?.id,
      startsAt: start,
      endsAt: end,
      status: mockBookingStatus({ status, startsAt: start, endsAt: end }, scenarioNow()),
      source: index % 5 === 0 ? "manual" : "online",
      serviceName: service.name,
      businessName: business.name,
      businessCoverUrl: business.gallery.coverUrl,
      serviceSnapshot: snapshot,
      servicePrice: price,
      totalDurationMinutes: duration,
      totalPrice: price,
      depositAmount: deposit,
      paidTotal: paid,
      balanceDueAtBusiness: Math.max(0, price - deposit),
      createdAt: relativeIso(startOffset - 2, 12),
      cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 50, noShowRefundPercent: 0 },
      commissionRate: 10,
      ...(refunded !== undefined ? { cancelledBy: "customer" as const, refundedAmount: refunded } : {}),
    };
  });
}
