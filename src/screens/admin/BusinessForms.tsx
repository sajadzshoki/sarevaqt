import { useMemo } from "react";
import {
  AdminFormDrawer,
  AdminGalleryUpload,
  AdminImageUpload,
  AdminMoneyInput,
  AdminPercentInput,
  AdminSearchableSelect,
  AdminSwitch,
  AdminTextInput,
} from "@/components/admin/AdminFormDrawer";
import { BusinessLogoInput } from "@/components/management/BusinessLogoInput";
import { cancellationPolicyForBusiness } from "@/lib/booking";
import { adminService, businessManagementService } from "@/services";
import type { AdminLocationData } from "@/services/types";
import { t, type MessageKey } from "@/i18n";
import type { AdminUser, BusinessDetail, BusinessMode, BusinessStatus, Category, PlatformPolicy, ScheduleRule, Service, Staff } from "@/types/models";

const weekdayKeys: MessageKey[] = ["admin.weekdays.sat", "admin.weekdays.sun", "admin.weekdays.mon", "admin.weekdays.tue", "admin.weekdays.wed", "admin.weekdays.thu", "admin.weekdays.fri"];
const minuteTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const timeMinute = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : 0;
};

export interface BusinessFormValues {
  name: string;
  category: string;
  ownerId: string;
  address: string;
  phone: string;
  about: string;
  provinceId: string;
  cityId: string;
  neighborhoodId: string;
  mapPin: string;
  lat: string;
  lng: string;
  mode: BusinessMode;
  status: BusinessStatus;
  rejectionReason: string;
  logoUrl: string;
  coverUrl: string;
  galleryImages: string[];
  commissionRate: string;
  inheritPolicy: boolean;
  freeWindowHours: number;
  depositRefundPercent: number;
  noShowRefundPercent: number;
  bookingHorizonDays: number;
}

function initialValues(business: BusinessDetail | undefined, owners: AdminUser[], categories: Category[], locations: AdminLocationData, policy: PlatformPolicy): BusinessFormValues {
  const cityId = business?.cityId ?? "tehran";
  const provinceId = business?.provinceId ?? (cityId === "shiraz" ? "province-shiraz" : cityId === "isfahan" ? "province-isfahan" : "province-tehran");
  const neighborhoodId = business?.neighborhoodId ?? locations.neighborhoods.find((item) => item.cityId === cityId)?.id ?? "";
  const currentPolicy = business ? cancellationPolicyForBusiness(business, policy) : {
    freeWindowHours: policy.cancellationFreeHours,
    depositRefundPercent: policy.depositRefundPercent,
    noShowRefundPercent: policy.noShowRefundPercent,
  };
  return {
    name: business?.name ?? "",
    category: business?.category ?? categories[0]?.name ?? "",
    ownerId: business?.ownerId ?? (business ? "" : owners[0]?.id ?? ""),
    address: business?.address ?? "",
    phone: business?.phone ?? "",
    about: business?.about ?? "",
    provinceId,
    cityId,
    neighborhoodId,
    mapPin: business?.mapPin ?? business?.address ?? "",
    lat: String(business?.lat ?? (cityId === "shiraz" ? 29.6 : cityId === "isfahan" ? 32.65 : 35.7)),
    lng: String(business?.lng ?? (cityId === "shiraz" ? 52.54 : cityId === "isfahan" ? 51.67 : 51.4)),
    mode: business?.mode ?? "booking",
    status: business?.status ?? "approved",
    rejectionReason: business?.rejectionReason ?? "",
    logoUrl: business?.logoUrl ?? "",
    coverUrl: business?.gallery.coverUrl ?? "/media/businesses/aria-cover.jpg",
    galleryImages: business?.gallery.images?.filter((image) => image !== business.gallery.coverUrl) ?? [],
    commissionRate: business?.commissionRateOverride == null ? "" : String(business.commissionRateOverride),
    inheritPolicy: business?.cancellationPolicy == null,
    freeWindowHours: currentPolicy.freeWindowHours,
    depositRefundPercent: currentPolicy.depositRefundPercent,
    noShowRefundPercent: currentPolicy.noShowRefundPercent,
    bookingHorizonDays: business?.bookingHorizonDays ?? 30,
  };
}

