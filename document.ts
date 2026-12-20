import type { BookPage, BookLayout, BookRuleSection } from "ziran/pdf/pdf";
import { bookletSides } from "ziran/print/booklet";

export type Paper = BookLayout["paper"];
export interface Leaf {
  heading: string;
  body: string;
  ruled: boolean;
}
export interface Draft {
  pages: Leaf[];
  paper: Paper;
  landscape: boolean;
  margin: number;
  booklet: boolean;
}
export function initial(): Draft {
  return {
    pages: [{ heading: "Notes", body: "", ruled: true }],
    paper: "A4",
    landscape: false,
    margin: 15,
    booklet: false,
  };
}
export function valid(d: Draft) {
  if (
    !d ||
    !Array.isArray(d.pages) ||
    !d.pages.length ||
    d.pages.length > 2048 ||
    !["A3", "A4", "A5", "A6"].includes(d.paper) ||
    typeof d.landscape !== "boolean" ||
    typeof d.booklet !== "boolean" ||
    typeof d.margin !== "number" ||
    !(d.margin >= 5 && d.margin <= 30)
  )
    return false;
  for (const p of d.pages)
    if (
      !p ||
      typeof p.heading !== "string" ||
      typeof p.body !== "string" ||
      typeof p.ruled !== "boolean"
    )
      return false;
  return true;
}
export function settings(d: Draft): BookLayout {
  return {
    paper: d.booklet ? "A5" : d.paper,
    landscape: !d.booklet && d.landscape,
    booklet: d.booklet,
    staples: false,
  };
}
export function dimensions(layout: BookLayout) {
  const p = layout.paper;
  const w = p === "A3" ? 297 : p === "A4" ? 210 : p === "A5" ? 148.5 : 105;
  const h = p === "A3" ? 420 : p === "A4" ? 297 : p === "A5" ? 210 : 148;
  return layout.landscape ? { width: h, height: w } : { width: w, height: h };
}
export function leafPage(
  leaf: Leaf,
  layout: BookLayout,
  margin: number,
): BookPage {
  const size = dimensions(layout);
  const width = size.width - 2 * margin;
  const top = leaf.heading ? 11 : 0;
  const height = size.height - 2 * margin - top;
  const rules: BookRuleSection[] = [];
  if (leaf.heading)
    rules.push({
      x: margin,
      y: margin,
      width,
      height: 10,
      heading: leaf.heading,
      lines: 0,
      ink: "#213855",
    });
  // The PDF painter colors the writing rules independently of body text.
  if (leaf.ruled || leaf.body)
    rules.push({
      x: margin,
      y: margin + top,
      width,
      height,
      body: leaf.body,
      lines: Math.floor(height / (leaf.ruled ? 8 : 5.6)),
      ink: leaf.ruled ? "#A5B6C9" : "#FFFFFF",
    });
  return { caption: leaf.heading, rules, blank: rules.length === 0 };
}
// Keep logical pages independent of the host painter and printer transport.
export function sides(count: number, fold: boolean): number[][] {
  if (fold) return bookletSides(count);
  const result: number[][] = [];
  for (let n = 1; n <= count; n++) result.push([n]);
  return result;
}
export function arrange(pages: BookPage[], order: number[][]): BookPage[] {
  const output: BookPage[] = [];
  for (const pair of order)
    for (const n of pair)
      output.push(n === 0 ? { caption: "", blank: true } : pages[n - 1]);
  return output;
}
