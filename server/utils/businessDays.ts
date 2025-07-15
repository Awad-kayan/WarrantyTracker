import { redisCache, CACHE_KEYS, CACHE_TTL } from '../cache/redisCache';
import { logger } from './logger';

// Holiday configuration interface
interface Holiday {
  date: Date;
  name: string;
  recurring?: boolean;
  country?: string;
}

// Business days configuration
interface BusinessDaysConfig {
  workingDays: number[]; // 0 = Sunday, 1 = Monday, etc.
  holidays: Holiday[];
  timezone: string;
}

class BusinessDaysCalculator {
  private config: BusinessDaysConfig;
  private holidayCache: Map<string, boolean> = new Map();

  constructor(config?: Partial<BusinessDaysConfig>) {
    this.config = {
      workingDays: [1, 2, 3, 4, 5], // Monday to Friday
      holidays: [],
      timezone: 'UTC',
      ...config,
    };
    
    this.loadDefaultHolidays();
  }

  // Load default holidays (customizable per business)
  private loadDefaultHolidays(): void {
    const currentYear = new Date().getFullYear();
    
    // Default holidays (can be customized per business)
    const defaultHolidays: Holiday[] = [
      { date: new Date(currentYear, 0, 1), name: 'New Year\'s Day', recurring: true },
      { date: new Date(currentYear, 6, 4), name: 'Independence Day', recurring: true },
      { date: new Date(currentYear, 11, 25), name: 'Christmas Day', recurring: true },
      // Add more holidays as needed
    ];

    this.config.holidays = [...this.config.holidays, ...defaultHolidays];
  }

  // Check if a date is a working day
  isWorkingDay(date: Date): boolean {
    const dayOfWeek = date.getDay();
    
    // Check if it's a working day of the week
    if (!this.config.workingDays.includes(dayOfWeek)) {
      return false;
    }

    // Check if it's a holiday
    return !this.isHoliday(date);
  }

  // Check if a date is a holiday
  isHoliday(date: Date): boolean {
    const dateStr = date.toISOString().split('T')[0];
    
    // Check cache first
    if (this.holidayCache.has(dateStr)) {
      return this.holidayCache.get(dateStr)!;
    }

    const isHoliday = this.config.holidays.some(holiday => {
      if (holiday.recurring) {
        // For recurring holidays, compare month and day
        return holiday.date.getMonth() === date.getMonth() && 
               holiday.date.getDate() === date.getDate();
      } else {
        // For non-recurring holidays, compare exact date
        return holiday.date.toISOString().split('T')[0] === dateStr;
      }
    });

    // Cache the result
    this.holidayCache.set(dateStr, isHoliday);
    return isHoliday;
  }

  // Calculate business days between two dates
  async calculateBusinessDays(startDate: Date, endDate: Date): Promise<number> {
    const cacheKey = `business_days:${startDate.toISOString().split('T')[0]}:${endDate.toISOString().split('T')[0]}`;
    
    // Try to get from cache first
    const cached = await redisCache.get<number>(cacheKey);
    if (cached !== null) {
      return cached;
    }

    let businessDays = 0;
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      if (this.isWorkingDay(currentDate)) {
        businessDays++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Cache the result for 24 hours
    await redisCache.set(cacheKey, businessDays, CACHE_TTL.VERY_LONG);
    
    logger.debug('Business days calculated', {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      businessDays,
    });

    return businessDays;
  }

  // Add business days to a date
  async addBusinessDays(startDate: Date, businessDaysToAdd: number): Promise<Date> {
    const cacheKey = `add_business_days:${startDate.toISOString().split('T')[0]}:${businessDaysToAdd}`;
    
    // Try to get from cache first
    const cached = await redisCache.get<string>(cacheKey);
    if (cached) {
      return new Date(cached);
    }

    const resultDate = new Date(startDate);
    let businessDaysAdded = 0;

    while (businessDaysAdded < businessDaysToAdd) {
      resultDate.setDate(resultDate.getDate() + 1);
      if (this.isWorkingDay(resultDate)) {
        businessDaysAdded++;
      }
    }

    // Cache the result for 24 hours
    await redisCache.set(cacheKey, resultDate.toISOString(), CACHE_TTL.VERY_LONG);
    
    logger.debug('Business days added', {
      startDate: startDate.toISOString(),
      businessDaysToAdd,
      resultDate: resultDate.toISOString(),
    });

    return resultDate;
  }

  // Calculate days since a date (business days only)
  async getDaysSince(date: Date): Promise<number> {
    const now = new Date();
    return await this.calculateBusinessDays(date, now);
  }

  // Check if a date is delayed based on business days threshold
  async isDelayed(date: Date, thresholdDays: number): Promise<boolean> {
    const daysSince = await this.getDaysSince(date);
    return daysSince > thresholdDays;
  }

  // Get next working day
  getNextWorkingDay(date: Date): Date {
    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);
    
    while (!this.isWorkingDay(nextDay)) {
      nextDay.setDate(nextDay.getDate() + 1);
    }
    
    return nextDay;
  }

