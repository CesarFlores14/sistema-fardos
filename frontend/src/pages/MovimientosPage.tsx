import { useState } from "react";
import type { FormEvent } from "react";
import type { Errores, PropsPagina } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Campo from "../components/Campo";
import Insignia from "../components/Insignia";
import { nombreCategoria, nombreDeposito } from "../utils/inventario";
import { formatoFechaHora } from "../utils/fechas";
import { post } from "../api";

export default function MovimientosPage({ datos, avisar }: PropsPagina) {
  const { fardos, categorias, depositos, movimientos } = datos;

  const [fardoId, setFardoId] = useState("");
  const [destinoId, setDestinoId] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [filtroTipo, setFiltroTipo] = useState("");
  const [texto, setTexto] = useState("");

  const disponibles = fardos
    .filter((f) => f.activo && f.estado === "disponible")
    .sort((a, b) => a.codigo.localeCompare(b.codigo));
  const fardoElegido = fardos.find((f) => f.id === Number(fardoId));
  const destinosPosibles = depositos.filter((d) => d.activo && (!fardoElegido || d.id !== fardoElegido.depositoId));

  // Mueve el fardo a otro depósito y deja registrado el movimiento.
  async function transferirFardo(ev: FormEvent) {
    ev.preventDefault();
    const e: Errores = {};
    if (!fardoElegido) e.fardo = "Elige el fardo que quieres mover.";
    if (destinoId === "") e.destino = "Elige el depósito de destino.";
    else if (fardoElegido && fardoElegido.depositoId === Number(destinoId)) e.destino = "El fardo ya está en ese depósito.";
    setErrores(e);
    if (Object.keys(e).length > 0 || !fardoElegido) return;

    const origen = nombreDeposito(depositos, fardoElegido.depositoId);
    const destino = nombreDeposito(depositos, Number(destinoId));
    try {
      await post("/movimientos/transferencias", { fardoId: fardoElegido.id, depositoDestinoId: Number(destinoId) });
      await datos.recargar(); avisar(`${fardoElegido.codigo} se movió de ${origen} a ${destino}.`); setFardoId(""); setDestinoId("");
    } catch (error) { avisar(error instanceof Error ? error.message : "No se pudo transferir el fardo.", "error"); }
  }

  const historial = movimientos
    .filter((m) => filtroTipo === "" || m.tipo === filtroTipo)
    .filter((m) => texto === "" || m.fardoCodigo.toLowerCase().includes(texto.trim().toLowerCase()))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);

  return (
    <>
      <EncabezadoPagina titulo="Movimientos" descripcion="Entradas, salidas y transferencias entre depósitos. Las entradas y salidas se registran solas." />

      <section className="panel">
        <h2>Transferir fardo a otro depósito</h2>
        <form onSubmit={transferirFardo} noValidate className="formulario">
          <div className="rejilla-form">
            <Campo etiqueta="Fardo" error={errores.fardo}>
              <select value={fardoId} onChange={(e) => { setFardoId(e.target.value); setDestinoId(""); }}>
                <option value="">Elige un fardo</option>
                {disponibles.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.codigo} · {nombreCategoria(categorias, f.categoriaId)} · está en {nombreDeposito(depositos, f.depositoId)}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Depósito de destino" error={errores.destino}>
              <select value={destinoId} onChange={(e) => setDestinoId(e.target.value)}>
                <option value="">Elige un depósito</option>
                {destinosPosibles.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
            </Campo>
          </div>
          <div className="modal-acciones">
            <button type="submit" className="boton">Transferir fardo</button>
          </div>
        </form>
      </section>

      <h2 className="subtitulo">Historial de movimientos</h2>
      <div className="barra-herramientas">
        <input type="search" placeholder="Buscar por código de fardo" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar movimientos" />
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} aria-label="Filtrar por tipo">
          <option value="">Todos los tipos</option>
          <option value="entrada">Entradas</option>
          <option value="salida">Salidas</option>
          <option value="transferencia">Transferencias</option>
        </select>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Fecha y hora</th><th>Tipo</th><th>Fardo</th><th>Origen</th><th>Destino</th><th>Registró</th></tr>
          </thead>
          <tbody>
            {historial.length === 0 && <tr><td colSpan={6} className="vacio">No hay movimientos con ese filtro.</td></tr>}
            {historial.map((m) => (
              <tr key={m.id}>
                <td>{formatoFechaHora(m.fecha)}</td>
                <td>
                  {m.tipo === "entrada" && <Insignia tipo="ok">Entrada</Insignia>}
                  {m.tipo === "salida" && <Insignia tipo="alerta">Salida</Insignia>}
                  {m.tipo === "transferencia" && <Insignia tipo="hilo">Transferencia</Insignia>}
                </td>
                <td><span className="etiqueta-fardo">{m.fardoCodigo}</span></td>
                <td>{m.origen}</td>
                <td>{m.destino}</td>
                <td>{m.usuario}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
