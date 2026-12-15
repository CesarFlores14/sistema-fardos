import { useState } from "react";
import type { FormEvent } from "react";
import type { Deposito, Errores, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Modal from "../components/Modal";
import Campo from "../components/Campo";
import Insignia from "../components/Insignia";
import Icono from "../components/Icono";
import { patch, post, put } from "../api";

export default function DepositosPage({ datos, avisar }: PropsPagina) {
  const { depositos, fardos } = datos;

  const [verInactivos, setVerInactivos] = useState(false);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [direccion, setDireccion] = useState("");
  const [errores, setErrores] = useState<Errores>({});

  // Fardos disponibles que hay guardados en un depósito
  function fardosAlmacenados(depositoId: number): number {
    return fardos.filter((f) => f.depositoId === depositoId && f.activo && f.estado === "disponible").length;
  }

  function abrirNuevo() {
    setNombre("");
    setDireccion("");
    setErrores({});
    setEditandoId(null);
    setFormAbierto(true);
  }

  function abrirEditar(d: Deposito) {
    setNombre(d.nombre);
    setDireccion(d.direccion);
    setErrores({});
    setEditandoId(d.id);
    setFormAbierto(true);
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    const e: Errores = {};
    const limpio = nombre.trim();
    if (limpio.length < 3 || limpio.length > 40) e.nombre = "El nombre debe tener entre 3 y 40 caracteres.";
    else if (depositos.some((d) => d.nombre.toLowerCase() === limpio.toLowerCase() && d.id !== editandoId)) e.nombre = "Ya existe un depósito con ese nombre.";
    if (direccion.trim().length < 3) e.direccion = "Escribe la zona o dirección del depósito.";
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    try {
      const body = { nombre: limpio, direccion: direccion.trim() };
      if (editandoId === null) await post("/depositos", body); else await put(`/depositos/${editandoId}`, body);
      await datos.recargar(); avisar(editandoId === null ? `Depósito "${limpio}" creado.` : "Depósito actualizado."); setFormAbierto(false);
    } catch (err) { avisar(err instanceof Error ? err.message : "No se pudo guardar el depósito.", "error"); }
  }

  // Eliminación lógica. Si aún guarda fardos, primero hay que moverlos.
  async function desactivarDeposito(d: Deposito) {
    const cantidad = fardosAlmacenados(d.id);
    if (cantidad > 0) {
      avisar(`"${d.nombre}" todavía guarda ${cantidad} fardo(s). Transfiérelos a otro depósito primero.`, "error");
      return;
    }
    if (!window.confirm(`¿Desactivar "${d.nombre}"? Su historial se conserva.`)) return;
    try { await patch(`/depositos/${d.id}/desactivar`); await datos.recargar(); avisar(`Depósito "${d.nombre}" desactivado.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo desactivar.", "error"); }
  }

  async function reactivarDeposito(d: Deposito) {
    try { await patch(`/depositos/${d.id}/activar`); await datos.recargar(); avisar(`Depósito "${d.nombre}" reactivado.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo reactivar.", "error"); }
  }

  const lista = depositos.filter((d) => verInactivos || d.activo);

  return (
    <>
      <EncabezadoPagina titulo="Depósitos" descripcion="Lugares donde se guardan los fardos. Puedes agregar todos los que necesites.">
        <button type="button" className="boton" onClick={abrirNuevo}><Icono nombre="mas" /> Nuevo depósito</button>
      </EncabezadoPagina>

      <div className="barra-herramientas">
        <label className="casilla">
          <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
          Mostrar desactivados
        </label>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Dirección</th><th>Fardos almacenados</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={5} className="vacio">No hay depósitos para mostrar.</td></tr>}
            {lista.map((d) => (
              <tr key={d.id} className={d.activo ? "" : "fila-inactiva"}>
                <td><strong>{d.nombre}</strong></td>
                <td>{d.direccion}</td>
                <td>{fardosAlmacenados(d.id)}</td>
                <td>{d.activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="neutra">Desactivado</Insignia>}</td>
                <td>
                  <div className="acciones-fila">
                    {d.activo ? (
                      <>
                        <button type="button" className="boton boton-secundario boton-chico" onClick={() => abrirEditar(d)}>Editar</button>
                        <button type="button" className="boton boton-peligro boton-chico" onClick={() => desactivarDeposito(d)}>Desactivar</button>
                      </>
                    ) : (
                      <button type="button" className="boton boton-secundario boton-chico" onClick={() => reactivarDeposito(d)}>Reactivar</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formAbierto && (
        <Modal titulo={editandoId === null ? "Nuevo depósito" : "Editar depósito"} onCerrar={() => setFormAbierto(false)}>
          <form onSubmit={guardar} noValidate className="formulario">
            <Campo etiqueta="Nombre" error={errores.nombre}>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
            </Campo>
            <Campo etiqueta="Zona o dirección" error={errores.direccion}>
              <input value={direccion} onChange={(e) => setDireccion(e.target.value)} />
            </Campo>
            <div className="modal-acciones">
              <button type="button" className="boton boton-secundario" onClick={() => setFormAbierto(false)}>Cancelar</button>
              <button type="submit" className="boton">Guardar depósito</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
