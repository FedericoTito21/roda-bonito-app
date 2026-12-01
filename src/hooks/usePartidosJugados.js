import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { aplicarActa, esPartido, marcador, participantesDe } from "../utils/partido";
import { useActas } from "../data/actasStore";

// Partidos (oficiales y amistosos) ya jugados, del más reciente al más antiguo,
// cada uno con `participantes` y `marcador` resueltos.
export function usePartidosJugados() {
  const [eventosRaw, setEventosRaw] = useState([]);
  const actas = useActas();
  const [siPorEvento, setSiPorEvento] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onSnapshot(collection(db, "eventos"), (snap) => {
      setEventosRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  const eventos = useMemo(
    () => eventosRaw.map((e) => aplicarActa(e, actas)).filter((e) => e.estado === "jugado" && esPartido(e)),
    [eventosRaw, actas]
  );

  const sinLista = eventos.filter((e) => !Array.isArray(e.participantes) && !e.convocados?.length);
  const claveSinLista = sinLista.map((e) => e.id).join(",");

  useEffect(() => {
    if (!claveSinLista) return;
    let cancelado = false;
    Promise.all(
      claveSinLista.split(",").map(async (id) => {
        const snap = await getDocs(collection(db, "eventos", id, "disponibilidad"));
        return [id, snap.docs.filter((d) => d.data().estado === "si").map((d) => d.id)];
      })
    ).then((pares) => {
      if (!cancelado) setSiPorEvento((prev) => ({ ...prev, ...Object.fromEntries(pares) }));
    });
    return () => {
      cancelado = true;
    };
  }, [claveSinLista]);

  const partidos = eventos
    .map((e) => ({ ...e, participantes: participantesDe(e, siPorEvento[e.id], actas), marcador: marcador(e) }))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  const esperandoAsistencia = sinLista.some((e) => !(e.id in siPorEvento));
  return { partidos, loading: loading || esperandoAsistencia };
}
