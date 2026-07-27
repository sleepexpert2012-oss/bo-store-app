import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bơ Store",
    short_name: "Bơ Store",
    description: "Ứng dụng bán hàng và quản lý cửa hàng bơ tươi.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f7f2",
    theme_color: "#24543a",
    lang: "vi",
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
