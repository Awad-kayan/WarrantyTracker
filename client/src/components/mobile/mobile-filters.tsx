import React, { useState } from 'react';
import { Filter, X, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface MobileFiltersProps {
  filters: {
    search?: string;
    status?: string;
    priority?: string;
    dateRange?: string;
    customField?: string;
  };
  onFiltersChange: (filters: any) => void;
  statusOptions?: FilterOption[];
  priorityOptions?: FilterOption[];
  dateRangeOptions?: FilterOption[];
  customOptions?: FilterOption[];
  showSearch?: boolean;
  showStatus?: boolean;
  showPriority?: boolean;
  showDateRange?: boolean;
  showCustomField?: boolean;
  customFieldLabel?: string;
}

export default function MobileFilters({
  filters,
  onFiltersChange,
  statusOptions = [],
  priorityOptions = [],
  dateRangeOptions = [],
  customOptions = [],
  showSearch = true,
  showStatus = true,
  showPriority = false,
  showDateRange = false,
  showCustomField = false,
  customFieldLabel = 'Custom Filter',
}: MobileFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleFilterChange = (key: string, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value === 'all' ? undefined : value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
    setIsOpen(false);
  };

  const getActiveFilterCount = () => {
    return Object.values(filters).filter(value => value && value !== 'all').length;
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
        <div className="flex items-center space-x-2">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <Filter className="w-4 h-4 mr-2" />
                Filters
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80vh]">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              
              <div className="py-6 space-y-6">
                {/* Search Filter */}
                {showSearch && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Search</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Input
                        placeholder="Search..."
                        value={filters.search || ''}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                      />
                    </CardContent>
                  </Card>
                )}

                {/* Status Filter */}
                {showStatus && statusOptions.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Select
                        value={filters.status || 'all'}
                        onValueChange={(value) => handleFilterChange('status', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          {statusOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center justify-between w-full">
                                <span>{option.label}</span>
                                {option.count !== undefined && (
                                  <Badge variant="secondary" className="ml-2">
                                    {option.count}
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                )}

                {/* Priority Filter */}
                {showPriority && priorityOptions.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Priority</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Select
                        value={filters.priority || 'all'}
                        onValueChange={(value) => handleFilterChange('priority', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Priorities</SelectItem>
                          {priorityOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center justify-between w-full">
                                <span>{option.label}</span>
                                {option.count !== undefined && (
                                  <Badge variant="secondary" className="ml-2">
                                    {option.count}
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                )}

                {/* Date Range Filter */}
                {showDateRange && dateRangeOptions.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Date Range</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Select
                        value={filters.dateRange || 'all'}
                        onValueChange={(value) => handleFilterChange('dateRange', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select date range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Dates</SelectItem>
                          {dateRangeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                )}

                {/* Custom Field Filter */}
                {showCustomField && customOptions.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">{customFieldLabel}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Select
                        value={filters.customField || 'all'}
                        onValueChange={(value) => handleFilterChange('customField', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={`Select ${customFieldLabel.toLowerCase()}`} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All {customFieldLabel}</SelectItem>
                          {customOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              <div className="flex items-center justify-between w-full">
                                <span>{option.label}</span>
                                {option.count !== undefined && (
                                  <Badge variant="secondary" className="ml-2">
                                    {option.count}
                                  </Badge>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                )}

                {/* Clear Filters Button */}
                {activeFilterCount > 0 && (
                  <Button variant="outline" onClick={clearFilters} className="w-full">
                    <X className="w-4 h-4 mr-2" />
                    Clear All Filters
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Active Filters Display */}
        {activeFilterCount > 0 && (
          <div className="flex items-center space-x-1">
            <span className="text-sm text-gray-600">Active:</span>
            <Badge variant="secondary">{activeFilterCount}</Badge>
          </div>
        )}
      </div>

      {/* Active Filter Tags */}
      {activeFilterCount > 0 && (
        <div className="p-4 bg-blue-50 border-b">
          <div className="flex flex-wrap gap-2">
            {filters.search && (
              <Badge variant="outline" className="flex items-center gap-1">
                Search: {filters.search}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => handleFilterChange('search', '')}
                />
              </Badge>
            )}
            {filters.status && (
              <Badge variant="outline" className="flex items-center gap-1">
                Status: {statusOptions.find(o => o.value === filters.status)?.label}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => handleFilterChange('status', 'all')}
                />
              </Badge>
            )}
            {filters.priority && (
              <Badge variant="outline" className="flex items-center gap-1">
                Priority: {priorityOptions.find(o => o.value === filters.priority)?.label}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => handleFilterChange('priority', 'all')}
                />
              </Badge>
            )}
            {filters.dateRange && (
              <Badge variant="outline" className="flex items-center gap-1">
                Date: {dateRangeOptions.find(o => o.value === filters.dateRange)?.label}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => handleFilterChange('dateRange', 'all')}
                />
              </Badge>
            )}
            {filters.customField && (
              <Badge variant="outline" className="flex items-center gap-1">
                {customFieldLabel}: {customOptions.find(o => o.value === filters.customField)?.label}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => handleFilterChange('customField', 'all')}
                />
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}