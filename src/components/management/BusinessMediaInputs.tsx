import { IconCheck, IconFile, IconPhoto, IconUpload } from "@tabler/icons-react";
import type { ChangeEvent } from "react";
import { Card } from "@/components/base/Card";
import { BusinessLogoInput } from "@/components/management/BusinessLogoInput";
import { t } from "@/i18n";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

export interface BusinessDocumentDraft {
  id?: string;
  kind: "license" | "other";
  name: string;
  dataUrl: string;
}

interface BusinessMediaInputsProps {
  logoUrl?: string | null;
  onLogoUrlChange: (value: string) => void;
  images: string[];
  onImagesChange: (images: string[]) => void;
  /** Chosen main display (cover) photo; falls back to the first image. */
  coverUrl?: string;
  onCoverUrlChange?: (value: string) => void;
  documents: BusinessDocumentDraft[];
  onDocumentsChange: (documents: BusinessDocumentDraft[]) => void;
  onError: (message: string) => void;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("file:read"));
    reader.readAsDataURL(file);
  });
}

/** Local photo/document pickers shared by registration and rejected-business editing. */
export function BusinessMediaInputs({ logoUrl, onLogoUrlChange, images, onImagesChange, coverUrl, onCoverUrlChange, documents, onDocumentsChange, onError }: BusinessMediaInputsProps) {
  const effectiveCover = coverUrl && images.includes(coverUrl) ? coverUrl : images[0] ?? "";
  const chooseImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    try {
      const values = await Promise.all(files.map(readFile));
      onImagesChange([...images, ...values]);
      onError("");
    } catch {
      onError(t("frontend.business.uploadError"));
    }
  };

  const chooseDocuments = async (event: ChangeEvent<HTMLInputElement>, kind: "license" | "other") => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    try {
      const values = await Promise.all(files.map(async (file) => ({ kind, name: file.name, dataUrl: await readFile(file) })));
      onDocumentsChange([...documents, ...values]);
      onError("");
    } catch {
      onError(t("frontend.business.uploadError"));
    }
  };

  return (
    <>
      <Card className="flex flex-col gap-3 p-4">
        <BusinessLogoInput value={logoUrl} onChange={onLogoUrlChange} />
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2"><IconPhoto className="icon-md text-primary" aria-hidden="true" /><h2 className="text-section text-text">{t("frontend.business.photos")}</h2></div>
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-gradient-button-soft px-5 text-body font-bold text-on-soft">
          <IconUpload className="icon-md" aria-hidden="true" />{t("frontend.business.uploadPhotos")}
          <input type="file" accept="image/*" multiple className="sr-only" aria-label={t("frontend.business.uploadPhotos")} onChange={(event) => void chooseImages(event)} />
        </label>
        {images.length ? (
          <>
            <p className="text-small text-text-muted">{t("frontend.business.coverPhoto")}</p>
            <ul className="grid grid-cols-3 gap-2">
              {images.map((src, index) => {
                const isCover = src === effectiveCover;
                return (
                  <li key={`${src.slice(0, 40)}-${index}`}>
                    <button
                      type="button"
                      aria-pressed={isCover}
                      aria-label={isCover ? t("frontend.business.mainPhoto") : t("frontend.business.setAsCover")}
                      onClick={() => onCoverUrlChange?.(src)}
                      className={cn(
                        "pressable relative block w-full overflow-hidden rounded-md ring-offset-2 ring-offset-surface focus-visible:outline-none",
                        isCover ? "ring-2 ring-primary" : "ring-1 ring-border",
                        onCoverUrlChange ? "cursor-pointer" : "cursor-default",
                      )}
                    >
                      <img src={mediaUrl(src)} alt="" className="aspect-square w-full object-cover" />
                      {isCover ? (
                        <span className="absolute bottom-1 inset-x-1 inline-flex items-center justify-center gap-1 rounded-full bg-primary px-2 py-0.5 text-small font-bold text-on-primary">
                          <IconCheck className="icon-sm" aria-hidden="true" />
                          {t("frontend.business.mainPhoto")}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2"><IconFile className="icon-md text-primary" aria-hidden="true" /><h2 className="text-section text-text">{t("frontend.business.documents")}</h2></div>
        <p className="text-small text-text-muted">{t("frontend.business.documentsHint")}</p>
        {(["license", "other"] as const).map((kind) => (
          <label key={kind} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-gradient-button-soft px-5 text-body font-bold text-on-soft">
            <IconUpload className="icon-md" aria-hidden="true" />{t(kind === "license" ? "frontend.business.uploadLicense" : "frontend.business.uploadOther")}
            <input type="file" accept=".pdf,image/*" className="sr-only" aria-label={t(kind === "license" ? "frontend.business.uploadLicense" : "frontend.business.uploadOther")} onChange={(event) => void chooseDocuments(event, kind)} />
          </label>
        ))}
        {documents.length ? <ul className="flex flex-col gap-1 text-small text-text-muted">{documents.map((document, index) => <li key={`${document.id ?? document.name}-${index}`}>{document.name} · {t(document.kind === "license" ? "frontend.business.license" : "frontend.business.otherDocument")}</li>)}</ul> : null}
      </Card>
    </>
  );
}
