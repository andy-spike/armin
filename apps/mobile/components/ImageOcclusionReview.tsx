import { useEffect, useState } from "react";
import { style } from "one";
import { Image } from "one/ui";
import type { ImageOcclusionContent, ImageOcclusionMask } from "@armin/core/flashcard-types";
import { fetchPrivateMediaDataUrl } from "../lib/media";
import { tokens, uiStyles } from "../lib/theme";
import { Button } from "./Button";
import { CardContent } from "./CardContent";
import { EyeIcon, EyeOffIcon } from "./Icons";

type MaskLook = "question" | "hidden" | "revealed" | "outline" | "none";

const wrap = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 14,
  width: "100%",
});

const frame = style({
  position: "relative",
  width: "100%",
  maxWidth: "100%",
  borderRadius: 10,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui2,
  backgroundColor: tokens.bg2,
  overflow: "hidden",
});

const imgStyle = style({
  position: "absolute",
  inset: 0,
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
});

const placeholder = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 180,
  padding: 20,
  color: tokens.muted,
  fontSize: 14,
  textAlign: "center",
});

const maskBase = style({
  position: "absolute",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 4,
  pointerEvents: "none",
  fontWeight: 700,
  fontSize: 14,
  lineHeight: 1,
});

const maskLooks = {
  question: style({
    backgroundColor: tokens.accent,
    borderWidth: 2,
    borderStyle: "solid",
    borderColor: tokens.accentDeep,
    color: tokens.onAccent,
  }),
  hidden: style({
    backgroundColor: tokens.ui3,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: tokens.muted,
    color: tokens.ink,
  }),
  revealed: style({
    backgroundColor: "transparent",
    borderWidth: 3,
    borderStyle: "solid",
    borderColor: tokens.accent,
  }),
  outline: style({
    backgroundColor: tokens.accentTint,
    borderWidth: 2,
    borderStyle: "solid",
    borderColor: tokens.accent,
    color: tokens.accentDeep,
  }),
};

const revealedMeta = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 10,
  width: "100%",
});

const labelText = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 600,
  lineHeight: "26px",
  color: tokens.ink,
  textAlign: "center",
});

const pct = (value: number) => `${value * 100}%`;

const boxesOf = (mask: ImageOcclusionMask) => mask.parts ?? [mask.geometry];

function OcclusionCanvas({
  baseImage,
  masks,
  lookOf,
  labelOf,
  maxHeight,
}: {
  baseImage: string;
  masks: ImageOcclusionMask[];
  lookOf: (mask: ImageOcclusionMask) => MaskLook;
  labelOf?: (mask: ImageOcclusionMask) => string | null;
  maxHeight: number;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPrivateMediaDataUrl(baseImage)
      .then((url) => {
        if (!active) return;
        if (url) setSrc(url);
        else setFailed(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [baseImage]);

  if (failed) {
    return (
      <div {...frame}>
        <p {...placeholder}>This image couldn’t be loaded.</p>
      </div>
    );
  }

  if (!src) {
    return (
      <div {...frame}>
        <p {...placeholder}>Loading image…</p>
      </div>
    );
  }

  return (
    <div
      {...frame}
      style={
        ratio
          ? { aspectRatio: ratio, width: "100%", maxWidth: Math.round(maxHeight * ratio) }
          : { height: Math.min(maxHeight, 240), width: "100%" }
      }
    >
      <Image
        source={src}
        alt="Occlusion diagram"
        resizeMode="contain"
        {...imgStyle}
        style={ratio ? undefined : { opacity: 0 }}
        onLoad={({ nativeEvent }) => {
          const { width, height } = nativeEvent.source;
          if (width > 0 && height > 0) {
            setRatio(width / height);
          } else {
            setRatio(4 / 3);
          }
        }}
        onError={() => setFailed(true)}
      />
      {ratio
        ? masks.map((mask) => {
            const look = lookOf(mask);
            if (look === "none") return null;
            const badge = labelOf?.(mask);
            return boxesOf(mask).map((box, index) => (
              <div
                key={`${mask.id}-${index}`}
                aria-hidden="true"
                {...style(maskBase, maskLooks[look])}
                style={{
                  left: pct(box.x),
                  top: pct(box.y),
                  width: pct(box.w),
                  height: pct(box.h),
                }}
              >
                {badge && index === 0 ? <span>{badge}</span> : null}
              </div>
            ));
          })
        : null}
    </div>
  );
}

export function ImageOcclusionReview({
  content,
  targetId,
  flipped,
}: {
  content: ImageOcclusionContent;
  targetId: string;
  flipped: boolean;
}) {
  const [showContext, setShowContext] = useState(true);
  const target = content.masks.find((mask) => mask.id === targetId);
  const hideAll = content.revealMode === "hide_all";

  const lookOf = (mask: ImageOcclusionMask): MaskLook => {
    if (mask.id === targetId) return flipped ? "revealed" : "question";
    return hideAll && (!flipped || showContext) ? "hidden" : "none";
  };

  return (
    <div {...wrap}>
      {content.header ? <CardContent source={content.header} size="prompt" /> : null}
      <OcclusionCanvas
        baseImage={content.baseImage}
        masks={content.masks}
        lookOf={lookOf}
        labelOf={(mask) => (mask.id === targetId && !flipped ? "?" : null)}
        maxHeight={340}
      />
      {!flipped ? (
        <p {...uiStyles.mutedText} style={{ textAlign: "center", fontSize: 14 }}>
          {target?.hint ? `What is hidden here? (${target.hint})` : "What is hidden here?"}
        </p>
      ) : (
        <div {...revealedMeta}>
          {hideAll && content.masks.length > 1 ? (
            <Button variant="ghost" onClick={() => setShowContext((show) => !show)}>
              {showContext ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
              {showContext ? "Hide other masks" : "Show other masks"}
            </Button>
          ) : null}
          {target?.label ? <p {...labelText}>{target.label}</p> : null}
          {content.extra ? <CardContent source={content.extra} /> : null}
        </div>
      )}
    </div>
  );
}

export function ImageOcclusionPreview({ content }: { content: ImageOcclusionContent }) {
  const numbers = new Map(content.masks.map((mask, index) => [mask.id, String(index + 1)]));
  return (
    <OcclusionCanvas
      baseImage={content.baseImage}
      masks={content.masks}
      lookOf={() => "outline"}
      labelOf={(mask) => numbers.get(mask.id) ?? null}
      maxHeight={240}
    />
  );
}
