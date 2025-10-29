import { cache, isRedisConnected } from '../config/redis';

describe('Redis Configuration', () => {
  describe('isRedisConnected', () => {
    it('should check Redis connection', async () => {
      // This test depends on Redis being available
      // In a real environment, you would mock the Redis client
      const connected = await isRedisConnected();
      expect(typeof connected).toBe('boolean');
    });
  });

  describe('Cache Operations', () => {
    const testKey = 'test:key';
    const testValue = { message: 'Hello World', timestamp: Date.now() };

    afterEach(async () => {
      // Clean up test data
      await cache.del(testKey);
    });

    it('should set and get a value', async () => {
      const setResult = await cache.set(testKey, testValue, 60);
      expect(setResult).toBe(true);

      const getValue = await cache.get<typeof testValue>(testKey);
      expect(getValue).toEqual(testValue);
    });

    it('should return null for non-existent key', async () => {
      const value = await cache.get('non:existent:key');
      expect(value).toBeNull();
    });

    it('should delete a key', async () => {
      await cache.set(testKey, testValue);
      
      const deleteResult = await cache.del(testKey);
      expect(deleteResult).toBe(true);

      const getValue = await cache.get(testKey);
      expect(getValue).toBeNull();
    });

    it('should check if key exists', async () => {
      await cache.set(testKey, testValue);
      
      const exists = await cache.exists(testKey);
      expect(exists).toBe(true);

      await cache.del(testKey);
      
      const existsAfter = await cache.exists(testKey);
      expect(existsAfter).toBe(false);
    });

    it('should increment a counter', async () => {
      const counterKey = 'test:counter';
      
      const value1 = await cache.incr(counterKey);
      expect(value1).toBe(1);

      const value2 = await cache.incr(counterKey);
      expect(value2).toBe(2);

      await cache.del(counterKey);
    });

    it('should handle TTL correctly', async () => {
      await cache.set(testKey, testValue, 60);
      
      const ttl = await cache.ttl(testKey);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(60);
    });

    it('should delete keys by pattern', async () => {
      const pattern = 'test:pattern';
      await cache.set(`${pattern}:1`, { id: 1 });
      await cache.set(`${pattern}:2`, { id: 2 });
      await cache.set(`${pattern}:3`, { id: 3 });

      const deletedCount = await cache.delPattern(`${pattern}:*`);
      expect(deletedCount).toBe(3);
    });
  });
});







