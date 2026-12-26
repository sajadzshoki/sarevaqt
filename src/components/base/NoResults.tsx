import type { ReactNode } from "react";
import { t } from "@/i18n";
import { EmptyState } from "./EmptyState";

interface NoResultsProps {
  query: string;
  action?: ReactNode;
}

/** Empty-state variant that echoes the query without adding another visual treatment. */
export function NoResults({ query, action }: NoResultsProps) {
  return <EmptyState message={t("ui.noResults", { query })} action={action} />;
}
