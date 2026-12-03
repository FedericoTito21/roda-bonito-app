import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { AuthProvider } from "./context/AuthContext";
import PerfilGate from "./components/PerfilGate";
import Nav from "./components/Nav";
import Home from "./pages/Home";
import Calendario from "./pages/Calendario";
import CrearEvento from "./pages/CrearEvento";
import EventoDetalle from "./pages/EventoDetalle";
import Plantilla from "./pages/Plantilla";
import JugadorFicha from "./pages/JugadorFicha";
import CompletarPerfil from "./pages/CompletarPerfil";
import Estadisticas from "./pages/Estadisticas";
import Historia from "./pages/Historia";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import PizarraTacticaPagina from "./pages/PizarraTactica";
import Liga, { Copa } from "./pages/Liga";
import EquipoRival from "./pages/EquipoRival";
import NoEncontrado from "./components/NoEncontrado";
import RedirigirDivision from "./components/RedirigirDivision";
import SincronizarSemillas from "./components/SincronizarSemillas";
import Noticias from "./pages/Noticias";
import NoticiaDetalle from "./pages/NoticiaDetalle";
import NoticiaEditor from "./pages/NoticiaEditor";
import logo from "./assets/logo.png";

export default function App() {
  return (
    <AuthProvider>
      <SincronizarSemillas />
      <BrowserRouter>
        <Nav />
        <main>
          <PerfilGate>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/crear-evento" element={<CrearEvento />} />
              <Route path="/evento/:id" element={<EventoDetalle />} />
              <Route path="/plantilla" element={<Plantilla />} />
              <Route path="/jugador/:uid" element={<JugadorFicha />} />
              <Route path="/completar-perfil" element={<CompletarPerfil />} />
              <Route path="/estadisticas" element={<Estadisticas />} />
              <Route path="/liga" element={<Liga />} />
              <Route path="/copa" element={<Copa />} />
              <Route path="/copa/:id" element={<Copa />} />
              <Route path="/liga/:id" element={<Liga />} />
              <Route path="/divisiones" element={<Navigate to="/liga" replace />} />
              <Route path="/divisiones/:id" element={<RedirigirDivision />} />
              <Route path="/equipo/:slug" element={<EquipoRival />} />
              <Route path="/anuncios" element={<Navigate to="/noticies" replace />} />
              <Route path="/noticies" element={<Noticias />} />
              <Route path="/noticies/nova" element={<NoticiaEditor key="nova" />} />
              <Route path="/noticies/:id" element={<NoticiaDetalle />} />
              <Route path="/noticies/:id/editar" element={<NoticiaEditor key="editar" />} />
              <Route path="/historia" element={<Historia />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/pizarra" element={<PizarraTacticaPagina />} />
              <Route path="/pizarra/alineaciones" element={<Navigate to="/pizarra" replace />} />
              <Route path="*" element={<NoEncontrado />} />
            </Routes>
          </PerfilGate>
        </main>
        <footer className="site-footer">
          <img src={logo} alt="" />
          <div>
            <strong>Roda Bonito</strong>
            <span>Fútbol 7 · Rojo y negro · © {new Date().getFullYear()}</span>
          </div>
        </footer>
      </BrowserRouter>
    </AuthProvider>
  );
}
