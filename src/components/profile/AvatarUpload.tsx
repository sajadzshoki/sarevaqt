import { IconUser } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/base/Button";
import { t } from "@/i18n";
import { resizeProfileImage } from "@/lib/image";

interface AvatarUploadProps {
  value?: string | null;
  onChange: (dataUrl: string) => void;
}

/** Device image picker with local preview and canvas resize; no URL field. */
export function AvatarUpload({ value, onChange }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(value ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) setPreview(value ?? null);
    });
    return () => {
      active = false;
    };
  }, [value]);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const dataUrl = await resizeProfileImage(file);
      setPreview(dataUrl);
      onChange(dataUrl);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : "";
      setError(
        t(
          code === "image:type"
            ? "profile.avatarTypeError"
            : code === "image:size"
              ? "profile.avatarSizeError"
              : "profile.avatarError",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-2 text-primary shadow-card">
        {preview ? (
          <img src={preview} alt={t("profile.avatarPreview")} className="size-full object-cover" />
        ) : (
          <IconUser className="icon-xl" aria-hidden="true" />
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={choose} />
      <Button variant="soft" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? t("common.loading") : t("profile.avatarUpload")}
      </Button>
      <p className="text-small text-text-muted">{t("profile.avatarResizeHint")}</p>
      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
