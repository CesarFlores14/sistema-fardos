import { evaluarFortaleza } from "../utils/seguridad";

// Muestra si la contraseña es débil, intermedia o fuerte (requisito del docente).
export default function MedidorContrasena({ clave }: { clave: string }) {
  if (clave === "") return null;
  const { nivel, puntos } = evaluarFortaleza(clave);
  const segmentos = nivel === "débil" ? 1 : nivel === "intermedia" ? 2 : 3;
  const clase = nivel === "débil" ? "debil" : nivel === "intermedia" ? "media" : "fuerte";

  return (
    <div className={`medidor medidor-${clase}`} aria-live="polite">
      <div className="medidor-barras">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= segmentos ? "activo" : ""} />
        ))}
      </div>
      <p>Contraseña {nivel} <small>({puntos} de 5 criterios)</small></p>
      <small className="ayuda">Usa al menos 10 caracteres; 12 o más es mejor. Combina mayúsculas, minúsculas, números y símbolos.</small>
    </div>
  );
}

