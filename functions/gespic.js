import * as cheerio from "cheerio";

const limpiar = (s) => (s || "").replace(/\s+/g, " ").trim();
const num = (s) => {
  const n = parseInt(limpiar(s), 10);
  return Number.isNaN(n) ? 0 : n;
};

function absoluta(src, base) {
  if (!src) return null;
  try {
    return new URL(src, base).href;
  } catch {
    return null;
  }
}

function escudo($, el, base) {
  const img = $(el).find("img").first();
  return absoluta(img.attr("src"), base);
}

// Columnas de cada fila de .table-rank (según la última fila de la cabecera):
// 0 pos · 1 escudo · 2 equipo · PJ/PG/PE/PP total · casa · fuera · GF · GC · DIF · [S sanción] · Pts
// Las columnas finales se localizan por su nombre: la federación añadió la columna "S" y desplazó "Pts".
function indicesColumnas($) {
  const cab = $("table.table-rank thead tr").last().children().map((_, th) => limpiar($(th).text()).toUpperCase()).get();
  const ultimo = (nombre, porDefecto) => {
    const i = cab.lastIndexOf(nombre);
    return i >= 0 ? i : porDefecto;
  };
  return {
    pj: 3, g: 4, e: 5, p: 6,
    gf: ultimo("GF", 15),
    gc: ultimo("GC", 16),
    dif: ultimo("DIF", 17),
    pts: ultimo("PTS", cab.length ? cab.length - 1 : 18),
  };
}

export function parseClasificacion(html, base) {
  const $ = cheerio.load(html);
  const col = indicesColumnas($);
  const filas = [];
  $("table.table-rank tbody tr").each((_, tr) => {
    const td = $(tr).children("td");
    if (td.length <= col.pts) return;
    const equipo = limpiar($(td[2]).text());
    if (!equipo) return;
    filas.push({
      posicion: num($(td[0]).text()),
      equipo,
      escudo: escudo($, td[1], base),
      pj: num($(td[col.pj]).text()),
      g: num($(td[col.g]).text()),
      e: num($(td[col.e]).text()),
      p: num($(td[col.p]).text()),
      gf: num($(td[col.gf]).text()),
      gc: num($(td[col.gc]).text()),
      dif: num($(td[col.dif]).text()),
      pts: num($(td[col.pts]).text()),
    });
  });
  return filas;
}

// Página "calendari": una tabla .table-matchday por jornada.
// Columnas de cada fila: 0 local · 1 escudo local · 2 resultado/fecha/campo · 3 escudo visitante · 4 visitante
export function parseCalendario(html, base) {
  const $ = cheerio.load(html);
  const jornadas = [];
  $("table.table-matchday").each((_, tabla) => {
    const cabecera = limpiar($(tabla).find("thead th").first().text());
    const m = cabecera.match(/Jornada\s+(\d+)(?:\s*\((\d{2}-\d{2}-\d{4})\))?/i);
    if (!m) return;
    const partidos = [];
    $(tabla).find("tbody tr").each((_, tr) => {
      const td = $(tr).children("td");
      if (td.length < 5) return;
      const local = limpiar($(td[0]).text());
      const visitante = limpiar($(td[4]).text());
      if (!local || !visitante) return;
      const marcador = limpiar($(td[2]).find(".match-score").text());
      partidos.push({
        local,
        visitante,
        escudoLocal: escudo($, td[1], base),
        escudoVisitante: escudo($, td[3], base),
        resultado: /^\d+\s*-\s*\d+$/.test(marcador) ? marcador.replace(/\s/g, "") : null,
        fecha: limpiar($(td[2]).find(".match-schedule").text()),
        campo: limpiar($(td[2]).find(".match-field").text()).replace(/^Camp\s*/i, ""),
      });
    });
    jornadas.push({ numero: Number(m[1]), fecha: m[2] || null, partidos });
  });
  return jornadas.sort((a, b) => a.numero - b.numero);
}

export function parseJornada(html, base) {
  const $ = cheerio.load(html);
  const tabla = $("table.table-matchday").first();
  if (!tabla.length) return null;
  const titulo = limpiar(tabla.find("thead").first().find("th").first().text());
  const partidos = [];
  tabla.find("tbody tr").each((_, tr) => {
    const td = $(tr).children("td");
    if (td.length < 4) return;
    const local = limpiar($(td[0]).find("a").first().text() || $(td[0]).text());
    const visitante = limpiar($(td[2]).find("a").first().text() || $(td[2]).text());
    if (!local || !visitante) return;
    const resultado = limpiar($(td[1]).text());
    partidos.push({
      local,
      visitante,
      escudoLocal: escudo($, td[0], base),
      escudoVisitante: escudo($, td[2], base),
      resultado: /^\d+\s*-\s*\d+$/.test(resultado) ? resultado.replace(/\s/g, "") : null,
      fecha: limpiar($(td[3]).text()),
    });
  });
  return { titulo, partidos };
}
