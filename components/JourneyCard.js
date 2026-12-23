import ImageSwitcher from "./ImageSwitcher";

// One step, styled like engagengrow's numbered ".steps": a top line, a large serif number, a title, then the photo and text.
function Step({ num, title, images, text, final }) {
  return (
    <li className={`border-t pt-7 ${final ? "border-peacock-500" : "border-line"}`}>
      <div className="flex items-baseline gap-4">
        <span className={`font-serif text-[48px] font-normal leading-none ${final ? "text-peacock-500" : "text-peacock-500/45"}`} aria-hidden="true">{num}</span>
        <h4 className="font-serif text-[21px] font-medium text-ink">{title}</h4>
      </div>
      <div className="mt-5">
        {images?.length ? (
          <ImageSwitcher images={images} label={title} highlight={final} />
        ) : (
          <div className="shot flex aspect-[4/3] items-center justify-center text-sm text-ink-muted">Coming soon</div>
        )}
      </div>
      {text && <p className={`mt-5 text-[14.5px] leading-relaxed ${final ? "text-ink-soft" : "text-ink-muted"}`}>{text}</p>}
    </li>
  );
}

// The transformation: what the client asked for, how Vinay customised it, and the finished piece.
export default function JourneyCard({ journey }) {
  return (
    <article>
      <header className="text-center">
        <span className="eyebrow">{journey.category}</span>
        <h3 className="mt-3 text-[30px] sm:text-[34px]">{journey.title}</h3>
      </header>
      <ol className="mt-12 grid list-none gap-10 md:grid-cols-3">
        <Step num="01" title="The request" images={journey.requestImages} text={journey.requestText} />
        <Step num="02" title="Vinay's customisation" images={journey.customImages} text={journey.customNote} />
        <Step num="03" title="The final piece" images={journey.finalImages} text={journey.finalNote} final />
      </ol>
    </article>
  );
}
