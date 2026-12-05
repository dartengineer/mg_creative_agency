/** Renders text with any URLs turned into safe external links. */
export function Linkify({ text }: { text: string }) {
  if (!text) return <span className="text-ink/35">Not provided</span>;
  return (
    <span className="whitespace-pre-line [overflow-wrap:anywhere]">
      {text.split(/(\s+)/).map((p, i) =>
        /^(https?:\/\/|www\.)\S+$|^[\w-]+(\.[\w-]+)+\/\S*$/i.test(p) ? (
          <a key={i} href={/^https?:\/\//i.test(p) ? p : `https://${p}`} target="_blank" rel="noreferrer noopener" className="font-medium text-brand-700 underline underline-offset-2">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </span>
  );
}
