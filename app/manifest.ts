import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stride",
    short_name: "Stride",
    description: "Academic and personal goals, streaks and friendly competition.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#14234f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
