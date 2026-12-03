import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUsuarios } from "../hooks/useUsuarios";
import PageHeader from "../components/PageHeader";
import PizarraTactica from "../components/pizarra/PizarraTactica";

// Pizarra táctica: la puede usar cualquier miembro del equipo con sesión iniciada.
export default function PizarraTacticaPagina() {
  const { user, perfil, isStaff, loading } = useAuth();
  const { jugadores } = useUsuarios();

  if (loading) return <div className="page">Cargando…</div>;
  if (!user || !perfil) {
    return (
      <div className="page">
        <div className="empty-state">
          <i className="bi bi-easel2" />
          <h3>Pizarra del equipo</h3>
          <p className="text-muted">La pizarra táctica es para los miembros del equipo. Iniciá sesión para usarla.</p>
          <Link to="/login" className="btn btn-primary">Iniciar sesión</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader eyebrow="Vestuario" title="Pizarra táctica" subtitle="Arrastrá las fichas, dibujá carreras y pases, animá la jugada y compartila con el equipo." />
      <PizarraTactica user={user} perfil={perfil} isStaff={isStaff} jugadores={jugadores} />
    </div>
  );
}
