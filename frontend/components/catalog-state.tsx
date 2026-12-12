import { CircleAlert, LoaderCircle } from "lucide-react";

export function LoadingState({ label = "Loading the collection" }: { label?: string }) {
  return (
    <div className="catalog-state" role="status">
      <LoaderCircle className="spin-icon" size={21} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <CircleAlert size={22} />
      <div><strong>We couldn&apos;t load the shop.</strong><p>{message}</p></div>
      {onRetry && <button className="text-action" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
