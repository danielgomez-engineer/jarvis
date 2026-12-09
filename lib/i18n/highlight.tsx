// JV-1: texts with a name inside ("{title} eliminada") where the name must stand out.
// Instead of wrapping it in «», it goes in its own <span> with a weight or a color.
// "{title} eliminada" + "Clase" → <><span class="font-semibold">Clase</span> eliminada</>
export function highlight(template: string, key: string, value: string, className = "font-semibold") {
  // JV-3: only at the first {key}, the one from es.ts. A later one came in with the person's text
  // ("{title} movida a {destination}" with an area called "{title}"): split() cut there and dropped the rest
  const token = `{${key}}`;
  const at = template.indexOf(token);
  const before = at < 0 ? template : template.slice(0, at);
  const after = at < 0 ? "" : template.slice(at + token.length);

  return (
    <>
      {before}
      <span className={className}>{value}</span>
      {after}
    </>
  );
}
