import { Navigate, useParams } from "react-router";
import { AdminOverview } from "./AdminOverview";
import { AdminBusinesses } from "./AdminBusinesses";
import { AdminCategories } from "./AdminCategories";
import { AdminContent } from "./AdminContent";
import { AdminAppVersions } from "./AdminAppVersions";
import { AdminFeedback } from "./AdminFeedback";
import { AdminFeedbackCategories } from "./AdminFeedbackCategories";
import { AdminSupport } from "./AdminSupport";
import { AdminUsers } from "./AdminUsers";
import { AdminBookings } from "./AdminBookings";
import { AdminFinance } from "./AdminFinance";
import { AdminSettings } from "./AdminPolicy";
import { AdminPackages } from "./AdminPackages";
import { AdminCampaigns } from "./AdminCampaigns";
import { AdminLocations } from "./AdminLocations";
import { AdminReviews } from "./AdminReviews";
import { AdminNotifications } from "./AdminNotifications";
import { AdminHomeBanner } from "./AdminHomeBanner";
import { AdminAdmins } from "./AdminAdmins";
import { AdminActivity } from "./AdminActivity";

/** Every admin section has a real page; unknown sections return to the dashboard. */
export function AdminScreen({ section: fixedSection }: { section?: string } = {}) {
  const params = useParams();
  const section = fixedSection ?? params.section ?? "overview";
  if (section === "overview") return <AdminOverview />;
  if (section === "businesses") return <AdminBusinesses />;
  if (section === "categories") return <AdminCategories />;
  if (section === "content") return <AdminContent />;
  if (section === "app-versions") return <AdminAppVersions />;
  if (section === "feedback") return <AdminFeedback />;
  if (section === "feedback-categories") return <AdminFeedbackCategories />;
  if (section === "support") return <AdminSupport />;
  if (section === "users") return <AdminUsers />;
  if (section === "bookings") return <AdminBookings />;
  if (section === "finance") return <AdminFinance />;
  if (section === "settings" || section === "policy") return <AdminSettings />;
  if (section === "packages") return <AdminPackages />;
  if (section === "campaigns") return <AdminCampaigns />;
  if (section === "locations") return <AdminLocations />;
  if (section === "reviews") return <AdminReviews />;
  if (section === "notifications") return <AdminNotifications />;
  if (section === "home-banner") return <AdminHomeBanner />;
  if (section === "admins") return <AdminAdmins />;
  if (section === "activity" || section === "audit") return <AdminActivity />;
  return <Navigate to="/admin" replace />;
}
