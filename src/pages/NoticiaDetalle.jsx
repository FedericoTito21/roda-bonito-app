import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import EscudoEquipo from "../components/EscudoEquipo";
import NoEncontrado from "../components/NoEncontrado";
import Portada from "../components/Portada";
import { nombreEquipo, rutaEquipo } from "../utils/liga";
import { TIPOS_NOTICIA, fechaNoticia, formatFechaCa, parrafos } from "../utils/noticias";

export default function NoticiaDetalle() {
  const { id } = useParams();
  const { role, loading: authLoading } = useAuth();
  // undefined = cargando · null = no existe (o es un borrador que no podés ver)
  const [noticia, setNoticia] = useState(undefined);

  useEffect(() => {
    if (authLoading) return;
    return onSnapshot(
      doc(db, "noticias", id),
      (snap) => setNoticia(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => setNoticia(null)
    );
  }, [id, authLoading]);

  if (noticia === undefined) return <div className="page">Carregant…</div>;
  if (noticia === null) {
    return <NoEncontrado titulo="Notícia no trobada" texto="Aquesta notícia no existeix o encara no s'ha publicat." icono="bi-newspaper" />;
  }

  const tipo = TIPOS_NOTICIA[noticia.tipo] || TIPOS_NOTICIA.actualitat;
  const esAdmin = role === "admin";

  return (
    <article className="page page-mid noticia fade-in">
      <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
        <Link to="/noticies" className="small fw-semibold text-reset">
          <i className="bi bi-arrow-left me-1" />Notícies
        </Link>
        {esAdmin && (
          <div className="d-flex align-items-center gap-2">
            {noticia.estado !== "publicada" && <span className="badge bg-warning text-dark">Borrador</span>}
            <Link to={`/noticies/${id}/editar`} className="btn btn-outline-danger btn-sm">
              <i className="bi bi-pencil-fill me-1" />Editar
            </Link>
          </div>
        )}
      </div>

      {noticia.portada && (
        <Portada portada={noticia.portada} foto={noticia.fotoURL} fotoPie={noticia.fotoPie} equipos={noticia.equipos} />
      )}

      <div className="noticia-kicker mb-2">
        <i className={`bi ${tipo.icon}`} />{tipo.label}
        {fechaNoticia(noticia) && <span className="text-muted fw-normal">· {formatFechaCa(fechaNoticia(noticia))}</span>}
      </div>
      <h1 className="noticia-titulo">{noticia.titulo}</h1>
      {noticia.entradilla && <p className="noticia-entradilla">{noticia.entradilla}</p>}

      {noticia.equipos?.length > 0 && (
        <div className="noticia-equipos">
          {noticia.equipos.map((eq) => (
            <Link key={eq.nombre} to={rutaEquipo(eq.nombre)} className="noticia-equipo text-reset">
              <EscudoEquipo nombre={eq.nombre} src={eq.escudo} />
              <span>{nombreEquipo(eq.nombre)}</span>
            </Link>
          ))}
        </div>
      )}

      {noticia.fotoURL && !noticia.portada && (
        <figure className="noticia-foto">
          <img src={noticia.fotoURL} alt={noticia.fotoPie || ""} />
          {noticia.fotoPie && <figcaption>{noticia.fotoPie}</figcaption>}
        </figure>
      )}

      <div className="noticia-cuerpo">
        {parrafos(noticia.cuerpo).map((p, i) => <p key={i}>{p}</p>)}
      </div>

      {noticia.eventoId && (
        <Link to={`/evento/${noticia.eventoId}`} className="btn btn-outline-secondary btn-sm mt-2">
          <i className="bi bi-file-earmark-text me-1" />Veure el partit i l'acta
        </Link>
      )}
    </article>
  );
}
