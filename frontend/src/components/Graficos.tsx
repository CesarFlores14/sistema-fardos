// Gráficos estadísticos hechos a mano con HTML, CSS y SVG (sin librerías).
export interface DatoGrafico {
  etiqueta: string;
  valor: number;
}

const COLORES = ["#1f3d63", "#e9a820", "#23775a", "#7d97c0", "#a8412f", "#8a6d3b"];

interface PropsBarras {
  datos: DatoGrafico[];
  formato?: (n: number) => string;
}

export function BarrasHorizontales({ datos, formato }: PropsBarras) {
  if (datos.length === 0) return <p className="vacio">Todavía no hay datos para mostrar.</p>;
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div className="barras-h">
      {datos.map((d) => (
        <div className="barra-h-fila" key={d.etiqueta}>
          <span className="barra-h-etiqueta">{d.etiqueta}</span>
          <div className="barra-h-pista">
            <div className="barra-h-relleno" style={{ width: `${(d.valor / maximo) * 100}%` }} />
          </div>
          <span className="barra-h-valor">{formato ? formato(d.valor) : d.valor}</span>
        </div>
      ))}
    </div>
  );
}

export function BarrasVerticales({ datos, formato }: PropsBarras) {
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div className="barras-v" role="img" aria-label="Gráfico de barras por mes">
      {datos.map((d) => (
        <div className="barra-v-col" key={d.etiqueta}>
          <span className="barra-v-valor">{formato ? formato(d.valor) : d.valor}</span>
          <div className="barra-v-pista">
            <div className="barra-v-relleno" style={{ height: `${Math.max(2, (d.valor / maximo) * 100)}%` }} />
          </div>
          <span className="barra-v-etiqueta">{d.etiqueta}</span>
        </div>
      ))}
    </div>
  );
}

export function Dona({ datos }: { datos: DatoGrafico[] }) {
  const total = datos.reduce((suma, d) => suma + d.valor, 0);
  if (total === 0) return <p className="vacio">Todavía no hay ventas para mostrar.</p>;

  let acumulado = 0;
  return (
    <div className="dona">
      <svg viewBox="0 0 42 42" className="dona-svg" role="img" aria-label="Gráfico circular por categoría">
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#e6eaf0" strokeWidth="6" />
        {datos.map((d, i) => {
          const porcentaje = (d.valor / total) * 100;
          const segmento = (
            <circle key={d.etiqueta} cx="21" cy="21" r="15.9155" fill="none"
              stroke={COLORES[i % COLORES.length]} strokeWidth="6"
              strokeDasharray={`${porcentaje} ${100 - porcentaje}`} strokeDashoffset={25 - acumulado} />
          );
          acumulado += porcentaje;
          return segmento;
        })}
        <text x="21" y="22.6" textAnchor="middle" className="dona-total">{total}</text>
      </svg>
      <ul className="dona-leyenda">
        {datos.map((d, i) => (
          <li key={d.etiqueta}>
            <span className="punto" style={{ background: COLORES[i % COLORES.length] }} />
            {d.etiqueta}
            <strong>{d.valor}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

