// Centred section title in engagengrow's style: eyebrow, serif heading with an italic accent, lead text.
export default function SectionHeading({ eyebrow, title, intro, id, as: Tag = "h2", className = "" }) {
  return (
    <div className={`text-center ${className}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <Tag id={id} className={`mx-auto max-w-[760px] ${Tag === "h1" ? "h1 mt-5" : "h2"}`}>{title}</Tag>
      {intro && <p className="lead mx-auto">{intro}</p>}
    </div>
  );
}
