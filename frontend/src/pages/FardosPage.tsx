import { useState } from "react";
import type { FormEvent } from "react";
import type { Errores, Fardo, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Modal from "../components/Modal";
import Campo from "../components/Campo";
import Insignia from "../components/Insignia";
import Icono from "../components/Icono";
import {
  buscarFardo, formatearCodigo, nombreCategoria, nombreDeposito, siguienteNumeroCodigo,
} from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { formatoFecha, hoyISO } from "../utils/fechas";
import { patch, post } from "../api";

interface FormFardo {
  codigo: string;
  categoriaId: string;
  depositoId: string;
  costo: string;
  fechaCompra: string;
}

export default function FardosPage({ datos, usuario, avisar }: PropsPagina) {
  const { fardos, categorias, depositos } = datos;
  const esAdmin = usuario.rol === "administrador";

  // Filtros de la tabla
  const [texto, setTexto] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroDeposito, setFiltroDeposito] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [verInactivos, setVerInactivos] = useState(false);

  // Formulario (modal) de nuevo / editar
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<FormFardo>({ codigo: "", categoriaId: "", depositoId: "", costo: "", fechaCompra: hoyISO() });
  const [errores, setErrores] = useState<Errores>({});

  function cambiar(campo: keyof FormFardo, valor: string) {
    setForm({ ...form, [campo]: valor });
  }

  function abrirNuevo() {
    setForm({ codigo: formatearCodigo(siguienteNumeroCodigo(fardos)), categoriaId: "", depositoId: "", costo: "", fechaCompra: hoyISO() });
    setErrores({});
    setEditandoId(null);
    setFormAbierto(true);
  }

  function abrirEditar(f: Fardo) {
    setForm({ codigo: f.codigo, categoriaId: String(f.categoriaId), depositoId: String(f.depositoId), costo: String(f.costo), fechaCompra: f.fechaCompra });
    setErrores({});
    setEditandoId(f.id);
    setFormAbierto(true);
  }

  function validar(): Errores {
    const e: Errores = {};
    const codigo = form.codigo.trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,20}$/.test(codigo)) e.codigo = "Usa de 3 a 20 letras, números o guiones. Ejemplo: FAR-044.";
    else if (fardos.some((f) => f.codigo === codigo && f.id !== editandoId)) e.codigo = "Ya existe un fardo con ese código.";
    if (form.categoriaId === "") e.categoriaId = "Elige una categoría.";
    if (editandoId === null && form.depositoId === "") e.depositoId = "Elige el depósito donde se guardará.";
    if (form.costo === "" || Number(form.costo) <= 0) e.costo = "Escribe un costo mayor a 0.";
    if (form.fechaCompra === "") e.fechaCompra = "Elige la fecha de compra.";
    else if (form.fechaCompra > hoyISO()) e.fechaCompra = "La fecha no puede ser futura.";
    return e;
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    try {
      if (editandoId === null) await post("/fardos", { codigo: form.codigo.trim().toUpperCase(), categoriaId: Number(form.categoriaId), depositoId: Number(form.depositoId), costo: Number(form.costo), fechaCompra: form.fechaCompra });
      else await patch(`/fardos/${editandoId}`, { categoriaId: Number(form.categoriaId), costo: Number(form.costo), fechaCompra: form.fechaCompra });
      await datos.recargar(); avisar(editandoId === null ? "Fardo registrado." : "Fardo actualizado."); setFormAbierto(false);
    } catch (e) { avisar(e instanceof Error ? e.message : "No se pudo guardar el fardo.", "error"); }
  }

  // Eliminación lógica: el fardo no se borra, solo se marca como inactivo.
  async function desactivarFardo(f: Fardo) {
    if (f.estado === "vendido") {
      avisar("Los fardos vendidos se conservan para el historial y no se pueden desactivar.", "error");
      return;
    }
    if (!window.confirm(`¿Desactivar el fardo ${f.codigo}? Podrás reactivarlo después.`)) return;
    try { await patch(`/fardos/${f.id}/desactivar`); await datos.recargar(); avisar(`Fardo ${f.codigo} desactivado.`); }
    catch (e) { avisar(e instanceof Error ? e.message : "No se pudo desactivar el fardo.", "error"); }
  }

  async function reactivarFardo(f: Fardo) {
    try { await patch(`/fardos/${f.id}/activar`); await datos.recargar(); avisar(`Fardo ${f.codigo} reactivado.`); }
    catch (e) { avisar(e instanceof Error ? e.message : "No se pudo reactivar el fardo.", "error"); }
  }

  const lista = buscarFardo(fardos, texto, categorias, depositos)
    .filter((f) => verInactivos || f.activo)
    .filter((f) => filtroCategoria === "" || f.categoriaId === Number(filtroCategoria))
    .filter((f) => filtroDeposito === "" || f.depositoId === Number(filtroDeposito))
    .filter((f) => filtroEstado === "" || f.estado === filtroEstado)
    .sort((a, b) => a.codigo.localeCompare(b.codigo));

  const categoriasForm = categorias.filter((c) => c.activo || c.id === Number(form.categoriaId));
  const depositosForm = depositos.filter((d) => d.activo);

  return (
    <>
      <EncabezadoPagina titulo="Fardos" descripcion="Cada fardo tiene un código único, una categoría, un depósito y un costo.">
        <button type="button" className="boton" onClick={abrirNuevo}><Icono nombre="mas" /> Nuevo fardo</button>
      </EncabezadoPagina>

      <div className="barra-herramientas">
        <input type="search" placeholder="Buscar por código, categoría o depósito" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar fardos" />
        <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select value={filtroDeposito} onChange={(e) => setFiltroDeposito(e.target.value)} aria-label="Filtrar por depósito">
          <option value="">Todos los depósitos</option>
          {depositos.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
        </select>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} aria-label="Filtrar por estado">
          <option value="">Disponibles y vendidos</option>
          <option value="disponible">Solo disponibles</option>
          <option value="vendido">Solo vendidos</option>
        </select>
        <label className="casilla">
          <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
          Mostrar desactivados
        </label>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>Código</th><th>Categoría</th><th>Depósito</th><th>Costo</th><th>Compra</th><th>Estado</th><th>Venta</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr><td colSpan={8} className="vacio">No hay fardos con esos filtros.</td></tr>
            )}
            {lista.map((f) => (
              <tr key={f.id} className={f.activo ? "" : "fila-inactiva"}>
                <td><span className="etiqueta-fardo">{f.codigo}</span></td>
                <td>{nombreCategoria(categorias, f.categoriaId)}</td>
                <td>{nombreDeposito(depositos, f.depositoId)}</td>
                <td>{formatoBs(f.costo)}</td>
                <td>{formatoFecha(f.fechaCompra)}</td>
                <td>
                  {!f.activo ? <Insignia tipo="neutra">Desactivado</Insignia>
                    : f.estado === "disponible" ? <Insignia tipo="ok">Disponible</Insignia>
                    : <Insignia tipo="alerta">Vendido</Insignia>}
                </td>
                <td>{f.estado === "vendido" ? `${formatoBs(f.precioVenta ?? 0)} · ${formatoFecha(f.fechaVenta ?? "")}` : "—"}</td>
                <td>
                  <div className="acciones-fila">
                    {f.activo && f.estado === "disponible" && (
                      <button type="button" className="boton boton-secundario boton-chico" onClick={() => abrirEditar(f)}>Editar</button>
                    )}
                    {f.activo && esAdmin && (
                      <button type="button" className="boton boton-peligro boton-chico" onClick={() => desactivarFardo(f)}>Desactivar</button>
                    )}
                    {!f.activo && esAdmin && (
                      <button type="button" className="boton boton-secundario boton-chico" onClick={() => reactivarFardo(f)}>Reactivar</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pie-tabla">{lista.length} fardo(s) en la lista.{!esAdmin && " Solo el administrador puede desactivar fardos."}</p>

      {formAbierto && (
        <Modal titulo={editandoId === null ? "Nuevo fardo" : "Editar fardo"} onCerrar={() => setFormAbierto(false)}>
          <form onSubmit={guardar} noValidate className="formulario">
            <div className="rejilla-form">
              <Campo etiqueta="Código único" error={errores.codigo}>
                <input value={form.codigo} onChange={(e) => cambiar("codigo", e.target.value)} disabled={editandoId !== null} />
              </Campo>
              <Campo etiqueta="Categoría" error={errores.categoriaId}>
                <select value={form.categoriaId} onChange={(e) => cambiar("categoriaId", e.target.value)}>
                  <option value="">Elige una categoría</option>
                  {categoriasForm.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </Campo>
              {editandoId === null ? (
                <Campo etiqueta="Depósito" error={errores.depositoId}>
                  <select value={form.depositoId} onChange={(e) => cambiar("depositoId", e.target.value)}>
                    <option value="">Elige un depósito</option>
                    {depositosForm.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                  </select>
                </Campo>
              ) : (
                <Campo etiqueta="Depósito actual" ayuda="Para moverlo usa la página Movimientos.">
                  <input value={nombreDeposito(depositos, Number(form.depositoId))} disabled />
                </Campo>
              )}
              <Campo etiqueta="Costo de adquisición (Bs)" error={errores.costo}>
                <input type="number" min="0" step="0.01" value={form.costo} onChange={(e) => cambiar("costo", e.target.value)} />
              </Campo>
              <Campo etiqueta="Fecha de compra" error={errores.fechaCompra}>
                <input type="date" max={hoyISO()} value={form.fechaCompra} onChange={(e) => cambiar("fechaCompra", e.target.value)} />
              </Campo>
            </div>
            <div className="modal-acciones">
              <button type="button" className="boton boton-secundario" onClick={() => setFormAbierto(false)}>Cancelar</button>
              <button type="submit" className="boton">Guardar fardo</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
