import { useSyncExternalStore } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { ACTAS as SEMILLA } from "./actas";

// Actas oficiales, indexadas por id de evento. Viven en Firestore (colección "actas");
// mientras la colección esté vacía se usan las transcritas en actas.js, que además
// sirven para la importación inicial desde Admin.
let actas = SEMILLA;
let enFirestore = false;
let unsub = null;
const suscriptores = new Set();

function escuchar() {
  if (unsub) return;
  unsub = onSnapshot(
    collection(db, "actas"),
    (snap) => {
      enFirestore = !snap.empty;
      actas = enFirestore ? Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])) : SEMILLA;
      suscriptores.forEach((fn) => fn());
    },
    () => {}
  );
}

function suscribir(fn) {
  escuchar();
  suscriptores.add(fn);
  return () => suscriptores.delete(fn);
}

export const getActas = () => actas;
export const actasEnFirestore = () => enFirestore;

// Hook: devuelve el mapa de actas y re-renderiza cuando cambian en Firestore.
export function useActas() {
  return useSyncExternalStore(suscribir, getActas);
}

export function uidsRodaEnActa(acta) {
  return [...acta.local.jugadores, ...acta.visitante.jugadores].filter((j) => j.uid).map((j) => j.uid);
}

// Comprobación mínima antes de guardar un acta desde Admin.
export function validarActa(a) {
  const errores = [];
  if (!a || typeof a !== "object") return ["El acta tiene que ser un objeto JSON."];
  for (const lado of ["local", "visitante"]) {
    const eq = a[lado];
    if (!eq || typeof eq !== "object") {
      errores.push(`Falta "${lado}".`);
      continue;
    }
    if (!eq.nombre) errores.push(`Falta ${lado}.nombre.`);
    if (typeof eq.goles !== "number") errores.push(`${lado}.goles tiene que ser un número.`);
    if (!Array.isArray(eq.jugadores)) errores.push(`${lado}.jugadores tiene que ser una lista.`);
    else {
      eq.jugadores.forEach((j, i) => {
        if (!j?.nombre) errores.push(`${lado}.jugadores[${i}] no tiene nombre.`);
      });
      const goles = eq.jugadores.reduce((s, j) => s + (j.goles || 0), 0);
      if (typeof eq.goles === "number" && goles > eq.goles) {
        errores.push(`${lado}: los goles de los jugadores (${goles}) superan el resultado (${eq.goles}).`);
      }
    }
  }
  if (a.local && a.visitante && ![a.local.nombre, a.visitante.nombre].some((n) => /roda\s+bonito/i.test(n || ""))) {
    errores.push("Ninguno de los dos equipos es Roda Bonito FC.");
  }
  return errores;
}
