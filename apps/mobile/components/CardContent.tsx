import { useEffect, useMemo, useState, type ReactNode } from "react";
import { One, style } from "one";
import { Image } from "one/ui";
import {
  parseCard,
  parseInline,
  parsePreview,
  type CardBlock,
  type MathToken,
} from "../lib/markdown";
import { fetchPrivateAudioUri, fetchPrivateMediaDataUrl } from "../lib/media";
import { tokens } from "../lib/theme";
import { VolumeIcon } from "./Icons";
import { MathText } from "./MathText";

const sizes = {
  prompt: style({ fontSize: 24, fontWeight: 600, lineHeight: "33px" }),
  answer: style({ fontSize: 20, fontWeight: 400, lineHeight: "32px" }),
};

const container = style({
  display: "flex",
  flexDirection: "column",
  gap: 14,
  minWidth: 0,
  color: tokens.ink,
  overflowWrap: "break-word",
});

const paragraph = style({ margin: 0, whiteSpace: "pre-wrap" });

const heading = style({ margin: 0, fontWeight: 700, whiteSpace: "pre-wrap" });

const quote = style({
  margin: 0,
  paddingInlineStart: 20,
  fontStyle: "italic",
  color: tokens.muted,
  whiteSpace: "pre-wrap",
});

const list = style({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  margin: 0,
  padding: 0,
  listStyleType: "none",
});

const listItem = style({ display: "flex", alignItems: "baseline", gap: 10 });

const listMarker = style({
  flexShrink: 0,
  minWidth: 16,
  color: tokens.muted,
  fontVariantNumeric: "tabular-nums",
});

const codeBlock = style({
  margin: 0,
  padding: 14,
  borderRadius: 0,
  backgroundColor: tokens.surfaceSunken,
  overflowX: "auto",
  fontFamily: tokens.fontMono,
  fontSize: 13,
  fontWeight: 400,
  lineHeight: "20px",
  whiteSpace: "pre",
});

const inlineCode = style({
  paddingInline: 5,
  paddingBlock: 2,
  borderRadius: 0,
  backgroundColor: tokens.surfaceSunken,
  fontFamily: tokens.fontMono,
  fontSize: "0.86em",
  fontWeight: 400,
});

const clozeBlank = style({
  paddingInline: 8,
  borderRadius: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui3,
  backgroundColor: tokens.surfaceSunken,
  color: tokens.ink,
});

const imageFrame = style({
  alignSelf: "flex-start",
  width: "100%",
  maxWidth: "100%",
  borderRadius: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.borderStrong,
  backgroundColor: tokens.surfaceSunken,
  overflow: "hidden",
});

const imageNote = style({
  margin: 0,
  paddingBlock: 24,
  paddingInline: 16,
  borderRadius: 0,
  backgroundColor: tokens.surfaceSunken,
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 400,
  lineHeight: "20px",
  textAlign: "center",
});

const preview = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  minWidth: 0,
  overflow: "hidden",
  overflowWrap: "anywhere",
  textAlign: "left",
});

function renderInline(
  text: string,
  math: MathToken[],
  linear = false,
  keyPrefix = "i",
): ReactNode[] {
  return parseInline(text).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (part.kind) {
      case "math":
        return <MathText key={key} tex={math[part.index]?.tex ?? ""} linear={linear} />;
      case "blank":
        return (
          <span key={key} aria-label="blank" {...clozeBlank}>
            …
          </span>
        );
      case "code":
        return (
          <code key={key} {...inlineCode}>
            {part.text}
          </code>
        );
      case "strong":
        return (
          <strong key={key} style={{ fontWeight: 700 }}>
            {renderInline(part.text, math, linear, key)}
          </strong>
        );
      case "em":
        return <em key={key}>{renderInline(part.text, math, linear, key)}</em>;
      case "strike":
        return (
          <span key={key} style={{ textDecorationLine: "line-through" }}>
            {renderInline(part.text, math, linear, key)}
          </span>
        );
      default:
        return <span key={key}>{part.text}</span>;
    }
  });
}

