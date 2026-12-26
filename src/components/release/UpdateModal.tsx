import { useState } from "react";
import { Button } from "@/components/base/Button";
import { Dialog } from "@/components/base/Dialog";
import { Markdown } from "@/components/base/Markdown";
import { t } from "@/i18n";
import { releaseService } from "@/services";
import type { AppVersion } from "@/types/models";

export function UpdateModal({ version, onClose }: { version: AppVersion | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const dismiss = async () => {
    if (!version || version.mandatory || busy) return;
    setBusy(true);
    try {
      await releaseService.dismissOptional(version.id);
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return <Dialog
    open={Boolean(version)}
    onOpenChange={(open) => { if (!open) void dismiss(); }}
    dismissible={!version?.mandatory}
    title={version ? t("versions.updateTitle") : t("versions.updateTitle")}
    description={version ? t("versions.updateDescription", {
      version: version.versionName,
      store: version.platform === "myket" ? t("versions.storeMyket") : t("versions.storeBazaar"),
    }) : undefined}
  >
    {version ? <div className="flex flex-col gap-4">
      <Markdown source={version.releaseNotesMarkdown} />
      <p className="text-small text-text-muted">{version.mandatory ? t("versions.mandatoryNote") : t("versions.optionalNote")}</p>
      <Button block onClick={() => window.open(version.storeUrl, "_blank", "noopener,noreferrer")}>{t("versions.updateNow")}</Button>
      {!version.mandatory ? <Button variant="soft" block disabled={busy} onClick={() => void dismiss()}>{t("versions.later")}</Button> : null}
    </div> : null}
  </Dialog>;
}
