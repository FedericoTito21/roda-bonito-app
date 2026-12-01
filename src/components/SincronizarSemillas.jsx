import { useEffect, useRef } from "react";
import { Timestamp, doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { ACTAS } from "../data/actas";
import { NOTICIAS_SEMILLA } from "../data/noticiasSemilla";

// Cambios puntuales en la base de datos, aplicados una sola vez:
// `data` se fusiona con el documento; `borrar: true` lo elimina.
const CAMBIOS = {
  // Yoe deja el equipo: se borra su usuario (las actas lo siguen mostrando como entrenador).
  "yoe-baja": { ref: ["usuarios", "EouVNLs7kfTt6z0rnNUrZrQtWpu1"], borrar: true },
  // La sección Anuncios se eliminó (la reemplaza Notícies): se borran los 3 anuncios que había.
  "anuncio-bienvenida": { ref: ["anuncios", "HSQmJj9opCJRVMvOkyjc"], borrar: true },
  "anuncio-valoraciones-amigosramon": { ref: ["anuncios", "EKYnXDwIVUnZGNX3CADE"], borrar: true },
  "anuncio-valoraciones-rayo": { ref: ["anuncios", "ssXCINbuubd3lZDJnURM"], borrar: true },
};

// Cuando entra el admin, sube a Firestore las actas y las noticias que vienen en el código.
// Cada elemento deja una marca en "semillas/{clave}" con su versión:
// - sin marca: se crea (si no existe ya) y se marca;
// - marca con versión menor que la del código: se actualiza con lo del código (para corregir
//   o publicar algo ya importado subiendo `version`);
// - marca al día: no se toca, así lo editado o borrado en la app se respeta.
// `fecha` (ISO, opcional) fecha la noticia en el pasado: se usa como creación y publicación.
function noticiaDesdeSemilla(n, uid, existente) {
  const { version: _v, estado = "borrador", fecha, ...resto } = n;
  const cuando = fecha ? Timestamp.fromDate(new Date(fecha)) : serverTimestamp();
  const data = { ...resto, estado, actualizadaEn: serverTimestamp() };
  if (!existente) Object.assign(data, { autorUid: uid, creadaEn: cuando });
  if (fecha) data.publicadaEn = cuando;
  else if (estado === "publicada" && existente?.estado !== "publicada") data.publicadaEn = serverTimestamp();
  return data;
}

async function sincronizar(uid) {
  const items = [
    ...Object.entries(ACTAS).map(([id, data]) => ({ clave: `acta_${id}`, ref: doc(db, "actas", id), version: 1, crear: () => data })),
    ...Object.entries(NOTICIAS_SEMILLA).map(([id, n]) => ({
      clave: `noticia_${id}`,
      ref: doc(db, "noticias", id),
      version: n.version || 1,
      crear: (existente) => noticiaDesdeSemilla(n, uid, existente),
    })),
  ];

  const batch = writeBatch(db);
  let cambios = 0;

  for (const [clave, c] of Object.entries(CAMBIOS)) {
    const marcaRef = doc(db, "semillas", `cambio_${clave}`);
    if ((await getDoc(marcaRef)).exists()) continue;
    const ref = doc(db, ...c.ref);
    if ((await getDoc(ref)).exists()) {
      if (c.borrar) batch.delete(ref);
      else batch.set(ref, c.data, { merge: true });
    }
    batch.set(marcaRef, { version: 1, importadaEn: serverTimestamp() });
    cambios++;
  }

  for (const it of items) {
    const marcaRef = doc(db, "semillas", it.clave);
    const marca = await getDoc(marcaRef);
    const versionMarca = marca.exists() ? marca.get("version") || 1 : 0;
    if (versionMarca >= it.version) continue;
    const actual = await getDoc(it.ref);
    if (!actual.exists()) batch.set(it.ref, it.crear(null));
    else if (versionMarca > 0) batch.set(it.ref, it.crear(actual.data()), { merge: true });
    batch.set(marcaRef, { version: it.version, importadaEn: serverTimestamp() });
    cambios++;
  }
  if (cambios) await batch.commit();
  return cambios;
}

export default function SincronizarSemillas() {
  const { user, role } = useAuth();
  const hecho = useRef(false);

  useEffect(() => {
    if (role !== "admin" || !user || hecho.current) return;
    hecho.current = true;
    sincronizar(user.uid).catch((err) => {
      hecho.current = false;
      console.warn("No se pudieron importar actas/noticias:", err.message);
    });
  }, [role, user]);

  return null;
}
