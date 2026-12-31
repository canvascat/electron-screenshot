import vue from "@vitejs/plugin-vue";
import { presetIcons, presetWind4 } from "unocss";
import UnoCSS from "unocss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  base: "./",
  plugins: [
    vue(),
    UnoCSS({
      presets: [
        presetWind4({ preflights: { reset: true } }),
        presetIcons({
          scale: 1,
          extraProperties: {
            display: "inline-block",
            "vertical-align": "middle",
          },
        }),
      ],
      content: {
        pipeline: {
          include: [/\.(vue|svelte|[jt]sx|mdx?|astro|elm|php|phtml|html)($|\?)/, /src\/store\.ts$/],
        },
      },
    }),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  staged: {
    "*": "vp check --fix",
  },
});
