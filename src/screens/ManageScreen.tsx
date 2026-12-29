import {
  IconArrowLeft,
  IconArrowUp,
  IconBriefcase,
  IconCalendarEvent,
  IconCheck,
  IconChevronLeft,
  IconClock,
  IconCreditCard,
  IconCrown,
  IconTrendingUp,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { Avatar } from "@/components/base/Avatar";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import manageAppointmentsEmptyImage from "@/assets/media/empty-state/manage-appointments.png";
import { QuickAccessCard } from "@/components/management/QuickAccessCard";
import { ListRow } from "@/components/base/ListRow";
import { Photo } from "@/components/base/Photo";
import { PageHeader } from "@/components/base/PageHeader";
import { PromoBanner } from "@/components/base/PromoBanner";
import { Rating } from "@/components/base/Rating";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Sparkline } from "@/components/base/Sparkline";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge } from "@/components/base/StatusBadge";
import { useDashboardData } from "@/composables/useDashboardData";
import { useSession } from "@/composables/session";
import { bookingStatusLabel, bookingStatusTone } from "@/components/management/bookingPresentation";
import { BusinessApprovalStatus } from "@/components/management/BusinessApprovalStatus";
import { BusinessReferralCard } from "@/components/management/BusinessReferralCard";
import { FoundingCard } from "@/components/management/FoundingCard";
import { t } from "@/i18n";
import {
  formatDecimal,
  formatJalaliDayMonth,
  formatNumber,
  formatPercent,
  formatTime,
  isSameDay,
} from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useCountUp } from "@/lib/useCountUp";

interface ManageScreenProps {
  /** First visit: the income counts up and the chart line draws, once. */
  entering: boolean;
}

