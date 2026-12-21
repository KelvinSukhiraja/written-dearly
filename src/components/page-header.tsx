export function PageHeader({
  title,
  description,
  divider = true,
}: {
  title: string;
  description?: string;
  /** Off where tabs sit straight under the header and draw their own line. */
  divider?: boolean;
}) {
  return (
    <div data-reveal className={`workspace-page-header ${divider ? "border-b border-border pb-6" : "pb-1"}`}>
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      {description ? (
        <p className="mt-2 max-w-2xl text-[15px] leading-7 text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}
