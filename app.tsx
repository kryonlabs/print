import { parseJson, signal, viewport, type Resource } from "ziran";
import { createRoot } from "ziran/react";
import { systemTheme } from "ziran/mui/system";
import { Sheet } from "ziran/icons/lucide-react";
import { documents, type DocumentWrite } from "ziran/storage/documents";
import type { BookPage } from "ziran/pdf/pdf";
import {
  renderProof,
  savePdf,
  submitPdf,
  paperChoices,
  rotationControls,
  proofImage,
  navigation,
  outputButton,
} from "./workspace";
import {
  initial,
  valid,
  settings,
  dimensions,
  leafPage,
  sides,
  arrange,
  type Draft,
} from "./document";
import font from "./lato.bin";
import "ziran/mui/palette.css";
import "ziran/mui/foundation.css";
import "./print.css";

const theme = systemTheme();
const store = documents("kryon-print");
const file = "draft.json";
let draft = initial();
let pending: DocumentWrite | undefined;
const warning = signal("");
const saved = store.read(file);
if (saved.ok && !saved.missing) {
  const parsed = parseJson(saved.text);
  if (parsed.ok && valid(parsed.value as Draft)) draft = parsed.value as Draft;
  else warning.value = "Unreadable draft. Export to keep your changes.";
} else if (!saved.ok)
  warning.value = "Local storage unavailable. Export to keep your changes.";
let turns = 0;
let index = 0,
  side = 0;
