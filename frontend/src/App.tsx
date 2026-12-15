import { useEffect, useState } from "react";
import type { Acceso, Categoria, Compra, Datos, Deposito, Fardo, Movimiento, Pagina, Usuario } from "./types";
import { api, getToken, post, setToken } from "./api";
import { MENU, puedeVer } from "./data/menu";
import BarraLateral from "./components/BarraLateral";
import Icono from "./components/Icono";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import FardosPage from "./pages/FardosPage";
import VentasPage from "./pages/VentasPage";
import ComprasPage from "./pages/ComprasPage";
import MovimientosPage from "./pages/MovimientosPage";
import EstadisticasPage from "./pages/EstadisticasPage";
import ReportesPage from "./pages/ReportesPage";
import CategoriasPage from "./pages/CategoriasPage";
import DepositosPage from "./pages/DepositosPage";
import UsuariosPage from "./pages/UsuariosPage";
import AccesosPage from "./pages/AccesosPage";

type Notice = { texto: string; tipo: "ok" | "error" } | null;

export default function App() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]); const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [depositos, setDepositos] = useState<Deposito[]>([]); const [fardos, setFardos] = useState<Fardo[]>([]);
  const [compras, setCompras] = useState<Compra[]>([]); const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [accesos, setAccesos] = useState<Acceso[]>([]);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(Boolean(getToken()));
  const [pagina, setPagina] = useState<Pagina>("dashboard");
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [aviso, setAviso] = useState<Notice>(null);
  const [modoNocturno, setModoNocturno] = useState(() => localStorage.getItem("fardos_modo_nocturno") === "true");

  async function recargar() {
    const admin = usuario?.rol === "administrador";
    const [categorias, depositos, fardos, ventas, movimientos] = await Promise.all([
      api<Categoria[]>(`/categorias${admin ? "?incluirInactivas=true" : ""}`), api<Deposito[]>(`/depositos${admin ? "?incluirInactivos=true" : ""}`), api<Fardo[]>(`/fardos${admin ? "?incluirInactivos=true" : ""}`),
      api<Fardo[]>("/ventas"), api<Movimiento[]>("/movimientos"),
    ]);
    const [compras, usuarios, accesos] = await Promise.all([
      admin ? api<Compra[]>("/compras") : Promise.resolve([]),
      admin ? api<Usuario[]>(`/auth/users${"?incluirInactivos=true"}`) : Promise.resolve([]),
      admin ? api<Acceso[]>("/accesos") : Promise.resolve([]),
    ]);
    setCategorias(categorias); setDepositos(depositos); setFardos(mergeVentas(fardos, ventas));
    setCompras(compras); setMovimientos(movimientos); setUsuarios(usuarios); setAccesos(accesos);
  }

  useEffect(() => {
    if (!getToken()) return;
    api<Usuario>("/auth/me").then(setUsuario).catch(() => { setToken(null); setUsuario(null); }).finally(() => setCargando(false));
  }, []);
  useEffect(() => {
    const expire = () => { setUsuario(null); setCategorias([]); setDepositos([]); setFardos([]); setCompras([]); setMovimientos([]); setUsuarios([]); setAccesos([]); };
    window.addEventListener("fardos:unauthorized", expire);
    return () => window.removeEventListener("fardos:unauthorized", expire);
  }, []);
  useEffect(() => { if (usuario) recargar().catch((e) => avisar(e.message, "error")); }, [usuario?.id]);
  useEffect(() => { if (!aviso) return; const id = setTimeout(() => setAviso(null), 4000); return () => clearTimeout(id); }, [aviso]);

  function avisar(texto: string, tipo: "ok" | "error" = "ok") { setAviso({ texto, tipo }); }
  async function iniciarSesion(login: { usuarioOCorreo: string; contrasena: string; captchaToken: string }) {
    const result = await post<{ accessToken: string; usuario: Usuario }>("/auth/login", login);
    setToken(result.accessToken); setUsuario(result.usuario); setPagina("dashboard");
  }
  async function cerrarSesion() {
    try { await post("/auth/logout", {}); } finally { setToken(null); setUsuario(null); setCategorias([]); setDepositos([]); setFardos([]); setCompras([]); setMovimientos([]); setUsuarios([]); setAccesos([]); setMenuAbierto(false); }
  }
  function alternarTema() { setModoNocturno((v) => { localStorage.setItem("fardos_modo_nocturno", String(!v)); return !v; }); }
  const toast = aviso && <div className={`toast toast-${aviso.tipo}`} role="status">{aviso.texto}</div>;

  if (cargando) return <div className="pantalla-cargando">Comprobando sesión…</div>;
  if (!usuario) return <>{<LoginPage onIngresar={iniciarSesion} avisar={avisar} modoNocturno={modoNocturno} onAlternarTema={alternarTema} />}{toast}</>;

  const datos: Datos = { usuarios, setUsuarios, categorias, setCategorias, depositos, setDepositos, fardos, setFardos, compras, setCompras, movimientos, setMovimientos, accesos, recargar };
  const paginaSegura: Pagina = puedeVer(pagina, usuario.rol) ? pagina : "dashboard";
  const titulo = MENU.find((m) => m.id === paginaSegura)?.etiqueta ?? "Panel";
  const props = { datos, usuario, avisar };
  const pages = {
    dashboard: <DashboardPage {...props} />, fardos: <FardosPage {...props} />, ventas: <VentasPage {...props} />,
    compras: <ComprasPage {...props} />, movimientos: <MovimientosPage {...props} />, estadisticas: <EstadisticasPage {...props} />,
    reportes: <ReportesPage {...props} />, categorias: <CategoriasPage {...props} />, depositos: <DepositosPage {...props} />,
    usuarios: <UsuariosPage {...props} />, accesos: <AccesosPage {...props} />,
  };
  return <div className={`app${modoNocturno ? " modo-nocturno" : ""}`}>
    <BarraLateral paginaActual={paginaSegura} usuario={usuario} abierta={menuAbierto} modoNocturno={modoNocturno} onAlternarTema={alternarTema}
      onNavegar={(p) => { setPagina(p); setMenuAbierto(false); window.scrollTo(0, 0); }} onCerrarMenu={() => setMenuAbierto(false)} onCerrarSesion={cerrarSesion} />
    <div className="contenido"><header className="barra-superior no-imprimir"><button type="button" className="boton-icono boton-menu" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú"><Icono nombre="menu" /></button><strong>{titulo}</strong></header><main className="pagina">{pages[paginaSegura]}</main></div>{toast}
  </div>;
}

function mergeVentas(fardos: Fardo[], ventas: Fardo[]) {
  const byId = new Map(ventas.map((f) => [f.id, f]));
  return fardos.map((f) => byId.get(f.id) ?? f);
}

