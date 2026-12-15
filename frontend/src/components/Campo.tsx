import type { ReactNode } from "react";

interface Props {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  children: ReactNode;
}

// Envuelve un input/select con su etiqueta y su mensaje de error de validación.
export default function Campo({ etiqueta, error, ayuda, children }: Props) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
      {ayuda && !error && <small className="ayuda">{ayuda}</small>}
      {error && <small className="error-campo">{error}</small>}
    </label>
  );
}

