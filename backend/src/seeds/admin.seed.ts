import 'dotenv/config';
import * as argon2 from 'argon2';
import dataSource from '../database/data-source';
import { Rol, Usuario } from '../entities/entities';

async function seedAdmin() {
  const email = (process.env.BOOTSTRAP_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? '';
  if (!email || !password || password === 'replace-with-a-strong-password') {
    throw new Error('Configura BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD en backend/.env antes de crear el administrador.');
  }
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error('La contraseña inicial debe tener al menos 12 caracteres e incluir mayúsculas, minúsculas, números y símbolos.');
  }

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(Usuario);
    const existing = await users.findOne({ where: [{ correo: email }, { usuario: 'admin' }] });
    if (existing) {
      console.log('Ya existe un usuario con el correo o nombre de usuario admin; no se modificó.');
      return;
    }
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await users.save(users.create({
      nombre: 'Administrador del sistema', usuario: 'admin', correo: email,
      passwordHash, rol: Rol.ADMINISTRADOR, activo: true, intentosFallidos: 0,
    }));
    console.log(`Administrador inicial creado para ${email}. La contraseña no se muestra.`);
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((error) => {
  console.error(error instanceof Error ? error.message : 'No se pudo crear el administrador inicial.');
  process.exitCode = 1;
});

