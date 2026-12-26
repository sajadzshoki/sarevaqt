import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { AdminButton, AdminPageHeader, AdminPanel } from "@/components/admin/AdminPrimitives";
import { AdminField, AdminTextInput } from "@/components/admin/AdminFormDrawer";
import { AdminState } from "@/components/admin/AdminState";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { adminService } from "@/services";
import type { SupportContent, SupportFaqItem } from "@/types/models";

function cloneSupport(value: SupportContent): SupportContent {
  return { phone: value.phone, items: value.items.map((item) => ({ ...item })) };
}

function SupportEditor({ initial, onSaved }: { initial: SupportContent; onSaved: () => void }) {
  const [draft, setDraft] = useState<SupportContent>(() => cloneSupport(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const patchItem = (id: string, patch: Partial<SupportFaqItem>) => {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item) => item.id === id ? { ...item, ...patch } : item),
    }));
    setSaved(false);
  };
  const addItem = () => {
    setDraft((current) => ({
      ...current,
      items: [...current.items, { id: `faq-${Date.now()}-${current.items.length}`, question: "", answer: "" }],
    }));
    setSaved(false);
  };
  const removeItem = (id: string) => {
    setDraft((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }));
    setSaved(false);
  };
  const save = async () => {
    setError("");
    setSaved(false);
    if (!draft.phone.trim() || draft.items.some((item) => !item.question.trim() || !item.answer.trim())) {
      setError(t("admin.support.required"));
      return;
    }
    setBusy(true);
    try {
      await adminService.saveSupport(draft);
      setSaved(true);
      onSaved();
    } catch {
      setError(t("admin.support.saveError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        breadcrumb={[t("admin.title"), t("content.adminGroup"), t("admin.support.title")]}
        title={t("admin.support.title")}
        description={t("admin.support.description")}
        actions={<AdminButton onClick={() => void save()} disabled={busy}>{busy ? t("admin.support.saving") : t("admin.support.save")}</AdminButton>}
      />
      <AdminPanel className="flex flex-col gap-4 p-4 md:p-5">
        <AdminTextInput
          label={t("admin.support.phoneLabel")}
          value={draft.phone}
          onChange={(phone) => { setDraft((current) => ({ ...current, phone })); setSaved(false); }}
          placeholder={t("admin.support.phonePlaceholder")}
          dir="ltr"
          required
        />
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold">{t("admin.support.faqTitle")}</h2>
          <AdminButton tone="soft" size="sm" onClick={addItem}><IconPlus className="icon-sm" />{t("admin.support.add")}</AdminButton>
        </div>
        {draft.items.length ? draft.items.map((item, index) => (
          <AdminPanel key={item.id} className="flex flex-col gap-3 border-border p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-text-muted">{t("admin.support.questionNumber", { number: index + 1 })}</span>
              <AdminButton tone="ghost" size="sm" onClick={() => removeItem(item.id)} aria-label={t("admin.support.removeLabel", { number: index + 1 })}><IconTrash className="icon-sm" />{t("admin.support.remove")}</AdminButton>
            </div>
            <AdminTextInput
              label={t("admin.support.questionLabel")}
              value={item.question}
              onChange={(question) => patchItem(item.id, { question })}
              placeholder={t("admin.support.questionPlaceholder")}
              required
            />
            <AdminField label={t("admin.support.answerLabel")} container="div">
              <textarea
                aria-label={t("admin.support.answerAria", { number: index + 1 })}
                value={item.answer}
                onChange={(event) => patchItem(item.id, { answer: event.target.value })}
                placeholder={t("admin.support.answerPlaceholder")}
                rows={4}
                required
                className="admin-field min-h-24 resize-y leading-6"
              />
            </AdminField>
          </AdminPanel>
        )) : <p className="py-6 text-center text-xs text-text-muted">{t("admin.support.empty")}</p>}
        {error ? <p role="alert" className="rounded-lg bg-danger-bg p-3 text-xs text-danger">{error}</p> : null}
        {saved ? <p role="status" className="text-xs text-primary">{t("admin.support.saved")}</p> : null}
      </AdminPanel>
    </div>
  );
}

export function AdminSupport() {
  const resource = useAdminData("admin-support", () => adminService.getSupport());
  return <AdminState resource={resource}>{(support, reload) => (
    <SupportEditor initial={support} onSaved={reload} />
  )}</AdminState>;
}
