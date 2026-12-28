import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { MAGENTA, prefersStill, printDots, useDrawing, type Surface } from "./halftone";
import { chanceAfter, cycles, DAY, span } from "./memory";

const QUESTION = "Which paper introduced the transformer?";
const ANSWER = ["Attention is", "all you need"];

const CYCLES = cycles(4);
const LASTS = CYCLES.map(({ days }) => span(days * DAY));
const REVIEWS = CYCLES.length - 1;
const STARTS = CYCLES.map((_, index) =>
  CYCLES.slice(0, index).reduce((sum, { days }) => sum + days, 0),
);

type Scale = { widths: number[]; starts: number[]; whole: number };

function compress(power: number): Scale {
  const widths = CYCLES.map(({ days }) => days ** power);
  const starts = widths.map((_, index) =>
    widths.slice(0, index).reduce((sum, width) => sum + width, 0),
  );
  return { widths, starts, whole: starts.at(-1)! + widths.at(-1)! };
}

const WIDE = compress(0.38);
const NARROW = compress(0.32);

const SHOWN_REVIEWS = 2;
const START_WAIT = 450;
const FALL_TIMES = [1500, 1800, 2000, 2400];
const DUE_WAIT = 480;
const PRESS_TIME = 130;
const RISE_LEAD = 240;
const INK_TIME = 620;
const SLIP_TIME = 2600;
const PING_TIME = 1200;
const PINGS = 3;
const REWIND_TIME = 850;
const RUSH = 6;

const TARGET = 0.9;
const FLOOR = 0.855;
const TOP = 40;
const SIDE = 15;
const PLOT = TOP + 152;
const BAND_FADE = 46;
const FLAG = 22;
const FLAG_AT = 14;
const AXIS = PLOT + 20;
const LABELS = AXIS + 32;
const TAG = 28;
const DOT = 8;

const FIRST_SHARE = 0.55;
const HEAD = 0.93;

type Phase = "falling" | "due" | "pressed" | "done" | "rewinding";
type Clock = {
  cycle: number;
  phase: Phase;
  progress: number;
  since: number;
  risen: number;
  faded: number;
};

const SETTLED = 10_000;
const start = (): Clock => ({
  cycle: 0,
  phase: "falling",
  progress: 0,
  since: 0,
  risen: SETTLED,
  faded: 1,
});

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const between = (from: number, to: number, share: number) => from + (to - from) * share;
const glide = (share: number) => (1 - Math.cos(Math.PI * share)) / 2;
const settle = (share: number) => 1 - (1 - clamp(share)) ** 3;

function spring(time: number, duration: number, bounce: number) {
  if (time <= 0) return 0;
  const damping = 1 - bounce;
  const speed = (2 * Math.PI) / duration;
  const swing = speed * Math.sqrt(1 - damping ** 2);
  const decay = Math.exp(-damping * speed * time);
  return (
    1 - decay * (Math.cos(swing * time) + ((damping * speed) / swing) * Math.sin(swing * time))
  );
}

const DROPS = CYCLES.map(({ memory, days }) => 1 - chanceAfter(memory, days));
const chanceIn = (cycle: number, days: number) =>
  1 - ((1 - chanceAfter(CYCLES[cycle]!.memory, days)) * (1 - TARGET)) / DROPS[cycle]!;

type View = { cycle: number; days: number; today: number; rise: number };

function viewOf(clock: Clock): View {
  if (clock.phase === "rewinding") {
    const reached = WIDE.whole * (1 - glide(clamp(clock.since / REWIND_TIME)));
    const cycle = Math.max(
      0,
      WIDE.starts.findLastIndex((start) => start < reached),
    );
    const share = (reached - WIDE.starts[cycle]!) / WIDE.widths[cycle]!;
    const days = CYCLES[cycle]!.days * share;
    return {
      cycle,
      days,
      today: STARTS[cycle]! + days,
      rise: cycle === 0 ? 1 : glide(clamp(share / 0.2)),
    };
  }
  const { cycle } = clock;
  const days = CYCLES[cycle]!.days * glide(clock.progress);
  return { cycle, days, today: STARTS[cycle]! + days, rise: spring(clock.risen, 480, 0.2) };
}

function chanceNow({ cycle, days, rise }: View) {
  const chance = chanceIn(cycle, days);
  return cycle === 0 ? chance : between(TARGET, chance, rise);
}

