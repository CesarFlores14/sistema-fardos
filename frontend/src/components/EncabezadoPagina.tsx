import type { ReactNode } from "react";

interface Props {
  titulo: string;
  descripcion?: string;
  children?: ReactNode;
}

export default function EncabezadoPagina({ titulo, descripcion, children }: Props) {
  return (
    <div className="encabezado-pagina">
      <div>
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {children && <div className="encabezado-acciones no-imprimir">{children}</div>}
    </div>
  );
}

