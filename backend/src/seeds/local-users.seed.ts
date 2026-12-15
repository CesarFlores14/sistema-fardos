import 'dotenv/config';
import * as argon2 from 'argon2';
import dataSource from '../database/data-source';
import { Rol, Usuario } from '../entities/entities';

async function seedLocalUsers() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('La carga de cuentas de prueba solo se permite con NODE_ENV=development.');
  }

  const adminEmail = (process.env.BOOTSTRAP_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? '';
  if (!adminEmail || !password) {
    throw new Error('Configura BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD en backend/.env.');
  }
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error('La contraseña debe tener al menos 12 caracteres e incluir mayúsculas, minúsculas, números y símbolos.');
  }

  const accounts = [
    { nombre: 'Administrador del sistema', usuario: 'admin', correo: adminEmail, rol: Rol.ADMINISTRADOR },
    { nombre: 'Empleado de prueba', usuario: 'empleado', correo: 'empleado@example.com', rol: Rol.EMPLEADO },
  ];

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(Usuario);
    for (const account of accounts) {
      const existing = await users.findOne({ where: [{ correo: account.correo }, { usuario: account.usuario }] });
      const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
      if (existing) {
        if (!existing.activo || existing.rol !== account.rol) {
          throw new Error(`La cuenta local ${account.usuario} ya existe con estado o rol diferente; no se modificó.`);
        }
        await users.update(existing.id, { passwordHash, intentosFallidos: 0, bloqueadoHasta: null });
        console.log(`Cuenta local actualizada: ${account.usuario} (${account.rol}); contraseña restablecida y bloqueos limpiados.`);
        continue;
      }

      await users.save(users.create({ ...account, passwordHash, activo: true, intentosFallidos: 0 }));
      console.log(`Cuenta local creada: ${account.usuario} (${account.rol}). La contraseña no se muestra.`);
    }
  } finally {
    await dataSource.destroy();
  }
}

seedLocalUsers().catch((error) => {
  console.error(error instanceof Error ? error.message : 'No se pudieron crear las cuentas locales.');
  process.exitCode = 1;
});
