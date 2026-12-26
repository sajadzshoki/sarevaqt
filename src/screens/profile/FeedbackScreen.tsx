import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ErrorState } from "@/components/base/ErrorState";
import { PageHeader } from "@/components/base/PageHeader";
import { Select } from "@/components/base/Select";
import { Skeleton } from "@/components/base/Skeleton";
import { useBackOrHome } from "@/lib/useBackOrHome";
import { t } from "@/i18n";
import { feedbackService } from "@/services";
import type { FeedbackCategory } from "@/types/models";

export function FeedbackScreen() {
  const [categories, setCategories] = useState<FeedbackCategory[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const goBack = useBackOrHome();

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) { setLoading(true); setError(""); }
      return feedbackService.listCategories();
    }).then((items) => {
      if (!active) return;
      setCategories(items);
      setCategoryId((current) => current || items[0]?.id || "");
    }).catch(() => { if (active) setError(t("common.error")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setSuccess(false);
    if (!categoryId || !description.trim()) { setError(t("feedback.required")); return; }
    setBusy(true);
    try {
      await feedbackService.create({ categoryId, description });
      setDescription(""); setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error && reason.message === "feedback:login_required" ? t("feedback.loginRequired") : t("common.error"));
    } finally { setBusy(false); }
  };

  return <main className="flex min-h-dvh flex-col gap-5 px-4 pb-nav pt-safe">
    <PageHeader title={t("feedback.title")} onBack={goBack} />
    <p className="text-body text-text-muted">{t("feedback.description")}</p>
    {loading ? <Skeleton className="h-64 w-full rounded-xl" /> : error && categories.length === 0 ? <ErrorState message={error} retryLabel={t("common.retry")} onRetry={() => setRevision((value) => value + 1)} /> : categories.length === 0 ? <EmptyState message={t("feedback.noItems")} /> : <Card className="p-4">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Select label={t("feedback.category")} value={categoryId || null} options={categories.map((category) => ({ value: category.id, label: category.name }))} onChange={setCategoryId} />
        <label className="flex flex-col gap-2 text-small font-bold text-text"><span>{t("feedback.descriptionLabel")}</span><textarea aria-label={t("feedback.descriptionLabel")} placeholder={`${t("feedback.descriptionLabel")}…`} value={description} onChange={(event) => setDescription(event.target.value)} rows={7} maxLength={2000} required className="ui-field min-h-32 resize-y leading-6" /></label>
        {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        {success ? <p role="status" className="text-small text-success">{t("feedback.success")}</p> : null}
        <Button type="submit" block disabled={busy || !description.trim()}>{busy ? t("common.loading") : t("feedback.submit")}</Button>
      </form>
    </Card>}
  </main>;
}
