interface SectionHeadingProps {
  id: string;
  index: string;
  title: string;
}

export function SectionHeading({ id, index, title }: SectionHeadingProps) {
  return (
    <div className="mb-6 sm:mb-8 flex items-baseline gap-4">
      <span className="font-mono-code text-sm sm:text-base font-medium text-[#7CFF3A] tabular-nums shrink-0">
        {index}
      </span>
      <h2
        id={id}
        className="font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-[1.06] font-semibold tracking-tight text-[#f1f3f5]"
      >
        {title}
      </h2>
    </div>
  );
}
