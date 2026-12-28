import { IconInfoCircle } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Card } from "./Card";

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
  /**
   * Optional decorative illustration (bundled asset, transparent PNG).
   * Replaces the info icon; the message text keeps carrying the meaning,
   * so the image stays alt-empty. Fixed 720×480 source keeps the aspect
   * ratio reserved and prevents layout shift.
   */
  image?: string;
  /**
   * Render without the card surface: illustration, message and action sit
   * directly on the page background (illustration-led empty states).
   */
  bare?: boolean;
}

/** Empty/no-results block in the approved card language, with an optional illustration. */
export function EmptyState({ message, action, image, bare = false }: EmptyStateProps) {
  const content = (
    <>
      {image ? (
        <img
          src={image}
          alt=""
          width={720}
          height={480}
          loading="lazy"
          decoding="async"
          className="h-auto w-full max-w-64"
        />
      ) : (
        <IconInfoCircle className="icon-md text-text-muted" aria-hidden="true" />
      )}
      <p className="text-body text-text-muted">{message}</p>
      {action}
    </>
  );

  if (bare) {
    return <div className="flex flex-col items-center gap-2 p-4 text-center">{content}</div>;
  }
  return <Card className="flex flex-col items-center gap-2 p-4 text-center">{content}</Card>;
}
