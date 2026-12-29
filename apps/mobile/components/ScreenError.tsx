import type { ErrorBoundaryProps } from "one";
import { uiStyles } from "../lib/theme";
import { Button } from "./Button";
import { EmptyState } from "./States";

export function ScreenError(props: ErrorBoundaryProps) {
  return (
    <main {...uiStyles.screen}>
      <div {...uiStyles.content}>
        <EmptyState
          title="This screen couldn’t load"
          action={
            <Button variant="outline" onClick={() => void props.retry()}>
              Try again
            </Button>
          }
        >
          Your cards and reviews are safe. Check your connection, then try again.
        </EmptyState>
      </div>
    </main>
  );
}
