import { IconInfoCircle } from "@tabler/icons-react";
import { Button } from "./Button";
import { Card } from "./Card";

interface ErrorStateProps {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

/** Recoverable data error; the dev panel remains available around it. */
export function ErrorState({ message, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <Card role="alert" className="mx-auto flex w-full flex-col items-center justify-center gap-3 self-center p-4 text-center">
      <IconInfoCircle className="icon-lg text-danger" aria-hidden="true" />
      <p className="text-body text-danger">{message}</p>
      <Button variant="soft" onClick={onRetry}>
        {retryLabel}
      </Button>
    </Card>
  );
}
