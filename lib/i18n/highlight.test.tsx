// JV-2: a name inside a text goes in its own <span>, so it can stand out
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { highlight } from "@/lib/i18n/highlight";

// The HTML the browser would get
const html = (node: React.ReactNode) => renderToStaticMarkup(<>{node}</>);

describe("highlight", () => {
  it("puts the value in a bold <span> where its {key} was", () => {
    expect(html(highlight("{title} eliminada", "title", "Clase"))).toBe('<span class="font-semibold">Clase</span> eliminada');
    expect(html(highlight("Tarea creada en {area} · Sin fecha", "area", "Inglés"))).toBe(
      'Tarea creada en <span class="font-semibold">Inglés</span> · Sin fecha',
    );
  });

  it("uses another class when it gets one", () => {
    expect(html(highlight("¿Eliminar {title}?", "title", "Clase", "text-danger"))).toBe(
      '¿Eliminar <span class="text-danger">Clase</span>?',
    );
  });

  // The title is written by the person: if it were HTML, the page would run it
  it("shows a title with HTML as plain text", () => {
    expect(html(highlight("{title} eliminada", "title", '<img src=x onerror="alert(1)">'))).toBe(
      '<span class="font-semibold">&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</span> eliminada',
    );
  });

  // JV-3: "{title} movida a {destination}" with an area called "{title}": the area's name must not be cut off
  it("highlights only the first {key} and keeps the rest of the text", () => {
    expect(html(highlight("{title} movida a {title}", "title", "Clase"))).toBe(
      '<span class="font-semibold">Clase</span> movida a {title}',
    );
  });

  it("keeps the whole text and puts the name at the end when the text has no {key}", () => {
    expect(html(highlight("Tarea eliminada: ", "title", "Clase"))).toBe(
      'Tarea eliminada: <span class="font-semibold">Clase</span>',
    );
  });
});
