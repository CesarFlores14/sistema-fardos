import { useState } from "react";
import type { PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Insignia from "../components/Insignia";
import { formatoFechaHora } from "../utils/fechas";

export default function AccesosPage({ datos }: PropsPagina) {
  const { accesos } = datos;
  const [texto, setTexto] = useState("");
  const [evento, setEvento] = useState("");

  const lista = accesos
    .filter((a) => texto === "" || a.usuario.toLowerCase().includes(texto.trim().toLowerCase()))
    .filter((a) => evento === "" || a.evento === evento);

  return (
    <>
      <EncabezadoPagina titulo="Registro de accesos" descripcion="Inicios y cierres de sesión, y los intentos fallidos registrados por el servidor." />

      <p className="nota">La IP, el navegador y la hora se registran desde el servidor.</p>

      <div className="barra-herramientas">
        <input type="search" placeholder="Buscar por usuario" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar por usuario" />
        <select value={evento} onChange={(e) => setEvento(e.target.value)} aria-label="Filtrar por evento">
          <option value="">Todos los eventos</option>
          <option value="ingreso">Inicios de sesión</option>
          <option value="salida">Cierres de sesión</option>
          <option value="intento fallido">Intentos fallidos</option>
        </select>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Fecha y hora</th><th>Usuario</th><th>Evento</th><th>Dirección IP</th><th>Navegador</th></tr>
          </thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={5} className="vacio">Todavía no hay accesos registrados.</td></tr>}
            {lista.map((a) => (
              <tr key={a.id}>
                <td>{formatoFechaHora(a.fecha)}</td>
                <td>{a.usuario}</td>
                <td>
                  {a.evento === "ingreso" && <Insignia tipo="ok">Inicio de sesión</Insignia>}
                  {a.evento === "salida" && <Insignia tipo="neutra">Cierre de sesión</Insignia>}
                  {a.evento === "intento fallido" && <Insignia tipo="alerta">Intento fallido</Insignia>}
                </td>
                <td>{a.ip}</td>
                <td>{a.navegador}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

