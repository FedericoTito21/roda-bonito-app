import { Link } from "react-router-dom";

// Aviso para rutas que no existen o documentos borrados (partido, jugador…).
export default function NoEncontrado({ titulo = "Página no encontrada", texto = "Esta dirección no existe o ya no está disponible.", icono = "bi-signpost-split" }) {
  return (
    <div className="page">
      <div className="empty-state">
        <i className={`bi ${icono}`} />
        <h3>{titulo}</h3>
        <p className="text-muted">{texto}</p>
        <Link to="/" className="btn btn-primary">Volver al inicio</Link>
      </div>
    </div>
  );
}
