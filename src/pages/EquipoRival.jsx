import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import Escudo from "../components/Escudo";
import EscudoEquipo from "../components/EscudoEquipo";
import { esPropio, nombreEquipo, rutaEquipo, slugEquipo } from "../utils/liga";
import { mismoSlug, partidosDeEquipo, perfilDesdeActas } from "../utils/rivales";
import { useActas } from "../data/actasStore";
import { etiquetaLiga } from "./Liga";

const TIPO_COMP = { liga: "Liga", copa: "Copa", "copa-grupo": "Copa" };
// Nombre corto: "Liga", "Copa" o la división ("Segona", "Tercera A", "Supercopa").
const nombreComp = (comp) => TIPO_COMP[comp.tipo] || etiquetaLiga(comp);

export default function EquipoRival() {
  const { slug } = useParams();
  const [competiciones, setCompeticiones] = useState(null);

  useEffect(() => {
    return onSnapshot(collection(db, "competiciones"), (snap) => {
      setCompeticiones(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const todasActas = useActas();
  const actas = useMemo(() => perfilDesdeActas(slug, todasActas), [slug, todasActas]);

  if (competiciones === null) return <div className="page">Cargando…</div>;

  // Competiciones en las que juega, la liga primero.
  const enCompeticiones = competiciones
    .map((comp) => ({ comp, fila: comp.clasificacion?.find((f) => mismoSlug(slugEquipo(f.equipo), slug)) }))
    .filter((x) => x.fila)
    .sort((a, b) => (a.comp.tipo === b.comp.tipo ? (a.comp.id < b.comp.id ? 1 : -1) : a.comp.tipo === "liga" ? -1 : 1));

  const nombre = enCompeticiones[0]?.fila.equipo || actas.nombre;
  if (!nombre) {
    return (
      <div className="page">
        <div className="empty-state">
          <i className="bi bi-shield" />
          <h3>Equipo no encontrado</h3>
          <p className="text-muted">No aparece en ninguna competición ni acta.</p>
          <Link to="/liga" className="btn btn-primary">Ver la liga</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="equipo-head">
        <Escudo nombre={nombre} size={88} />
        <div className="min-w-0">
          <div className="page-eyebrow">Rival</div>
          <h1 className="equipo-nombre">{nombreEquipo(nombre)}</h1>
          <div className="equipo-tags">
            {enCompeticiones.map(({ comp, fila }) => (
              <Link key={comp.id} to={comp.tipo === "division" ? `/liga/${comp.id}` : comp.tipo === "copa-grupo" ? `/copa/${comp.id}` : `/${comp.tipo}`} className={`equipo-tag tipo-${comp.tipo}`}>
                {nombreComp(comp)}
                {fila.pj > 0 && ` · ${fila.posicion}º`}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {enCompeticiones.map(({ comp, fila }) => (
        <ResumenCompeticion key={comp.id} comp={comp} fila={fila} />
      ))}

      <div className="liga-layout">
        <div>
          <Plantilla actas={actas} />
        </div>
        <div>
          {actas.partidos.length > 0 && <ContraNosotros partidos={actas.partidos} />}
          {enCompeticiones.map(({ comp }) => (
            <Resultados key={comp.id} comp={comp} slug={slug} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ResumenCompeticion({ comp, fila }) {
  const empezada = fila.pj > 0;
  const forma = partidosDeEquipo(comp, slugEquipo(fila.equipo))
    .filter((p) => p.resultado)
    .slice(-5);
  return (
    <div className="liga-propia mb-3">
      <div className="liga-propia-pos">
        <span>{empezada ? `${fila.posicion}º` : "—"}</span>
        <small>{nombreComp(comp)}</small>
        <small>{empezada ? `de ${comp.clasificacion.length}` : "sin empezar"}</small>
      </div>
      <div className="liga-propia-datos">
        <Dato valor={fila.pts} label="Puntos" destacado />
        <Dato valor={fila.pj} label="Jugados" />
        <Dato valor={`${fila.g}-${fila.e}-${fila.p}`} label="G-E-P" />
        <Dato valor={`${fila.gf}:${fila.gc}`} label="Goles" />
      </div>
      {forma.length > 0 && (
        <div className="equipo-forma">
          <small>Forma</small>
          {forma.map((p) => (
            <span key={p.jornada} className={`forma-dot result-${p.resultado.letra}`} title={`J${p.jornada}: ${p.resultado.gf}-${p.resultado.gc}`}>
              {p.resultado.letra}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Plantilla({ actas }) {
  const { plantilla, staff, partidos } = actas;
  return (
    <section className="panel">
      <h2 className="panel-title">
        <i className="bi bi-people-fill" />Plantilla
        {plantilla.length > 0 && <span className="panel-title-extra">{plantilla.length} jugadores</span>}
      </h2>
      {plantilla.length === 0 ? (
        <p className="text-muted mb-0">
          Todavía no tenemos el acta de ningún partido contra ellos. La plantilla se completa con cada acta.
        </p>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table align-middle mb-0 ranking-table">
              <thead>
                <tr>
                  <th className="text-center" style={{ width: 48 }}>Dorsal</th>
                  <th>Jugador</th>
                  <th className="text-center">PJ</th>
                  <th className="text-center">G</th>
                  <th className="text-center">Tarj.</th>
                </tr>
              </thead>
              <tbody>
                {plantilla.map((j) => (
                  <tr key={j.nombre} className={j.pj === 0 ? "text-muted" : ""}>
                    <td className="text-center">
                      {j.dorsales.length > 0 ? <span className="acta-dorsal">{j.dorsales.join("/")}</span> : "—"}
                    </td>
                    <td className="fw-semibold">
                      {j.nombre}
                      {staff?.entrenador === j.nombre && <span className="badge text-bg-light ms-2">Entrenador</span>}
                    </td>
                    <td className="text-center">{j.pj}</td>
                    <td className="text-center fw-bold fs-6">{j.goles || <span className="text-muted fw-normal">—</span>}</td>
                    <td className="text-center text-nowrap">
                      {j.amarillas > 0 && <span className="card-ico amarilla">{j.amarillas}</span>}
                      {j.rojas > 0 && <span className="card-ico roja">{j.rojas}</span>}
                      {j.amarillas + j.rojas === 0 && <span className="text-muted">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {staff && (
            <div className="acta-extra mt-3">
              <b>Entrenador:</b> {staff.entrenador} · <b>Delegado:</b> {staff.delegado}
            </div>
          )}
          <p className="text-muted small mt-2 mb-0">
            Según {partidos.length === 1 ? "el acta de nuestro partido" : `las ${partidos.length} actas de nuestros partidos`} contra ellos.
            PJ cuenta los partidos en los que jugó con dorsal.
          </p>
        </>
      )}
    </section>
  );
}

function ContraNosotros({ partidos }) {
  const balance = { V: 0, E: 0, D: 0 };
  partidos.forEach((p) => {
    balance[p.golesRoda > p.golesEquipo ? "V" : p.golesRoda === p.golesEquipo ? "E" : "D"] += 1;
  });
  return (
    <section className="panel">
      <h2 className="panel-title">
        <i className="bi bi-shield-fill" />Contra Roda Bonito
        <span className="panel-title-extra">{balance.V}V {balance.E}E {balance.D}D</span>
      </h2>
      <ul className="result-list">
        {partidos.map((p) => {
          const r = p.golesRoda > p.golesEquipo ? "V" : p.golesRoda === p.golesEquipo ? "E" : "D";
          return (
            <li key={p.eventoId}>
              <Link to={`/evento/${p.eventoId}`}>
                <span className="jornada-num">J{p.jornada}</span>
                <div className="flex-fill min-w-0">
                  <div className="fw-semibold text-truncate">{nombreEquipo(p.local)} {p.resultado} {nombreEquipo(p.visitante)}</div>
                  <div className="text-muted small">{p.fecha} · {p.campo} · ver acta</div>
                </div>
                <span className={`result-chip result-${r}`} title="Resultado para Roda Bonito">{r}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Resultados({ comp, slug }) {
  const partidos = partidosDeEquipo(comp, slug);
  if (partidos.length === 0) return null;
  return (
    <section className="panel">
      <h2 className="panel-title"><i className="bi bi-calendar2-week" />{TIPO_COMP[comp.tipo] || comp.nombre}</h2>
      <ul className="result-list">
        {partidos.map((p) =>
          /descansa/i.test(p.rival) ? (
            // Jornada libre: la federación la publica como un partido contra "Descansa".
            <li key={p.jornada}>
              <div className="result-row text-muted">
                <span className="jornada-num">J{p.jornada}</span>
                <span className="result-descanso"><i className="bi bi-cup-hot" /></span>
                <div className="flex-fill min-w-0">
                  <div className="fw-semibold">Jornada de descanso</div>
                  <div className="small">{p.fecha}</div>
                </div>
              </div>
            </li>
          ) : (
          <li key={p.jornada}>
            <div className="result-row">
              <span className="jornada-num">J{p.jornada}</span>
              <EscudoEquipo nombre={p.rival} src={p.escudoRival} />
              <div className="flex-fill min-w-0">
                <div className={`fw-semibold text-truncate ${esPropio(p.rival) ? "text-danger" : ""}`}>
                  {p.local ? "vs" : "en"} <Link to={rutaEquipo(p.rival)} className="text-reset">{nombreEquipo(p.rival)}</Link>
                </div>
                <div className="text-muted small">{p.fecha}{p.campo && ` · ${p.campo}`}</div>
              </div>
              {p.resultado ? (
                <span className={`result-chip result-${p.resultado.letra}`}>
                  {p.resultado.letra} {p.resultado.gf}-{p.resultado.gc}
                </span>
              ) : (
                <span className="text-muted small text-nowrap">Por jugar</span>
              )}
            </div>
          </li>
          )
        )}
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
