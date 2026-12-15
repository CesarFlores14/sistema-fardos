import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Avisar } from "../types";
import { post } from "../api";

declare global { interface Window { hcaptcha?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void } } }
interface Props { onIngresar: (datos: { usuarioOCorreo: string; contrasena: string; captchaToken: string }) => Promise<void>; avisar: Avisar; modoNocturno: boolean; onAlternarTema: () => void }
// The sitekey is public by design; keep a fallback so Vercel can render hCaptcha
// even when VITE_HCAPTCHA_SITE_KEY has not yet been added to the project settings.
const siteKey = import.meta.env.VITE_HCAPTCHA_SITE_KEY || "2c4a8590-7588-438a-a11a-3d748a56bc0e";

export default function LoginPage({ onIngresar, avisar, modoNocturno, onAlternarTema }: Props) {
  const [identificador, setIdentificador] = useState(""); const [contrasena, setContrasena] = useState("");
  const [captchaToken, setCaptchaToken] = useState(""); const [error, setError] = useState(""); const [ocupado, setOcupado] = useState(false);
  const [recuperar, setRecuperar] = useState(false); const [correoRecuperacion, setCorreoRecuperacion] = useState("");
  const [tokenReset, setTokenReset] = useState(""); const [nuevaClave, setNuevaClave] = useState(""); const [pasoReset, setPasoReset] = useState(false);
  const captchaRef = useRef<HTMLDivElement>(null); const widgetId = useRef<string>();

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) { setRecuperar(true); setPasoReset(true); setTokenReset(token); window.history.replaceState({}, "", window.location.pathname); }
  }, []);

  useEffect(() => {
    if (!siteKey) return;
    const render = () => {
      if (!window.hcaptcha || !captchaRef.current || widgetId.current) return;
      widgetId.current = window.hcaptcha.render(captchaRef.current, { sitekey: siteKey, callback: (token: string) => setCaptchaToken(token), "expired-callback": () => setCaptchaToken(""), "error-callback": () => setCaptchaToken("") });
    };
    if (window.hcaptcha) { render(); return; }
    const existing = document.querySelector<HTMLScriptElement>('script[data-hcaptcha="true"]');
    if (existing) { existing.addEventListener("load", render); return () => existing.removeEventListener("load", render); }
    const script = document.createElement("script"); script.src = "https://js.hcaptcha.com/1/api.js?render=explicit"; script.async = true; script.defer = true; script.dataset.hcaptcha = "true"; script.onload = render; document.head.appendChild(script);
  }, []);

  async function submit(e: FormEvent) { e.preventDefault(); setError("");
    if (!identificador.trim() || !contrasena) return setError("Escribe tu usuario o correo y contraseña.");
    if (!captchaToken) return setError(siteKey ? "Completa la verificación hCaptcha." : "Falta configurar la clave pública de hCaptcha.");
    setOcupado(true);
    try { await onIngresar({ usuarioOCorreo: identificador.trim(), contrasena, captchaToken }); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo iniciar sesión."); setCaptchaToken(""); if (widgetId.current) window.hcaptcha?.reset(widgetId.current); }
    finally { setOcupado(false); }
  }

  async function pedirRecuperacion(e: FormEvent) { e.preventDefault(); setError(""); try { await post("/auth/forgot-password", { usuarioOCorreo: correoRecuperacion }); avisar("Si la cuenta existe, recibirás un correo con los pasos para recuperar el acceso."); setRecuperar(false); } catch (err) { setError(err instanceof Error ? err.message : "No se pudo solicitar la recuperación."); } }
  async function guardarNuevaClave(e: FormEvent) { e.preventDefault(); setError(""); try { await post("/auth/reset-password", { token: tokenReset, contrasena: nuevaClave }); setPasoReset(false); setRecuperar(false); avisar("Contraseña actualizada. Ya puedes iniciar sesión."); } catch (err) { setError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña."); } }

  return <div className={`login${modoNocturno ? " modo-nocturno" : ""}`}>
    <button className="login-tema" type="button" onClick={onAlternarTema}>{modoNocturno ? "☀ Modo claro" : "☾ Modo nocturno"}</button>
    <section className="login-marca"><div className="marca marca-grande"><img className="marca-imagen" src="/logooficial.webp" alt="" /><div><strong>Sistema de Fardos</strong><small>Gestión de inventario y ventas</small></div></div>
      <div className="login-mensaje"><span className="login-kicker">OPERACIÓN · INVENTARIO · VENTAS</span><h1>Todo el negocio, bajo control.</h1><p>Organiza fardos, compras y ventas desde un solo lugar.</p></div><div className="login-confianza"><span className="login-punto" /> Acceso seguro para administradores y empleados</div></section>
    <section className="login-panel">
      {recuperar ? <form className="login-form" onSubmit={pasoReset ? guardarNuevaClave : pedirRecuperacion}><h2>Recuperar contraseña</h2><p className="nota">Recibirás un enlace de recuperación en el correo asociado a tu cuenta.</p>
        {pasoReset ? <><p>El enlace ya verificó tu solicitud. Elige una contraseña nueva y segura.</p><label className="campo"><span>Nueva contraseña</span><input type="password" value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} autoComplete="new-password" required minLength={10} /></label><button className="boton boton-grande">Guardar contraseña</button></> : <><label className="campo"><span>Usuario o correo</span><input value={correoRecuperacion} onChange={(e) => setCorreoRecuperacion(e.target.value)} required /></label><button className="boton boton-grande">Enviar enlace</button></>}
        {error && <p className="mensaje mensaje-error" role="alert">{error}</p>}<button type="button" className="enlace" onClick={() => { setRecuperar(false); setPasoReset(false); setError(""); }}>Volver al inicio de sesión</button>
      </form> : <form className="login-form" onSubmit={submit}><h2>Ingresar</h2><p className="nota">Acceso protegido al sistema de inventario.</p>
        <label className="campo"><span>Usuario o correo</span><input value={identificador} onChange={(e) => setIdentificador(e.target.value)} autoComplete="username" required /></label>
        <label className="campo"><span>Contraseña</span><input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" required /></label>
        {siteKey ? <div className="campo"><span>Verificación de seguridad</span><div ref={captchaRef} /></div> : <p className="mensaje mensaje-error">hCaptcha aún necesita configuración para habilitar el inicio de sesión.</p>}
        {error && <p className="mensaje mensaje-error" role="alert">{error}</p>}<button type="submit" className="boton boton-grande" disabled={ocupado}>{ocupado ? "Verificando…" : "Entrar al sistema"}</button>
        <div className="login-enlaces"><button type="button" className="enlace" onClick={() => { setRecuperar(true); setError(""); }}>¿Olvidaste tu contraseña?</button></div>
      </form>}
    </section>
  </div>;
}
