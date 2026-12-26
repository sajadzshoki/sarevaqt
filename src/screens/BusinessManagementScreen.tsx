import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useSession } from "@/composables/session";
import { BusinessAppointmentsPanel } from "@/components/management/BusinessAppointmentsPanel";
import { BusinessCustomersPanel } from "@/components/management/BusinessCustomersPanel";
import { BusinessFinancePanel } from "@/components/management/BusinessFinancePanel";
import { BusinessPackagesPanel } from "@/components/management/BusinessPackagesPanel";
import { BusinessSchedulePanel } from "@/components/management/BusinessSchedulePanel";
import { BusinessServicesPanel } from "@/components/management/BusinessServicesPanel";
import { BusinessSettingsPanel } from "@/components/management/BusinessSettingsPanel";
import { BusinessStaffPanel } from "@/components/management/BusinessStaffPanel";
import { BusinessMorePanel } from "@/components/management/BusinessMorePanel";
import { BusinessApprovalStatus } from "@/components/management/BusinessApprovalStatus";
import { businessManagementService } from "@/services";
import { t } from "@/i18n";
import type { BusinessDetail } from "@/types/models";

const sections = ["settings", "services", "schedule", "staff", "appointments", "customers", "finance", "packages", "more"] as const;
type ManagementSection = (typeof sections)[number];

function isSection(value: string): value is ManagementSection {
  return sections.includes(value as ManagementSection);
}

/** Deep-linkable business, staff, appointment, customer and finance panel sections. */
export function BusinessManagementScreen() {
  const { id = "", section = "" } = useParams();
  const navigate = useNavigate();
  const { session } = useSession();
  const [approval, setApproval] = useState<BusinessDetail | null>(null);
  const [approvalError, setApprovalError] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return null;
        setApproval(null);
        setApprovalError(false);
        if (!id) return null;
        return businessManagementService.getBusiness(id);
      })
      .then((business) => { if (active && business) setApproval(business); })
      .catch(() => { if (active) setApprovalError(true); });
    return () => { active = false; };
  }, [id]);
  if (!id) return <Navigate to="/business" replace />;
  const businessId = encodeURIComponent(id);
  const onBack = () => navigate("/business");
  if (!isSection(section)) {
    const fallback = session.role === "staff" ? "schedule" : "settings";
    return <Navigate to={`/business/${businessId}/manage/${fallback}`} replace />;
  }
  if (approvalError) return <p role="alert" className="text-small text-danger">{t("manage.panel.error")}</p>;
  if (!approval || approval.id !== id) {
    return <p role="status" className="text-small text-text-muted">{t("common.loading")}</p>;
  }
  if (approval && (approval.status === "pending" || approval.status === "suspended"
    || (approval.status === "rejected" && section !== "settings"))) {
    return <BusinessApprovalStatus business={approval} />;
  }
  if (section === "settings") return <BusinessSettingsPanel businessId={id} onBack={onBack} />;
  if (section === "services") return <BusinessServicesPanel businessId={id} onBack={onBack} />;
  if (section === "schedule") return <BusinessSchedulePanel businessId={id} onBack={onBack} />;
  if (section === "appointments") return <BusinessAppointmentsPanel businessId={id} onBack={onBack} />;
  if (section === "customers") return <BusinessCustomersPanel businessId={id} onBack={onBack} />;
  if (section === "finance") return <BusinessFinancePanel businessId={id} onBack={onBack} />;
  if (section === "packages") return <BusinessPackagesPanel businessId={id} onBack={onBack} />;
  if (section === "more") return <BusinessMorePanel businessId={id} onBack={onBack} />;
  return <BusinessStaffPanel businessId={id} onBack={onBack} />;
}