function ManageDashboard({ entering }: ManageScreenProps) {
  const navigate = useNavigate();
  const { session } = useSession();
  const { business, income, today, latestAppointments, serverTime } = useDashboardData();
  const panelPath = (section: "settings" | "services" | "schedule" | "staff" | "appointments" | "customers" | "finance" | "packages") =>
    `/business/${encodeURIComponent(business.id)}/manage/${section}`;
  const growth = formatPercent(income.growthPercent);
  const incomeAmount = formatNumber(income.amount);
  const countedAmount = useCountUp(income.amount, entering);
  const location = useLocation();
  // Arriving from «کد دعوت» in بیشتر: bring the referral card into view
  // once it has loaded (it renders after its own fetch).
  useEffect(() => {
    if (location.hash !== "#business-referral-card") return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const node = document.getElementById("business-referral-card");
      if (node) {
        node.scrollIntoView({ behavior: "smooth", block: "center" });
        window.clearInterval(timer);
      } else if (tries > 20) {
        window.clearInterval(timer);
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, [location.hash]);

  if (business.status === "pending" || business.status === "rejected" || business.status === "suspended") {
    return <main className="flex flex-col gap-5"><PageHeader title={t("manage.title")} /><BusinessApprovalStatus business={business} /></main>;
  }

  const dateLabel = (iso: string) => {
    const date = formatJalaliDayMonth(iso);
    return isSameDay(iso, serverTime) ? t("common.todayAt", { date }) : date;
  };

  return (
    <>
      <main className="flex flex-col gap-5">
        <PageHeader title={t("manage.title")} />

        <Card className="enter enter-1 relative flex min-h-40 overflow-hidden">
          <div className="relative z-10 flex w-3/5 flex-col items-start p-4">
            <StatusBadge tone="success" dot>
              {t(`manage.status.${business.status}`)}
            </StatusBadge>
            <h2 className="mt-2 text-title text-text">{business.name}</h2>
            <p className="text-small text-text-muted">{business.category}</p>
            <Rating className="mt-auto pt-2">
              {t("common.ratingWithReviews", {
                rating: formatDecimal(business.rating),
                count: formatNumber(business.reviewCount),
              })}
            </Rating>
          </div>
          <Photo src={mediaUrl(business.coverUrl)} className="clip-curve absolute inset-y-0 end-0 h-full w-1/2" />
          <BrandMark shape="circle" src={business.logoUrl} className="absolute bottom-3 end-3 border-2 border-on-primary" />
        </Card>

        <ul aria-label={t("manage.quick.label")} className="enter enter-2 grid grid-cols-2 gap-2">
          {session.role !== "staff" ? (
            <li>
              <QuickAccessCard tone="violet" icon={IconBriefcase} label={t("manage.quick.services")} hint={t("manage.quick.servicesHint")} onClick={() => navigate(panelPath("services"))} />
            </li>
          ) : null}
          <li>
            <QuickAccessCard tone="blue" icon={IconCalendarEvent} label={t("manage.quick.schedule")} hint={t("manage.quick.scheduleHint")} onClick={() => navigate(panelPath("schedule"))} />
          </li>
          {session.role !== "staff" ? (
            <li>
              <QuickAccessCard tone="pink" icon={IconUsers} label={t("manage.quick.staff")} hint={t("manage.quick.staffHint")} onClick={() => navigate(panelPath("staff"))} />
            </li>
          ) : null}
          {session.role !== "staff" ? (
            <li>
              <QuickAccessCard tone="orange" icon={IconCreditCard} label={t("manage.quick.payments")} hint={t("manage.quick.paymentsHint")} onClick={() => navigate(panelPath("finance"))} />
            </li>
          ) : null}
        </ul>

        <Card className="enter enter-3 flex items-center gap-3 p-4">
          <div className="shrink-0">
            <div className="flex items-center gap-2">
              <IconTrendingUp className="icon-md text-text" aria-hidden="true" />
              <h2 className="text-body text-text-muted">{t("manage.income.title")}</h2>
              <span role="img" aria-label={t("manage.income.growth", { percent: growth })}>
                <StatusBadge tone="success">
                  <IconArrowUp className="icon-sm" aria-hidden="true" />
                  {growth}
                </StatusBadge>
              </span>
            </div>
            <p className="mt-1 flex items-baseline gap-1.5 text-text">
              {/* The final figure reserves the width, so counting up never moves the layout. */}
              <span className="relative whitespace-nowrap text-figure">
                <span className="sr-only">{incomeAmount}</span>
                <span aria-hidden="true" className="invisible">
                  {incomeAmount}
                </span>
                <span aria-hidden="true" className="absolute inset-0">
                  {formatNumber(countedAmount)}
                </span>
              </span>
              <span className="text-body font-bold">{t("common.currency")}</span>
            </p>
          </div>
          {income.monthlySeries.length > 0 ? (
            <Sparkline
              series={income.monthlySeries}
              label={t("manage.income.chart")}
              className="h-auto min-w-0 flex-1"
            />
          ) : (
            <EmptyState message={t("manage.emptyChart")} />
          )}
        </Card>

        <section className="enter enter-4 flex flex-col gap-3">
          <SectionHeader title={t("manage.today.title")} icon={IconCalendarEvent} actionLabel={t("common.viewAll")} onAction={() => navigate(panelPath("appointments"))} />
          <div className="grid grid-cols-4 gap-2">
            <StatTile icon={IconUsers} tone="primary" value={formatNumber(today.total)} label={t("manage.today.total")} />
            <StatTile icon={IconClock} tone="info" value={formatNumber(today.pending)} label={t("manage.today.pending")} />
            <StatTile icon={IconCheck} tone="success" value={formatNumber(today.completed)} label={t("manage.today.completed")} />
            <StatTile icon={IconX} tone="danger" value={formatNumber(today.cancelled)} label={t("manage.today.cancelled")} />
          </div>
        </section>

        {session.role !== "staff" ? <FoundingCard businessId={business.id} /> : null}
        {session.role !== "staff" ? <BusinessReferralCard businessId={business.id} /> : null}

        {session.role !== "staff" ? (
          <div className="enter enter-5">
            <PromoBanner
              layout="inline"
              title={t("manage.upgrade.title")}
              subtitle={t("manage.upgrade.subtitle")}
              icon={<IconCrown className="icon-lg text-accent-bright" aria-hidden="true" />}
              action={
                <Button variant="promo" size="sm" onClick={() => navigate(panelPath("packages"))} iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}>
                  {t("manage.upgrade.action")}
                </Button>
              }
            />
          </div>
        ) : null}

        <section className="enter enter-6 flex flex-col gap-3">
          <SectionHeader title={t("manage.latest")} icon={IconClock} actionLabel={t("common.viewAll")} onAction={() => navigate(panelPath("appointments"))} />
          {latestAppointments.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {latestAppointments.map((appointment) => (
                <li key={appointment.id}>
                  <ListRow
                    leading={<Avatar
                      src={appointment.customer.avatarUrl}
                      userId={appointment.customer.id}
                      name={appointment.customer.name}
                      size="sm"
                    />}
                    title={appointment.customer.name}
                    subtitle={appointment.serviceName}
                    trailing={
                      <>
                        <div className="shrink-0">
                          <p className="text-body font-bold text-text">{formatTime(appointment.startsAt)}</p>
                          <p className="whitespace-nowrap text-small text-text-muted">
                            {dateLabel(appointment.startsAt)}
                          </p>
                        </div>
                        <StatusBadge tone={bookingStatusTone(appointment.status)}>
                          {bookingStatusLabel(appointment.status)}
                        </StatusBadge>
                        <IconChevronLeft className="icon-sm hidden text-text-muted xs:block" aria-hidden="true" />
                      </>
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState image={manageAppointmentsEmptyImage} message={t("manage.emptyAppointments")} />
          )}
        </section>
      </main>

    </>
  );
}

export function ManageScreen(props: ManageScreenProps) {
  const { session } = useSession();
  if (session.role === "business" && !session.businessId) {
    return <Navigate to="/business/new" replace />;
  }
  return <ManageDashboard {...props} />;
}