let order = sides(draft.pages.length, draft.booklet);
let image: Resource | undefined;
const showProof = signal(false);
const revision = signal(0);
const status = signal("");
const confirm = signal("");
let screen = { width: 1100, height: 780 };
function refresh(follow: boolean) {
  if (follow) {
    order = sides(draft.pages.length, draft.booklet);
    for (let i = 0; i < order.length; i++)
      if (order[i].includes(index + 1)) side = i;
  }
  const layout = settings(draft);
  const pair: BookPage[] = [];
  for (const n of order[side])
    pair.push(
      n
        ? leafPage(draft.pages[n - 1], layout, draft.margin)
        : { caption: "", blank: true },
    );
  image = renderProof({ pages: pair, font, layout }, 0, turns);
  confirm.value = "";
  status.value = "";
  revision.value++;
}
function edit() {
  if (!warning.value) {
    pending = store.write(file, JSON.stringify(draft));
    if (!pending) warning.value = "Cannot save draft. Export to keep changes.";
  }
  refresh(true);
}
function frame(time: number) {
  const changed = theme.frame(time);
  if (pending) {
    if (pending.failed()) {
      warning.value = "Draft save failed. Export to keep changes.";
      pending = undefined;
    } else if (pending.done()) pending = undefined;
  }
  const next = viewport();
  if (screen.width !== next.width || screen.height !== next.height) {
    screen = next;
    revision.value++;
    return true;
  }
  return changed;
}
function output(print: boolean) {
  confirm.value = "";
  const layout = settings(draft);
  const pages = draft.pages.map((p) => leafPage(p, layout, draft.margin));
  const title = draft.pages[0].heading || "Print";
  const path = savePdf({ pages: arrange(pages, order), font, layout }, title);
  if (!path) {
    status.value =
      "Export failed. Check text fit on every page and available storage.";
    return;
  }
  if (print)
    status.value = submitPdf(path, title, layout)
      ? "Sent to the default printer."
      : "Submission unconfirmed. PDF saved at " + path;
  else status.value = "Saved to " + path;
}
function choice(label: string, on: boolean, select: () => void) {
  return (
    <button
      className={on ? "active" : "choice"}
      onClick={() => {
        select();
        edit();
      }}
    >
      {label}
    </button>
  );
}
function move(delta: number) {
  const other = index + delta;
  const page = draft.pages[index];
  draft.pages[index] = draft.pages[other];
  draft.pages[other] = page;
  index = other;
  edit();
}
function insert(copy: boolean) {
  const p = draft.pages[index];
  draft.pages.splice(index + 1, 0, {
    heading: copy ? p.heading : "",
    body: copy ? p.body : "",
    ruled: p.ruled,
  });
  index++;
  edit();
}
function browse(selected: number) {
  side = selected;
  const pair = order[side];
  if (pair[0] || pair[1]) index = (pair[0] || pair[1]) - 1;
  refresh(false);
}
function Workspace() {
  revision.value;
  const p = draft.pages[index],
    count = draft.pages.length;
  const size = dimensions(settings(draft));
  const w = draft.booklet ? 297 : size.width;
  const ratio = turns % 2 ? size.height / w : w / size.height;
  const narrow = screen.width < 760;
  const width = Math.floor(
    Math.min(
      narrow ? screen.width - 44 : screen.width - 440,
      Math.max(
        260,
        screen.height -
          230 -
          (narrow ? 58 : 0) -
          (status.value || confirm.value ? 66 : 0),
      ) * ratio,
    ),
  );
  const pair = order[side];
  return (
    <main className={theme.className()} style={theme.style()} onFrame={frame}>
      <div className="desk">
        <header className="row bar">
          <div className="mark">
            <Sheet size={22} />
          </div>
          <strong className="title">Print</strong>
          {outputButton("Export PDF", !image, () => output(false), "primary")}
          {outputButton(
            "Print…",
            !image,
            () => {
              confirm.value = "print";
            },
            "",
          )}
        </header>
        {confirm.value ? (
          <div className="row notice">
            <span className="grow">
              {confirm.value === "print"
                ? "Send all " + order.length + " sides to the default printer?"
                : "Delete page " + (index + 1) + "?"}
            </span>
            <button
              onClick={() => {
                confirm.value = "";
              }}
            >
              Cancel
            </button>
            <button
              className="primary"
              onClick={() => {
                if (confirm.value === "print") output(true);
                else {
                  draft.pages.splice(index, 1);
                  index = Math.min(index, draft.pages.length - 1);
                  edit();
                }
              }}
            >
              {confirm.value === "print" ? "Send to printer" : "Delete"}
            </button>
          </div>
        ) : null}
        {warning.value ? <div className="notice">{warning.value}</div> : null}
        {status.value ? <div className="notice">{status.value}</div> : null}
        {narrow ? (
          <div className="row group tabs">
            <button
              className={showProof.value ? "choice" : "active"}
              onClick={() => {
                showProof.value = false;
              }}
            >
              Edit pages
            </button>
            <button
              className={showProof.value ? "active" : "choice"}
              onClick={() => {
                showProof.value = true;
              }}
            >
              Preview
            </button>
          </div>
        ) : null}
        <div className="work">
          <section className={narrow && showProof.value ? "hidden" : "panel"}>
            <div className="row">
              <strong className="grow">
                Page {index + 1} of {count}
              </strong>
              <button
                disabled={!index}
                onClick={() => {
                  index--;
                  refresh(true);
                }}
              >
                Previous
              </button>
              <button
                disabled={index + 1 === count}
                onClick={() => {
                  index++;
                  refresh(true);
                }}
              >
                Next
              </button>
            </div>
            <input
              aria-label="Heading"
              placeholder="Heading"
              value={p.heading}
              onInput={(v) => {
                p.heading = v;
                edit();
              }}
            />
            <textarea
              aria-label="Page text"
              rows={5}
              placeholder="Type or paste page text"
              value={p.body}
              onInput={(v) => {
                p.body = v;
                edit();
              }}
            />
            <div className="row group">
              {choice("Plain", !p.ruled, () => (p.ruled = false))}
              {choice("Ruled", p.ruled, () => (p.ruled = true))}
            </div>
            <div className="row">
              <button disabled={count >= 2048} onClick={() => insert(false)}>
                Add page
              </button>
              <button disabled={count >= 2048} onClick={() => insert(true)}>
                Duplicate
              </button>
              <button
                disabled={count === 1}
                onClick={() => {
                  confirm.value = "delete";
                }}
              >
                Delete
              </button>
            </div>
            {count > 1 ? (
              <div className="row">
                <span className="grow">Move page</span>
                <button disabled={!index} onClick={() => move(-1)}>
                  Earlier
                </button>
                <button disabled={index === count - 1} onClick={() => move(1)}>
                  Later
                </button>
              </div>
            ) : null}
            <strong className="section">Page setup</strong>
            <div className="row group">
              {choice(
                "Single pages",
                !draft.booklet,
                () => (draft.booklet = false),
              )}
              {choice(
                "Folded booklet",
                draft.booklet,
                () => (draft.booklet = true),
              )}
            </div>
            {draft.booklet ? (
              <div className="help">
                A5 pages on A4 • Print double-sided, flip on the short edge,
                then fold down the centre.
              </div>
            ) : (
              <div className="stack">
                {paperChoices(
                  draft.paper,
                  (paper) => {
                    draft.paper = paper;
                    edit();
                  },
                  "row group",
                  "active",
                  "choice",
                )}
                <div className="row group">
                  {choice(
                    "Portrait",
                    !draft.landscape,
                    () => (draft.landscape = false),
                  )}
                  {choice(
                    "Landscape",
                    draft.landscape,
                    () => (draft.landscape = true),
                  )}
                </div>
              </div>
            )}
            <div className="row">
              <span className="grow">Margins</span>
              <button
                aria-label="Reduce margins"
                disabled={draft.margin <= 5}
                onClick={() => {
                  draft.margin--;
                  edit();
                }}
              >
                −
              </button>
              <strong>{draft.margin} mm</strong>
              <button
                aria-label="Increase margins"
                disabled={draft.margin >= 30}
                onClick={() => {
                  draft.margin++;
                  edit();
                }}
              >
                +
              </button>
            </div>
          </section>
          <section className={narrow && !showProof.value ? "hidden" : "proof"}>
            <div className="row">
              <strong className="grow">Print preview</strong>
              {rotationControls(
                "Rotate preview left",
                "Rotate preview right",
                (delta) => {
                  turns = (turns + delta + 4) % 4;
                  refresh(false);
                },
                "choice",
              )}
              <span className="help">
                {w} × {size.height} mm
              </span>
            </div>
            <div
              className="stage"
              style={"min-height:" + Math.floor(width / ratio) + "px;"}
            >
              {image ? (
                proofImage(
                  image,
                  "Sheet preview",
                  "sheet",
                  "width:" +
                    width +
                    "px;height:" +
                    Math.floor(width / ratio) +
                    "px;",
                )
              ) : (
                <span>
                  Preview unavailable. Shorten the heading or split the text
                  across pages.
                </span>
              )}
            </div>
            {draft.booklet ? (
              <div className="row center">
                {pair.map((n) =>
                  n ? (
                    <button
                      className={n === index + 1 ? "active" : "choice"}
                      onClick={() => {
                        index = n - 1;
                        refresh(true);
                      }}
                    >
                      Page {n}
                    </button>
                  ) : (
                    <span className="help">Blank</span>
                  ),
                )}
              </div>
            ) : null}
            {navigation({
              index: side,
              count: order.length,
              select: browse,
              row: "row center",
              button: "",
              previous: "Back",
              next: "Next",
              caption: draft.booklet
                ? "Sheet " +
                  (Math.floor(side / 2) + 1) +
                  " of " +
                  order.length / 2 +
                  (side % 2 ? " · Back" : " · Front")
                : "Page " + (side + 1) + " of " + count,
            })}
          </section>
        </div>
      </div>
    </main>
  );
}
refresh(true);
const render = createRoot(Workspace);
export default (
  <window title="Kryon Print" w={1100} h={780}>
    {render()}
  </window>
);
