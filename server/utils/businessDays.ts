// Optimized business day calculation with caching
const businessDayCache = new Map<string, number>();

export function getBusinessDaysDifference(startDate: Date, endDate: Date): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // Normalize dates to start of day
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  
  // Ensure start is before end
  if (start > end) {
    return 0;
  }
  
  // Create cache key
  const cacheKey = `${start.getTime()}-${end.getTime()}`;
  
  // Check cache first
  if (businessDayCache.has(cacheKey)) {
    return businessDayCache.get(cacheKey)!;
  }
  
  let businessDays = 0;
  const currentDate = new Date(start);
  
  while (currentDate <= end) {
    const dayOfWeek = currentDate.getDay();
    // Monday = 1, Tuesday = 2, ..., Friday = 5, Saturday = 6, Sunday = 0
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      businessDays++;
    }
    currentDate.setDate(currentDate.getDate() + 1);
  }
  
  // Cache the result
  businessDayCache.set(cacheKey, businessDays);
  
  // Clean cache if it gets too large
  if (businessDayCache.size > 1000) {
    const entries = Array.from(businessDayCache.entries());
    entries.slice(0, 500).forEach(([key]) => businessDayCache.delete(key));
  }
  
  return businessDays;
}

// Alternative optimized version for bulk calculations
export function getBulkBusinessDays(dates: { start: Date; end: Date }[]): number[] {
  return dates.map(({ start, end }) => getBusinessDaysDifference(start, end));
}

// Get business days since a specific date
export function getBusinessDaysSince(date: Date): number {
  return getBusinessDaysDifference(date, new Date());
}

// Check if a date is a business day
export function isBusinessDay(date: Date): boolean {
  const dayOfWeek = date.getDay();
  return dayOfWeek !== 0 && dayOfWeek !== 6;
}

// Get the next business day
export function getNextBusinessDay(date: Date): Date {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  while (!isBusinessDay(nextDay)) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  return nextDay;
}