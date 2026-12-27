import { useRouter, type Href } from "one";
import { Button } from "./Button";
import { ChevronLeftIcon } from "./Icons";

export function BackButton({ label, fallback }: { label: string; fallback: Href }) {
  const router = useRouter();

  return (
    <div style={{ display: "flex" }}>
      <Button
        variant="ghost"
        onClick={() => {
          if (router.canGoBack()) router.back();
          else void router.replace(fallback);
        }}
      >
        <ChevronLeftIcon size={18} aria-hidden="true" />
        {label}
      </Button>
    </div>
  );
}
