import { defineConfig, type HtmlTagDescriptor } from "vite";
import react from "@vitejs/plugin-react";
import { products } from "./src/store.ts";

// Crawlers read the HTML before running React. Pick the image once per build
// and write its absolute URL into the document they receive.
const previewStool = products[Math.floor(Math.random() * products.length)];
const previewImage = new URL(previewStool.image, "https://ricketystools.com")
  .href;
const previewAlt = `${previewStool.name}: a ${previewStool.condition.toLowerCase()} ${previewStool.material.toLowerCase()} stool from our fictional collection.`;

export default defineConfig({
  plugins: [
    react(),
    {
      name: "rickety-stool-link-preview",
      transformIndexHtml(): HtmlTagDescriptor[] {
        return [
          {
            tag: "meta",
            attrs: { property: "og:image", content: previewImage },
          },
          {
            tag: "meta",
            attrs: { property: "og:image:secure_url", content: previewImage },
          },
          {
            tag: "meta",
            attrs: { property: "og:image:type", content: "image/webp" },
          },
          {
            tag: "meta",
            attrs: { property: "og:image:width", content: "1000" },
          },
          {
            tag: "meta",
            attrs: { property: "og:image:height", content: "1000" },
          },
          {
            tag: "meta",
            attrs: { property: "og:image:alt", content: previewAlt },
          },
          {
            tag: "meta",
            attrs: { name: "twitter:image", content: previewImage },
          },
          {
            tag: "meta",
            attrs: { name: "twitter:image:alt", content: previewAlt },
          },
        ];
      },
    },
  ],
});
