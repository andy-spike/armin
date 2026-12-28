import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/docs/mcp")({
  ssr: true,
  beforeLoad: () => {
    throw redirect({
      to: "/docs/$",
      params: { _splat: "reference/mcp-server" },
      statusCode: 301,
    });
  },
});
