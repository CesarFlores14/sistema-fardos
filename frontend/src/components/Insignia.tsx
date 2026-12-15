import type { ReactNode } from "react";

interface Props {
  tipo: "ok" | "alerta" | "neutra" | "hilo";
  children: ReactNode;
}

export default function Insignia({ tipo, children }: Props) {
  return <span className={`insignia insignia-${tipo}`}>{children}</span>;
}

