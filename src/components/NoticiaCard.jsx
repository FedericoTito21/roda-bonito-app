import { Link } from "react-router-dom";
import EscudoEquipo from "./EscudoEquipo";
import { TIPOS_NOTICIA, fechaNoticia, formatFechaCa } from "../utils/noticias";

// Tarjeta de noticia para listas: foto si tiene, si no los escudos de los equipos.
export default function NoticiaCard({ noticia: n, destacada = false }) {
  const tipo = TIPOS_NOTICIA[n.tipo] || TIPOS_NOTICIA.actualitat;
  return (
    <Link to={`/noticies/${n.id}`} className={`noticia-card text-reset ${destacada ? "destacada" : ""}`}>
      <div className="noticia-card-media">
        {n.fotoURL ? (
          <img src={n.fotoURL} alt="" loading="lazy" />
        ) : (
          <div className="noticia-card-escudos">
            {(n.equipos || []).slice(0, 2).map((eq) => (
              <EscudoEquipo key={eq.nombre} nombre={eq.nombre} src={eq.escudo} />
            ))}
            {(n.equipos || []).length === 0 && <i className={`bi ${tipo.icon}`} />}
          </div>
        )}
        {n.estado !== "publicada" && <span className="noticia-borrador">Borrador</span>}
      </div>
      <div className="noticia-card-body">
        <div className="noticia-kicker">
          <i className={`bi ${tipo.icon}`} />{tipo.label}
          {fechaNoticia(n) && <span className="text-muted fw-normal">· {formatFechaCa(fechaNoticia(n))}</span>}
        </div>
        <h3>{n.titulo}</h3>
        {n.entradilla && <p>{n.entradilla}</p>}
      </div>
    </Link>
  );
}
