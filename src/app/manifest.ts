import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AVIXO — Premium Kidswear India",
    short_name: "AVIXO",
    description:
      "Heirloom-grade organic cotton, muslin, and linen kidswear for newborns to 16 years in India.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F5F0",
    theme_color: "#292929",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
