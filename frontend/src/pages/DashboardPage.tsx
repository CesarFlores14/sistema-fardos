import type { PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import FranjaDatos from "../components/FranjaDatos";
import { BarrasHorizontales } from "../components/Graficos";
import {
  calcularGananciaBruta, calcularTotalCostos, calcularTotalVentas, filtrarVentasPorRango, nombreCategoria,
} from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { formatoFecha, hoyISO, primerDiaDelMes } from "../utils/fechas";

export default function DashboardPage({ datos, usuario }: PropsPagina) {
  const { fardos, depositos, categorias } = datos;

  const disponibles = fardos.filter((f) => f.activo && f.estado === "disponible");
  const ventasMes = filtrarVentasPorRango(fardos, primerDiaDelMes(), hoyISO());
  const ingresosMes = calcularTotalVentas(ventasMes);
  const gananciaMes = calcularGananciaBruta(ventasMes);
  const valorInventario = calcularTotalCostos(disponibles);

  const porDeposito = depositos
    .filter((d) => d.activo)
    .map((d) => ({ etiqueta: d.nombre, valor: disponibles.filter((f) => f.depositoId === d.id).length }));

  const ultimasVentas = filtrarVentasPorRango(fardos, "", "")
    .sort((a, b) => (b.fechaVenta ?? "").localeCompare(a.fechaVenta ?? "") || b.id - a.id)
    .slice(0, 6);

  return (
    <>
      <EncabezadoPagina titulo="Panel" descripcion={`Hola, ${usuario.nombre.split(" ")[0]}. Así está el negocio hoy.`} />

      <FranjaDatos items={[
        { etiqueta: "Fardos disponibles", valor: String(disponibles.length), detalle: `Valen ${formatoBs(valorInventario)} a costo` },
        { etiqueta: "Vendidos este mes", valor: String(ventasMes.length) },
        { etiqueta: "Ingresos del mes", valor: formatoBs(ingresosMes) },
        { etiqueta: "Ganancia bruta del mes", valor: formatoBs(gananciaMes), detalle: "Venta menos costo" },
      ]} />

      <div className="dos-columnas">
        <section className="panel">
          <h2>Fardos disponibles por depósito</h2>
          <BarrasHorizontales datos={porDeposito} />
        </section>

        <section className="panel">
          <h2>Últimas ventas</h2>
          {ultimasVentas.length === 0 ? (
            <p className="vacio">Aún no se registraron ventas. Ve a Ventas para registrar la primera.</p>
          ) : (
            <ul className="lista-simple">
              {ultimasVentas.map((f) => (
                <li key={f.id}>
                  <span className="etiqueta-fardo">{f.codigo}</span>
                  <span>{nombreCategoria(categorias, f.categoriaId)}<small>{formatoFecha(f.fechaVenta ?? "")}</small></span>
                  <strong>{formatoBs(f.precioVenta ?? 0)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
