interface Item {
  etiqueta: string;
  valor: string;
  detalle?: string;
}

// Franja con cifras clave separadas por líneas finas.
export default function FranjaDatos({ items }: { items: Item[] }) {
  return (
    <div className="franja">
      {items.map((item) => (
        <div className="franja-item" key={item.etiqueta}>
          <span className="franja-etiqueta">{item.etiqueta}</span>
          <strong className="franja-valor">{item.valor}</strong>
          {item.detalle && <span className="franja-detalle">{item.detalle}</span>}
        </div>
      ))}
    </div>
  );
}

