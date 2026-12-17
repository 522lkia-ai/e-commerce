import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Block, CtaData, Media, Pill, Rich, RowData } from "./types";

/* Renders a Reply's blocks with the template's .aib-* markup (assistant.js reply helpers). Text is always rendered as
   React text, so nothing from the user or the store is ever parsed as HTML. */

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Lead text. While `stream` is on, each word is wrapped in .aib-w with its index (word-by-word reveal). */
function RichText({ r, stream }: { r: Rich; stream: boolean }) {
  let i = 0;
  const words = (text: string, key: string): ReactNode =>
    !stream ? text : text.split(/(\s+)/).map((part, k) => {
      if (!part) return null;
      if (/^\s+$/.test(part)) return part;
      const style: Vars = { "--i": i++ };
      return <span key={key + k} className="aib-w" style={style}>{part}</span>;
    });
  return <>{r.map((seg, k) => (typeof seg === "string" ? <Fragment key={k}>{words(seg, `s${k}-`)}</Fragment> : <b key={k}>{words(seg.b, `b${k}-`)}</b>))}</>;
}

const PillView = ({ p }: { p: Pill }) => <span className={`aib-pill is-${p.kind}`}>{p.text}</span>;

function Thumb({ m }: { m: Media }) {
  if (m.src) return <img className={`aib-thumb${m.round ? " is-round" : ""}`} src={m.src} alt="" loading="lazy" />;
  return <span className={`aib-thumb is-ico tone-${m.tone}`}><i className={`ti ${m.icon}`}></i></span>;
}

function Row({ r }: { r: RowData }) {
  const inner = (
    <>
      {r.rank ? <span className="aib-rank">{r.rank}</span> : null}
      <Thumb m={r.media} />
      <span className="aib-row-main"><b>{r.title}</b>{r.sub ? <small>{r.sub}</small> : null}</span>
      {r.end ? <span className="aib-row-end">{typeof r.end === "string" ? r.end : <PillView p={r.end} />}</span> : null}
    </>
  );
  return r.href ? <Link className="aib-row" to={r.href}>{inner}</Link> : <div className="aib-row">{inner}</div>;
}

const Cta = ({ c }: { c: CtaData }) => <Link className="aib-cta" to={c.href}>{c.label}<i className={`ti ${c.icon}`}></i></Link>;

function Delta({ d }: { d: number | null }) {
  if (d === null) return <span className="aib-delta">New</span>;
  return <span className={`aib-delta ${d >= 0 ? "is-up" : "is-down"}`}><i className={`ti ti-trending-${d >= 0 ? "up" : "down"}`}></i>{Math.abs(d)}%</span>;
}

export function BlockView({ block, stream }: { block: Block; stream: boolean }) {
  switch (block.t) {
    case "lead": return <p className="aib-lead"><RichText r={block.r} stream={stream} /></p>;
    case "help": return <ul className="aib-help">{block.items.map((it, k) => <li key={k}><i className={`ti ${it.icon}`}></i>{it.text}</li>)}</ul>;
    case "stats": return (
      <div className="aib-stats">
        {block.items.map((s) => <div key={s.label} className="aib-stat"><small>{s.label}</small><b>{s.value}</b><Delta d={s.d} /></div>)}
      </div>
    );
    case "bars": return (
      <div className="aib-bars" role="img" aria-label="Revenue by day, last 7 days">
        {block.days.map((d, k) => {
          const style: Vars = { "--h": d.h + "%" };
          return <span key={k} className={`aib-bar${d.peak ? " is-peak" : ""}`} title={d.title}><span><i style={style}></i></span><small>{d.label}</small></span>;
        })}
      </div>
    );
    case "sub": return <p className="aib-sub">{block.text}</p>;
    case "list": return <div className="aib-list">{block.rows.map((r, k) => <Row key={k} r={r} />)}</div>;
    case "more": return <p className="aib-more">{block.text}</p>;
    case "cta": return <Cta c={block.cta} />;
    case "ctas": return <div className="aib-ctas">{block.items.map((c) => <Cta key={c.href} c={c} />)}</div>;
    case "tiles": return (
      <div className="aib-tiles">
        {block.items.map((t) => (
          <Link key={t.href} className={`aib-tile tone-${t.tone}`} to={t.href}>
            <span className="aib-tile-ico"><i className={`ti ${t.icon}`}></i></span><b>{t.n}</b><small>{t.label}</small>
          </Link>
        ))}
      </div>
    );
    case "prod": return (
      <div className="aib-prod">
        <Thumb m={block.media} />
        <div className="aib-row-main"><b>{block.name}</b><small>{block.meta}</small></div>
        <PillView p={block.pill} />
      </div>
    );
    case "outlets": return (
      <div className="aib-outlets">
        {block.items.map((o) => (
          <div key={o.name} className="aib-outlet">
            <span><i className={`ti ${o.icon}`}></i>{o.name}</span><b>{o.n}</b>
            <span className="aib-meter"><i style={{ width: o.w + "%" }}></i></span>
          </div>
        ))}
      </div>
    );
    case "order": return (
      <div className="aib-order">
        <div className="aib-order-head"><span>#{block.id}</span><PillView p={block.pill} /></div>
        <div className="aib-list">{block.rows.map((r, k) => <Row key={k} r={r} />)}</div>
        {block.more ? <p className="aib-more">{block.more}</p> : null}
        <div className="aib-order-total"><span>Total · {block.pay}</span><b>{block.total}</b></div>
      </div>
    );
  }
}
