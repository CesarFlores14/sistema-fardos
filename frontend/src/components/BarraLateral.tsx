import type { Pagina, Usuario } from "../types";
import { MENU } from "../data/menu";
import Icono from "./Icono";

interface Props {
  paginaActual: Pagina;
  usuario: Usuario;
  abierta: boolean;
  onNavegar: (pagina: Pagina) => void;
  onCerrarMenu: () => void;
  onCerrarSesion: () => void;
  modoNocturno: boolean;
  onAlternarTema: () => void;
}

export default function BarraLateral({ paginaActual, usuario, abierta, onNavegar, onCerrarMenu, onCerrarSesion, modoNocturno, onAlternarTema }: Props) {
  // Solo se muestran las páginas permitidas para el rol del usuario.
  const permitidos = MENU.filter((item) => item.roles.includes(usuario.rol));
  const grupos = Array.from(new Set(permitidos.map((item) => item.grupo)));

  return (
    <>
      {abierta && <div className="velo" onClick={onCerrarMenu} />}
      <aside className={`barra-lateral ${abierta ? "abierta" : ""}`}>
        <div className="marca">
          <img className="marca-imagen" src="/logooficial.webp" alt="" />
          <div>
            <strong>Sistema de Fardos</strong>
            <small>Inventario y ventas</small>
          </div>
        </div>

        <nav aria-label="Menú principal">
          {grupos.map((grupo) => (
            <div className="nav-grupo" key={grupo}>
              <p className="nav-grupo-titulo">{grupo}</p>
              {permitidos.filter((item) => item.grupo === grupo).map((item) => (
                <button key={item.id} type="button"
                  className={`nav-item ${item.id === paginaActual ? "activo" : ""}`}
                  aria-current={item.id === paginaActual ? "page" : undefined}
                  onClick={() => onNavegar(item.id)}>
                  <Icono nombre={item.icono} />
                  {item.etiqueta}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="barra-pie">
          <div className="usuario-chip">
            <span className="avatar">{usuario.nombre.charAt(0).toUpperCase()}</span>
            <div>
              <strong>{usuario.nombre}</strong>
              <small>{usuario.rol === "administrador" ? "Administrador" : "Empleado"}</small>
            </div>
          </div>
          <button type="button" className="nav-item nav-tema" onClick={onAlternarTema} aria-pressed={modoNocturno}>
            <span aria-hidden="true">{modoNocturno ? "☀" : "☾"}</span>{modoNocturno ? "Modo claro" : "Modo nocturno"}
          </button>
          <button type="button" className="nav-item" onClick={onCerrarSesion}>
            <Icono nombre="salir" /> Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}

