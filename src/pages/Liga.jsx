import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { addDoc, collection, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/PageHeader";
import EscudoEquipo from "../components/EscudoEquipo";
import { esPropio, nombreEquipo, rutaEquipo } from "../utils/liga";

function formatActualizado(ts) {
  if (!ts?.toDate) return "";
  return ts.toDate().toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// Nombre corto de cada pestaña.
export function etiquetaLiga(c) {
  const n = c.nombre || "";
  if (/supercopa/i.test(n)) return "Supercopa";
  const grupo = n.match(/Grup\w*\s+(\w+)/i)?.[1];
  const division = n.match(/^(\w+)\s+Divisi/i)?.[1];
  return [division, grupo].filter(Boolean).join(" ") || n;
}
const etiquetaCopa = (c) => `Grupo ${c.nombre.match(/Grupo\s+(\w+)/i)?.[1] || c.nombre}`;

// Liga: nuestra división (tipo "liga") y el resto del campeonato (tipo "division"), con pestañas.
export default function Liga() {
  return <PaginaConPestanas titulo="Liga" ruta="/liga" tipoPropio="liga" tipoOtros="division" etiqueta={etiquetaLiga} ordenPropio={2} textoPropio="Nuestra división" />;
}

// Copa: nuestro grupo (tipo "copa") y el resto de grupos (tipo "copa-grupo"), con pestañas.
export function Copa() {
  return <PaginaConPestanas titulo="Copa" ruta="/copa" tipoPropio="copa" tipoOtros="copa-grupo" etiqueta={etiquetaCopa} ordenPropio={4} textoPropio="Nuestro grupo" />;
}

function PaginaConPestanas({ titulo, ruta, tipoPropio, tipoOtros, etiqueta, ordenPropio, textoPropio }) {
  const { id } = useParams();
  const { role } = useAuth();
  const [comps, setComps] = useState(null);
  const { actualizando, mensaje, actualizarAhora } = useActualizarAhora();

  useEffect(() => {
    setComps(null);
    const q = query(collection(db, "competiciones"), where("tipo", "in", [tipoPropio, tipoOtros]));
    return onSnapshot(q, (snap) => {
      const orden = (c) => c.orden ?? (c.tipo === tipoPropio ? ordenPropio : 99);
      setComps(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => orden(a) - orden(b) || (a.id < b.id ? -1 : 1)));
    });
  }, [tipoPropio, tipoOtros, ordenPropio]);

  const nuestra = comps?.find((c) => c.tipo === tipoPropio);
  const actual = id ? comps?.find((c) => c.id === id) : nuestra;

  // Centra la pestaña activa dentro de la barra (solo se desliza la barra, no la página).
  const tabsRef = useRef(null);
  const actualId = actual?.id;
  useEffect(() => {
    const nav = tabsRef.current;
    const el = nav?.querySelector(".tab-competicion.active");
    if (nav && el) nav.scrollLeft = el.offsetLeft - (nav.clientWidth - el.clientWidth) / 2;
  }, [actualId]);

  return (
    <div className="page">
      <PageHeader eyebrow={actual ? `Temporada ${actual.temporada}` : "Competición"} title={titulo} subtitle={actual?.nombre}>
        {role === "admin" && <BotonActualizar actualizando={actualizando} onClick={actualizarAhora} />}
      </PageHeader>

      {mensaje && <div className="info-strip mb-3"><i className="bi bi-info-circle" />{mensaje}</div>}

      {comps?.length > 1 && (
        <nav ref={tabsRef} className="tabs-competicion mb-4" aria-label={`${titulo}: competiciones`}>
          {comps.map((c) => (
            <Link
              key={c.id}
              to={c.tipo === tipoPropio ? ruta : `${ruta}/${c.id}`}
              className={`tab-competicion ${c.id === actual?.id ? "active" : ""} ${c.tipo === tipoPropio ? "propia" : ""}`}
              aria-current={c.id === actual?.id ? "page" : undefined}
            >
              {c.tipo === tipoPropio && <i className="bi bi-star-fill" title={textoPropio} />}
              {etiqueta(c)}
            </Link>
          ))}
        </nav>
      )}

      {comps === null && <p className="text-muted">Cargando…</p>}
      {comps?.length === 0 && (
        <div className="empty-state">
          <i className="bi bi-trophy" />
          <h3>Clasificación en camino</h3>
          <p className="text-muted mb-0">Todavía no se descargó la clasificación de la federación.</p>
        </div>
      )}
      {comps?.length > 0 && !actual && (
        <div className="empty-state">
          <i className="bi bi-trophy" />
          <h3>No encontrado</h3>
          <Link to={ruta} className="btn btn-primary">{textoPropio}</Link>
        </div>
      )}

      {actual && <Competicion key={actual.id} comp={actual} />}
    </div>
  );
}

// Botón de admin que pide a la Cloud Function actualizar todas las competiciones desde la federación.
function useActualizarAhora() {
  const { user } = useAuth();
  const [actualizando, setActualizando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function actualizarAhora() {
    setActualizando(true);
    setMensaje("");
    try {
      const ref = await addDoc(collection(db, "solicitudesActualizacion"), {
        uid: user.uid,
        creadoEn: serverTimestamp(),
      });
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          unsub();
          reject(new Error("la federación tardó demasiado en responder"));
        }, 170000);
        const unsub = onSnapshot(ref, (snap) => {
          const estado = snap.get("estado");
          if (!estado) return;
          clearTimeout(timeout);
          unsub();
          if (estado === "ok") resolve();
          else reject(new Error(snap.get("error") || "error desconocido"));
        });
      });
      setMensaje("Clasificaciones actualizadas.");
    } catch (err) {
      setMensaje("No se pudo actualizar: " + err.message);
    } finally {
      setActualizando(false);
    }
  }

  return { actualizando, mensaje, actualizarAhora };
}

