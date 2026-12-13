import { describe, expect, it } from 'vitest';
import { GRAPH_VERSION } from './version';

describe('graph version', () => {
  it('is a semantic version', () => {
    expect(GRAPH_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
