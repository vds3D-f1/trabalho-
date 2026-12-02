import test from 'node:test';
import assert from 'node:assert/strict';
import { AGENT_BLUEPRINTS_100, AGENT_ROLE_DISTRIBUTION } from '@adflow/shared';

test('distribuição dos 100 agentes soma exatamente 100 em 9 funções', () => {
  const sum = AGENT_ROLE_DISTRIBUTION.reduce((acc, item) => acc + item.count, 0);
  assert.equal(sum, 100);
  assert.equal(AGENT_BLUEPRINTS_100.length, 100);

  const byRole = new Map<string, number>();
  for (const agent of AGENT_BLUEPRINTS_100) {
    byRole.set(agent.role, (byRole.get(agent.role) ?? 0) + 1);
  }

  for (const group of AGENT_ROLE_DISTRIBUTION) {
    assert.equal(byRole.get(group.role), group.count);
  }
});
