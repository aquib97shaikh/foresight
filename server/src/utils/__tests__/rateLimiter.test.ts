import { RateLimiter } from '../rateLimiter';

describe('RateLimiter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('processes tasks immediately if within limits', async () => {
    const limiter = new RateLimiter(10, 5, 1000);
    const mockTask1 = jest.fn().mockResolvedValue('res1');
    const mockTask2 = jest.fn().mockResolvedValue('res2');

    const p1 = limiter.schedule(mockTask1);
    
    // Must advance time for minIntervalMs
    jest.advanceTimersByTime(15);
    const p2 = limiter.schedule(mockTask2);

    // Wait for the promises to flush (they don't need timer advances if their timeouts are 0)
    await Promise.resolve();

    expect(mockTask1).toHaveBeenCalled();
    expect(mockTask2).toHaveBeenCalled();
    await expect(p1).resolves.toBe('res1');
    await expect(p2).resolves.toBe('res2');
  });

  it('enforces minIntervalMs spacing', async () => {
    const minIntervalMs = 100;
    const limiter = new RateLimiter(minIntervalMs, 5, 1000);
    const mockTask1 = jest.fn().mockResolvedValue(1);
    const mockTask2 = jest.fn().mockResolvedValue(2);
    
    const p1 = limiter.schedule(mockTask1);
    const p2 = limiter.schedule(mockTask2);
    
    // First task should be executed almost immediately
    await Promise.resolve();
    expect(mockTask1).toHaveBeenCalledTimes(1);
    expect(mockTask2).not.toHaveBeenCalled();

    // Advance 50ms (not enough)
    jest.advanceTimersByTime(50);
    await Promise.resolve();
    expect(mockTask2).not.toHaveBeenCalled();

    // Advance 50ms more (enough to hit 100ms)
    jest.advanceTimersByTime(50);
    await Promise.resolve();
    
    expect(mockTask2).toHaveBeenCalledTimes(1);
  });
});

