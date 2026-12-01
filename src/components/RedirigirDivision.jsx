import { Navigate, useParams } from "react-router-dom";

// Las divisiones ahora son pestañas de Liga: /divisiones/:id → /liga/:id
export default function RedirigirDivision() {
  const { id } = useParams();
  return <Navigate to={`/liga/${id}`} replace />;
}
