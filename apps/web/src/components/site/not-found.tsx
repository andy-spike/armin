import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { printDots, shapeWords, typeface, useDrawing } from "./halftone";
import { Headline, SitePage } from "./site-page";

const ANSWER = ["404"];

function FadedAnswer() {
  const [lettered, setLettered] = useState(false);
  const shape = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let live = true;
    const ready = () => live && setLettered(true);
    void document.fonts.load(typeface(40), ANSWER[0]).then(ready, ready);
    return () => {
      live = false;
    };
  }, []);
  const { ref } = useDrawing(({ pen, width, height, inks }) => {
    if (!lettered) return;
    const { width: across, height: down } = pen.canvas;
    if (shape.current?.width !== across || shape.current.height !== down) {
      shape.current = shapeWords(ANSWER, across, down);
    }
    if (!shape.current) return;
    printDots(pen, width, height, 5, inks.text, (x) => 0.95 - 0.9 * Math.sqrt(x / width));
    pen.globalCompositeOperation = "destination-in";
    pen.drawImage(shape.current, 0, 0, width, height);
    pen.globalCompositeOperation = "source-over";
  });
  return <canvas ref={ref} role="img" aria-label="Answer: 404, almost faded away" />;
}

export function SiteNotFound() {
  return (
    <SitePage>
      <div className="site-split">
        <div className="site-intro">
          <Headline promise={["this page."]}>We don't remember</Headline>
          <p>It moved, or it was never here.</p>
          <div className="site-start">
            <Link to="/" className="site-button">
              Go to the home page
            </Link>
          </div>
        </div>
        <div className="site-sheet site-lost">
          <p>What was at this address?</p>
          <FadedAnswer />
        </div>
      </div>
    </SitePage>
  );
}