function inkNow(clock: Clock) {
  if (clock.phase === "rewinding") return 0;
  const chance = chanceIn(clock.cycle, viewOf(clock).days);
  const strength = clamp((chance - TARGET) / (1 - TARGET));
  const waited =
    clock.phase === "due" ? clock.since : clock.phase === "pressed" ? DUE_WAIT + clock.since : 0;
  const waiting = settle(waited / SLIP_TIME);
  return 0.36 + 0.7 * strength - 0.12 * waiting;
}

const typeface = (size: number) => `950 ${size}px "Sofia Sans Extra Condensed Variable"`;

function shapeAnswer(across: number, down: number) {
  const shape = document.createElement("canvas");
  shape.width = across;
  shape.height = down;
  const pen = shape.getContext("2d");
  if (!pen) return null;
  let y = 0;
  for (const line of ANSWER) {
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

function printAnswer(
  { pen, width, height, inks }: Surface,
  shape: HTMLCanvasElement,
  clock: Clock,
) {
  const fresh = clock.phase === "rewinding" ? 1.06 : inkNow(clock);
  const time = clock.phase === "rewinding" ? clock.since * 0.9 : clock.risen;
  printDots(pen, width, height, 5, inks.text, (x) => {
    const arrived = glide(clamp((time / INK_TIME) * 1.5 - (x / width) * 0.5));
    return between(clock.faded, fresh, arrived);
  });
  pen.globalCompositeOperation = "destination-in";
  pen.drawImage(shape, 0, 0, width, height);
  pen.globalCompositeOperation = "source-over";
}

const ROUGH = [
  [0, 0.07],
  [0.31, 0.03],
  [0.62, 0],
  [1, 0.05],
  [0.99, 0.96],
  [0.7, 1],
  [0.38, 0.96],
  [0.01, 1],
] as const;

function drawPatch(
  pen: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  ink: string,
) {
  pen.beginPath();
  for (const [across, down] of ROUGH) pen.lineTo(x + across * width, y + down * height);
  pen.closePath();
  pen.fillStyle = ink;
  pen.fill();
}

type Flag = { x: number; room: number; open: number; recent: number };

function drawFlag(pen: CanvasRenderingContext2D, { x, room, open, recent }: Flag, small: boolean) {
  if (open <= 0.02) return;
  pen.font = `800 ${small ? 11.5 : 12.5}px "Sofia Sans Variable"`;
  pen.textAlign = "left";
  pen.textBaseline = "middle";
  const pad = small ? 3.5 : 5;
  const just = pen.measureText("just ").width;
  const word = pen.measureText("review").width;
  const ending = pen.measureText("ed").width;
  const base = pad * 2 + word;
  const past = Math.max(recent, clamp((room - 5 - base) / ending));
  const width = (base + ending * past + just * recent) * open;
  const top = FLAG_AT - FLAG / 2;
  drawPatch(pen, x - 2.5, top, width + 2.5, FLAG, MAGENTA);
  pen.save();
  pen.beginPath();
  pen.rect(x, top, Math.max(0, width - 2), FLAG);
  pen.clip();
  pen.fillStyle = "#141414";
  const middle = FLAG_AT + 1;
  const from = x + pad - just * (1 - recent);
  pen.globalAlpha = recent;
  pen.fillText("just ", from, middle);
  pen.globalAlpha = 1;
  pen.fillText("review", from + just, middle);
  pen.globalAlpha = past;
  pen.fillText("ed", from + just + word, middle);
  pen.restore();
  pen.globalAlpha = 1;
}

const TICK_SHORT = 6.4;
const TICK_WHOLE = TICK_SHORT + 12.4;

function drawTick(pen: CanvasRenderingContext2D, x: number, unit: number, share: number) {
  if (share <= 0) return;
  pen.beginPath();
  pen.moveTo(x - 6 * unit, AXIS + 0.5 * unit);
  pen.lineTo(x - 1.5 * unit, AXIS + 5 * unit);
  pen.lineTo(x + 6.5 * unit, AXIS - 4.5 * unit);
  pen.strokeStyle = "#141414";
  pen.lineWidth = 3 * unit;
  pen.lineCap = "butt";
  pen.setLineDash([TICK_WHOLE * unit * share, TICK_WHOLE * unit * 2]);
  pen.stroke();
  pen.setLineDash([]);
}

type Label = { text: string; middle: number; half: number };

function placeLabels(labels: Label[], from: number, gap: number) {
  const push = 26;
  const placed = labels.map((label) => ({ ...label, at: label.middle, shown: 1 }));
  let edge = from;
  placed.forEach((label, index) => {
    const wanted = Math.max(label.middle, edge + label.half);
    label.at = index === 0 ? wanted : Math.min(wanted, label.middle + push);
    const previous = placed[index - 1];
    if (previous) previous.shown = clamp(1 - (wanted - label.at) / gap);
    edge = label.at + label.half + gap;
  });
  for (let index = placed.length - 2; index > 0; index--) {
    placed[index - 1]!.shown = Math.min(placed[index - 1]!.shown, placed[index]!.shown);
  }
  placed.forEach((label, index) => {
    if (index > 0) {
      label.at = between(label.middle, label.at, clamp(placed[index - 1]!.shown * 2));
    }
  });
  return placed;
}

function drawMemory({ pen, width, inks }: Surface, clock: Clock) {
  const view = viewOf(clock);
  const { cycle: latest, days: spent, today, rise } = view;
  const small = width < 420;
  const right = width - (small ? 100 : 108);
  const scale = small ? NARROW : WIDE;
  const along = (day: number) => {
    const cycle = Math.max(
      0,
      STARTS.findLastIndex((start) => start <= day),
    );
    return (
      scale.starts[cycle]! + (scale.widths[cycle]! * (day - STARTS[cycle]!)) / CYCLES[cycle]!.days
    );
  };
  const shown = ((scale.widths[0]! / FIRST_SHARE) ** 6 + (along(today) / HEAD) ** 6) ** (1 / 6);
  const x = (day: number) => SIDE + (along(day) / shown) * (right - SIDE);
  const y = (chance: number) => TOP + ((1 - chance) / (1 - FLOOR)) * (PLOT - TOP);
  const chance = chanceNow(view);
  const due = clock.phase === "due" || clock.phase === "pressed";
  const arrived = clock.phase === "pressed" ? SETTLED : clock.since;

  const target = y(TARGET);
  const reach = y(TARGET - 0.013) - target;
  printDots(pen, right + 8, target + reach, 4.5, MAGENTA, (px, py) => {
    const height = Math.max(0, 1 - Math.abs(py - target) / reach);
    const edge = Math.min(px - SIDE + 8, right + 6 - px) / BAND_FADE;
    return 0.55 * height * glide(clamp(edge));
  });

  pen.lineJoin = "round";
  pen.lineCap = "round";
  const trace = (cycle: number, from: number, until: number) => {
    const lifting = cycle > 0 && cycle === latest && rise !== 1;
    const low = lifting ? TARGET : 0;
    const steps = Math.max(8, Math.ceil((x(until) - x(from)) / 5));
    pen.beginPath();
    for (let step = 0; step <= steps; step++) {
      const days = from + ((until - from) * step) / steps;
      const height = chanceIn(cycle, days);
      pen.lineTo(x(STARTS[cycle]! + days), y(lifting ? between(low, height, rise) : height));
    }
    pen.stroke();
  };
  const fade = pen.createLinearGradient(0, target, 0, PLOT);
  fade.addColorStop(0, inks.muted);
  fade.addColorStop(0.45, inks.muted);
  fade.addColorStop(1, `${inks.muted}00`);
  pen.strokeStyle = fade;
  pen.lineWidth = 2.75;
  pen.setLineDash([0.5, 6.5]);
  const unit = (right - SIDE) / shown;
  for (let cycle = 0; cycle < latest; cycle++) {
    const { days } = CYCLES[cycle]!;
    const from = scale.starts[cycle]!;
    const pitch = scale.widths[cycle]! / days;
    const until = (along(today) - from) / pitch;
    pen.beginPath();
    for (let step = 0; step <= 60; step++) {
      const day = between(days, Math.min(until, days * 2.2), step / 60);
      const height = y(chanceIn(cycle, day));
      if (height > PLOT) break;
      pen.lineTo(SIDE + (from + day * pitch) * unit, height);
    }
    pen.stroke();
  }
  pen.setLineDash([]);

  pen.strokeStyle = inks.text;
  pen.lineWidth = 4;
  for (let cycle = 0; cycle <= latest; cycle++) {
    trace(cycle, 0, cycle === latest ? spent : CYCLES[cycle]!.days);
  }
  const unfurled = (cycle: number, from: number, time: number, bounce: number) => {
    if (cycle < latest) return 1;
    return clock.phase === "rewinding" ? rise : spring(clock.risen - from, time, bounce);
  };
  pen.strokeStyle = MAGENTA;
  pen.lineWidth = 5;
  for (let cycle = 1; cycle <= latest; cycle++) {
    const peak = y(cycle === latest ? between(TARGET, 1, rise) : 1);
    pen.beginPath();
    pen.moveTo(x(STARTS[cycle]!), y(TARGET));
    pen.lineTo(x(STARTS[cycle]!), between(peak, FLAG_AT, unfurled(cycle, 150, 420, 0.05)));
    pen.stroke();
  }
  let tightest = width;
  for (let cycle = 1; cycle < latest; cycle++) {
    tightest = Math.min(tightest, x(STARTS[cycle + 1]!) - x(STARTS[cycle]!));
  }
  for (let cycle = 1; cycle <= latest; cycle++) {
    const at = x(STARTS[cycle]!);
    drawFlag(
      pen,
      {
        x: at,
        room: tightest,
        open: unfurled(cycle, 230, 420, 0.25),
        recent:
          cycle === latest && clock.phase === "falling"
            ? 1 - glide(clamp((clock.progress - 0.28) / 0.22))
            : 0,
      },
      small,
    );
  }

  const dotX = x(today);
  const dotY = y(chance);
  if (clock.phase === "due") {
    const ping = Math.floor(clock.since / PING_TIME);
    const share = settle((clock.since % PING_TIME) / (PING_TIME * 0.75));
    if (ping < PINGS && share < 1) {
      pen.beginPath();
      pen.arc(dotX, dotY, DOT + 18 * share, 0, Math.PI * 2);
      pen.globalAlpha = 1 - share;
      pen.strokeStyle = MAGENTA;
      pen.lineWidth = 3;
      pen.stroke();
      pen.globalAlpha = 1;
    }
  }
  const struck = settle(clock.risen / 460);
  if (clock.phase === "falling" && latest > 0 && struck < 1) {
    pen.beginPath();
    pen.arc(x(STARTS[latest]!), target, DOT + 20 * struck, 0, Math.PI * 2);
    pen.globalAlpha = 1 - struck;
    pen.strokeStyle = MAGENTA;
    pen.lineWidth = 4 * (1 - struck) + 1;
    pen.stroke();
    pen.globalAlpha = 1;
  }
  const swell = Math.sin(Math.PI * clamp(clock.risen / 420)) * 2.5;
  pen.beginPath();
  pen.arc(dotX, dotY, DOT + swell, 0, Math.PI * 2);
  pen.fillStyle = MAGENTA;
  pen.fill();
  pen.strokeStyle = inks.text;
  pen.lineWidth = 3;
  pen.stroke();

  pen.textBaseline = "middle";
  pen.textAlign = "left";
  pen.fillStyle = inks.text;
  pen.font = `700 ${small ? 14 : 15}px "Sofia Sans Variable"`;
  const known = clamp((chance - 0.95) / 0.04);
  const fading = clamp((0.92 - chance) / 0.018);
  const beside = right + 12;
  pen.globalAlpha = between(0.62, 1, known);
  pen.fillText("you know it", beside, y(1) + 1);
  pen.globalAlpha = between(0.62, 1, fading);
  pen.fillText("right before", beside, target - 8);
  pen.fillText("you forget", beside, target + 10);
  pen.globalAlpha = 1;

  pen.lineCap = "butt";
  const axis = (from: number, until: number, ink: string) => {
    pen.beginPath();
    pen.moveTo(from, AXIS);
    pen.lineTo(until, AXIS);
    pen.strokeStyle = ink;
    pen.lineWidth = 3;
    pen.stroke();
  };
  axis(SIDE, width - SIDE, inks.line);
  axis(SIDE, dotX, inks.text);

  const marks = STARTS.slice(0, latest + 1);
  marks.forEach((day, cycle) => {
    const room = (cycle < latest ? x(marks[cycle + 1]!) : width * 2) - x(day);
    const landed = cycle > 0 && cycle === latest ? clock.risen : SETTLED;
    const stamp = Math.sin(Math.PI * clamp(landed / 320)) * 5;
    const size = clamp((room - 15) / 15) * (between(25, TAG, settle(landed / 320)) + stamp);
    if (size < 2) return;
    pen.globalAlpha = clamp((size - 6) / 10);
    drawPatch(
      pen,
      x(day) - size / 2,
      AXIS - size / 2,
      size,
      size,
      cycle === 0 ? inks.text : MAGENTA,
    );
    if (cycle > 0) drawTick(pen, x(day), size / TAG, settle((landed - 110) / 220));
    else {
      pen.beginPath();
      pen.arc(x(day), AXIS, size * 0.17, 0, Math.PI * 2);
      pen.fillStyle = inks.ground;
      pen.fill();
    }
    pen.globalAlpha = 1;
  });
  if (due) {
    const size = 25 * between(0.6, 1, spring(arrived, 380, 0.25));
    pen.beginPath();
    pen.rect(dotX - size / 2, AXIS - size / 2, size, size);
    pen.fillStyle = inks.ground;
    pen.fill();
    pen.strokeStyle = MAGENTA;
    pen.lineWidth = 3;
    pen.stroke();
  }

  pen.font = `800 ${small ? 15 : 17}px "Sofia Sans Variable"`;
  pen.textAlign = "center";
  const labels = CYCLES.slice(0, latest + 1).map(({ days }, cycle) => {
    const passed = cycle === latest ? spent : days;
    const text = span(Math.max(1, Math.round(passed)) * DAY);
    return {
      text,
      middle: (x(STARTS[cycle]!) + x(STARTS[cycle]! + passed)) / 2,
      half: pen.measureText(text).width / 2,
    };
  });
  const last = labels.length - 1;
  pen.fillStyle = inks.text;
  placeLabels(labels, small ? 0 : 8, small ? 8 : 13).forEach(
    ({ text, at, shown: visible }, cycle) => {
      const newest = cycle === last && cycle > 0 ? clamp((clock.risen - 160) / 200) : 1;
      pen.globalAlpha = clamp(visible * 2 - 1) * (clock.phase === "rewinding" ? 1 : newest);
      pen.fillText(text, at, LABELS);
    },
  );
  if (due && clock.cycle < REVIEWS) {
    pen.globalAlpha = clamp(arrived / 200);
    pen.fillStyle = inks.muted;
    pen.fillText("?", (right + width - SIDE) / 2 + 6, LABELS);
  }
  pen.globalAlpha = 1;
}

type Stage = { cycle: number; phase: Phase; yours: boolean };

function message({ cycle, phase, yours }: Stage) {
  if (phase === "done") return `${REVIEWS} reviews, and it lasts ${LASTS[cycle]}.`;
  if (phase === "due" && (yours || cycle >= SHOWN_REVIEWS)) {
    return "Your turn. Review it before it slips.";
  }
  if (phase === "due" || phase === "pressed") return "It's about to slip.";
  if (phase === "rewinding" || cycle === 0) return "You just learned it.";
  return `Reviewed. Now it lasts ${LASTS[cycle]}.`;
}

export function SpacingDemo() {
  const [stage, setStage] = useState<Stage>({ cycle: 0, phase: "falling", yours: false });
  const root = useRef<HTMLDivElement>(null);
  const shape = useRef<HTMLCanvasElement | null>(null);
  const lettered = useRef(false);
  const clock = useRef<Clock>(start());
  const yours = useRef(false);
  const rush = useRef(false);
  const pace = useRef(1);
  const frame = useRef(0);

  const { ref: answer, redraw: redrawAnswer } = useDrawing((surface) => {
    if (!lettered.current) return;
    const { width: across, height: down } = surface.pen.canvas;
    if (shape.current?.width !== across || shape.current.height !== down) {
      shape.current = shapeAnswer(across, down);
    }
    if (shape.current) printAnswer(surface, shape.current, clock.current);
  });
  const { ref: chart, redraw: redrawChart } = useDrawing((surface) =>
    drawMemory(surface, clock.current),
  );

  const show = useCallback(() => {
    const { cycle, phase } = clock.current;
    setStage((now) =>
      now.cycle === cycle && now.phase === phase && now.yours === yours.current
        ? now
        : { cycle, phase, yours: yours.current },
    );
    redrawAnswer();
    redrawChart();
  }, [redrawAnswer, redrawChart]);

  const review = useCallback(() => {
    clock.current = {
      ...start(),
      cycle: clock.current.cycle + 1,
      risen: 0,
      faded: inkNow(clock.current),
    };
    rush.current = false;
    pace.current = 1;
  }, []);

  const advance = useCallback(
    (passed: number) => {
      const state = clock.current;
      state.since += passed;
      state.risen += passed;
      switch (state.phase) {
        case "falling": {
          const wanted = rush.current ? RUSH : 1;
          pace.current += (wanted - pace.current) * (1 - Math.exp(-passed / 90));
          const lead = Math.min(passed, state.risen - RISE_LEAD);
          if (lead > 0) {
            const share = (lead * pace.current) / FALL_TIMES[state.cycle]!;
            state.progress = Math.min(1, state.progress + share);
          }
          if (state.progress < 1) return true;
          if (state.cycle === REVIEWS) {
            state.phase = "done";
            return false;
          }
          state.phase = "due";
          state.since = 0;
          if (rush.current) review();
          return true;
        }
        case "due":
          if (yours.current || state.cycle >= SHOWN_REVIEWS) {
            return state.since < PING_TIME * PINGS;
          }
          if (state.since > DUE_WAIT) {
            state.phase = "pressed";
            state.since = 0;
          }
          return true;
        case "pressed":
          if (state.since > PRESS_TIME) review();
          return true;
        case "rewinding":
          if (state.since > REWIND_TIME) {
            clock.current = { ...start(), risen: RISE_LEAD - START_WAIT };
            pace.current = 1;
          }
          return true;
        case "done":
          return false;
      }
    },
    [review],
  );

  const run = useCallback(
    (wait = 0) => {
      window.cancelAnimationFrame(frame.current);
      let last = performance.now() + wait;
      const step = (now: number) => {
        const passed = Math.min(50, Math.max(0, now - last));
        if (now > last) last = now;
        const moving = advance(passed);
        show();
        if (moving) frame.current = window.requestAnimationFrame(step);
      };
      frame.current = window.requestAnimationFrame(step);
    },
    [advance, show],
  );

  useEffect(() => {
    let live = true;
    const ready = () => {
      if (!live) return;
      lettered.current = true;
      redrawAnswer();
    };
    void document.fonts.load(typeface(40), "ATTENTION").then(ready, ready);
    return () => {
      live = false;
    };
  }, [redrawAnswer]);

  useEffect(() => {
    const target = root.current;
    if (!target) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watch.disconnect();
        if (prefersStill()) {
          clock.current = {
            ...start(),
            cycle: SHOWN_REVIEWS,
            phase: "due",
            progress: 1,
            since: SETTLED,
          };
          show();
        } else run(START_WAIT);
      },
      { threshold: 0.35 },
    );
    watch.observe(target);
    return () => {
      watch.disconnect();
      window.cancelAnimationFrame(frame.current);
    };
  }, [run, show]);

  const press = () => {
    const { phase, cycle } = clock.current;
    yours.current = true;
    if (prefersStill()) {
      const next = phase === "done" ? 0 : cycle + 1;
      clock.current = {
        ...start(),
        cycle: next,
        phase: next === REVIEWS ? "done" : "due",
        progress: 1,
        since: SETTLED,
      };
      show();
      return;
    }
    if (phase === "done") {
      clock.current = {
        ...clock.current,
        phase: "rewinding",
        since: 0,
        faded: inkNow(clock.current),
      };
    } else if (phase === "due" || phase === "pressed") review();
    else if (cycle < REVIEWS) rush.current = true;
    run();
  };

  const { cycle, phase } = stage;
  const due = phase === "due" || phase === "pressed";
  return (
    <div ref={root} className="lp-spacing">
      <div className="lp-flashcard">
        <p>{QUESTION}</p>
        <canvas ref={answer} role="img" aria-label={`Answer: ${ANSWER.join(" ")}`} />
        <div>
          <button
            type="button"
            className={cn("lp-button lp-button-small", !due && "lp-button-quiet")}
            data-due={(phase === "due" && (stage.yours || cycle >= SHOWN_REVIEWS)) || undefined}
            data-press={phase === "pressed" || undefined}
            onClick={press}
          >
            {phase === "done" ? "Start over" : "Review it"}
          </button>
          <p aria-live={stage.yours ? "polite" : "off"}>{message(stage)}</p>
        </div>
      </div>
      <div className="lp-memory">
        <p>Your memory of this card</p>
        <canvas
          ref={chart}
          role="img"
          aria-label={`Your memory of the card over time. It falls until right before you forget it, jumps back up each time you review it, and then takes longer to fall: ${LASTS.join(", then ")}.`}
        />
      </div>
    </div>
  );
}
