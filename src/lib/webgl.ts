import { useSyncExternalStore } from "react";

let cached: boolean | undefined;
function supported() {
  if (cached === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    cached = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return cached;
}
const never = () => () => {};

/** WebGL2 support. Assumed on the server, checked once in the browser. */
export const useWebgl = () => useSyncExternalStore(never, supported, () => true);
