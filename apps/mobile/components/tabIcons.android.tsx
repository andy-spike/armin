import browseIcon from "../assets/tabs/browse.png";
import decksFilledIcon from "../assets/tabs/decks-filled.png";
import decksIcon from "../assets/tabs/decks.png";
import reviewFilledIcon from "../assets/tabs/review-filled.png";
import reviewIcon from "../assets/tabs/review.png";
import statsIcon from "../assets/tabs/stats.png";

function image(source: string) {
  return { type: "image" as const, source };
}

const icons = {
  review: image(reviewIcon),
  reviewFilled: image(reviewFilledIcon),
  decks: image(decksIcon),
  decksFilled: image(decksFilledIcon),
};

export const tabIcons = {
  index: ({ focused }: { focused: boolean }) => (focused ? icons.reviewFilled : icons.review),
  decks: ({ focused }: { focused: boolean }) => (focused ? icons.decksFilled : icons.decks),
  browse: image(browseIcon),
  stats: image(statsIcon),
};
