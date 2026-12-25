import { IconArrowRight } from "@tabler/icons-react";
import { IconButton } from "@/components/base/IconButton";
import { t } from "@/i18n";

interface PageHeaderProps {
  title: string;
  description?: string;
  onBack?: () => void;
}

/** Compact mobile header shared by the new Phase 3 profile routes. */
export function PageHeader({ title, description, onBack }: PageHeaderProps) {
  return (
    <header className="flex items-start gap-2">
      {onBack ? (
        <IconButton label={t("common.back")} onClick={onBack} className="-ms-2 shrink-0">
          <IconArrowRight className="icon-lg" aria-hidden="true" />
        </IconButton>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="text-section text-text">{title}</h1>
        {description ? <p className="mt-1 text-small text-text-muted">{description}</p> : null}
      </div>
    </header>
  );
}
