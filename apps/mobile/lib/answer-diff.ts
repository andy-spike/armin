export type DiffPart = { text: string; same: boolean };

const MAX_LENGTH = 160;

function append(parts: DiffPart[], text: string, same: boolean) {
  const last = parts[parts.length - 1];
  if (last && last.same === same) last.text += text;
  else parts.push({ text, same });
}

export function diffAnswer(typedText: string, answerText: string) {
  const typed = [...typedText.trim()];
  const answer = [...answerText.trim()];
  if (typed.length > MAX_LENGTH || answer.length > MAX_LENGTH) {
    return {
      typed: [{ text: typed.join(""), same: true }],
      answer: [{ text: answer.join(""), same: true }],
    };
  }
  const matches = (i: number, j: number) =>
    typed[i].toLocaleLowerCase() === answer[j].toLocaleLowerCase();
  const table = Array.from({ length: typed.length + 1 }, () =>
    Array.from({ length: answer.length + 1 }, () => 0),
  );
  for (let i = typed.length - 1; i >= 0; i -= 1) {
    for (let j = answer.length - 1; j >= 0; j -= 1) {
      table[i][j] = matches(i, j)
        ? table[i + 1][j + 1] + 1
        : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const typedParts: DiffPart[] = [];
  const answerParts: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < typed.length || j < answer.length) {
    if (i < typed.length && j < answer.length && matches(i, j)) {
      append(typedParts, typed[i], true);
      append(answerParts, answer[j], true);
      i += 1;
      j += 1;
    } else if (j >= answer.length || (i < typed.length && table[i + 1][j] >= table[i][j + 1])) {
      append(typedParts, typed[i], false);
      i += 1;
    } else {
      append(answerParts, answer[j], false);
      j += 1;
    }
  }
  return { typed: typedParts, answer: answerParts };
}
