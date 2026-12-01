import { useMemo, useState } from "react";
import { deleteDoc, doc, setDoc, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { ACTAS as SEMILLA } from "../data/actas";
import { actasEnFirestore, useActas, validarActa } from "../data/actasStore";
import { esPartido, tituloEvento } from "../utils/partido";

const PLANTILLA = {
  jornada: 1,
  categoria: "Primera",
  fecha: "dd/mm/aaaa",
  hora: "22:30",
  campo: "Annex 1",
  arbitro: "",
  local: { nombre: "Roda Bonito FC", goles: 0, jugadores: [], noJugaron: [], delegado: "", entrenador: "" },
  visitante: { nombre: "", goles: 0, jugadores: [], noJugaron: [], delegado: "", entrenador: "" },
  observaciones: "",
};

// Panel de Admin: importar las actas transcritas en el código y crear/editar/borrar actas en Firestore.
export default function AdminActas({ eventos }) {
  const actas = useActas();
  const enFirestore = actasEnFirestore();
  const [importando, setImportando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [eventoId, setEventoId] = useState("");
  const [texto, setTexto] = useState("");
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);

  const partidos = useMemo(() => eventos.filter(esPartido), [eventos]);
  const pendientes = Object.keys(SEMILLA).filter((id) => !enFirestore || !actas[id]);

  async function importar() {
    setImportando(true);
    setMensaje("");
    try {
      const batch = writeBatch(db);
      for (const id of pendientes) batch.set(doc(db, "actas", id), SEMILLA[id]);
      await batch.commit();
      setMensaje(`Importadas ${pendientes.length} actas.`);
    } catch (err) {
      setMensaje("No se pudo importar: " + err.message);
    } finally {
      setImportando(false);
    }
  }

  function elegir(id) {
    setEventoId(id);
    setErrores([]);
    setMensaje("");
    setTexto(id ? JSON.stringify(actas[id] || PLANTILLA, null, 2) : "");
  }

  async function guardar() {
    let acta;
    try {
      acta = JSON.parse(texto);
    } catch (err) {
      setErrores(["El texto no es JSON válido: " + err.message]);
      return;
    }
    const errs = validarActa(acta);
    setErrores(errs);
    if (errs.length) return;
    setGuardando(true);
    try {
      await setDoc(doc(db, "actas", eventoId), acta);
      setMensaje("Acta guardada.");
    } catch (err) {
      setErrores(["No se pudo guardar: " + err.message]);
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!window.confirm("¿Borrar el acta de este partido? El partido vuelve a mostrar los datos cargados a mano.")) return;
    await deleteDoc(doc(db, "actas", eventoId));
    setTexto(JSON.stringify(PLANTILLA, null, 2));
    setMensaje("Acta borrada.");
  }

  return (
    <section className="panel">
      <h2 className="panel-title">
        <i className="bi bi-file-earmark-text-fill" />Actas
        <span className="panel-title-extra">{enFirestore ? `${Object.keys(actas).length} en la base de datos` : "todavía en el código"}</span>
      </h2>

      {pendientes.length > 0 && (
        <div className="info-strip mb-3">
          <i className="bi bi-cloud-arrow-up" />
          <span className="flex-fill">
            {enFirestore
              ? `${pendientes.length} actas del código todavía no están en la base de datos.`
              : `Las ${pendientes.length} actas están en el código. Importalas para poder editarlas desde acá.`}
          </span>
          <button className="btn btn-primary btn-sm" onClick={importar} disabled={importando}>
            {importando ? "Importando…" : `Importar ${pendientes.length}`}
          </button>
        </div>
      )}

      <label className="form-label small text-muted" htmlFor="acta-evento">Partido</label>
      <select id="acta-evento" className="form-select mb-3" value={eventoId} onChange={(e) => elegir(e.target.value)}>
        <option value="">Elegí un partido…</option>
        {partidos.map((e) => (
          <option key={e.id} value={e.id}>
            {e.fecha} · {tituloEvento(e)} {actas[e.id] ? "✓ acta" : ""}
          </option>
        ))}
      </select>

      {eventoId && (
        <>
          <textarea
            className="form-control font-monospace small mb-2"
            rows={18}
            spellCheck={false}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label="Acta en formato JSON"
          />
          {errores.length > 0 && (
            <ul className="text-danger small mb-2">
              {errores.map((er) => <li key={er}>{er}</li>)}
            </ul>
          )}
          <div className="d-flex gap-2 justify-content-end">
            {actas[eventoId] && enFirestore && (
              <button className="btn btn-outline-secondary btn-sm" onClick={borrar}>
                <i className="bi bi-trash3 me-1" />Borrar acta
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={guardar} disabled={guardando || !enFirestore}>
              {guardando ? "Guardando…" : "Guardar acta"}
            </button>
          </div>
          {!enFirestore && <p className="text-muted small mt-2 mb-0">Importá primero las actas del código para poder guardar.</p>}
        </>
      )}

      {mensaje && <p className="small mt-2 mb-0">{mensaje}</p>}
    </section>
  );
}
