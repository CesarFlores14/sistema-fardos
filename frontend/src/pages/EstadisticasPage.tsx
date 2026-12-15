import { useState } from "react";
import type { PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import FranjaDatos from "../components/FranjaDatos";
import { BarrasHorizontales, BarrasVerticales, Dona } from "../components/Graficos";
import { calcularGananciaBruta, calcularTotalVentas, filtrarVentasPorRango } from "../utils/inventario";
import { formatoBs } from "../utils/formato";
import { etiquetaMes, ultimosMeses } from "../utils/fechas";

type Metrica = "ingresos" | "cantidad" | "ganancia";

export default function EstadisticasPage({ datos }: PropsPagina) {
  const { fardos, categorias, depositos } = datos;
  const [metrica, setMetrica] = useState<Metrica>("ingresos");

  const vendidos = filtrarVentasPorRango(fardos, "", "");
  const ingresos = calcularTotalVentas(vendidos);
  const ganancia = calcularGananciaBruta(vendidos);
  const margen = ingresos > 0 ? (ganancia / ingresos) * 100 : 0;

  // Ventas de los últimos 6 meses (según la métrica elegida)
  const porMes = ultimosMeses(6).map((clave) => {
    const delMes = vendidos.filter((f) => (f.fechaVenta ?? "").slice(0, 7) === clave);
    let valor = delMes.length;
    if (metrica === "ingresos") valor = calcularTotalVentas(delMes);
    if (metrica === "ganancia") valor = calcularGananciaBruta(delMes);
    return { etiqueta: etiquetaMes(clave), valor };
  });

  // Fardos vendidos por categoría (solo las que tienen ventas)
  const porCategoria = categorias
    .map((c) => ({ etiqueta: c.nombre, valor: vendidos.filter((f) => f.categoriaId === c.id).length }))
    .filter((d) => d.valor > 0);

  // Fardos disponibles por depósito
  const porDeposito = depositos
    .filter((d) => d.activo)
    .map((d) => ({
      etiqueta: d.nombre,
      valor: fardos.filter((f) => f.activo && f.estado === "disponible" && f.depositoId === d.id).length,
    }));

  const formato = metrica === "cantidad" ? undefined : (n: number) => formatoBs(n).replace("Bs ", "").replace(/,00$/, "");

  return (
    <>
      <EncabezadoPagina titulo="Estadísticas" descripcion="Resultados calculados con todas las ventas registradas." />

      <FranjaDatos items={[
        { etiqueta: "Fardos vendidos", valor: String(vendidos.length) },
        { etiqueta: "Ingresos por ventas", valor: formatoBs(ingresos) },
        { etiqueta: "Ganancia bruta", valor: formatoBs(ganancia) },
        { etiqueta: "Margen sobre ventas", valor: `${margen.toFixed(1)} %` },
      ]} />

      <section className="panel">
        <div className="panel-cabecera">
          <h2>Ventas por mes</h2>
          <select value={metrica} onChange={(e) => setMetrica(e.target.value as Metrica)} aria-label="Qué mostrar en el gráfico">
            <option value="ingresos">Ingresos (Bs)</option>
            <option value="ganancia">Ganancia bruta (Bs)</option>
            <option value="cantidad">Fardos vendidos</option>
          </select>
        </div>
        <BarrasVerticales datos={porMes} formato={formato} />
      </section>

      <div className="dos-columnas">
        <section className="panel">
          <h2>Fardos vendidos por categoría</h2>
          <Dona datos={porCategoria} />
        </section>
        <section className="panel">
          <h2>Fardos disponibles por depósito</h2>
          <BarrasHorizontales datos={porDeposito} />
        </section>
      </div>
    </>
  );
}
