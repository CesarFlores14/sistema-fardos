import { useRef, useState } from "react";
import type { RefObject } from "react";
import type { PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import FranjaDatos from "../components/FranjaDatos";
import Icono from "../components/Icono";
import Modal from "../components/Modal";
import {
  calcularGananciaBruta, calcularTotalCostos, calcularTotalVentas, filtrarVentasPorRango, gananciaDe,
  nombreCategoria, nombreDeposito,
} from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { formatoFecha, hoyISO, primerDiaDelMes } from "../utils/fechas";

export default function ReportesPage({ datos, usuario }: PropsPagina) {
  const { fardos, categorias, depositos } = datos;
  const [tipo, setTipo] = useState<"ventas" | "inventario">("ventas");
  const [desde, setDesde] = useState(primerDiaDelMes());
  const [hasta, setHasta] = useState(hoyISO());
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const previewRef = useRef<HTMLIFrameElement>(null);

  const ventas = filtrarVentasPorRango(fardos, desde, hasta)
    .sort((a, b) => (a.fechaVenta ?? "").localeCompare(b.fechaVenta ?? "") || a.id - b.id);
  const disponibles = fardos.filter((f) => f.activo && f.estado === "disponible")
    .sort((a, b) => a.depositoId - b.depositoId || a.codigo.localeCompare(b.codigo));

  const nombreReporte = tipo === "ventas" ? "Reporte de ventas" : "Reporte de inventario";

  return (
    <>
      <EncabezadoPagina titulo="Reportes" descripcion="Elige un reporte, revísalo en pantalla y expórtalo a PDF.">
        <button type="button" className="boton" onClick={() => setVistaPrevia(true)}><Icono nombre="imprimir" /> Vista previa PDF</button>
      </EncabezadoPagina>

      <div className="barra-herramientas no-imprimir">
        <label className="campo campo-corto">
          <span>Reporte</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value as "ventas" | "inventario")}>
            <option value="ventas">Ventas por rango de fechas</option>
            <option value="inventario">Inventario disponible</option>
          </select>
        </label>
        {tipo === "ventas" && (
          <>
            <label className="campo campo-corto"><span>Desde</span><input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
            <label className="campo campo-corto"><span>Hasta</span><input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
          </>
        )}
      </div>
      <p className="nota no-imprimir">Al pulsar “Exportar a PDF” se abre la ventana de impresión: elige “Guardar como PDF” como destino.</p>

      <div id="contenido-reporte">
      <div className="solo-imprimir encabezado-reporte">
        <h1>Sistema de Fardos · {nombreReporte}</h1>
        <p>
          {tipo === "ventas" ? `Del ${formatoFecha(desde)} al ${formatoFecha(hasta)}` : `Estado al ${formatoFecha(hoyISO())}`}
          {" · "}Generado por {usuario.nombre}
        </p>
      </div>

      {tipo === "ventas" ? (
        <>
          <FranjaDatos items={[
            { etiqueta: "Fardos vendidos", valor: String(ventas.length) },
            { etiqueta: "Ingresos", valor: formatoBs(calcularTotalVentas(ventas)) },
            { etiqueta: "Costos", valor: formatoBs(calcularTotalCostos(ventas)) },
            { etiqueta: "Ganancia bruta", valor: formatoBs(calcularGananciaBruta(ventas)) },
          ]} />
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr><th>Fecha</th><th>Código</th><th>Categoría</th><th>Depósito</th><th>Costo</th><th>Precio de venta</th><th>Ganancia</th></tr>
              </thead>
              <tbody>
                {ventas.length === 0 && <tr><td colSpan={7} className="vacio">No hay ventas en ese rango de fechas.</td></tr>}
                {ventas.map((f) => (
                  <tr key={f.id}>
                    <td>{formatoFecha(f.fechaVenta ?? "")}</td>
                    <td><span className="etiqueta-fardo">{f.codigo}</span></td>
                    <td>{nombreCategoria(categorias, f.categoriaId)}</td>
                    <td>{nombreDeposito(depositos, f.depositoId)}</td>
                    <td>{formatoBs(f.costo)}</td>
                    <td>{formatoBs(f.precioVenta ?? 0)}</td>
                    <td>{formatoBs(gananciaDe(f))}</td>
                  </tr>
                ))}
              </tbody>
              {ventas.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Totales</td>
                    <td>{formatoBs(calcularTotalCostos(ventas))}</td>
                    <td>{formatoBs(calcularTotalVentas(ventas))}</td>
                    <td>{formatoBs(calcularGananciaBruta(ventas))}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      ) : (
        <>
          <FranjaDatos items={[
            { etiqueta: "Fardos disponibles", valor: String(disponibles.length) },
            { etiqueta: "Valor a costo", valor: formatoBs(calcularTotalCostos(disponibles)) },
            { etiqueta: "Depósitos con stock", valor: String(new Set(disponibles.map((f) => f.depositoId)).size) },
          ]} />
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr><th>Depósito</th><th>Código</th><th>Categoría</th><th>Fecha de compra</th><th>Costo</th></tr>
              </thead>
              <tbody>
                {disponibles.length === 0 && <tr><td colSpan={5} className="vacio">No hay fardos disponibles.</td></tr>}
                {disponibles.map((f) => (
                  <tr key={f.id}>
                    <td>{nombreDeposito(depositos, f.depositoId)}</td>
                    <td><span className="etiqueta-fardo">{f.codigo}</span></td>
                    <td>{nombreCategoria(categorias, f.categoriaId)}</td>
                    <td>{formatoFecha(f.fechaCompra)}</td>
                    <td>{formatoBs(f.costo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      </div>
      {vistaPrevia && <Modal titulo={nombreReporte} className="modal-pdf" onCerrar={() => setVistaPrevia(false)}>
        <div className="acciones-vista-pdf">
          <button type="button" className="boton boton-secundario" onClick={() => previewRef.current?.contentWindow?.print()}><Icono nombre="imprimir" /> Imprimir</button>
          <button type="button" className="boton" onClick={() => previewRef.current?.contentWindow?.print()}><Icono nombre="documento" /> Descargar PDF</button>
        </div>
        <ReportePreview frameRef={previewRef} />
      </Modal>}
    </>
  );
}

function ReportePreview({ frameRef }: { frameRef: RefObject<HTMLIFrameElement> }) {
  const [html] = useState(() => document.getElementById("contenido-reporte")?.innerHTML ?? "");
  const style = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]')?.href ?? "";
  return <iframe ref={frameRef} title="Vista previa del reporte" srcDoc={`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${style}"><style>body{padding:24px;background:white}.no-imprimir,.solo-imprimir{display:block}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}</style></head><body>${html}</body></html>`} />;
}
