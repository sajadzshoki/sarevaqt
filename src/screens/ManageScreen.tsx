import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconBell,
  IconBriefcaseFilled,
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconCheck,
  IconChevronLeft,
  IconClock,
  IconCreditCardFilled,
  IconCrown,
  IconHome,
  IconHomeFilled,
  IconSettings,
  IconSettingsFilled,
  IconTrendingUp,
  IconUsers,
  IconWallet,
  IconX,
} from "@tabler/icons-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { BrandMark } from "@/components/base/BrandMark";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { CategoryTile } from "@/components/base/CategoryTile";
import { EmptyState } from "@/components/base/EmptyState";
import { IconButton } from "@/components/base/IconButton";
import { ListRow } from "@/components/base/ListRow";
import { Photo } from "@/components/base/Photo";
import { PromoBanner } from "@/components/base/PromoBanner";
import { Rating } from "@/components/base/Rating";
import { SectionHeader } from "@/components/base/SectionHeader";
import { Sparkline } from "@/components/base/Sparkline";
import { StatTile } from "@/components/base/StatTile";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Thumb } from "@/components/base/Thumb";
import { useDashboardData } from "@/composables/useDashboardData";
import { useSession } from "@/composables/session";
import { bookingStatusLabel, bookingStatusTone } from "@/components/management/bookingPresentation";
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

const navItems: NavItem[] = [
  { id: "home", label: t("manage.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "appointments", label: t("manage.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "customers", label: t("manage.nav.customers"), icon: IconUsers },
  { id: "finance", label: t("manage.nav.finance"), icon: IconWallet },
  { id: "settings", label: t("manage.nav.settings"), icon: IconSettings, activeIcon: IconSettingsFilled },
];

interface ManageScreenProps {
  /** First visit: the income counts up and the chart line draws, once. */
  entering: boolean;
}

export function ManageScreen({ entering }: ManageScreenProps) {
  const [navId, setNavId] = useState("home");
  const navigate = useNavigate();
  const { session } = useSession();
  const { business, income, today, latestAppointments, serverTime, hasUnreadNotifications } =
    useDashboardData();
  const panelPath = (section: "settings" | "services" | "schedule" | "staff" | "appointments" | "customers" | "finance") =>
    `/business/${encodeURIComponent(business.id)}/manage/${section}`;
  const changeNav = (id: string) => {
    if (id === "home") {
      setNavId(id);
      return;
    }
    if (id === "schedule") {
      navigate(panelPath("schedule"));
      return;
    }
    if (id === "settings") {
      navigate(panelPath("settings"));
      return;
    }
    if (id === "appointments" || id === "customers" || id === "finance") {
      navigate(panelPath(id));
      return;
    }
    setNavId(id);
  };
  const growth = formatPercent(income.growthPercent);
  const incomeAmount = formatNumber(income.amount);
  const countedAmount = useCountUp(income.amount, entering);

  const dateLabel = (iso: string) => {
    const date = formatJalaliDayMonth(iso);
    return isSameDay(iso, serverTime) ? t("common.todayAt", { date }) : date;
  };

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-nav pt-safe">
        <header className="enter enter-0 flex items-center gap-1">
          <IconButton label={t("common.back")} className="-ms-2.5">
            <IconArrowRight className="icon-lg" aria-hidden="true" />
          </IconButton>
          <h1 className="flex-1 text-title text-text">{t("manage.title")}</h1>
          <IconButton label={t("common.notifications")} dot={hasUnreadNotifications} className="-me-2.5">
            <IconBell className="icon-lg" aria-hidden="true" />
          </IconButton>
        </header>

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
          <BrandMark shape="circle" className="absolute bottom-3 end-3 border-2 border-on-primary" />
        </Card>

        <Card className="enter enter-2 flex items-center gap-3 p-4">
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

        <ul aria-label={t("manage.quick.label")} className={`enter enter-3 grid gap-2 ${session.role === "staff" ? "grid-cols-1" : "grid-cols-4"}`}>
          {session.role !== "staff" ? (
            <li>
              <CategoryTile icon={IconBriefcaseFilled} label={t("manage.quick.services")} onClick={() => navigate(panelPath("services"))} />
            </li>
          ) : null}
          <li>
            <CategoryTile icon={IconCalendarEventFilled} label={t("manage.quick.schedule")} onClick={() => navigate(panelPath("schedule"))} />
          </li>
          {session.role !== "staff" ? (
            <li>
              <CategoryTile icon={IconUsers} label={t("manage.quick.staff")} onClick={() => navigate(panelPath("staff"))} />
            </li>
          ) : null}
          {session.role !== "staff" ? (
            <li>
                <CategoryTile icon={IconCreditCardFilled} label={t("manage.quick.payments")} onClick={() => navigate(panelPath("finance"))} />
            </li>
          ) : null}
        </ul>

        <section className="enter enter-4 flex flex-col gap-3">
          <SectionHeader title={t("manage.today.title")} icon={IconCalendarEvent} actionLabel={t("common.viewAll")} onAction={() => navigate(panelPath("appointments"))} />
          <div className="grid grid-cols-4 gap-2">
            <StatTile icon={IconUsers} tone="primary" value={formatNumber(today.total)} label={t("manage.today.total")} />
            <StatTile icon={IconClock} tone="info" value={formatNumber(today.pending)} label={t("manage.today.pending")} />
            <StatTile icon={IconCheck} tone="success" value={formatNumber(today.completed)} label={t("manage.today.completed")} />
            <StatTile icon={IconX} tone="danger" value={formatNumber(today.cancelled)} label={t("manage.today.cancelled")} />
          </div>
        </section>

        <div className="enter enter-5">
          <PromoBanner
            layout="inline"
            title={t("manage.upgrade.title")}
            subtitle={t("manage.upgrade.subtitle")}
            icon={<IconCrown className="icon-lg text-accent-bright" aria-hidden="true" />}
            action={
              <Button variant="promo" size="sm" iconEnd={<IconArrowLeft className="icon-sm" aria-hidden="true" />}>
                {t("manage.upgrade.action")}
              </Button>
            }
          />
        </div>

        <section className="enter enter-6 flex flex-col gap-3">
          <SectionHeader title={t("manage.latest")} icon={IconClock} actionLabel={t("common.viewAll")} onAction={() => navigate(panelPath("appointments"))} />
          {latestAppointments.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {latestAppointments.map((appointment) => (
                <li key={appointment.id}>
                  <ListRow
                    leading={appointment.customer.avatarUrl ? (
                      <Thumb src={mediaUrl(appointment.customer.avatarUrl)} size="sm" />
                    ) : (
                      <span className="grid size-12 shrink-0 place-items-center rounded-sm bg-surface-2"><IconUsers className="icon-md text-primary" aria-hidden="true" /></span>
                    )}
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
            <EmptyState message={t("manage.emptyAppointments")} />
          )}
        </section>
      </main>

      <BottomNav
        label={t("manage.nav.label")}
        items={session.role === "staff" ? [
          navItems[0]!,
          navItems[1]!,
          { id: "schedule", label: t("manage.quick.schedule"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
        ] : navItems}
        value={navId}
        onChange={changeNav}
      />
    </>
  );
}