export function BusinessFormDrawer({ open, onOpenChange, business, owners, categories, categoryNames, locations, policy, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business?: BusinessDetail;
  owners: AdminUser[];
  categories: Category[];
  categoryNames?: string[];
  locations: AdminLocationData;
  policy: PlatformPolicy;
  onSaved: () => void | Promise<void>;
}) {
  const initial = useMemo(() => initialValues(business, owners, categories, locations, policy), [business, owners, categories, locations, policy]);
  const ownerOptions = owners.filter((owner) => owner.role === "business" || owner.id === business?.ownerId).map((owner) => ({ value: owner.id, label: `${owner.name} · ${owner.phone}` }));
  const categoryOptions = [...new Set([
    ...(categoryNames ?? categories.map((category) => category.name)),
    ...(business?.category ? [business.category] : []),
  ])].map((name) => ({ value: name, label: name }));
  return <AdminFormDrawer<BusinessFormValues>
    key={`${business?.id ?? "new"}-${open}`}
    open={open}
    onOpenChange={onOpenChange}
    title={business ? t("admin.businessForm.editBusinessTitle") : t("admin.businessForm.createBusinessTitle")}
    description={business ? t("admin.businessForm.editBusinessDescription") : t("admin.businessForm.createBusinessDescription")}
    initialValues={initial}
    wide
    validate={(values) => {
      const errors: Partial<Record<keyof BusinessFormValues, string>> = {};
      if (!values.name.trim()) errors.name = t("admin.businessForm.nameRequired");
      if (!values.category) errors.category = t("admin.businessForm.categoryRequired");
      if (!business && !values.ownerId) errors.ownerId = t("admin.businessForm.ownerRequired");
      if (!values.address.trim()) errors.address = t("admin.businessForm.addressRequired");
      const cityHasNeighborhoods = locations.neighborhoods.some((item) => item.cityId === values.cityId && item.active !== false);
      if (!values.provinceId || !values.cityId || (cityHasNeighborhoods && !values.neighborhoodId)) errors.neighborhoodId = t("admin.businessForm.locationIncomplete");
      if (values.lat === "" || values.lng === "" || !Number.isFinite(Number(values.lat)) || !Number.isFinite(Number(values.lng))) errors.lat = t("admin.businessForm.geoInvalid");
      if (values.status === "rejected" && !values.rejectionReason.trim()) errors.rejectionReason = t("admin.businesses.rejectionReasonRequired");
      if (values.commissionRate && (Number(values.commissionRate) < 0 || Number(values.commissionRate) > 100)) errors.commissionRate = t("admin.businessForm.commissionRange");
      return errors;
    }}
    onSubmit={async (values) => {
      const gallery = { coverUrl: values.coverUrl, images: [values.coverUrl, ...values.galleryImages].filter(Boolean) };
      if (!business) {
        await adminService.createBusiness({
          name: values.name.trim(), category: values.category, ownerId: values.ownerId,
          address: values.address.trim(), phone: values.phone.trim(), about: values.about.trim(),
          provinceId: values.provinceId, cityId: values.cityId, neighborhoodId: values.neighborhoodId,
          mapPin: values.mapPin.trim(), addressText: values.address.trim(), lat: Number(values.lat), lng: Number(values.lng),
          mode: values.mode,
          ...(values.logoUrl ? { logoUrl: values.logoUrl } : {}),
          gallery,
        });
      } else {
        await adminService.updateBusiness(business.id, {
          name: values.name.trim(), category: values.category, address: values.address.trim(), phone: values.phone.trim(), about: values.about.trim(),
          provinceId: values.provinceId, cityId: values.cityId, neighborhoodId: values.neighborhoodId,
          mapPin: values.mapPin.trim(), addressText: values.address.trim(), lat: Number(values.lat), lng: Number(values.lng),
          status: values.status, rejectionReason: values.rejectionReason.trim() || undefined,
          logoUrl: values.logoUrl || null, gallery,
          commissionRateOverride: values.commissionRate === "" ? null : Number(values.commissionRate),
          cancellationPolicy: values.inheritPolicy ? null : { freeWindowHours: values.freeWindowHours, depositRefundPercent: values.depositRefundPercent, noShowRefundPercent: values.noShowRefundPercent },
          ...(values.mode === "booking" ? { bookingHorizonDays: values.bookingHorizonDays } : {}),
        });
      }
      await onSaved();
    }}
  >{(values, patch, errors) => <div className="grid gap-4 md:grid-cols-2">
    <AdminTextInput label={t("admin.businessForm.businessNameLabel")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} required />
    <AdminSearchableSelect label={t("admin.businesses.category")} value={values.category} options={categoryOptions} onChange={(category) => patch({ category })} error={errors.category} />
    {!business ? <AdminSearchableSelect label={t("admin.businessDetail.ownerLabel")} value={values.ownerId || null} options={ownerOptions} onChange={(ownerId) => patch({ ownerId })} error={errors.ownerId} /> : null}
    {!business ? <AdminSearchableSelect label={t("admin.businessForm.displayModeLabel")} value={values.mode} options={[{ value: "booking", label: t("admin.businesses.onlineBooking") }, { value: "showcase", label: t("admin.businesses.showcase") }]} onChange={(mode) => patch({ mode: mode as BusinessMode })} /> : null}
    <div className="md:col-span-2"><AdminTextInput label={t("admin.businessForm.addressLabel")} value={values.address} onChange={(address) => patch({ address, mapPin: values.mapPin || address })} error={errors.address} required /></div>
    <AdminTextInput label={t("admin.common.phoneShort")} value={values.phone} onChange={(phone) => patch({ phone })} dir="ltr" />
    <AdminTextInput label={t("admin.businessForm.locationPinLabel")} value={values.mapPin} onChange={(mapPin) => patch({ mapPin })} />
    <div className="md:col-span-2"><AdminTextInput label={t("admin.businesses.about")} value={values.about} onChange={(about) => patch({ about })} /></div>
    <AdminSearchableSelect label={t("admin.locations.province")} value={values.provinceId} options={locations.provinces.filter((item) => item.active !== false).map((item) => ({ value: item.id, label: item.name }))} onChange={(provinceId) => { const city = locations.cities.find((item) => item.provinceId === provinceId); patch({ provinceId, cityId: city?.id ?? "", neighborhoodId: "" }); }} />
    <AdminSearchableSelect label={t("admin.locations.city")} value={values.cityId} options={locations.cities.filter((item) => item.provinceId === values.provinceId).map((item) => ({ value: item.id, label: item.name }))} onChange={(cityId) => patch({ cityId, neighborhoodId: "" })} />
    {locations.neighborhoods.some((item) => item.cityId === values.cityId && item.active !== false) ? <AdminSearchableSelect label={t("admin.locations.neighborhood")} value={values.neighborhoodId} options={locations.neighborhoods.filter((item) => item.cityId === values.cityId && item.active !== false).map((item) => ({ value: item.id, label: item.name }))} onChange={(neighborhoodId) => patch({ neighborhoodId })} error={errors.neighborhoodId} /> : null}
    <div className="grid grid-cols-2 gap-3"><AdminTextInput label={t("admin.businessForm.latitudeLabel")} value={values.lat} onChange={(lat) => patch({ lat })} dir="ltr" error={errors.lat} /><AdminTextInput label={t("admin.businessForm.longitudeLabel")} value={values.lng} onChange={(lng) => patch({ lng })} dir="ltr" /></div>
    <div className="md:col-span-2"><BusinessLogoInput value={values.logoUrl} onChange={(logoUrl) => patch({ logoUrl })} className="rounded-lg border border-border p-3" /></div>
    <div className="md:col-span-2"><AdminImageUpload label={t("admin.businessForm.coverImageLabel")} value={values.coverUrl} onChange={(coverUrl) => patch({ coverUrl })} /></div>
    <div className="md:col-span-2"><AdminGalleryUpload label={t("admin.businessForm.galleryImagesLabel")} values={values.galleryImages} onChange={(galleryImages) => patch({ galleryImages })} /></div>
    {business ? <>
      <AdminSearchableSelect label={t("admin.businessForm.businessStatusLabel")} value={values.status} options={[{ value: "pending", label: t("admin.businesses.statusPending") }, { value: "approved", label: t("admin.businesses.statusApproved") }, { value: "rejected", label: t("admin.businesses.statusRejected") }, { value: "suspended", label: t("admin.businesses.statusSuspended") }]} onChange={(status) => patch({ status: status as BusinessStatus })} />
      {values.status === "rejected" ? <div className="md:col-span-2"><AdminTextInput label={t("admin.businesses.rejectionReasonLabel")} value={values.rejectionReason} onChange={(rejectionReason) => patch({ rejectionReason })} error={errors.rejectionReason} required /></div> : null}
      <AdminPercentInput label={t("admin.businessForm.customCommissionLabel")} value={Number(values.commissionRate) || 0} onChange={(commissionRate) => patch({ commissionRate: String(commissionRate) })} error={errors.commissionRate} hint={t("admin.businessForm.commissionHint")} />
      <AdminTextInput label={t("admin.businessForm.bookingHorizonLabel")} type="number" value={values.bookingHorizonDays} onChange={(bookingHorizonDays) => patch({ bookingHorizonDays: Number(bookingHorizonDays) })} min={1} max={365} />
      <div className="md:col-span-2"><AdminSwitch label={t("admin.businessForm.inheritPolicyLabel")} checked={values.inheritPolicy} onChange={(inheritPolicy) => patch({ inheritPolicy })} description={t("admin.businessForm.inheritPolicyDescription")} /></div>
      {!values.inheritPolicy ? <><AdminTextInput label={t("admin.businessForm.freeWindowLabel")} type="number" value={values.freeWindowHours} onChange={(value) => patch({ freeWindowHours: Number(value) })} /><AdminPercentInput label={t("admin.businessForm.depositRefundLabel")} value={values.depositRefundPercent} onChange={(depositRefundPercent) => patch({ depositRefundPercent })} /><AdminPercentInput label={t("admin.businessForm.noShowRefundLabel")} value={values.noShowRefundPercent} onChange={(noShowRefundPercent) => patch({ noShowRefundPercent })} /></> : null}
    </> : <div className="md:col-span-2 rounded-lg bg-admin-soft p-3 text-xs text-admin-primary">{t("admin.businessForm.createdApprovedNote")}</div>}
  </div>}
  </AdminFormDrawer>;
}

