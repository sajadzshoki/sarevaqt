import { useEffect, useState } from "react";
import { Button } from "./Button";
import { Card } from "./Card";
import { t } from "@/i18n";
import retryImage from "@/assets/media/empty-state/error-retry.png";
import offlineImage from "@/assets/media/empty-state/offline.png";

interface ErrorStateProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
  /**
   * Optional decorative illustration (bundled asset, transparent PNG).
   * Defaults to the retry artwork; when the browser is offline the offline
   * artwork and message take over regardless of the passed image.
   */
  image?: string;
}

/** Recoverable data error; the dev panel remains available around it. */
export function ErrorState({ message, retryLabel, onRetry, image = retryImage }: ErrorStateProps) {
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);

  useEffect(() => {
    // Preload the offline artwork while still online so the swap never shows a broken image.
    const preload = new Image();
    preload.src = offlineImage;
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  return (
    <Card role="alert" className="mx-auto flex w-full flex-col items-center justify-center gap-3 self-center p-4 text-center">
      <img
        src={offline ? offlineImage : image}
        alt=""
        width={720}
        height={480}
        loading="lazy"
        decoding="async"
        className="h-auto w-full max-w-64"
      />
      <p className="text-body text-danger">{offline ? t("common.offline") : message}</p>
      <Button variant="soft" onClick={onRetry}>
        {retryLabel}
      </Button>
    </Card>
  );
}
