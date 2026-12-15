import { useState } from "react";
import type { FormEvent } from "react";
import type { Errores, PropsPagina, Rol, Usuario } from "../types";
import EncabezadoPagina from "../components/EncabezadoPagina";
import Modal from "../components/Modal";
import Campo from "../components/Campo";
import Insignia from "../components/Insignia";
import Icono from "../components/Icono";
import MedidorContrasena from "../components/MedidorContrasena";
import { CORREO_VALIDO, USUARIO_VALIDO, evaluarFortaleza } from "../utils/seguridad";
import { patch, post, put } from "../api";

interface FormUsuario {
  nombre: string;
  usuario: string;
  correo: string;
  rol: Rol;
  clave: string;
}

const formVacio: FormUsuario = { nombre: "", usuario: "", correo: "", rol: "empleado", clave: "" };

export default function UsuariosPage({ datos, usuario: actual, avisar }: PropsPagina) {
  const { usuarios } = datos;

  const [verInactivos, setVerInactivos] = useState(false);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<FormUsuario>(formVacio);
  const [errores, setErrores] = useState<Errores>({});

  function cambiar<K extends keyof FormUsuario>(campo: K, valor: FormUsuario[K]) {
    setForm({ ...form, [campo]: valor });
  }

  function abrirNuevo() {
    setForm(formVacio);
    setErrores({});
    setEditandoId(null);
    setFormAbierto(true);
  }

  function abrirEditar(u: Usuario) {
    setForm({ nombre: u.nombre, usuario: u.usuario, correo: u.correo, rol: u.rol, clave: "" });
    setErrores({});
    setEditandoId(u.id);
    setFormAbierto(true);
  }

  function validar(): Errores {
    const e: Errores = {};
    const esNuevo = editandoId === null;
    if (form.nombre.trim().length < 3) e.nombre = "Escribe el nombre completo (mínimo 3 letras).";
    if (esNuevo) {
      if (!USUARIO_VALIDO.test(form.usuario)) e.usuario = "De 4 a 20 caracteres: letras, números, punto o guion bajo.";
      else if (usuarios.some((u) => u.usuario.toLowerCase() === form.usuario.toLowerCase())) e.usuario = "Ese usuario ya existe.";
      if (evaluarFortaleza(form.clave).nivel === "débil") e.clave = "La contraseña es débil. Debe ser al menos intermedia.";
    }
    if (!CORREO_VALIDO.test(form.correo)) e.correo = "Escribe un correo válido.";
    else if (usuarios.some((u) => u.correo.toLowerCase() === form.correo.toLowerCase() && u.id !== editandoId)) e.correo = "Ese correo ya está registrado.";
    return e;
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    try {
      if (editandoId === null) await post("/auth/users", { nombre: form.nombre.trim(), usuario: form.usuario, correo: form.correo.trim(), contrasena: form.clave, rol: form.rol });
      else await put(`/auth/users/${editandoId}`, { nombre: form.nombre.trim(), correo: form.correo.trim(), rol: form.rol });
      await datos.recargar(); avisar(editandoId === null ? `Usuario "${form.usuario}" creado.` : "Usuario actualizado."); setFormAbierto(false);
    } catch (err) { avisar(err instanceof Error ? err.message : "No se pudo guardar el usuario.", "error"); }
  }

  // Eliminación lógica: la cuenta ya no puede ingresar, pero su historial se conserva.
  async function desactivarUsuario(u: Usuario) {
    if (u.id === actual.id) {
      avisar("No puedes desactivar tu propia cuenta.", "error");
      return;
    }
    if (!window.confirm(`¿Desactivar a ${u.nombre}? Ya no podrá ingresar al sistema.`)) return;
    try { await patch(`/auth/users/${u.id}/desactivar`); await datos.recargar(); avisar(`Usuario "${u.usuario}" desactivado.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo desactivar el usuario.", "error"); }
  }

  async function reactivarUsuario(u: Usuario) {
    try { await patch(`/auth/users/${u.id}/activar`); await datos.recargar(); avisar(`Usuario "${u.usuario}" reactivado.`); }
    catch (err) { avisar(err instanceof Error ? err.message : "No se pudo reactivar el usuario.", "error"); }
  }

  const lista = usuarios.filter((u) => verInactivos || u.activo);

  return (
    <>
      <EncabezadoPagina titulo="Usuarios" descripcion="Solo el administrador puede crear usuarios y asignar roles.">
        <button type="button" className="boton" onClick={abrirNuevo}><Icono nombre="mas" /> Nuevo usuario</button>
      </EncabezadoPagina>

      <div className="barra-herramientas">
        <label className="casilla">
          <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
          Mostrar desactivados
        </label>
      </div>

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {lista.map((u) => (
              <tr key={u.id} className={u.activo ? "" : "fila-inactiva"}>
                <td><strong>{u.nombre}</strong></td>
                <td>{u.usuario}</td>
                <td>{u.correo}</td>
                <td>{u.rol === "administrador" ? <Insignia tipo="hilo">Administrador</Insignia> : <Insignia tipo="neutra">Empleado</Insignia>}</td>
                <td>{u.activo ? <Insignia tipo="ok">Activo</Insignia> : <Insignia tipo="neutra">Desactivado</Insignia>}</td>
                <td>
                  <div className="acciones-fila">
                    {u.activo ? (
                      <>
                        <button type="button" className="boton boton-secundario boton-chico" onClick={() => abrirEditar(u)}>Editar</button>
                        <button type="button" className="boton boton-peligro boton-chico" onClick={() => desactivarUsuario(u)}>Desactivar</button>
                      </>
                    ) : (
                      <button type="button" className="boton boton-secundario boton-chico" onClick={() => reactivarUsuario(u)}>Reactivar</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formAbierto && (
        <Modal titulo={editandoId === null ? "Nuevo usuario" : "Editar usuario"} onCerrar={() => setFormAbierto(false)}>
          <form onSubmit={guardar} noValidate className="formulario">
            <Campo etiqueta="Nombre completo" error={errores.nombre}>
              <input value={form.nombre} onChange={(e) => cambiar("nombre", e.target.value)} autoFocus />
            </Campo>
            <div className="rejilla-form">
              <Campo etiqueta="Usuario" error={errores.usuario}>
                <input value={form.usuario} onChange={(e) => cambiar("usuario", e.target.value)} disabled={editandoId !== null} />
              </Campo>
              <Campo etiqueta="Rol">
                <select value={form.rol} onChange={(e) => cambiar("rol", e.target.value as Rol)}>
                  <option value="empleado">Empleado</option>
                  <option value="administrador">Administrador</option>
                </select>
              </Campo>
            </div>
            <Campo etiqueta="Correo" error={errores.correo}>
              <input type="email" value={form.correo} onChange={(e) => cambiar("correo", e.target.value)} />
            </Campo>
            {editandoId === null && (
              <>
                <Campo etiqueta="Contraseña inicial" error={errores.clave}>
                  <input type="password" value={form.clave} onChange={(e) => cambiar("clave", e.target.value)} autoComplete="new-password" />
                </Campo>
                <MedidorContrasena clave={form.clave} />
              </>
            )}
            <div className="modal-acciones">
              <button type="button" className="boton boton-secundario" onClick={() => setFormAbierto(false)}>Cancelar</button>
              <button type="submit" className="boton">Guardar usuario</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
