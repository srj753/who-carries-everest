declare const __V__: string;
export type Variant = "map" | "telegram" | "mix" | "doc" | "deck";
export const V = __V__ as Variant;
/** Map look: topo hero, map chrome on charts, altimeter. */
export const MAPLOOK = V !== "telegram";
/** Telegram bits: typed strips for findings, stamps, margin notes. */
export const WIRE = V !== "map";
