import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Band, GuideLink, Prompt } from "@/components/site/band";

type Fate = { text: string; kept: boolean };
const kept = (text = "yes"): Fate => ({ text, kept: true });
const left = (text = "no"): Fate => ({ text, kept: false });

const ROWS: { label: string; browser: Fate; assistant: Fate }[] = [
  {
    label: "Basic, reversed, typed, cloze and image occlusion cards",
    browser: kept(),
    assistant: kept(),
  },
  { label: "Images, audio, formatting, tags and flags", browser: kept(), assistant: kept() },
  { label: "Desired retention and FSRS parameters", browser: kept(), assistant: kept() },
  {
    label: "Your due dates and review history",
    browser: kept("you choose"),
    assistant: left("fresh start"),
  },
  {
    label: "Cards that didn't convert",
    browser: left("listed for you"),
    assistant: kept("it can fix them"),
  },
  { label: "Video, text-to-speech and card styling", browser: left(), assistant: left() },
];

const WAYS = [
  {
    id: "browser",
    label: "In the browser",
    about: "Your browser reads the file.",
    act: "the preview lists what stays behind.",
  },
  {
    id: "assistant",
    label: "With your AI",
    about: "Best for large decks or lots of images.",
    act: "it saves only after you approve.",
  },
] as const;

export function AnkiBand() {
  return (
    <Band
      title="Bring your Anki"
      why={
        <>
          <p>
            Reads <strong>.apkg</strong>, <strong>.colpkg</strong>, <strong>.txt</strong>,{" "}
            <strong>.csv</strong> and <strong>.tsv</strong>.
          </p>
          <p>
            You see what won't come across <strong>before</strong> you import.
          </p>
        </>
      }
      guide={<GuideLink path="guides/import-from-anki/">Import guide</GuideLink>}
    >
      <Tabs defaultValue="browser" className="site-tabs">
        <TabsList aria-label="Ways to import">
          {WAYS.map(({ id, label }) => (
            <TabsTab key={id} value={id}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {WAYS.map(({ id, about, act }) => (
          <TabsPanel key={id} value={id}>
            <Prompt act={act}>{about}</Prompt>
            <table className="site-table">
              <tbody>
                {ROWS.map(({ label, ...ways }) => {
                  const fate = ways[id];
                  const differs = ways.browser.text !== ways.assistant.text;
                  return (
                    <tr key={label} data-off={!fate.kept || undefined}>
                      <th scope="row">{label}</th>
                      <td>
                        <span className={cn(differs && (fate.kept ? "site-yes" : "site-no"))}>
                          {fate.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TabsPanel>
        ))}
      </Tabs>
    </Band>
  );
}
