import { RunichHealth } from './RunichHealth.web';

describe('RunichHealth web entry point', () => {
  it('reports unsupported health access and returns no workouts', async () => {
    const progress: string[] = [];

    await expect(RunichHealth.getAvailability()).resolves.toBe('not-supported');
    await expect(RunichHealth.getPermissions()).resolves.toEqual({ available: false, granted: false });
    await expect(RunichHealth.requestPermissions()).resolves.toEqual({ available: false, granted: false });
    await expect(RunichHealth.readWorkouts('start', 'end')).resolves.toEqual([]);
    await expect(RunichHealth.readWorkouts('start', 'end', ({ stage }) => progress.push(stage))).resolves.toEqual([]);

    expect(progress).toEqual(['availability', 'complete']);
  });
});
