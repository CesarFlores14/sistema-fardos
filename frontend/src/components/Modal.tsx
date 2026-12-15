import { useEffect } from "react";
import type { ReactNode } from "react";
import Icono from "./Icono";

interface Props {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  className?: string;
}

// Ventana emergente. Se cierra con Escape, con la X o haciendo clic fuera.
export default function Modal({ titulo, onCerrar, children, className = "" }: Props) {
  useEffect(() => {
    function alPresionar(e: KeyboardEvent) {
      if (e.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [onCerrar]);

  return (
    <div className="modal-fondo" onMouseDown={onCerrar}>
      <div className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-cabecera">
          <h2>{titulo}</h2>
          <button type="button" className="boton-icono" onClick={onCerrar} aria-label="Cerrar ventana">
            <Icono nombre="cerrar" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

