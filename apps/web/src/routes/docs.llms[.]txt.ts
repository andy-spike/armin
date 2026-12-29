import { createFileRoute } from "@tanstack/react-router";
import { buildLlmsTxt } from "@/features/docs/docs";

export const Route = createFileRoute("/docs/llms.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = new URL(request.url).origin;
        return new Response(buildLlmsTxt(origin), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=300",
          },
        });
      },
    },
  },
});
