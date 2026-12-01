import EscudoEquipo from "./EscudoEquipo";
import "./Portada.css";
import { nombreEquipo } from "../utils/liga";

// Portada estilo diario deportivo: cabecera, foto a sangre con titular gigante,
// marcador, destacados y faldones. Los datos vienen en `noticia.portada`.
export default function Portada({ portada: p, foto, fotoPie, equipos = [] }) {
  const escudo = (nombre) => equipos.find((e) => e.nombre.toUpperCase() === (nombre || "").toUpperCase());
  const m = p.marcador;

  return (
    <section className="portada" aria-label="Portada">
      <header className="portada-cabecera">
        <div className="portada-cabecera-nombre">LA RODA</div>
        <div className="portada-cabecera-meta">
          <span>Diari esportiu del Roda Bonito FC</span>
          <span>{p.fecha}</span>
          {p.numero && <span>Núm. {p.numero} · Gratis</span>}
        </div>
      </header>

      <div className="portada-foto">
        {foto ? <img src={foto} alt={fotoPie || ""} /> : <div className="portada-foto-vacia" />}

        {m && (
          <div className="portada-marcador">
            <span className="portada-marcador-equipo">
              <EscudoEquipo nombre={m.local} src={escudo(m.local)?.escudo} />
              {nombreEquipo(m.local)}
            </span>
            <span className="portada-marcador-res">{m.golesLocal}<i>-</i>{m.golesVisitante}</span>
            <span className="portada-marcador-equipo">
              {nombreEquipo(m.visitante)}
              <EscudoEquipo nombre={m.visitante} src={escudo(m.visitante)?.escudo} />
            </span>
          </div>
        )}

        {p.antetitulo && <div className="portada-antetitulo">{p.antetitulo}</div>}
      </div>

      <div className="portada-texto">
        <h2 className="portada-titular">{p.titular}</h2>
        {p.subtitulo && <p className="portada-subtitulo">{p.subtitulo}</p>}
        {p.destacados?.length > 0 && (
          <ul className="portada-destacados">
            {p.destacados.map((d) => <li key={d}>{d}</li>)}
          </ul>
        )}
      </div>

      {p.faldones?.length > 0 && (
        <div className="portada-faldones">
          {p.faldones.map((f) => (
            <div className="portada-faldon" key={f.titulo}>
              {f.seccion && <div className="portada-faldon-seccion">{f.seccion}</div>}
              <h3>{f.titulo}</h3>
              {f.texto && <p>{f.texto}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
