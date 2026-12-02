import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { AdminRole } from '@adflow/shared';
import { env } from '../config/env.js';
import { query } from '../config/database.js';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  jti: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

interface JwtPayloadShape {
  sub: string;
  email: string;
  name: string;
  role: AdminRole;
  jti: string;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token de autenticação ausente.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayloadShape;

    const sessionResult = await query<{
      revoked_at: string | null;
      expires_at: string;
      is_active: boolean;
      role: AdminRole;
      name: string;
      email: string;
    }>(
      `SELECT s.revoked_at, s.expires_at, a.is_active, a.role, a.name, a.email
       FROM admin_sessions s
       INNER JOIN admins a ON a.id = s.admin_id
       WHERE s.token_jti = $1 AND s.admin_id = $2`,
      [decoded.jti, decoded.sub]
    );

    const session = sessionResult.rows[0];
    if (!session || session.revoked_at || !session.is_active || new Date(session.expires_at) <= new Date()) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    req.admin = {
      id: decoded.sub,
      email: session.email,
      name: session.name,
      role: session.role,
      jti: decoded.jti
    };
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido.' });
  }
}

export function requireRole(...allowedRoles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ error: 'Não autenticado.' });
      return;
    }
    if (!allowedRoles.includes(req.admin.role)) {
      res.status(403).json({ error: 'Permissão insuficiente para esta operação.' });
      return;
    }
    next();
  };
}
