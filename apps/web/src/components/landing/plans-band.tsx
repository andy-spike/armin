import { Link } from "@tanstack/react-router";
import { PLAN_LIMITS, PLAN_PRICES } from "@armin/core/plans";
import { formatStorage } from "@/lib/storage-size";
import { Band } from "@/components/site/band";
import { StartLinks } from "./hero";

const { free, pro } = PLAN_LIMITS;
const number = new Intl.NumberFormat("en-US");
const amount = (value: number) => (value === 0 ? "none" : number.format(value));

const ROWS = [
  { label: "Cards", free: amount(free.flashcards), pro: amount(pro.flashcards) },
  { label: "Decks", free: amount(free.decks), pro: amount(pro.decks) },
  {
    label: "Images and audio",
    free: formatStorage(free.mediaBytes),
    pro: formatStorage(pro.mediaBytes),
  },
  {
    label: "Cards your AI writes, per month",
    free: amount(free.agentCardsPerMonth),
    pro: amount(pro.agentCardsPerMonth),
  },
  {
    label: "Concept exercises, per month",
    free: amount(free.conceptVariantsPerMonth),
    pro: amount(pro.conceptVariantsPerMonth),
  },
];

export function PlansBand() {
  return (
    <Band
      title="Start free"
      why={
        <>
          <p>
            Scheduling, the graph, Anki import and full export are in <strong>both plans</strong>.
          </p>
          <p>
            Leave Pro and <strong>nothing is deleted</strong>.
          </p>
        </>
      }
      guide={
        <Link to="/pricing" className="site-link">
          Pricing
        </Link>
      }
    >
      <table className="site-table site-plans">
        <thead>
          <tr>
            <th scope="col">What you get</th>
            <th scope="col">Free</th>
            <th scope="col">Pro, ${PLAN_PRICES.pro.monthlyUsd} a month</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{row.free}</td>
              <td>{row.pro}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <StartLinks />
    </Band>
  );
}
