import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { ordenarNoticias } from "../utils/noticias";

// Noticias ordenadas de la más nueva a la más vieja. El admin también recibe los borradores;
// el resto solo las publicadas (las reglas de Firestore exigen ese filtro).
export function useNoticias({ soloPublicadas = false } = {}) {
  const { role, loading: authLoading } = useAuth();
  const [noticias, setNoticias] = useState(null);
  const conBorradores = role === "admin" && !soloPublicadas;

  useEffect(() => {
    if (authLoading) return;
    const ref = collection(db, "noticias");
    const q = conBorradores ? ref : query(ref, where("estado", "==", "publicada"));
    return onSnapshot(
      q,
      (snap) => setNoticias(ordenarNoticias(snap.docs.map((d) => ({ id: d.id, ...d.data() })))),
      () => setNoticias([])
    );
  }, [conBorradores, authLoading]);

  return { noticias: noticias || [], loading: noticias === null };
}
