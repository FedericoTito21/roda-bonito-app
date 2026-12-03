import { useEffect, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { crearPizarra } from "./motor";
import "./PizarraTactica.css";

// Pizarra táctica de fútbol 7 para todo el equipo. Las jugadas guardadas se comparten
// (colección "jugadas"); la pizarra en curso se recuerda solo en este navegador.
export default function PizarraTactica({ user, perfil, isStaff, jugadores }) {
  const rootRef = useRef(null);
  const motor = useRef(null);
  const [jugadas, setJugadas] = useState(null);
  const [nombre, setNombre] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    motor.current = crearPizarra(rootRef.current);
    return () => motor.current?.destruir();
  }, []);

  useEffect(() => {
    motor.current?.setPlantilla(
      jugadores.map((j) => ({ id: j.id, dorsal: j.dorsal ?? null, nombre: j.nombre || "" })).sort((a, b) => (a.dorsal ?? 999) - (b.dorsal ?? 999))
    );
  }, [jugadores]);

  useEffect(() => {
    return onSnapshot(
      query(collection(db, "jugadas"), orderBy("creadaEn", "desc")),
      (snap) => setJugadas(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setJugadas([])
    );
  }, []);

  async function guardar() {
    setGuardando(true);
    setError("");
    try {
      await addDoc(collection(db, "jugadas"), {
        nombre: nombre.trim() || `Jugada ${(jugadas?.length || 0) + 1}`,
        datos: motor.current.estado(),
        autorUid: user.uid,
        autorNombre: perfil?.nombre || user.email,
        creadaEn: serverTimestamp(),
      });
      setNombre("");
    } catch (err) {
      setError("No se pudo guardar: " + err.message);
    } finally {
      setGuardando(false);
    }
  }

  function cargar(j) {
    try {
      motor.current.cargar(j.datos);
      rootRef.current.querySelector(".pt-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="pizarra-tactica" ref={rootRef}>
      <section className="pt-top">
        <div className="pt-tools">
          <div className="pt-seg" role="group" aria-label="Herramienta">
            <button type="button" className="pt-tbtn" data-tool="mover" aria-pressed="true">Mover</button>
            <button type="button" className="pt-tbtn" data-tool="run" aria-pressed="false">Carrera →</button>
            <button type="button" className="pt-tbtn" data-tool="pass" aria-pressed="false">Pase ⇢</button>
            <button type="button" className="pt-tbtn" data-tool="goma" aria-pressed="false">Borrar flecha</button>
          </div>
          <div className="pt-seg">
            <button type="button" className="pt-tbtn pt-undo">Deshacer</button>
            <button type="button" className="pt-tbtn pt-clear">Quitar flechas</button>
            <button type="button" className="pt-tbtn pt-reset">Reiniciar</button>
          </div>
        </div>

        <div className="pt-pitchbox">
          <svg className="pt-pitch" xmlns="http://www.w3.org/2000/svg" aria-label="Campo de fútbol 7">
            <defs>
              <marker id="ptRun" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff" /></marker>
              <marker id="ptPass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffd43b" /></marker>
              <radialGradient id="ptBall" cx=".35" cy=".35" r=".7"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cfd6d1" /></radialGradient>
            </defs>
            <g className="pt-field" />
            <g className="pt-arrows" />
            <g className="pt-tokens" />
          </svg>
        </div>

        <div className="pt-anim" aria-label="Animación de la jugada">
          <button type="button" className="pt-play" aria-label="Reproducir">▶</button>
          <div className="pt-steps" />
          <button type="button" className="pt-tbtn pt-add pt-addstep">+ Guardar paso</button>
          <div className="pt-seg">
            <select className="pt-speed" aria-label="Velocidad" defaultValue="1100">
              <option value="1700">Lenta</option>
              <option value="1100">Normal</option>
              <option value="650">Rápida</option>
            </select>
            <button type="button" className="pt-tbtn pt-delstep">Quitar paso</button>
          </div>
        </div>
        <p className="pt-hint">Toca una ficha sin moverla para ponerle nombre y dorsal.</p>
      </section>

      <div className="pt-grid">
        <section className="pt-card">
          <h2><span className="pt-dot" style={{ background: "#d81c34" }} />Equipo rojo</h2>
          <label htmlFor="pt-fa">Sistema</label>
          <select id="pt-fa" className="pt-fa" />
        </section>
        <section className="pt-card">
          <h2><span className="pt-dot" style={{ background: "#1f5fd1" }} />Equipo azul</h2>
          <label htmlFor="pt-fb">Sistema</label>
          <select id="pt-fb" className="pt-fb" />
          <label className="pt-chk"><input type="checkbox" className="pt-showb" defaultChecked /> Mostrar rival en el campo</label>
        </section>
        <section className="pt-card">
          <h2>Jugador seleccionado</h2>
          <p className="pt-empty pt-selempty">Ninguno. Toca una ficha en el campo.</p>
          <div className="pt-selform" hidden>
            <div className="pt-row pt-plantilla-row">
              <div>
                <label htmlFor="pt-plantilla">De la plantilla</label>
                <select id="pt-plantilla" className="pt-plantilla" />
              </div>
            </div>
            <div className="pt-row">
              <div style={{ flex: "0 1 100px" }}>
                <label htmlFor="pt-selnum">Dorsal</label>
                <input type="number" id="pt-selnum" className="pt-selnum" min="0" max="99" />
              </div>
              <div>
                <label htmlFor="pt-selname">Nombre</label>
                <input type="text" id="pt-selname" className="pt-selname" maxLength={14} placeholder="Ej. Dani" />
              </div>
            </div>
          </div>
        </section>
        <section className="pt-card">
          <h2>Jugadas del equipo</h2>
          <div className="pt-row">
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={30} placeholder="Nombre de la jugada" aria-label="Nombre de la jugada" />
            <button type="button" className="pt-btn pri" style={{ flex: "0 0 auto" }} onClick={guardar} disabled={guardando}>
              {guardando ? "Guardando…" : "Guardar"}
            </button>
          </div>
          {error && <p className="text-danger small mt-2 mb-0">{error}</p>}
          <ul className="pt-plays">
            {jugadas === null && <li className="pt-vacia"><span className="pt-empty">Cargando…</span></li>}
            {jugadas?.length === 0 && <li className="pt-vacia"><span className="pt-empty">Aún no hay jugadas. Prepara una y dale a Guardar.</span></li>}
            {jugadas?.map((j) => (
              <li key={j.id}>
                <span>
                  {j.nombre}
                  <small>{j.autorNombre}</small>
                </span>
                <button type="button" className="pt-btn" onClick={() => cargar(j)}>Cargar</button>
                {(j.autorUid === user.uid || isStaff) && (
                  <button
                    type="button"
                    className="pt-btn"
                    aria-label={`Borrar ${j.nombre}`}
                    onClick={() => window.confirm(`¿Borrar la jugada "${j.nombre}"?`) && deleteDoc(doc(db, "jugadas", j.id))}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="pt-note">Las ve todo el equipo. Se guardan con sus pasos de animación.</p>
        </section>
      </div>
    </div>
  );
}
