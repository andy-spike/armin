import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useTheme } from "@/theme/theme-provider";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const MAGENTA = "#ff2e88";

const INKS = {
  light: {
    text: "#141414",
    muted: "#4b504d",
    line: "#aeb3b0",
    ground: "#eceeed",
  },
  dark: { text: "#ffffff", muted: "#a7aca9", line: "#5d6260", ground: "#141414" },
};

export type Inks = (typeof INKS)["light"];
export type Surface = {
  pen: CanvasRenderingContext2D;
  width: number;
  height: number;
  inks: Inks;
};

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useDrawing(draw: (surface: Surface) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { scheme } = useTheme().resolved;
  const latest = useRef({ draw, inks: INKS[scheme] });

  const redraw = useCallback(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const across = Math.round(width * scale);
    const down = Math.round(height * scale);
    if (canvas.width !== across || canvas.height !== down) {
      canvas.width = across;
      canvas.height = down;
    }
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    latest.current.draw({ pen, width, height, inks: latest.current.inks });
  }, []);

  useBrowserLayoutEffect(() => {
    latest.current = { draw, inks: INKS[scheme] };
    redraw();
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const resize = new ResizeObserver(redraw);
    resize.observe(canvas);
    let live = true;
    void document.fonts.ready.then(() => live && redraw());
    return () => {
      live = false;
      resize.disconnect();
    };
  }, [redraw]);

  return { ref, redraw };
}

export function printDots(
  pen: CanvasRenderingContext2D,
  width: number,
  height: number,
  cell: number,
  color: string,
  inkAt: (x: number, y: number) => number,
) {
  const pitch = cell * Math.SQRT2;
  pen.fillStyle = color;
  pen.beginPath();
  for (let row = 0; row * pitch <= height * 2 + cell; row++) {
    const y = (row * pitch) / 2;
    for (let x = row % 2 ? pitch / 2 : 0; x <= width + cell; x += pitch) {
      const ink = inkAt(x, y);
      if (ink <= 0.03) continue;
      const radius = Math.sqrt(ink) * cell * 0.72;
      pen.moveTo(x + radius, y);
      pen.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  pen.fill();
}

export const typeface = (size: number) => `950 ${size}px "Sofia Sans Extra Condensed Variable"`;

export function shapeWords(lines: string[], across: number, down: number) {
  const shape = document.createElement("canvas");
  shape.width = across;
  shape.height = down;
  const pen = shape.getContext("2d");
  if (!pen) return null;
  let y = 0;
  for (const line of lines) {
    const text = line.toUpperCase();
    pen.font = typeface(100);
    const size = (across * 100) / pen.measureText(text).width;
    pen.font = typeface(size);
    y += size * 0.7;
    pen.fillText(text, 0, y);
    y += size * 0.05;
  }
  return shape;
}