function BotonActualizar({ actualizando, onClick }) {
  return (
    <button className="btn btn-outline-danger" onClick={onClick} disabled={actualizando}>
      <i className={`bi bi-arrow-clockwise me-1 ${actualizando ? "spin" : ""}`} />
      {actualizando ? "Actualizando…" : "Actualizar ahora"}
    </button>
  );
}

export function Competicion({ comp }) {
  const propia = comp.clasificacion?.find((f) => esPropio(f.equipo));
  return (
    <>
      {propia && (
        <div className="liga-propia mb-4">
          <div className="liga-propia-pos">
            {comp.clasificacion.some((f) => f.pj > 0) ? (
              <>
                <span>{propia.posicion}º</span>
                <small>de {comp.clasificacion.length}</small>
              </>
            ) : (
              <>
                <span>—</span>
                <small>sin empezar</small>
              </>
            )}
          </div>
          <div className="liga-propia-datos">
            <Dato valor={propia.pts} label="Puntos" destacado />
            <Dato valor={propia.pj} label="Jugados" />
            <Dato valor={`${propia.g}-${propia.e}-${propia.p}`} label="G-E-P" />
            <Dato valor={`${propia.gf}:${propia.gc}`} label="Goles" />
          </div>
        </div>
      )}

      <div className="liga-layout">
        <section className="panel">
          <h2 className="panel-title"><i className="bi bi-list-ol" />Clasificación</h2>
          <div className="table-responsive">
            <table className="table align-middle mb-0 liga-table">
              <thead>
                <tr>
                  <th className="text-center">#</th>
                  <th>Equipo</th>
                  <th className="text-center">PJ</th>
                  <th className="text-center d-none d-sm-table-cell">G</th>
                  <th className="text-center d-none d-sm-table-cell">E</th>
                  <th className="text-center d-none d-sm-table-cell">P</th>
                  <th className="text-center d-none d-md-table-cell">GF</th>
                  <th className="text-center d-none d-md-table-cell">GC</th>
                  <th className="text-center">DIF</th>
                  <th className="text-center">Pts</th>
                </tr>
              </thead>
              <tbody>
                {comp.clasificacion?.map((f) => (
                  <tr key={f.equipo} className={esPropio(f.equipo) ? "fila-propia" : ""}>
                    <td className="text-center"><span className="liga-pos">{f.posicion}</span></td>
                    <td>
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <EscudoEquipo nombre={f.equipo} src={f.escudo} />
                        <Link to={rutaEquipo(f.equipo)} className="liga-equipo text-reset">{nombreEquipo(f.equipo)}</Link>
                      </div>
                    </td>
                    <td className="text-center">{f.pj}</td>
                    <td className="text-center d-none d-sm-table-cell">{f.g}</td>
                    <td className="text-center d-none d-sm-table-cell">{f.e}</td>
                    <td className="text-center d-none d-sm-table-cell">{f.p}</td>
                    <td className="text-center d-none d-md-table-cell">{f.gf}</td>
                    <td className="text-center d-none d-md-table-cell">{f.gc}</td>
                    <td className="text-center">{f.dif > 0 ? `+${f.dif}` : f.dif}</td>
                    <td className="text-center fw-bold fs-6">{f.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div>
          {comp.jornadas?.length > 0 ? (
            <Jornadas jornadas={comp.jornadas} />
          ) : (
            comp.jornada?.partidos?.length > 0 && (
              <section className="panel">
                <h2 className="panel-title"><i className="bi bi-calendar2-week" />{comp.jornada.titulo || "Última jornada"}</h2>
                <ListaPartidos partidos={comp.jornada.partidos} />
              </section>
            )
          )}
          {comp.jornadas?.length > 0 && <NuestrosPartidos jornadas={comp.jornadas} />}
        </div>
      </div>

      <p className="text-muted small mt-2">
        Datos de la federación (
        <a href={comp.url} target="_blank" rel="noopener noreferrer">gespic.com</a>)
        {comp.actualizadoEn && <> · actualizado el {formatActualizado(comp.actualizadoEn)}</>}
        {comp.error && <span className="text-danger"> · último intento con error</span>}
      </p>
    </>
  );
}

const jugada = (j) => j.partidos.some((p) => p.resultado);

function Jornadas({ jornadas }) {
  const ultimaJugada = jornadas.reduce((acc, j, i) => (jugada(j) ? i : acc), 0);
  const [indice, setIndice] = useState(ultimaJugada);
  const j = jornadas[indice];

  return (
    <section className="panel">
      <div className="jornada-nav">
        <button className="btn btn-sm btn-light" disabled={indice === 0} onClick={() => setIndice(indice - 1)} aria-label="Jornada anterior">
          <i className="bi bi-chevron-left" />
        </button>
        <div className="text-center">
          <h2 className="panel-title justify-content-center mb-0">Jornada {j.numero}</h2>
          <div className="text-muted small">
            {j.fecha}
            {!jugada(j) && " · por jugar"}
          </div>
        </div>
        <button className="btn btn-sm btn-light" disabled={indice === jornadas.length - 1} onClick={() => setIndice(indice + 1)} aria-label="Jornada siguiente">
          <i className="bi bi-chevron-right" />
        </button>
      </div>
      <div className="jornada-chips">
        {jornadas.map((x, i) => (
          <button
            key={x.numero}
            className={`jornada-chip ${i === indice ? "active" : ""} ${jugada(x) ? "jugada" : ""}`}
            onClick={() => setIndice(i)}
            title={`Jornada ${x.numero}${x.fecha ? ` · ${x.fecha}` : ""}`}
          >
            {x.numero}
          </button>
        ))}
      </div>
      <ListaPartidos partidos={j.partidos} />
    </section>
  );
}

const esDescanso = (nombre) => /^descansa$/i.test((nombre || "").trim());

function ListaPartidos({ partidos }) {
  // La federación publica la jornada libre como un partido contra "Descansa": va al final, como nota.
  const descansan = partidos.flatMap((p) => (esDescanso(p.visitante) ? [p.local] : esDescanso(p.local) ? [p.visitante] : []));
  const jugados = partidos.filter((p) => !esDescanso(p.local) && !esDescanso(p.visitante));
  return (
    <ul className="jornada-list">
      {jugados.map((p, i) => (
        <li key={i} className={esPropio(p.local) || esPropio(p.visitante) ? "propio" : ""}>
          <div className="jornada-equipo local">
            <Link to={rutaEquipo(p.local)} className="text-reset">{nombreEquipo(p.local)}</Link>
            <EscudoEquipo nombre={p.local} src={p.escudoLocal} />
          </div>
          <div className={`jornada-res ${p.resultado ? "" : "pendiente"}`}>{p.resultado || "vs"}</div>
          <div className="jornada-equipo">
            <EscudoEquipo nombre={p.visitante} src={p.escudoVisitante} />
            <Link to={rutaEquipo(p.visitante)} className="text-reset">{nombreEquipo(p.visitante)}</Link>
          </div>
          {(p.fecha || p.campo) && (
            <div className="jornada-fecha">
              {p.fecha}
              {p.campo && ` · ${p.campo}`}
            </div>
          )}
        </li>
      ))}
      {descansan.map((equipo) => (
        <li key={`descansa-${equipo}`} className={`jornada-descanso ${esPropio(equipo) ? "propio" : ""}`}>
          <EscudoEquipo nombre={equipo} />
          <span><Link to={rutaEquipo(equipo)} className="text-reset fw-semibold">{nombreEquipo(equipo)}</Link> descansa esta jornada</span>
        </li>
      ))}
    </ul>
  );
}

function NuestrosPartidos({ jornadas }) {
  const nuestros = jornadas
    .map((j) => ({ j, p: j.partidos.find((p) => esPropio(p.local) || esPropio(p.visitante)) }))
    .filter((x) => x.p);
  if (nuestros.length === 0) return null;

  return (
    <section className="panel">
      <h2 className="panel-title"><i className="bi bi-shield-fill" />Nuestros partidos</h2>
      <ul className="result-list">
        {nuestros.map(({ j, p }) => {
          const local = esPropio(p.local);
          const rival = local ? p.visitante : p.local;
          if (esDescanso(rival)) {
            return (
              <li key={j.numero}>
                <div className="result-row text-muted">
                  <span className="jornada-num">J{j.numero}</span>
                  <span className="result-descanso"><i className="bi bi-cup-hot" /></span>
                  <div className="flex-fill fw-semibold">Jornada de descanso</div>
                </div>
              </li>
            );
          }
          let chip = null;
          if (p.resultado) {
            const [gl, gv] = p.resultado.split("-").map(Number);
            const [nos, ellos] = local ? [gl, gv] : [gv, gl];
            const r = nos > ellos ? "V" : nos === ellos ? "E" : "D";
            chip = <span className={`result-chip result-${r}`}>{r} {nos}-{ellos}</span>;
          }
          return (
            <li key={j.numero}>
              <div className="result-row">
                <span className="jornada-num">J{j.numero}</span>
                <EscudoEquipo nombre={rival} src={local ? p.escudoVisitante : p.escudoLocal} />
                <div className="flex-fill min-w-0">
                  <div className="fw-semibold text-truncate">
                    {local ? "vs" : "en"} <Link to={rutaEquipo(rival)} className="text-reset">{nombreEquipo(rival)}</Link>
                  </div>
                  <div className="text-muted small">{p.fecha}{p.campo && ` · ${p.campo}`}</div>
                </div>
                {chip || <span className="text-muted small text-nowrap">Por jugar</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Dato({ valor, label, destacado }) {
  return (
    <div className={`liga-dato ${destacado ? "destacado" : ""}`}>
      <span>{valor}</span>
      <small>{label}</small>
    </div>
  );
}
