import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  text,
  label,
  idle,
  done,
  failed,
  className,
}: {
  text: string;
  label: string;
  idle: string;
  done: string;
  failed: string;
  className?: string;
}) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    let result: "yes" | "no" = "yes";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      result = "no";
    }
    setCopied(result);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
  };
  const shown = copied === "yes" ? done : copied === "no" ? failed : idle;
  return (
    <>
      <button type="button" className={className} aria-label={label} onClick={() => void copy()}>
        {copied === "yes" ? <Check aria-hidden /> : <Copy aria-hidden />}
        {shown}
      </button>
      <span role="status" className="sr-only">
        {copied ? shown : ""}
      </span>
    </>
  );
}