interface ServiceFormValues { id?: string; name: string; durationMinutes: string; price: string; paymentMode: "none" | "deposit"; depositKind: "percent" | "fixed"; depositValue: string; active: boolean; imageUrl: string }

export function ServiceFormDrawer({ open, onOpenChange, business, service, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; business: BusinessDetail; service?: Service; onSaved: () => void | Promise<void> }) {
  const initial: ServiceFormValues = { id: service?.id, name: service?.name ?? "", durationMinutes: String(service?.durationMinutes ?? 60), price: String(service?.price ?? 500000), paymentMode: service?.paymentMode ?? "none", depositKind: service?.depositKind ?? "percent", depositValue: String(service?.depositValue ?? 20), active: service?.active ?? true, imageUrl: service?.imageUrl ?? "" };
  return <AdminFormDrawer<ServiceFormValues> key={`${service?.id ?? "new-service"}-${open}`} open={open} onOpenChange={onOpenChange} title={service ? t("admin.businessDetail.editService") : t("admin.businessDetail.addService")} initialValues={initial} validate={(values) => ({ ...(!values.name.trim() ? { name: t("admin.businessForm.serviceNameRequired") } : {}), ...(Number(values.durationMinutes) <= 0 ? { durationMinutes: t("admin.businessForm.durationPositive") } : {}), ...(Number(values.price) < 0 ? { price: t("admin.businessForm.priceInvalid") } : {}), ...(values.paymentMode === "deposit" && Number(values.depositValue) <= 0 ? { depositValue: t("admin.businessForm.depositPositive") } : {}) })} onSubmit={async (values) => { await businessManagementService.saveService(business.id, { id: values.id, name: values.name.trim(), durationMinutes: Number(values.durationMinutes), price: Number(values.price), imageUrl: values.imageUrl, paymentMode: values.paymentMode, depositKind: values.depositKind, depositValue: Number(values.depositValue), active: values.active }); await onSaved(); }}>{(values, patch, errors) => <div className="grid gap-4"><AdminTextInput label={t("admin.businessForm.serviceNameLabel")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} /><div className="grid grid-cols-2 gap-3"><AdminTextInput label={t("admin.businessForm.durationMinutesLabel")} type="number" value={values.durationMinutes} onChange={(durationMinutes) => patch({ durationMinutes })} error={errors.durationMinutes} /><AdminMoneyInput label={t("admin.businessDetail.priceLabel")} value={Number(values.price)} onChange={(price) => patch({ price: String(price) })} error={errors.price} /></div><AdminSearchableSelect label={t("admin.finance.onlinePayments")} value={values.paymentMode} options={[{ value: "none", label: t("admin.businessDetail.noOnlinePayment") }, { value: "deposit", label: t("admin.businessForm.onlineDepositLabel") }]} onChange={(paymentMode) => patch({ paymentMode: paymentMode as "none" | "deposit" })} />{values.paymentMode === "deposit" ? <div className="grid grid-cols-2 gap-3"><AdminSearchableSelect label={t("admin.businessForm.depositTypeLabel")} value={values.depositKind} options={[{ value: "percent", label: t("admin.businessForm.percentOption") }, { value: "fixed", label: t("admin.businessForm.fixedAmountOption") }]} onChange={(depositKind) => patch({ depositKind: depositKind as "percent" | "fixed" })} /><AdminTextInput label={t("admin.businessForm.depositValueLabel")} type="number" value={values.depositValue} onChange={(depositValue) => patch({ depositValue })} error={errors.depositValue} /></div> : null}<AdminImageUpload label={t("admin.businessForm.serviceImageLabel")} value={values.imageUrl} onChange={(imageUrl) => patch({ imageUrl })} /><AdminSwitch label={t("admin.businessForm.serviceActiveLabel")} checked={values.active} onChange={(active) => patch({ active })} /></div>}</AdminFormDrawer>;
}

