import {
  IconAdjustmentsHorizontal,
  IconBuildingStore,
  IconHome,
  IconLayoutDashboard,
  IconMoon,
  IconSun,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { DatePicker } from "@/components/base/DatePicker";
import { useDevPanel } from "@/composables/useDevPanel";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import { dateFromTehranDayKey, tehranDayKey } from "@/lib/booking";
import type { Theme } from "@/lib/useTheme";
import type { ScenarioName } from "@/mocks/scenario";
import type { SimulationKind } from "@/mocks/simulations";
import type { Role } from "@/types/models";
import type { Screen } from "@/screens/types";
import { cn } from "@/utils/cn";

const screens: { id: Screen; labelKey: MessageKey; icon: Icon }[] = [
  { id: "home", labelKey: "preview.home", icon: IconHome },
  { id: "business", labelKey: "preview.business", icon: IconBuildingStore },
  { id: "manage", labelKey: "preview.manage", icon: IconLayoutDashboard },
];

const roles: { id: Role; labelKey: MessageKey }[] = [
  { id: "guest", labelKey: "dev.roles.guest" },
  { id: "customer", labelKey: "dev.roles.customer" },
  { id: "business", labelKey: "dev.roles.business" },
  { id: "staff", labelKey: "dev.roles.staff" },
  { id: "admin", labelKey: "dev.roles.admin" },
];

const roleLabels: Record<Role, MessageKey> = {
  guest: "dev.roles.guest",
  customer: "dev.roles.customer",
  business: "dev.roles.business",
  staff: "dev.roles.staff",
  admin: "dev.roles.admin",
};

const scenarioLabels: Record<ScenarioName, MessageKey> = {
  normal: "dev.scenarios.normal",
  empty: "dev.scenarios.empty",
  error: "dev.scenarios.error",
  slow: "dev.scenarios.slow",
};

const simulationLabels: Record<SimulationKind, MessageKey> = {
  "booking.created": "dev.simulationBooking",
  "booking.status_changed": "dev.simulationStatus",
  "payment.succeeded": "dev.simulationPaymentSucceeded",
  "payment.failed": "dev.simulationPaymentFailed",
};

// Panel radius md with padding nests radius-sm items.
const itemClass = "flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-small text-on-tool";
const fieldClass =
  "min-h-11 w-full rounded-sm border border-border bg-tool-active px-3 text-small text-on-tool";
const labelClass = "flex flex-col gap-1 text-small text-on-tool";

interface DevPanelProps {
  screen: Screen;
  onScreenChange: (screen: Screen) => void;
  onNavigate: (path: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

/**
 * Developer-only edge drawer. It is lazy loaded by App and hidden from visual
 * baselines with `.vt-tool`; the three screen shortcuts keep their old names.
 */
export function DevPanel({
  screen,
  onScreenChange,
  onNavigate,
  theme,
  onToggleTheme,
}: DevPanelProps) {
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 40rem)").matches);
  const [route, setRoute] = useState("/");
  const { session, update, replace } = useSession();
  const {
    cities,
    testUsers,
    scenario,
    chooseScenario,
    nowValue,
    chooseNow,
    reset,
    lastSimulation,
    simulate,
  } = useDevPanel();
  const ThemeIcon = theme === "dark" ? IconSun : IconMoon;

  const chooseUser = (userId: string) => {
    const user = testUsers.find((item) => item.id === userId);
    if (user) {
      replace({
        role: user.role,
        userId: user.id,
        cityId: user.cityId,
        citySelected: true,
        phone: user.phone ?? "",
        name: user.name,
        avatarUrl: null,
        neighborhoodId: null,
        lat: null,
        lng: null,
        passwordSet: false,
        businessId: user.businessId ?? null,
        businessMode: user.businessMode ?? null,
      });
    }
  };

  return (
    <aside aria-label={t("preview.label")} className="vt-tool fixed end-0 top-1/2 z-50 -translate-y-1/2">
      {open ? (
        <div className="me-2 flex max-h-dvh w-64 flex-col gap-3 overflow-y-auto rounded-md bg-tool p-2 text-on-tool">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-body font-bold">{t("dev.label")}</h2>
            <button type="button" aria-label={t("preview.close")} onClick={() => setOpen(false)} className={itemClass}>
              <IconX className="icon-sm" aria-hidden="true" />
            </button>
          </div>

          <section className="flex flex-col gap-2" aria-label={t("dev.session")}>
            <h3 className="text-small font-bold">{t("dev.session")}</h3>
            <label className={labelClass}>
              {t("dev.testUser")}
              <select
                aria-label={t("dev.testUser")}
                value={session.userId ?? ""}
                onChange={(event) => chooseUser(event.target.value)}
                className={fieldClass}
              >
                <option value="">{t("dev.chooseUser")}</option>
                {testUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} · {t(roleLabels[user.role])}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              {t("dev.role")}
              <select
                aria-label={t("dev.role")}
                value={session.role}
                onChange={(event) => update({ role: event.target.value as Role })}
                className={fieldClass}
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {t(role.labelKey)}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              {t("dev.city")}
              <select
                aria-label={t("dev.city")}
                value={session.cityId}
                onChange={(event) => update({ cityId: event.target.value, citySelected: true })}
                className={fieldClass}
              >
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="flex flex-col gap-2" aria-label={t("dev.data")}>
            <h3 className="text-small font-bold">{t("dev.data")}</h3>
            <button type="button" onClick={onToggleTheme} className={cn(itemClass, "bg-tool-active")}>
              <ThemeIcon className="icon-sm" aria-hidden="true" />
              {t(theme === "dark" ? "preview.light" : "preview.dark")}
            </button>
            <div className="flex flex-col gap-1 px-3 text-small text-on-tool">
              <p>{t("dev.otpCode")}</p>
              <p>{t("dev.testOtp")}</p>
              <p>{t("dev.adminPhone")}</p>
              <p>{t("dev.adminPassword")}</p>
            </div>
            <label className={labelClass}>
              {t("dev.scenario")}
              <select
                aria-label={t("dev.scenario")}
                value={scenario}
                onChange={(event) => chooseScenario(event.target.value as ScenarioName)}
                className={fieldClass}
              >
                {(Object.keys(scenarioLabels) as ScenarioName[]).map((name) => (
                  <option key={name} value={name}>
                    {t(scenarioLabels[name])}
                  </option>
                ))}
              </select>
            </label>
            <DatePicker
              label={t("dev.now")}
              value={dateFromTehranDayKey(nowValue.slice(0, 10))}
              onChange={(value) => {
                if (value) chooseNow(`${tehranDayKey(value)}T${nowValue.slice(11, 16)}`);
              }}
            />
            <label className={labelClass}>
              {t("dev.nowTime")}
              <input
                type="time"
                aria-label={t("dev.nowTime")}
                defaultValue={nowValue.slice(11, 16)}
                onChange={(event) => chooseNow(`${nowValue.slice(0, 10)}T${event.target.value}`)}
                className={fieldClass}
              />
            </label>
            <button type="button" onClick={() => chooseNow("")} className={itemClass}>
              {t("dev.useRealTime")}
            </button>
            <button type="button" onClick={reset} className={itemClass}>
              {t("dev.reset")}
            </button>
          </section>

          <section className="flex flex-col gap-2" aria-label={t("dev.routes")}>
            <h3 className="text-small font-bold">{t("dev.routes")}</h3>
            {screens.map(({ id, labelKey, icon: ScreenIcon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={screen === id}
                onClick={() => onScreenChange(id)}
                className={cn(itemClass, screen === id && "bg-tool-active")}
              >
                <ScreenIcon className="icon-sm" aria-hidden="true" />
                {t(labelKey)}
              </button>
            ))}
            <label className={labelClass}>
              {t("dev.route")}
              <input
                type="text"
                aria-label={t("dev.route")}
                value={route}
                onChange={(event) => setRoute(event.target.value)}
                className={fieldClass}
              />
            </label>
            <button
              type="button"
              onClick={() => onNavigate(route.startsWith("/") ? route : `/${route}`)}
              className={cn(itemClass, "bg-tool-active")}
            >
              {t("dev.go")}
            </button>
            <button type="button" onClick={() => onNavigate("/dev/ui")} className={itemClass}>
              {t("dev.uiGallery")}
            </button>
          </section>

          <section className="flex flex-col gap-2" aria-label={t("dev.simulations")}>
            <h3 className="text-small font-bold">{t("dev.simulations")}</h3>
            <button type="button" onClick={() => simulate("booking.created")} className={itemClass}>
              {t("dev.simulateBooking")}
            </button>
            <button type="button" onClick={() => simulate("booking.status_changed")} className={itemClass}>
              {t("dev.simulateStatus")}
            </button>
            <button type="button" onClick={() => simulate("payment.succeeded")} className={itemClass}>
              {t("dev.simulatePaymentSucceeded")}
            </button>
            <button type="button" onClick={() => simulate("payment.failed")} className={itemClass}>
              {t("dev.simulatePaymentFailed")}
            </button>
            {lastSimulation && (
              <p role="status" className="px-3 text-small text-on-tool">
                {t(simulationLabels[lastSimulation.kind])}
              </p>
            )}
          </section>
        </div>
      ) : (
        <button
          type="button"
          aria-label={t("preview.open")}
          onClick={() => setOpen(true)}
          className="flex size-11 items-center justify-end text-on-tool"
        >
          {/* A slim tab on the screen edge; the button itself keeps a 44px touch target. */}
          <span className="flex h-11 w-6 items-center justify-center rounded-s-md bg-tool">
            <IconAdjustmentsHorizontal className="icon-sm" aria-hidden="true" />
          </span>
        </button>
      )}
    </aside>
  );
}
