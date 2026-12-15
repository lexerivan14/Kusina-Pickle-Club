// Stand-in photographs for courts and Open Play sessions that have no upload yet.
// The same id always picks the same picture, so a card never changes between visits.
const STAND_INS = ["ball-on-line", "paddles-at-net", "player-at-kitchen", "balls-in-bag"] as const;

export function standInPhoto(id: string, size: "800" | "full" = "800") {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const name = STAND_INS[h % STAND_INS.length];
  return `/img/${name}${size === "800" ? "-800" : ""}.jpg`;
}

/** The first real photograph in the list, else the stand-in for `id`. */
export function photoFor(id: string, ...urls: (string | null | undefined)[]) {
  return urls.find((u) => !!u) ?? standInPhoto(id);
}
