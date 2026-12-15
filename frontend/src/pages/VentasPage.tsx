import { useState } from "react";
import type { FormEvent } from "react";
import type { Errores, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Campo from "../components/Campo";
import FranjaDatos from "../components/FranjaDatos";
import {
  buscarFardo, calcularGananciaBruta, calcularTotalCostos, calcularTotalVentas, filtrarVentasPorRango,
  gananciaDe, nombreCategoria, nombreDeposito,
} from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { formatoFecha, hoyISO, primerDiaDelMes } from "../utils/fechas";
import { post } from "../api";

export default function VentasPage({ datos, avisar }: PropsPagina) {
  const { fardos, categorias, depositos } = datos;

  // Formulario de venta
  const [busqueda, setBusqueda] = useState("");
  const [fardoId, setFardoId] = useState("");
  const [precio, setPrecio] = useState("");
  const [fecha, setFecha] = useState(hoyISO());
  const [errores, setErrores] = useState<Errores>({});

  // Historial con rango de fechas
  const [desde, setDesde] = useState(primerDiaDelMes());
  const [hasta, setHasta] = useState(hoyISO());
  const [textoHistorial, setTextoHistorial] = useState("");

  const disponibles = fardos.filter((f) => f.activo && f.estado === "disponible");
  const opciones = buscarFardo(disponibles, busqueda, categorias, depositos).sort((a, b) => a.codigo.localeCompare(b.codigo));
  const fardoElegido = fardos.find((f) => f.id === Number(fardoId));
  const gananciaEstimada = fardoElegido && precio !== "" ? Number(precio) - fardoElegido.costo : null;

  async function registrarVenta(ev: FormEvent) {
    ev.preventDefault();
    const e: Errores = {};
    const precioNum = Number(precio);
    if (!fardoElegido) e.fardo = "Elige el fardo que se vendió.";
    else if (fardoElegido.estado === "vendido") e.fardo = "Este fardo ya fue vendido.";
    if (precio === "" || precioNum <= 0) e.precio = "Escribe un precio de venta mayor a 0.";
    if (fecha === "") e.fecha = "Elige la fecha de venta.";
    else if (fecha > hoyISO()) e.fecha = "La fecha no puede ser futura.";
    else if (fardoElegido && fecha < fardoElegido.fechaCompra) e.fecha = "No puede ser anterior a la fecha de compra.";
    setErrores(e);
    if (Object.keys(e).length > 0 || !fardoElegido) return;

    // El fardo pasa a "vendido": ya no aparece en la lista y no puede venderse otra vez.
    try {
      await post("/ventas", { fardoId: fardoElegido.id, precio: precioNum, fecha });
      await datos.recargar(); avisar(`Venta de ${fardoElegido.codigo} registrada por ${formatoBs(precioNum)}.`);
      setFardoId(""); setPrecio(""); setBusqueda(""); setFecha(hoyISO());
    } catch (error) { avisar(error instanceof Error ? error.message : "No se pudo registrar la venta.", "error"); }
  }

  const ventas = filtrarVentasPorRango(fardos, desde, hasta)
    .filter((f) => textoHistorial === "" || buscarFardo([f], textoHistorial, categorias, depositos).length > 0)
    .sort((a, b) => (b.fechaVenta ?? "").localeCompare(a.fechaVenta ?? "") || b.id - a.id);

  return (
    <>
      <EncabezadoPagina titulo="Ventas" descripcion="Registra la venta de un fardo disponible. Las ventas antiguas nunca se borran." />

      <section className="panel">
        <h2>Registrar venta</h2>
        <form onSubmit={registrarVenta} noValidate className="formulario">
          <div className="rejilla-form">
            <Campo etiqueta="Buscar fardo disponible" ayuda={`${opciones.length} fardo(s) para elegir`}>
              <input type="search" placeholder="Código, categoría o depósito" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </Campo>
            <Campo etiqueta="Fardo" error={errores.fardo}>
              <select value={fardoId} onChange={(e) => setFardoId(e.target.value)}>
                <option value="">Elige un fardo</option>
                {opciones.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.codigo} · {nombreCategoria(categorias, f.categoriaId)} · {nombreDeposito(depositos, f.depositoId)} · costo {formatoBs(f.costo)}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Precio de venta (Bs)" error={errores.precio}>
              <input type="number" min="0" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} />
            </Campo>
            <Campo etiqueta="Fecha de venta" error={errores.fecha}>
              <input type="date" max={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </Campo>
          </div>
          {gananciaEstimada !== null && (
            <p className={`mensaje ${gananciaEstimada >= 0 ? "mensaje-ok" : "mensaje-error"}`}>
              Ganancia bruta estimada: <strong>{formatoBs(gananciaEstimada)}</strong>
              {gananciaEstimada < 0 && " (estás vendiendo por debajo del costo)"}
            </p>
          )}
          <div className="modal-acciones">
            <button type="submit" className="boton">Registrar venta</button>
          </div>
        </form>
      </section>

      <h2 className="subtitulo">Historial de ventas</h2>
      <div className="barra-herramientas">
        <label className="campo campo-corto"><span>Desde</span><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="campo campo-corto"><span>Hasta</span><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        <label className="campo"><span>Buscar</span><input type="search" placeholder="Código, categoría o depósito" value={textoHistorial} onChange={(e) => setTextoHistorial(e.target.value)} /></label>
      </div>

      <FranjaDatos items={[
        { etiqueta: "Fardos vendidos", valor: String(ventas.length) },
        { etiqueta: "Ingresos", valor: formatoBs(calcularTotalVentas(ventas)) },
        { etiqueta: "Costos", valor: formatoBs(calcularTotalCostos(ventas)) },
        { etiqueta: "Ganancia bruta", valor: formatoBs(calcularGananciaBruta(ventas)) },
      ]} />

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Fecha</th><th>Código</th><th>Categoría</th><th>Depósito</th><th>Costo</th><th>Precio de venta</th><th>Ganancia</th><th>Registró</th></tr>
          </thead>
          <tbody>
            {ventas.length === 0 && <tr><td colSpan={8} className="vacio">No hay ventas en ese rango de fechas.</td></tr>}
            {ventas.map((f) => (
              <tr key={f.id}>
                <td>{formatoFecha(f.fechaVenta ?? "")}</td>
                <td><span className="etiqueta-fardo">{f.codigo}</span></td>
                <td>{nombreCategoria(categorias, f.categoriaId)}</td>
                <td>{nombreDeposito(depositos, f.depositoId)}</td>
                <td>{formatoBs(f.costo)}</td>
                <td>{formatoBs(f.precioVenta ?? 0)}</td>
                <td className={gananciaDe(f) >= 0 ? "texto-ok" : "texto-error"}>{formatoBs(gananciaDe(f))}</td>
                <td>{f.vendidoPor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
