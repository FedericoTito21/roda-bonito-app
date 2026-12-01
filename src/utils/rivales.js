import { getActas } from "../data/actasStore";
import { esPropio, slugEquipo } from "./liga";

// Dos slugs son del mismo equipo si coinciden o uno es el nombre abreviado del otro
// ("tecnocasa" ~ "tecnocasa-delta-montajes").
export const mismoSlug = (a, b) => a === b || a.startsWith(`${b}-`) || b.startsWith(`${a}-`);

const fechaActa = (f) => f.split("/").reverse().join("-");

// Un jugador puede aparecer con nombre completo en un acta y abreviado en otra.
function mismoJugador(a, b) {
  const [corto, largo] = a.length <= b.length ? [a, b] : [b, a];
  return corto.length >= 2 && corto.every((t) => largo.includes(t));
}

function fichaDe(plantilla, nombre) {
  const tokens = slugEquipo(nombre).split("-");
  let ficha = plantilla.find((p) => mismoJugador(p.tokens, tokens));
  if (!ficha) {
    ficha = { nombre, tokens, dorsales: [], pj: 0, goles: 0, amarillas: 0, rojas: 0, sinJugar: 0 };
    plantilla.push(ficha);
  }
  if (tokens.length > ficha.tokens.length) {
    ficha.nombre = nombre;
    ficha.tokens = tokens;
  }
  return ficha;
}

// Plantilla, cuerpo técnico y partidos contra Roda Bonito de un equipo,
// acumulados a partir de las actas transcritas.
export function perfilDesdeActas(slug, todas = getActas()) {
  const partidos = [];
  const plantilla = [];
  let nombre = null;
  let staff = null;

  const actas = Object.entries(todas).sort(([, a], [, b]) => (fechaActa(a.fecha) < fechaActa(b.fecha) ? -1 : 1));
  for (const [eventoId, acta] of actas) {
    const lado = [acta.local, acta.visitante].find((eq) => !esPropio(eq.nombre) && mismoSlug(slugEquipo(eq.nombre), slug));
    if (!lado) continue;
    const roda = lado === acta.local ? acta.visitante : acta.local;
    nombre = lado.nombre;
    staff = { delegado: lado.delegado, entrenador: lado.entrenador };
    partidos.push({
      eventoId,
      jornada: acta.jornada,
      fecha: acta.fecha,
      campo: acta.campo,
      local: acta.local.nombre,
      visitante: acta.visitante.nombre,
      resultado: `${acta.local.goles}-${acta.visitante.goles}`,
      golesEquipo: lado.goles,
      golesRoda: roda.goles,
    });
    for (const j of lado.jugadores) {
      const f = fichaDe(plantilla, j.nombre);
      if (!f.dorsales.includes(j.dorsal)) f.dorsales.push(j.dorsal);
      f.pj += 1;
      f.goles += j.goles || 0;
      f.amarillas += j.amarillas || 0;
      f.rojas += j.rojas || 0;
    }
    for (const n of lado.noJugaron || []) fichaDe(plantilla, n).sinJugar += 1;
  }

  plantilla.sort((a, b) => b.goles - a.goles || b.pj - a.pj || a.nombre.localeCompare(b.nombre));
  return { nombre, staff, partidos, plantilla };
}

// Partidos de un equipo en una competición de la federación, con el resultado desde su punto de vista.
export function partidosDeEquipo(comp, slug) {
  const lista = [];
  for (const j of comp.jornadas || []) {
    for (const p of j.partidos) {
      const local = mismoSlug(slugEquipo(p.local), slug);
      if (!local && !mismoSlug(slugEquipo(p.visitante), slug)) continue;
      let r = null;
      if (p.resultado) {
        const [gl, gv] = p.resultado.split("-").map(Number);
        const [gf, gc] = local ? [gl, gv] : [gv, gl];
        r = { gf, gc, letra: gf > gc ? "V" : gf === gc ? "E" : "D" };
      }
      lista.push({
        jornada: j.numero,
        fecha: p.fecha || j.fecha,
        campo: p.campo,
        local,
        rival: local ? p.visitante : p.local,
        escudoRival: local ? p.escudoVisitante : p.escudoLocal,
        resultado: r,
      });
    }
  }
  return lista;
}
