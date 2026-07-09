import kaplay from "kaplay";

export const k = kaplay({
  global: false,
  touchToMouse: true,
  canvas: document.querySelector("#game")!,
  debug: import.meta.env.VITE_KAPLAY_DEBUG === "true",
});