interface StaffFormValues { id?: string; name: string; userId: string; active: boolean; serviceIds: string[] }

export function StaffFormDrawer({ open, onOpenChange, business, staff, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; business: BusinessDetail; staff?: Staff; onSaved: () => void | Promise<void> }) {
  const initial: StaffFormValues = { id: staff?.id, name: staff?.name ?? "", userId: staff?.userId ?? "", active: staff?.active ?? true, serviceIds: staff?.serviceIds ?? business.services.map((service) => service.id) };
  return <AdminFormDrawer<StaffFormValues> key={`${staff?.id ?? "new-staff"}-${open}`} open={open} onOpenChange={onOpenChange} title={staff ? t("admin.businessDetail.editStaff") : t("admin.businessDetail.addStaff")} initialValues={initial} validate={(values) => !values.name.trim() ? { name: t("admin.businessForm.staffNameRequired") } : {}} onSubmit={async (values) => { await businessManagementService.saveStaff(business.id, { id: values.id, name: values.name.trim(), userId: values.userId || undefined, active: values.active, serviceIds: values.serviceIds }); await onSaved(); }}>{(values, patch, errors) => <div className="grid gap-4"><AdminTextInput label={t("admin.businessForm.staffNameLabel")} value={values.name} onChange={(name) => patch({ name })} error={errors.name} /><AdminTextInput label={t("admin.businessForm.userIdOptionalLabel")} value={values.userId} onChange={(userId) => patch({ userId })} dir="ltr" /><AdminSwitch label={t("admin.businessForm.staffActiveLabel")} checked={values.active} onChange={(active) => patch({ active })} /><div><p className="mb-2 text-xs font-bold">{t("admin.businessForm.staffServicesLabel")}</p><div className="grid gap-2">{business.services.map((service) => <label key={service.id} className="flex items-center gap-2 rounded-lg border border-admin-line p-2 text-xs"><input type="checkbox" checked={values.serviceIds.includes(service.id)} onChange={() => patch({ serviceIds: values.serviceIds.includes(service.id) ? values.serviceIds.filter((id) => id !== service.id) : [...values.serviceIds, service.id] })} className="accent-admin-primary" />{service.name}</label>)}</div></div></div>}</AdminFormDrawer>;
}

