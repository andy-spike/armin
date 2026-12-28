import { SitePage } from "@/components/site/site-page";
import { AnkiBand } from "./anki-band";
import { AssistantsBand } from "./assistants-band";
import { CardTypesBand } from "./card-types-band";
import { Hero } from "./hero";
import { PlansBand } from "./plans-band";
import { PrerequisitesBand } from "./prerequisites-band";
import { RecallBand } from "./recall-band";

export function LandingPage() {
  return (
    <SitePage className="landing">
      <Hero />
      <RecallBand />
      <PrerequisitesBand />
      <CardTypesBand />
      <AssistantsBand />
      <AnkiBand />
      <PlansBand />
    </SitePage>
  );
}
