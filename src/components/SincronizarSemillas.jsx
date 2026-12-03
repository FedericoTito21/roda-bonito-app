import { useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";

// Cuando entra el admin, importa a Firestore las actas, noticias y cambios que vienen en el código
// (ver data/sincronizar.js). Se carga bajo demanda: el resto de usuarios no descarga nada de esto.
export default function SincronizarSemillas() {
  const { user, role } = useAuth();
  const hecho = useRef(false);

  useEffect(() => {
    if (role !== "admin" || !user || hecho.current) return;
    hecho.current = true;
    import("../data/sincronizar")
      .then((m) => m.sincronizar(user.uid))
      .catch((err) => {
        hecho.current = false;
        console.warn("No se pudieron importar actas/noticias:", err.message);
      });
  }, [role, user]);

  return null;
}
