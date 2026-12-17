import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { image_path } from "@/environment";
import { useAppDispatch } from "@/redux/hooks";
import { toggleTheme } from "@/redux/slices/layoutSlice";
import { legalDocs } from "./legalData";

interface LegalPageProps {
  doc: keyof typeof legalDocs;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Terms of Service / Privacy Policy: sticky header, hero, table of contents and article. */
export default function LegalPage({ doc }: LegalPageProps) {
  const dispatch = useAppDispatch();
  const data = legalDocs[doc];
  const other = doc === "terms" ? { to: all_routes.privacyPolicy, label: "Privacy Policy" } : { to: all_routes.terms, label: "Terms of Service" };

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to={all_routes.index} className="flex items-center" aria-label="Dreams POS home">
            <span className="brand-word flex h-8">
              <img className="logo-for-light" src={`${image_path}/logo.png`} alt="" />
              <img className="logo-for-dark" src={`${image_path}/logo-white.png`} alt="" />
            </span>
          </Link>
          <nav className="ml-auto flex items-center gap-2" aria-label="Legal pages">
            <Link to={other.to} className="btn-soft hidden sm:inline-flex">{other.label}</Link>
            <Link to={all_routes.register} className="btn-soft"><i className="ti ti-arrow-left" />Back to sign up</Link>
            <button type="button" className="hdr-btn" aria-label="Toggle theme" onClick={() => dispatch(toggleTheme())}>
              <i className="ti ti-sun text-lg dark:hidden" /><i className="ti ti-moon hidden text-lg dark:block" />
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <section className="oc welcome overflow-hidden p-6 sm:p-8">
          <span className="welcome-orb" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center gap-5">
            <span className="hero-ico"><i className={`ti ${data.icon}`} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Legal</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">{data.lead} <span className="gold-text">{data.gold}</span></h1>
              <p className="mt-2 max-w-2xl text-sm text-muted">{data.intro}</p>
            </div>
            <span className="chip chip-muted"><i className="ti ti-calendar" />Last updated 1 November 2026</span>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
          {/* sticky lives on a plain wrapper: .oc sets position:relative, which would cancel it */}
          <div className="lg:sticky lg:top-24">
            <nav className="oc p-4" aria-label="On this page">
              <p className="px-2 pb-2 text-[10.5px] font-bold uppercase tracking-widest text-muted">On this page</p>
              <ol className="space-y-0.5">
                {data.sections.map((s, i) => (
                  <li key={s.id}><a href={`#${s.id}`} className="legal-toc-link"><span>{pad(i + 1)}</span>{s.title}</a></li>
                ))}
              </ol>
            </nav>
          </div>

          <article className="oc legal p-6 sm:p-9">
            {data.sections.map((s, i) => (
              <section key={s.id} id={s.id}>
                <h2><span>{pad(i + 1)}</span>{s.title}</h2>
                {s.blocks.map((b, k) =>
                  b.ul ? <ul key={k}>{b.ul.map((li) => <li key={li}>{li}</li>)}</ul> : <p key={k}>{b.p}</p>,
                )}
              </section>
            ))}
            <p className="mt-10 rounded-2xl bg-surface-2 p-4 text-xs text-muted">
              <i className="ti ti-info-circle mr-1" />This is template text for demonstration. Replace it with your own legal terms before you launch.
            </p>
          </article>
        </div>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        <p>
          © 2026 Dreams POS. All rights reserved.{" "}
          <Link to={all_routes.terms} className="font-semibold text-primary hover:underline">Terms</Link> ·{" "}
          <Link to={all_routes.privacyPolicy} className="font-semibold text-primary hover:underline">Privacy</Link>
        </p>
      </footer>
    </>
  );
}
