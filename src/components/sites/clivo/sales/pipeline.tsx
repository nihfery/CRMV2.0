"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { useCRM } from "../crm";
import { Avatar, Icon, PageHeader, Tabs } from "../ui";
import {
  cash,
  changeStage,
  compact,
  companyName,
  downloadRows,
  isOpen,
  openStates,
  productOf,
  shortDate,
  stageOf,
  sum,
  weighted,
  type Deal,
} from "./model";
import {
  Action,
  Chip,
  Column,
  Empty,
  Metric,
  NumberReveal,
  Owner,
  ProductIcon,
  Search,
  Tag,
} from "./parts";

export function Pipeline() {
  const { data, sub, open, query, replaceQuery } = useCRM();
  const list = sub === "list";
  const deals = data.deals.filter(isOpen);
  const search = (query.get("q") ?? "").trim().toLowerCase();
  const owner = query.get("owner") || "all";
  const account = query.get("account");
  const matches = deals.filter(
    (d) =>
      (!account || d.account === account) &&
      (owner === "all" || owner === d.owner) &&
      [d.name, companyName(data, d.account), productOf(d.product).name].some((value) =>
        value.toLowerCase().includes(search),
      ),
  );
  const stage = query.get("stage") || "all";
  const sort = query.get("sort") || "value";
  const rows = matches
    .filter((d) => stage === "all" || d.stage === stage)
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "close") return a.close - b.close;
      if (sort === "stage") return stageOf(b.stage).odds - stageOf(a.stage).odds;
      return b.value - a.value;
    });
  const clear = () => replaceQuery({ account: null, owner: null, stage: null, q: null });
  const setSort = (key: string) => replaceQuery({ sort: key === "value" ? null : key });
  const toolbar = (
    <div className="s-toolbar">
      <Search placeholder="Search deal, company, product" />
      <div className="s-chips" role="group" aria-label="Owner">
        <Chip
          active={owner === "all"}
          value="Everyone"
          onClick={() => replaceQuery({ owner: null })}
        />
        {data.team
          .filter((m) => m.quota > 0)
          .map((m) => (
            <Chip
              key={m.id}
              active={m.id === owner}
              value={m.name.split(" ")[0]}
              image={m.photo}
              onClick={() => replaceQuery({ owner: m.id })}
            />
          ))}
      </div>
      {account && (
        <button
          type="button"
          className="s-chip"
          aria-pressed="true"
          onClick={() => replaceQuery({ account: null })}
        >
          <Icon name="building" size={15} />
          {companyName(data, account)}
          <Icon name="close" size={14} />
        </button>
      )}
      <i className="s-flex-spacer" />
      {list ? (
        <Action
          icon="download"
          onClick={() =>
            downloadRows(
              "clivo-pipeline",
              ["Deal", "Company", "Stage", "Value", "Weighted", "Close"],
              rows.map((d) => [
                d.name,
                companyName(data, d.account),
                stageOf(d.stage).name,
                d.value,
                weighted(d),
                shortDate(d.close, true),
              ]),
            )
          }
        >
          Export
        </Action>
      ) : (
        <span className="s-drag-hint">
          <Icon name="drag" size={14} />
          Drag a card, or focus it and press ← →
        </span>
      )}
    </div>
  );
  return (
    <div className="page sales-page">
      <PageHeader
        title="Pipeline"
        back="/clivo/overview"
        metrics={
          <div className="s-metrics">
            <Metric icon="funnel" label="Open" detail="deals">
              <NumberReveal value={deals.length} />
            </Metric>
            <Metric icon="barChart" label="Total" detail="in pipeline">
              <NumberReveal value={sum(deals)} format={compact} />
            </Metric>
            <Metric icon="target" label="Weighted by" detail="stage odds">
              <NumberReveal value={deals.reduce((n, d) => n + weighted(d), 0)} format={compact} />
            </Metric>
          </div>
        }
      >
        <Action icon="plus" primary onClick={() => open("new-deal")}>
          New deal
        </Action>
      </PageHeader>
      <Tabs
        active={list ? "/clivo/pipeline/list" : "/clivo/pipeline/board"}
        items={[
          { label: "Board", href: "/clivo/pipeline/board" },
          { label: "List", href: "/clivo/pipeline/list" },
        ]}
      />
      {list ? (
        <section className="card">
          {toolbar}
          <div className="s-chips s-stages" role="group" aria-label="Stage">
            <Chip
              active={stage === "all"}
              value="All stages"
              count={matches.length}
              onClick={() => replaceQuery({ stage: null })}
            />
            {openStates.map((s) => (
              <Chip
                key={s.id}
                active={s.id === stage}
                value={s.name}
                count={matches.filter((d) => d.stage === s.id).length}
                onClick={() => replaceQuery({ stage: s.id })}
              />
            ))}
          </div>
          <div className="s-table-wrap">
            <table className="s-table">
              <thead>
                <tr>
                  <Column label="Deal" sortKey="name" ascending current={sort} onSort={setSort} />
                  <Column label="Company" />
                  <Column label="Stage" sortKey="stage" current={sort} onSort={setSort} />
                  <Column label="Owner" />
                  <Column label="Close" sortKey="close" ascending current={sort} onSort={setSort} />
                  <Column label="Value" numeric sortKey="value" current={sort} onSort={setSort} />
                  <Column label="Weighted" numeric />
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} onClick={() => open("deal", d.id)}>
                    <td className="s-main">
                      <div className="s-cell">
                        <ProductIcon id={d.product} />
                        <span className="s-cell-text">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              open("deal", d.id);
                            }}
                          >
                            <b>{d.name}</b>
                          </button>
                          <small>{productOf(d.product).name}</small>
                        </span>
                      </div>
                    </td>
                    <td className="s-sub">{companyName(data, d.account)}</td>
                    <td className="s-mobile-tag">
                      <Tag>{stageOf(d.stage).name}</Tag>
                    </td>
                    <td>
                      <Owner id={d.owner} />
                    </td>
                    <td className="s-muted">{shortDate(d.close, true)}</td>
                    <td className="right s-end">{cash(d.value)}</td>
                    <td className="right s-muted">{cash(weighted(d))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && (
            <Empty
              icon="funnel"
              title="No deals match"
              detail="Try another stage, or clear the filters."
            >
              <Action onClick={clear}>Clear filters</Action>
            </Empty>
          )}
        </section>
      ) : (
        <>
          {toolbar}
          {matches.length ? (
            <Board deals={matches} />
          ) : (
            <div className="card">
              <Empty
                icon="funnel"
                title="No open deals match"
                detail="Clear the filters to see the whole pipeline."
              >
                <Action onClick={clear}>Clear filters</Action>
              </Empty>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type Drag = { deal: Deal; x: number; y: number; width: number; height: number; over?: string };
function CardBody({ deal }: { deal: Deal }) {
  const { data } = useCRM();
  const owner = data.team.find((m) => m.id === deal.owner);
  return (
    <>
      <div className="s-pcard-top">
        <ProductIcon id={deal.product} />
        <span className="s-cell-text">
          <b>{deal.name}</b>
          <small>{companyName(data, deal.account)}</small>
        </span>
      </div>
      <div className="s-pcard-foot">
        <b>{cash(deal.value)}</b>
        <small>
          <Icon name="calendar" size={12} />
          {shortDate(deal.close)}
        </small>
        {owner && <Avatar name={owner.name} src={owner.photo} size={28} />}
      </div>
    </>
  );
}
function Board({ deals }: { deals: Deal[] }) {
  const { data, open, update, toast } = useCRM();
  const [drag, setDrag] = useState<Drag | null>(null);
  const cancelledClick = useRef(false);
  const release = useRef<(() => void) | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const oldRects = useRef(new Map<string, DOMRect>());
  const movingId = useRef("");
  useEffect(() => () => release.current?.(), []);
  useLayoutEffect(() => {
    if (
      document.documentElement.dataset.motion === "calm" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      oldRects.current.clear();
      return;
    }
    board.current?.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
      const old = oldRects.current.get(el.dataset.card ?? "");
      if (!old) return;
      const next = el.getBoundingClientRect(),
        x = old.left - next.left,
        y = old.top - next.top;
      const shift = "translate(" + x + "px," + y + "px)";
      if (el.dataset.card === movingId.current) {
        el.animate(
          [
            {
              transform: shift + " rotate(2.5deg) scale(1.04)",
              easing: "cubic-bezier(.16,1,.3,1)",
            },
            { offset: 0.55, transform: "none" },
            { offset: 0.7, transform: "scale(1.04,.94)" },
            { offset: 0.84, transform: "scale(.99,1.02)" },
            { transform: "none" },
          ],
          { duration: 920 },
        );
      } else if (Math.abs(x) + Math.abs(y) > 1) {
        el.animate([{ transform: shift }, { transform: "none" }], {
          duration: 500,
          easing: "cubic-bezier(.16,1,.3,1)",
        });
      }
    });
    oldRects.current.clear();
  }, [data.deals]);
  function move(deal: Deal, stage: string, start?: DOMRect) {
    if (!stage || stage === deal.stage) return;
    movingId.current = deal.id;
    board.current
      ?.querySelectorAll<HTMLElement>("[data-card]")
      .forEach((el) => oldRects.current.set(el.dataset.card ?? "", el.getBoundingClientRect()));
    if (start) oldRects.current.set(deal.id, start);
    update((s) => changeStage(s, deal.id, stage));
    toast(
      deal.name +
        (stage === "won"
          ? " won — " + cash(deal.value)
          : stage === "lost"
            ? " marked lost"
            : " → " + stageOf(stage).name),
      () => update((s) => changeStage(s, deal.id, deal.stage)),
    );
  }
  function begin(event: ReactPointerEvent<HTMLElement>, deal: Deal) {
    if (event.button !== 0 || !event.isPrimary) return;
    release.current?.();
    cancelledClick.current = false;
    const startX = event.clientX,
      startY = event.clientY,
      rect = event.currentTarget.getBoundingClientRect();
    const touch = event.pointerType !== "mouse";
    let active = false,
      over = "",
      timer: ReturnType<typeof setTimeout> | undefined;
    const beginDrag = () => {
      active = true;
      cancelledClick.current = true;
      setDrag({ deal, x: rect.x, y: rect.y, width: rect.width, height: rect.height });
    };
    if (touch) timer = setTimeout(beginDrag, 350);
    function pointerMove(e: PointerEvent) {
      const dx = e.clientX - startX,
        dy = e.clientY - startY;
      if (!active && Math.hypot(dx, dy) < 5) return;
      if (!active && touch) {
        stop();
        return;
      }
      if (!active) beginDrag();
      if (e.cancelable) e.preventDefault();
      over =
        document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-sales-drop]")
          ?.dataset.salesDrop ?? "";
      setDrag({
        deal,
        x: rect.x + dx,
        y: rect.y + dy,
        width: rect.width,
        height: rect.height,
        over,
      });
      const b = board.current?.getBoundingClientRect();
      if (board.current && b && board.current.scrollWidth > b.width) {
        if (e.clientX < b.left + 34) board.current.scrollLeft -= 14;
        if (e.clientX > b.right - 34) board.current.scrollLeft += 14;
      }
    }
    function stop() {
      clearTimeout(timer);
      document.removeEventListener("pointermove", pointerMove);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", stop);
      document.removeEventListener("touchmove", touchMove);
      release.current = null;
      setDrag(null);
    }
    function touchMove(e: TouchEvent) {
      if (active && e.cancelable) e.preventDefault();
    }
    function up(e: PointerEvent) {
      if (active && over)
        move(
          deal,
          over,
          new DOMRect(
            rect.x + e.clientX - startX,
            rect.y + e.clientY - startY,
            rect.width,
            rect.height,
          ),
        );
      stop();
    }
    release.current = stop;
    document.addEventListener("pointermove", pointerMove, { passive: false });
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", stop);
    document.addEventListener("touchmove", touchMove, { passive: false });
  }
  return (
    <>
      <div className="s-pboard" ref={board}>
        {openStates.map((s, index) => {
          const column = deals.filter((d) => d.stage === s.id).sort((a, b) => b.value - a.value);
          return (
            <section
              key={s.id}
              data-sales-drop={s.id}
              className={"s-pcol" + (drag?.over === s.id ? " hovered" : "")}
              aria-label={s.name + ", " + column.length + " deals"}
            >
              <header>
                <i data-stage={s.id} />
                <b>{s.name}</b>
                <span className="s-badge">{column.length}</span>
                <strong>
                  <NumberReveal value={sum(column)} format={compact} duration={800} />
                </strong>
              </header>
              {column.map((d) => (
                <article
                  key={d.id}
                  tabIndex={0}
                  data-card={d.id}
                  aria-label={
                    d.name +
                    ", " +
                    companyName(data, d.account) +
                    ", " +
                    cash(d.value) +
                    ". Enter opens; left and right arrows move the stage."
                  }
                  className={
                    "s-pcard rail-" +
                    productOf(d.product).tone +
                    (drag?.deal.id === d.id ? " lifted" : "")
                  }
                  onPointerDown={(e) => begin(e, d)}
                  onClick={() => {
                    if (!cancelledClick.current) open("deal", d.id);
                    cancelledClick.current = false;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      open("deal", d.id);
                    }
                    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                      e.preventDefault();
                      const next = openStates[index + (e.key === "ArrowRight" ? 1 : -1)];
                      if (next) {
                        move(d, next.id);
                        requestAnimationFrame(() =>
                          board.current
                            ?.querySelector<HTMLElement>('[data-card="' + d.id + '"]')
                            ?.focus(),
                        );
                      }
                    }
                  }}
                >
                  <CardBody deal={d} />
                </article>
              ))}
              {!column.length && <p>Drop a deal here</p>}
              <button
                type="button"
                className="s-add-card"
                onClick={() => open("new-deal", undefined, { stage: s.id })}
              >
                <Icon name="plus" size={14} />
                Add
              </button>
            </section>
          );
        })}
      </div>
      {drag &&
        createPortal(
          <>
            <div
              className={"s-pcard s-ghost rail-" + productOf(drag.deal.product).tone}
              style={{ left: drag.x, top: drag.y, width: drag.width, height: drag.height }}
            >
              <CardBody deal={drag.deal} />
            </div>
            <div className="s-drop-dock">
              {["won", "lost"].map((s) => (
                <div key={s} data-sales-drop={s} className={drag.over === s ? "hovered " + s : s}>
                  <Icon name={s === "won" ? "award" : "x"} size={18} />
                  Drop to mark {s}
                </div>
              ))}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
