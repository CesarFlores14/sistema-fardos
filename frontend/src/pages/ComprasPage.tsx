import { useState } from "react";
import type { FormEvent } from "react";
import type { Errores, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Campo from "../components/Campo";
import { nombreCategoria, nombreDeposito } from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { formatoFecha, hoyISO } from "../utils/fechas";
import { post } from "../api";

export default function ComprasPage({ datos, avisar }: PropsPagina) {
  const { compras, categorias, depositos } = datos;

  const [fecha, setFecha] = useState(hoyISO());
  const [categoriaId, setCategoriaId] = useState("");
  const [depositoId, setDepositoId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [costo, setCosto] = useState("");
  const [errores, setErrores] = useState<Errores>({});

  const totalCompra = Number(cantidad) * Number(costo);

  // Registra la compra y crea automáticamente un fardo por cada unidad comprada.
  async function registrarCompra(ev: FormEvent) {
    ev.preventDefault();
    const e: Errores = {};
    const cantidadNum = Number(cantidad);
    if (fecha === "") e.fecha = "Elige la fecha de compra.";
    else if (fecha > hoyISO()) e.fecha = "La fecha no puede ser futura.";
    if (categoriaId === "") e.categoriaId = "Elige una categoría.";
    if (depositoId === "") e.depositoId = "Elige el depósito de destino.";
    if (!Number.isInteger(cantidadNum) || cantidadNum < 1 || cantidadNum > 100) e.cantidad = "Escribe un número entero entre 1 y 100.";
    if (costo === "" || Number(costo) <= 0) e.costo = "Escribe un costo mayor a 0.";
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    const destino = nombreDeposito(depositos, Number(depositoId));
    try {
      await post("/compras", { fecha, categoriaId: Number(categoriaId), depositoId: Number(depositoId), cantidad: cantidadNum, costoUnitario: Number(costo) });
      await datos.recargar(); avisar(`Compra registrada: ${cantidadNum} fardo(s) nuevos en ${destino}.`); setCantidad(""); setCosto("");
    } catch (error) { avisar(error instanceof Error ? error.message : "No se pudo registrar la compra.", "error"); }
  }

  const historial = [...compras].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);

  return (
    <>
      <EncabezadoPagina titulo="Compras" descripcion="Al registrar una compra se crean los fardos con su código, categoría, depósito y costo." />

      <section className="panel">
        <h2>Registrar compra</h2>
        <form onSubmit={registrarCompra} noValidate className="formulario">
          <div className="rejilla-form">
            <Campo etiqueta="Fecha de compra" error={errores.fecha}>
              <input type="date" max={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </Campo>
            <Campo etiqueta="Categoría" error={errores.categoriaId}>
              <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                <option value="">Elige una categoría</option>
                {categorias.filter((c) => c.activo).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Depósito de destino" error={errores.depositoId}>
              <select value={depositoId} onChange={(e) => setDepositoId(e.target.value)}>
                <option value="">Elige un depósito</option>
                {depositos.filter((d) => d.activo).map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Cantidad de fardos" error={errores.cantidad}>
              <input type="number" min="1" max="100" step="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            </Campo>
            <Campo etiqueta="Costo por fardo (Bs)" error={errores.costo}>
              <input type="number" min="0" step="0.01" value={costo} onChange={(e) => setCosto(e.target.value)} />
            </Campo>
          </div>
          {totalCompra > 0 && <p className="mensaje mensaje-info">Total de la compra: <strong>{formatoBs(totalCompra)}</strong></p>}
          <div className="modal-acciones">
            <button type="submit" className="boton">Registrar compra</button>
          </div>
        </form>
      </section>

      <h2 className="subtitulo">Historial de compras</h2>
      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Fecha</th><th>Categoría</th><th>Depósito</th><th>Fardos</th><th>Costo por fardo</th><th>Total</th><th>Registró</th></tr>
          </thead>
          <tbody>
            {historial.length === 0 && <tr><td colSpan={7} className="vacio">Todavía no hay compras registradas.</td></tr>}
            {historial.map((c) => (
              <tr key={c.id}>
                <td>{formatoFecha(c.fecha)}</td>
                <td>{nombreCategoria(categorias, c.categoriaId)}</td>
                <td>{nombreDeposito(depositos, c.depositoId)}</td>
                <td>{c.cantidad}</td>
                <td>{formatoBs(c.costoUnitario)}</td>
                <td>{formatoBs(c.cantidad * c.costoUnitario)}</td>
                <td>{c.registradoPor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

