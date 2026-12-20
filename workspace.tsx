import type { Element, Resource } from "ziran";
import {
  exportBookPdf,
  previewBookSide,
  type BookLayout,
  type BookPage,
} from "ziran/pdf/pdf";
import { printBookPdf } from "ziran/print/print";

/** Prepared leaves in output order. The caller owns selection and authorization. */
export interface PrintDocument {
  pages: BookPage[];
  font: Resource;
  layout: BookLayout;
}

export function renderProof(doc: PrintDocument, side = 0, turns = 0): Resource | undefined {
  const slots = doc.layout.booklet ? 2 : 1;
  const start = side * slots;
  if (!Number.isInteger(side) || side < 0 || start >= doc.pages.length) return;
  return previewBookSide(doc.pages.slice(start, start + slots), doc.font, {
    ...doc.layout,
    previewTurns: turns as 0 | 1 | 2 | 3,
  });
}

export function savePdf(doc: PrintDocument, title: string): string | undefined {
  return exportBookPdf(doc.pages, title, doc.font, doc.layout);
}
export function submitPdf(path: string, title: string, layout: BookLayout): boolean {
  return printBookPdf(path, title, layout);
}

type Paper = BookLayout["paper"];
export function paperChoices(
  current: Paper,
  select: (paper: Paper) => void,
  row: string,
  active: string,
  idle: string,
) {
  return (
    <div className={row}>
      {(["A3", "A4", "A5", "A6"] as Paper[]).map((paper) => (
        <button
          className={current === paper ? active : idle}
          aria-pressed={current === paper}
          onClick={() => select(paper)}
        >
          {paper}
        </button>
      ))}
    </div>
  );
}

export function rotationControls(
  left: string,
  right: string,
  rotate: (delta: number) => void,
  style: string,
) {
  return [-1, 1].map((turn) => (
    <button
      className={style}
      title={turn < 0 ? left : right}
      aria-label={turn < 0 ? left : right}
      onClick={() => rotate(turn)}
    >
      <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
        <path
          d={
            turn < 0
              ? "M3 10a9 9 0 1 1 1 9 M3 4v6h6"
              : "M21 10a9 9 0 1 0-1 9 M21 4v6h-6"
          }
          fill="none"
          stroke="currentColor"
          stroke-width={1.8}
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  ));
}

export function proofImage(
  image: Resource,
  alt: string,
  sheet: string,
  style: string,
) {
  return <img className={sheet} src={image} alt={alt} style={style} />;
}

export function navigation(p: {
  index: number;
  count: number;
  select: (index: number) => void;
  row: string;
  button: string;
  previous: string;
  next: string;
  left?: Element;
  right?: Element;
  caption?: string;
  jump?: string;
  input?: string;
}) {
  return (
    <div className={p.row}>
      <button
        className={p.button}
        disabled={p.index <= 0}
        onClick={() => p.select(p.index - 1)}
      >
        {p.left}
        <span>{p.previous}</span>
      </button>
      {p.jump ? (
        <input
          className={p.input}
          aria-label={p.jump}
          value={String(p.index + 1)}
          onInput={(value) => {
            const n = Number(value);
            if (Number.isInteger(n) && n > 0 && n <= p.count) p.select(n - 1);
          }}
        />
      ) : (
        <strong>{p.caption}</strong>
      )}
      <button
        className={p.button}
        disabled={p.index + 1 >= p.count}
        onClick={() => p.select(p.index + 1)}
      >
        <span>{p.next}</span>
        {p.right}
      </button>
    </div>
  );
}

export function outputButton(
  label: string,
  disabled: boolean,
  action: () => void,
  style: string,
  icon?: Element,
) {
  return (
    <button className={style} disabled={disabled} onClick={action}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
