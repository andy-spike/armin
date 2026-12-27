import { useMemo } from "react";
import { style } from "one";
import { diffAnswer, type DiffPart } from "../lib/answer-diff";
import { tokens, uiStyles } from "../lib/theme";
import { CheckIcon, XIcon } from "./Icons";

const verdict = style({
  display: "flex",
  alignItems: "center",
  gap: 6,
  margin: 0,
  fontSize: 15,
  fontWeight: 500,
  lineHeight: "22px",
});

const comparison = style({
  display: "flex",
  flexDirection: "column",
  gap: 10,
});

const answerLine = style({
  margin: 0,
  fontFamily: tokens.fontMono,
  fontSize: 16,
  lineHeight: "26px",
  color: tokens.ink,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
});

const wrong = style({
  borderRadius: 3,
  backgroundColor: tokens.relearningSoft,
  color: tokens.relearning,
  textDecorationLine: "line-through",
});

const missed = style({
  borderRadius: 3,
  backgroundColor: tokens.reviewSoft,
  color: tokens.review,
  textDecorationLine: "underline",
});

function DiffLine({
  label,
  parts,
  changed,
}: {
  label: string;
  parts: DiffPart[];
  changed: typeof wrong;
}) {
  return (
    <div>
      <p {...uiStyles.labelText}>{label}</p>
      <p {...answerLine}>
        {parts.map((part, index) => (
          <span key={index} {...(part.same ? {} : changed)}>
            {part.text}
          </span>
        ))}
      </p>
    </div>
  );
}

export function AnswerCheck({
  typed,
  answer,
  correct,
}: {
  typed: string;
  answer: string;
  correct: boolean;
}) {
  const diff = useMemo(() => diffAnswer(typed, answer), [typed, answer]);

  if (correct) {
    return (
      <p role="status" {...verdict} style={{ color: tokens.review }}>
        <CheckIcon size={18} aria-hidden="true" />
        Correct
      </p>
    );
  }

  return (
    <div {...comparison}>
      <p role="status" {...verdict} style={{ color: tokens.relearning }}>
        <XIcon size={18} aria-hidden="true" />
        {typed.trim() ? "Not quite" : "No answer typed"}
      </p>
      {typed.trim() ? (
        <>
          <DiffLine label="You typed" parts={diff.typed} changed={wrong} />
          <DiffLine label="Answer" parts={diff.answer} changed={missed} />
        </>
      ) : null}
    </div>
  );
}
