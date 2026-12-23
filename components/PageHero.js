import Breadcrumb from "./Breadcrumb";

// Dark page header used by inner pages: breadcrumb, eyebrow, serif title and lead text on the radial background.
// image: optional photo shown faintly behind the text (category pages).
export default function PageHero({ crumbs, eyebrow, title, intro, image, children }) {
  return (
    <>
      <Breadcrumb items={crumbs} dark />
      <section className="hero-bg on-dark relative isolate overflow-hidden">
        {image && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-900/40 via-ink-900/70 to-ink-950" aria-hidden="true" />
          </>
        )}
        <div className="wrap pb-20 pt-14 text-center sm:pb-24 sm:pt-20">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1 className="h1 mx-auto mt-5 max-w-[860px]">{title}</h1>
          {intro && <p className="lead mx-auto">{intro}</p>}
          {children}
        </div>
      </section>
    </>
  );
}