  // Get previous working day
  getPreviousWorkingDay(date: Date): Date {
    const prevDay = new Date(date);
    prevDay.setDate(prevDay.getDate() - 1);
    
    while (!this.isWorkingDay(prevDay)) {
      prevDay.setDate(prevDay.getDate() - 1);
    }
    
    return prevDay;
  }

  // Get working days in a month
  async getWorkingDaysInMonth(year: number, month: number): Promise<number> {
    const cacheKey = `working_days_month:${year}:${month}`;
    
    // Try to get from cache first
    const cached = await redisCache.get<number>(cacheKey);
    if (cached !== null) {
      return cached;
    }

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0);
    
    const workingDays = await this.calculateBusinessDays(startDate, endDate);
    
    // Cache for a very long time since month data doesn't change
    await redisCache.set(cacheKey, workingDays, CACHE_TTL.VERY_LONG * 7);
    
    return workingDays;
  }

  // Get working days remaining in current month
  async getWorkingDaysRemainingInMonth(): Promise<number> {
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    return await this.calculateBusinessDays(now, endOfMonth);
  }

  // Update configuration
  updateConfig(config: Partial<BusinessDaysConfig>): void {
    this.config = { ...this.config, ...config };
    this.holidayCache.clear(); // Clear cache when config changes
    
    logger.info('Business days configuration updated', { config });
  }

  // Add holiday
  addHoliday(holiday: Holiday): void {
    this.config.holidays.push(holiday);
    this.holidayCache.clear();
    
    logger.info('Holiday added', { holiday });
  }

  // Remove holiday
  removeHoliday(holidayName: string): void {
    this.config.holidays = this.config.holidays.filter(h => h.name !== holidayName);
    this.holidayCache.clear();
    
    logger.info('Holiday removed', { holidayName });
  }

  // Get holiday list
  getHolidays(): Holiday[] {
    return [...this.config.holidays];
  }

  // Get configuration
  getConfig(): BusinessDaysConfig {
    return { ...this.config };
  }

  // Performance analytics
  async getPerformanceMetrics(): Promise<{
    averageBusinessDays: number;
    delayedItemsCount: number;
    workingDaysThisMonth: number;
    workingDaysRemainingThisMonth: number;
    holidaysThisMonth: number;
  }> {
    const cacheKey = 'business_days_metrics';
    
    const cached = await redisCache.get<any>(cacheKey);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Calculate metrics
    const workingDaysThisMonth = await this.getWorkingDaysInMonth(currentYear, currentMonth);
    const workingDaysRemainingThisMonth = await this.getWorkingDaysRemainingInMonth();
    
    // Count holidays in current month
    const monthStart = new Date(currentYear, currentMonth, 1);
    const monthEnd = new Date(currentYear, currentMonth + 1, 0);
    let holidaysThisMonth = 0;
    
    for (let date = new Date(monthStart); date <= monthEnd; date.setDate(date.getDate() + 1)) {
      if (this.isHoliday(date)) {
        holidaysThisMonth++;
      }
    }

    const metrics = {
      averageBusinessDays: 0, // Would be calculated from actual data
      delayedItemsCount: 0,   // Would be calculated from actual data
      workingDaysThisMonth,
      workingDaysRemainingThisMonth,
      holidaysThisMonth,
    };

    // Cache for 1 hour
    await redisCache.set(cacheKey, metrics, CACHE_TTL.LONG);
    
    return metrics;
  }
}

// Create singleton instance
export const businessDaysCalculator = new BusinessDaysCalculator();

// Utility functions
export const getBusinessDaysDifference = async (startDate: Date, endDate: Date): Promise<number> => {
  return await businessDaysCalculator.calculateBusinessDays(startDate, endDate);
};

export const isBusinessDay = (date: Date): boolean => {
  return businessDaysCalculator.isWorkingDay(date);
};

export const addBusinessDays = async (date: Date, days: number): Promise<Date> => {
  return await businessDaysCalculator.addBusinessDays(date, days);
};

export const isDelayedDevice = async (receivedDate: Date, thresholdDays: number = 10): Promise<boolean> => {
  return await businessDaysCalculator.isDelayed(receivedDate, thresholdDays);
};

export const getWorkingDaysInMonth = async (year: number, month: number): Promise<number> => {
  return await businessDaysCalculator.getWorkingDaysInMonth(year, month);
};

// Export the calculator class for advanced usage
export { BusinessDaysCalculator };