function PrivateImage({ fileName, alt }: { fileName: string; alt: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPrivateMediaDataUrl(fileName)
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
  }, [fileName]);

  if (failed) return <p {...imageNote}>Image unavailable: {alt}</p>;
  if (!src) return <p {...imageNote}>Loading image…</p>;

  return (
    <div
      {...imageFrame}
      style={ratio ? { aspectRatio: ratio, maxWidth: Math.round(340 * ratio) } : { height: 200 }}
    >
      <Image
        source={src}
        alt={alt}
        resizeMode="contain"
        style={{ width: "100%", height: "100%", opacity: ratio ? 1 : 0 }}
        onLoad={({ nativeEvent }) => {
          const { width, height } = nativeEvent.source;
          if (width > 0 && height > 0) setRatio(width / height);
          else setRatio(4 / 3);
        }}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

const audioButton = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  alignSelf: "flex-start",
  minHeight: 40,
  paddingInline: 14,
  paddingBlock: 8,
  borderRadius: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.borderStrong,
  backgroundColor: { default: tokens.surface, active: tokens.surfaceSunken },
  color: tokens.ink,
  fontSize: 14,
  fontWeight: 500,
});

function PrivateAudio({ fileName, label }: { fileName: string; label: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const handlePlay = async () => {
    setFailed(false);
    setPlaying(true);
    try {
      const uri = await fetchPrivateAudioUri(fileName);
      if (!uri) {
        setFailed(true);
      } else {
        await One.Audio.play(uri);
      }
    } catch {
      setFailed(true);
    }
    setPlaying(false);
  };

  return (
    <button type="button" {...audioButton} onClick={() => void handlePlay()}>
      <VolumeIcon size={16} aria-hidden="true" />
      <span>{failed ? "Audio unavailable" : playing ? "Playing…" : label}</span>
    </button>
  );
}

function Block({ block, math }: { block: CardBlock; math: MathToken[] }) {
  switch (block.kind) {
    case "image":
      return <PrivateImage fileName={block.fileName} alt={block.alt} />;
    case "audio":
      return <PrivateAudio fileName={block.fileName} label={block.label} />;
    case "code":
      return (
        <pre {...codeBlock}>
          <code style={{ fontFamily: "inherit" }}>{block.text}</code>
        </pre>
      );
    case "math":
      return <MathText tex={math[block.index]?.tex ?? ""} display />;
    case "list":
      return (
        <ul {...list}>
          {block.items.map((item, index) => (
            <li key={index} {...listItem}>
              <span aria-hidden={block.ordered ? undefined : "true"} {...listMarker}>
                {block.ordered ? `${block.start + index}.` : "–"}
              </span>
              <span style={{ flex: 1, minWidth: 0, whiteSpace: "pre-wrap" }}>
                {renderInline(item, math)}
              </span>
            </li>
          ))}
        </ul>
      );
    case "heading":
      return <p {...heading}>{renderInline(block.text, math)}</p>;
    case "quote":
      return <blockquote {...quote}>{renderInline(block.text, math)}</blockquote>;
    default:
      return <p {...paragraph}>{renderInline(block.text, math)}</p>;
  }
}

export function CardContent({
  source,
  size = "answer",
}: {
  source: string;
  size?: keyof typeof sizes;
}) {
  const { blocks, math } = useMemo(() => parseCard(source), [source]);
  if (!blocks.length) return null;

  return (
    <div {...style(container, sizes[size])}>
      {blocks.map((block, index) => (
        <Block key={block.kind === "image" ? block.fileName : index} block={block} math={math} />
      ))}
    </div>
  );
}

export function CardPreview({ source, lines }: { source: string; lines: number }) {
  const { line, math } = useMemo(() => parsePreview(source), [source]);
  return (
    <span {...preview} style={{ WebkitLineClamp: lines }}>
      {renderInline(line, math, true)}
    </span>
  );
}
