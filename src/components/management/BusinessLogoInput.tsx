import { IconUpload, IconX } from "@tabler/icons-react";
import { useState, type ChangeEvent } from "react";
import { BrandMark } from "@/components/base/BrandMark";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";

interface BusinessLogoInputProps {
  value?: string | null;
  onChange: (value: string) => void;
  className?: string;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("file:read"));
    reader.readAsDataURL(file);
  });
}

/** Decode before storing and bound the data URL so mock/API uploads stay portable. */
async function readLogo(file: File): Promise<string> {
  const image = new Image();
  image.src = await readFile(file);
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("file:invalid_image");
  const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("file:read");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9);
}

/** Optional JPG/PNG business identity shared by owner and admin forms. */
export function BusinessLogoInput({ value, onChange, className }: BusinessLogoInputProps) {
  const [error, setError] = useState("");

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.type !== "image/jpeg" && file.type !== "image/png") {
      setError(t("businessLogo.invalid"));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError(t("businessLogo.error"));
      return;
    }
    try {
      onChange(await readLogo(file));
      setError("");
    } catch {
      setError(t("businessLogo.error"));
    }
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-3">
        <BrandMark shape="circle" size="md" src={value || null} />
        <div className="min-w-0 flex-1">
          <p className="text-body font-bold text-text">{t("businessLogo.label")}</p>
          <p className="mt-1 text-small text-text-muted">{t("businessLogo.hint")}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="pressable inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-gradient-button-soft px-4 text-small font-bold text-on-soft">
          <IconUpload className="icon-md" aria-hidden="true" />
          {value ? t("businessLogo.change") : t("businessLogo.upload")}
          <input
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="sr-only"
            aria-label={t("businessLogo.label")}
            onChange={(event) => void choose(event)}
          />
        </label>
        {value ? (
          <button
            type="button"
            className="pressable inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-small font-bold text-danger"
            onClick={() => { onChange(""); setError(""); }}
          >
            <IconX className="icon-md" aria-hidden="true" />
            {t("businessLogo.remove")}
          </button>
        ) : null}
      </div>
      {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
    </div>
  );
}
