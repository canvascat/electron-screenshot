import { createApp } from "vue";
import "virtual:uno.css";
import "./styles/global.css";
import App from "./App.vue";
import { imageSource } from "./store";
import { loadImage } from "./util/dom";

const baiduAnalyticsId = import.meta.env.VITE_BAIDU_ANALYTICS_ID as string | undefined;
if (import.meta.env.PROD && baiduAnalyticsId) {
  const w = window as Window & { _hmt?: unknown[] };
  w._hmt ??= [];
  const hm = document.createElement("script");
  hm.src = `https://hm.baidu.com/hm.js?${baiduAnalyticsId}`;
  document.head.appendChild(hm);
}

async function loadRandomBackdrop() {
  const modules = Object.values(import.meta.glob<{ default: string }>("./assets/*.webp"));
  if (modules.length === 0) return;
  const index = Math.floor(Math.random() * modules.length);
  const mod = await modules[index]();
  await loadImage(mod.default, imageSource);
}

loadRandomBackdrop()
  .catch((err) => {
    console.error("加载默认底图失败:", err);
  })
  .finally(() => {
    createApp(App).mount("#app");
  });
