import {
  getPagination,
  getPaginationMeta,
  getSortOrder,
  getDateRangeFilter,
} from '../utils/queryOptimization';

describe('Query Optimization Helpers', () => {
  describe('getPagination', () => {
    it('should return correct pagination for page 1', () => {
      const result = getPagination({ page: 1, limit: 10 });
      expect(result).toEqual({ skip: 0, take: 10 });
    });

    it('should return correct pagination for page 2', () => {
      const result = getPagination({ page: 2, limit: 10 });
      expect(result).toEqual({ skip: 10, take: 10 });
    });

    it('should use default values when not provided', () => {
      const result = getPagination({});
      expect(result).toEqual({ skip: 0, take: 10 });
    });

    it('should enforce minimum page of 1', () => {
      const result = getPagination({ page: 0, limit: 10 });
      expect(result).toEqual({ skip: 0, take: 10 });
    });

    it('should enforce maximum limit of 100', () => {
      const result = getPagination({ page: 1, limit: 200 });
      expect(result).toEqual({ skip: 0, take: 100 });
    });

    it('should enforce minimum limit of 1', () => {
      const result = getPagination({ page: 1, limit: 0 });
      expect(result).toEqual({ skip: 0, take: 1 });
    });
  });

  describe('getPaginationMeta', () => {
    it('should calculate pagination metadata correctly', () => {
      const result = getPaginationMeta(100, 1, 10);
      
      expect(result).toEqual({
        currentPage: 1,
        totalPages: 10,
        totalItems: 100,
        itemsPerPage: 10,
        hasNextPage: true,
        hasPreviousPage: false,
      });
    });

    it('should handle last page correctly', () => {
      const result = getPaginationMeta(100, 10, 10);
      
      expect(result).toEqual({
        currentPage: 10,
        totalPages: 10,
        totalItems: 100,
        itemsPerPage: 10,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });

    it('should handle middle page correctly', () => {
      const result = getPaginationMeta(100, 5, 10);
      
      expect(result.hasNextPage).toBe(true);
      expect(result.hasPreviousPage).toBe(true);
    });

    it('should handle odd total items', () => {
      const result = getPaginationMeta(95, 1, 10);
      expect(result.totalPages).toBe(10); // Math.ceil(95/10) = 10
    });
  });

  describe('getSortOrder', () => {
    it('should return asc by default', () => {
      const result = getSortOrder();
      expect(result).toBe('asc');
    });

    it('should return desc when specified', () => {
      const result = getSortOrder('date', 'desc');
      expect(result).toBe('desc');
    });

    it('should return asc for invalid sort order', () => {
      const result = getSortOrder('date', 'invalid');
      expect(result).toBe('asc');
    });

    it('should be case-insensitive', () => {
      const result = getSortOrder('date', 'DESC');
      expect(result).toBe('desc');
    });
  });

  describe('getDateRangeFilter', () => {
    it('should create filter with both dates', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');
      
      const result = getDateRangeFilter({ startDate, endDate });
      
      expect(result).toEqual({
        gte: startDate,
        lte: endDate,
      });
    });

    it('should create filter with only start date', () => {
      const startDate = new Date('2024-01-01');
      
      const result = getDateRangeFilter({ startDate });
      
      expect(result).toEqual({
        gte: startDate,
      });
    });

    it('should create filter with only end date', () => {
      const endDate = new Date('2024-12-31');
      
      const result = getDateRangeFilter({ endDate });
      
      expect(result).toEqual({
        lte: endDate,
      });
    });

    it('should return undefined when no dates provided', () => {
      const result = getDateRangeFilter({});
      expect(result).toBeUndefined();
    });

    it('should handle string dates', () => {
      const result = getDateRangeFilter({
        startDate: '2024-01-01',
        endDate: '2024-12-31',
      });
      
      expect(result?.gte).toBeInstanceOf(Date);
      expect(result?.lte).toBeInstanceOf(Date);
    });
  });
});







