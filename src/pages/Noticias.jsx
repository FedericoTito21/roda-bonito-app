import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNoticias } from "../hooks/useNoticias";
import PageHeader from "../components/PageHeader";
import NoticiaCard from "../components/NoticiaCard";
import { TIPOS_NOTICIA } from "../utils/noticias";

const FILTROS = [{ valor: "totes", label: "Totes" }, ...Object.entries(TIPOS_NOTICIA).map(([valor, t]) => ({ valor, label: t.label }))];

export default function Noticias() {
  const { role } = useAuth();
  const { noticias, loading } = useNoticias();
  const [filtro, setFiltro] = useState("totes");
  const esAdmin = role === "admin";

  const visibles = noticias.filter((n) => filtro === "totes" || n.tipo === filtro);
  const borradores = esAdmin ? noticias.filter((n) => n.estado !== "publicada").length : 0;
  const [primera, ...resto] = visibles;

  return (
    <div className="page">
      <PageHeader eyebrow="Roda Bonito" title="Notícies" subtitle="Cròniques, rivals i actualitat del club">
        {esAdmin && (
          <Link className="btn btn-primary" to="/noticies/nova">
            <i className="bi bi-plus-lg me-1" />Nueva noticia
          </Link>
        )}
      </PageHeader>

      {borradores > 0 && (
        <div className="info-strip mb-3">
          <i className="bi bi-pencil-square" />
          Tenés {borradores} {borradores === 1 ? "borrador" : "borradores"} sin publicar. Solo vos los ves.
        </div>
      )}

      <div className="filter-bar mb-4">
        {FILTROS.map((f) => (
          <button key={f.valor} className={`filter-chip ${filtro === f.valor ? "active" : ""}`} onClick={() => setFiltro(f.valor)}>
            {f.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-muted">Carregant…</p>}
      {!loading && visibles.length === 0 && (
        <div className="empty-state">
          <i className="bi bi-newspaper" />
          <h3>Encara no hi ha notícies</h3>
          <p className="text-muted mb-0">Aviat hi trobaràs les cròniques dels partits.</p>
        </div>
      )}

      {primera && (
        <div className="noticias-grid">
          <NoticiaCard noticia={primera} destacada />
          {resto.map((n) => <NoticiaCard key={n.id} noticia={n} />)}
        </div>
      )}
    </div>
  );
}
