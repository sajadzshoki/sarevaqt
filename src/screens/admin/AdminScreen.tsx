import { Navigate, useParams } from "react-router";
import { AdminOverview } from "./AdminOverview";
import { AdminBusinesses } from "./AdminBusinesses";
import { AdminUsers } from "./AdminUsers";
import { AdminLocations } from "./AdminLocations";
import { AdminCategories } from "./AdminCategories";
import { AdminBookings } from "./AdminBookings";
import { AdminFinance } from "./AdminFinance";
import { AdminPolicy } from "./AdminPolicy";
import { AdminCampaigns } from "./AdminCampaigns";
import { AdminPackages } from "./AdminPackages";

const sections = ["businesses", "users", "locations", "categories", "bookings", "finance", "policy", "campaigns", "packages"] as const;

export function AdminScreen({ section: fixedSection }: { section?: string } = {}) {
  const params = useParams();
  const section = fixedSection ?? params.section ?? "overview";
  if (section === "overview") return <AdminOverview />;
  if (section === "businesses") return <AdminBusinesses />;
  if (section === "users") return <AdminUsers />;
  if (section === "locations") return <AdminLocations />;
  if (section === "categories") return <AdminCategories />;
  if (section === "bookings") return <AdminBookings />;
  if (section === "finance") return <AdminFinance />;
  if (section === "policy") return <AdminPolicy />;
  if (section === "campaigns") return <AdminCampaigns />;
  if (section === "packages") return <AdminPackages />;
  if (!sections.includes(section as (typeof sections)[number])) return <Navigate to="/admin" replace />;
  return <Navigate to="/admin" replace />;
}
