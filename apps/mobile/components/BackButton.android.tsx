import { style, useRouter, type Href } from "one";
import { Android } from "one/android";
import { useThemeTokens } from "../lib/appearance";
import { hapticSelect } from "../lib/haptics";
import { tokens } from "../lib/theme";

const bar = style({
  display: "flex",
  alignItems: "center",
  gap: 4,
  marginInlineStart: -12,
  marginBottom: 4,
});

const labelStyle = style({
  fontSize: 16,
  fontWeight: 500,
  lineHeight: "20px",
  color: tokens.muted,
});

export function BackButton({ label, fallback }: { label: string; fallback: Href }) {
  const router = useRouter();
  const colors = useThemeTokens();

  const goBack = () => {
    hapticSelect();
    if (router.canGoBack()) router.back();
    else void router.replace(fallback);
  };

  return (
    <div {...bar}>
      <Android.IconButton
        accessibilityLabel={`Back to ${label}`}
        onClick={goBack}
        style={{ width: 48, height: 48 }}
      >
        <Android.Icon
          name="arrow_back"
          size={24}
          composeStyle={{ foregroundColor: colors.muted }}
        />
      </Android.IconButton>
      <span {...labelStyle}>{label}</span>
    </div>
  );
}
