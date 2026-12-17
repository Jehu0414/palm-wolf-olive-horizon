import { createFileRoute } from "@tanstack/react-router";
import { HalveApp } from "@/components/halve-app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <HalveApp />;
}
