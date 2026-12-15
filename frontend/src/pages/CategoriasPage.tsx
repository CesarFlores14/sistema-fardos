import { useState } from "react";
import type { FormEvent } from "react";
import type { Categoria, Errores, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Modal from "../components/Modal";
import Campo from "../components/Campo";
import Insignia from "../components/Insignia";
import Icono from "../components/Icono";
import { patch, post, put } from "../api";

export default function CategoriasPage({ datos, avisar }: PropsPagina) {
  const { categorias, fardos } = datos;

  const [verInactivas, setVerInactivas] = useState(false);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [errores, setErrores] = useState<Errores>({});

  function abrirNueva() {
    setNombre("");
    setDescripcion("");
    setErrores({});
    setEditandoId(null);
    setFormAbierto(true);
  }

  function abrirEditar(c: Categoria) {
    setNombre(c.nombre);
    setDescripcion(c.descripcion);
    setErrores({});
    setEditandoId(c.id);
    setFormAbierto(true);
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    const e: Errores = {};
    const limpio = nombre.trim();
    if (limpio.length < 3 || limpio.length > 30) e.nombre = "El nombre debe tener entre 3 y 30 caracteres.";
    else if (categorias.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase() && c.id !== editandoId)) e.nombre = "Ya existe una categoría con ese nombre.";
    if (descripcion.length > 80) e.descripcion = "Máximo 80 caracteres.";
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    try {
      const body = { nombre: limpio, descripcion: descripcion.trim() };
      if (editandoId === null) await post("/categorias", body); else await put(`/categorias/${editandoId}`, body);
      await datos.recargar(); avisar(editandoId === null ? `Categoría "${limpio}" creada.` : "Categoría actualizada."); setFormAbierto(false);
    } catch (err) { avisar(err instanceof Error ? err.message : "No se pudo guardar la categoría.", "error"); }
  }

  // Eliminación lógica: los fardos que ya la usan conservan su historial.
  async function desactivarCategoria(c: Categoria) {
    if (!window.confirm(`¿Desactivar "${c.nombre}"? Los fardos existentes se conservan, pero no podrás elegirla en compras nuevas.`)) return;
    try { await patch(`/categorias/${c.id}/desactivar`); await datos.recargar(); avisar(`Categoría "${c.nombre}" desactivada.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo desactivar.", "error"); }
  }

  async function reactivarCategoria(c: Categoria) {
    try { await patch(`/categorias/${c.id}/activar`); await datos.recargar(); avisar(`Categoría "${c.nombre}" reactivada.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo reactivar.", "error"); }
  }

  const lista = categorias.filter((c) => verInactivas || c.activo);

  return (
    <>
      <EncabezadoPagina titulo="Categorías" descripcion="Tipos de ropa que contiene cada fardo.">
        <button type="button" className="boton" onClick={abrirNueva}><Icono nombre="mas" /> Nueva categoría</button>
      </EncabezadoPagina>

      <div className="barra-herramientas">
        <label className="casilla">
          <input type="checkbox" checked={verInactivas} onChange={(e) => setVerInactivas(e.target.checked)} />
          Mostrar desactivadas
        </label>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Descripción</th><th>Disponibles</th><th>Vendidos</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {lista.length === 0 && <tr><td colSpan={6} className="vacio">No hay categorías para mostrar.</td></tr>}
            {lista.map((c) => (
              <tr key={c.id} className={c.activo ? "" : "fila-inactiva"}>
                <td><strong>{c.nombre}</strong></td>
                <td>{c.descripcion || "—"}</td>
                <td>{fardos.filter((f) => f.categoriaId === c.id && f.activo && f.estado === "disponible").length}</td>
                <td>{fardos.filter((f) => f.categoriaId === c.id && f.estado === "vendido").length}</td>
                <td>{c.activo ? <Insignia tipo="ok">Activa</Insignia> : <Insignia tipo="neutra">Desactivada</Insignia>}</td>
                <td>
                  <div className="acciones-fila">
                    {c.activo ? (
                      <>
                        <button type="button" className="boton boton-secundario boton-chico" onClick={() => abrirEditar(c)}>Editar</button>
                        <button type="button" className="boton boton-peligro boton-chico" onClick={() => desactivarCategoria(c)}>Desactivar</button>
                      </>
                    ) : (
                      <button type="button" className="boton boton-secundario boton-chico" onClick={() => reactivarCategoria(c)}>Reactivar</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formAbierto && (
        <Modal titulo={editandoId === null ? "Nueva categoría" : "Editar categoría"} onCerrar={() => setFormAbierto(false)}>
          <form onSubmit={guardar} noValidate className="formulario">
            <Campo etiqueta="Nombre" error={errores.nombre}>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
            </Campo>
            <Campo etiqueta="Descripción (opcional)" error={errores.descripcion}>
              <input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </Campo>
            <div className="modal-acciones">
              <button type="button" className="boton boton-secundario" onClick={() => setFormAbierto(false)}>Cancelar</button>
              <button type="submit" className="boton">Guardar categoría</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

