import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  ...next,
  ...ts,
  // React Bits sources, kept as published: they read refs while rendering.
  {
    files: ["BorderGlow", "Magnet", "PixelTransition", "ScrollFloat", "Shuffle", "SplitText", "TargetCursor"].map((n) => `src/components/ui/${n}.tsx`),
    rules: { "react-hooks/refs": "off", "react-hooks/set-state-in-effect": "off" },
  },
  { ignores: [".next/**", "next-env.d.ts"] },
];
export default config;