interface ScheduleFormValues { id?: string; weekday: number; start: string; end: string; active: boolean; staffId: string }

export function ScheduleFormDrawer({ open, onOpenChange, business, rule, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; business: BusinessDetail; rule?: ScheduleRule; onSaved: () => void | Promise<void> }) {
  const initial: ScheduleFormValues = { id: rule?.id, weekday: rule?.weekday ?? 0, start: minuteTime(rule?.startMinute ?? 600), end: minuteTime(rule?.endMinute ?? 1200), active: rule?.active ?? true, staffId: rule?.staffId ?? "" };
  return <AdminFormDrawer<ScheduleFormValues> key={`${rule?.id ?? "new-schedule"}-${open}`} open={open} onOpenChange={onOpenChange} title={rule ? t("admin.businessForm.editScheduleTitle") : t("admin.businessForm.addScheduleTitle")} initialValues={initial} validate={(values) => timeMinute(values.start) >= timeMinute(values.end) ? { end: t("admin.businessForm.endAfterStart") } : {}} onSubmit={async (values) => { await businessManagementService.saveSchedule(business.id, { id: values.id, weekday: values.weekday, startMinute: timeMinute(values.start), endMinute: timeMinute(values.end), active: values.active, staffId: values.staffId || undefined }); await onSaved(); }}>{(values, patch, errors) => <div className="grid gap-4"><AdminSearchableSelect label={t("admin.businessForm.weekdayLabel")} value={String(values.weekday)} options={weekdayKeys.map((key, weekday) => ({ value: String(weekday), label: t(key) }))} onChange={(weekday) => patch({ weekday: Number(weekday) })} /><div className="grid grid-cols-2 gap-3"><AdminTextInput label={t("admin.businessForm.startLabel")} type="time" value={values.start} onChange={(start) => patch({ start })} /><AdminTextInput label={t("admin.businessForm.endLabel")} type="time" value={values.end} onChange={(end) => patch({ end })} error={errors.end} /></div><AdminSearchableSelect label={t("admin.businessForm.staffOptionalLabel")} value={values.staffId || null} options={business.staff?.map((staff) => ({ value: staff.id, label: staff.name })) ?? []} onChange={(staffId) => patch({ staffId })} /><AdminSwitch label={t("admin.businessForm.scheduleActiveLabel")} checked={values.active} onChange={(active) => patch({ active })} /></div>}</AdminFormDrawer>;
}
