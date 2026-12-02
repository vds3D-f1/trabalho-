import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { recordSystemLog } from '../utils/logger.js';

export class HttpError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Rota não encontrada.' });
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Dados de entrada inválidos.',
      details: err.flatten().fieldErrors
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const message = err instanceof Error ? err.message : 'Erro interno do servidor.';
  void recordSystemLog('error', 'backend.http', message, {
    method: req.method,
    path: req.originalUrl
  });

  res.status(500).json({
    error: 'Erro interno do servidor.'
  });
}
