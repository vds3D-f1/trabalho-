import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_BLUEPRINTS_100,
  extractMonetagMetaContent,
  formatCurrencyBRLFromCents,
  isValidHttpUrl
} from '@adflow/shared';
import { decryptSecret, encryptSecret, hashPassword, verifyPassword } from '../utils/crypto.js';

test('hashPassword e verifyPassword validam senha com bcryptjs', async () => {
  const hash = await hashPassword('SenhaSeguraTeste2026!');
  assert.notEqual(hash, 'SenhaSeguraTeste2026!');
  assert.equal(await verifyPassword('SenhaSeguraTeste2026!', hash), true);
  assert.equal(await verifyPassword('SenhaErrada', hash), false);
});

test('encryptSecret e decryptSecret preservam token oficial sem perda', () => {
  const sampleToken = 'monetag_live_api_token_example_998877';
  const encrypted = encryptSecret(sampleToken);
  assert.notEqual(encrypted, sampleToken);
  assert.equal(decryptSecret(encrypted), sampleToken);
});

test('extractMonetagMetaContent extrai apenas meta tag oficial monetag válida', () => {
  const validTag = '<meta name="monetag" content="a1b2c3d4e5f67890">';
  assert.equal(extractMonetagMetaContent(validTag), 'a1b2c3d4e5f67890');
  assert.equal(extractMonetagMetaContent('<meta name="description" content="abc">'), null);
});

test('AGENT_BLUEPRINTS_100 gera exatamente 100 agentes únicos distribuídos nas 9 funções', () => {
  assert.equal(AGENT_BLUEPRINTS_100.length, 100);
  const codes = new Set(AGENT_BLUEPRINTS_100.map((a) => a.code));
  const roles = new Set(AGENT_BLUEPRINTS_100.map((a) => a.role));
  assert.equal(codes.size, 100);
  assert.equal(roles.size, 9);
});

test('utilitários de URL e moeda validam corretamente', () => {
  assert.equal(isValidHttpUrl('https://monetag.com'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.match(formatCurrencyBRLFromCents(12550, 'BRL'), /125,50/);
});
