import crypto from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { AdminRole } from '@adflow/shared';
import { env } from '../config/env.js';
import { query } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { hashPassword, verifyPassword } from '../utils/crypto.js';
import { recordSystemLog } from '../utils/logger.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8)
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const adminRes = await query<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role: AdminRole;
      is_active: boolean;
    }>(`SELECT id, name, email, password_hash, role, is_active FROM admins WHERE email = $1`, [
      body.email.toLowerCase().trim()
    ]);

    const admin = adminRes.rows[0];
    if (!admin || !admin.is_active) {
      await recordSystemLog('security', 'auth.login', 'Tentativa de login com e-mail inexistente ou inativo', {
        email: body.email
      });
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    const passwordMatches = await verifyPassword(body.password, admin.password_hash);
    if (!passwordMatches) {
      await recordSystemLog('security', 'auth.login', 'Senha incorreta em tentativa de login administrativo', {
        adminId: admin.id,
        email: admin.email
      });
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    const jti = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);

    await query(
      `INSERT INTO admin_sessions (admin_id, token_jti, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [admin.id, jti, req.ip ?? null, req.headers['user-agent'] ?? null, expiresAt.toISOString()]
    );

    await query(`UPDATE admins SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1`, [admin.id]);

    const token = jwt.sign(
      { sub: admin.id, email: admin.email, name: admin.name, role: admin.role, jti },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    await recordSystemLog('info', 'auth.login', `Administrador autenticado: ${admin.email}`, {
      adminId: admin.id
    });

    res.json({
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    await query(`UPDATE admin_sessions SET revoked_at = NOW() WHERE token_jti = $1`, [req.admin!.jti]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT id, name, email, role, is_active, last_login_at, created_at
       FROM admins WHERE id = $1`,
      [req.admin!.id]
    );
    res.json({ admin: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const body = changePasswordSchema.parse(req.body);
    const result = await query<{ password_hash: string }>(
      `SELECT password_hash FROM admins WHERE id = $1`,
      [req.admin!.id]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Administrador não encontrado.' });
      return;
    }

    const ok = await verifyPassword(body.currentPassword, row.password_hash);
    if (!ok) {
      res.status(400).json({ error: 'Senha atual incorreta.' });
      return;
    }

    const nextHash = await hashPassword(body.newPassword);
    await query(`UPDATE admins SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [
      nextHash,
      req.admin!.id
    ]);
    await recordSystemLog('security', 'auth.password', 'Senha administrativa alterada', {
      adminId: req.admin!.id
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
