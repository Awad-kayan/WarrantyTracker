import { useState } from "react";
import { Search, Filter, X, Calendar, User, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface SearchFilters {
  query: string;
  status: string;
  dateRange: string;
  warrantyStatus: string;
  assignedTo: string;
  vendor: string;
}

interface AdvancedSearchProps {
  onSearch: (filters: SearchFilters) => void;
  onClear: () => void;
  placeholder?: string;
}

export function AdvancedSearch({ onSearch, onClear, placeholder = "Search devices, customers, tickets..." }: AdvancedSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    status: '',
    dateRange: '',
    warrantyStatus: '',
    assignedTo: '',
    vendor: ''
  });

  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const handleFilterChange = (key: keyof SearchFilters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);

    // Update active filters
    const active = Object.entries(newFilters)
      .filter(([k, v]) => v && k !== 'query')
      .map(([k]) => k);
    setActiveFilters(active);
  };

  const handleSearch = () => {
    onSearch(filters);
    setIsOpen(false);
  };

  const handleClear = () => {
    const clearedFilters = {
      query: '',
      status: '',
      dateRange: '',
      warrantyStatus: '',
      assignedTo: '',
      vendor: ''
    };
    setFilters(clearedFilters);
    setActiveFilters([]);
    onClear();
    setIsOpen(false);
  };

  const removeFilter = (filterKey: string) => {
    handleFilterChange(filterKey as keyof SearchFilters, '');
  };

  return (
    <div className="w-full max-w-2xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          placeholder={placeholder}
          value={filters.query}
          onChange={(e) => handleFilterChange('query', e.target.value)}
          className="pl-10 pr-20 h-12 text-base"
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 px-3">
                <Filter className="w-4 h-4 mr-1" />
                Filters
                {activeFilters.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 text-xs">
                    {activeFilters.length}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="end">
              <Card className="border-0 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Filter className="w-5 h-5" />
                    Advanced Filters
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="status">Status</Label>
                      <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="under_review">Under Review</SelectItem>
                          <SelectItem value="repair_in_progress">Repair In Progress</SelectItem>
                          <SelectItem value="repaired_ready">Repaired - Ready</SelectItem>
                          <SelectItem value="delivered_to_customer">Delivered</SelectItem>
                          <SelectItem value="awaiting_replacement">Awaiting Replacement</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="warranty">Warranty Status</Label>
                      <Select value={filters.warrantyStatus} onValueChange={(value) => handleFilterChange('warrantyStatus', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="All warranties" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="under_warranty">Under Warranty</SelectItem>
                          <SelectItem value="warranty_expired">Warranty Expired</SelectItem>
                          <SelectItem value="extended_warranty">Extended Warranty</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="dateRange">Date Range</Label>
                      <Select value={filters.dateRange} onValueChange={(value) => handleFilterChange('dateRange', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="All dates" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="today">Today</SelectItem>
                          <SelectItem value="yesterday">Yesterday</SelectItem>
                          <SelectItem value="last_week">Last Week</SelectItem>
                          <SelectItem value="last_month">Last Month</SelectItem>
                          <SelectItem value="last_quarter">Last Quarter</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="assignedTo">Assigned To</Label>
                      <Select value={filters.assignedTo} onValueChange={(value) => handleFilterChange('assignedTo', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="All technicians" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="tech1">Technician 1</SelectItem>
                          <SelectItem value="tech2">Technician 2</SelectItem>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <Select value={filters.vendor} onValueChange={(value) => handleFilterChange('vendor', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="All vendors" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cisco">Cisco</SelectItem>
                        <SelectItem value="hp">HP</SelectItem>
                        <SelectItem value="dell">Dell</SelectItem>
                        <SelectItem value="lenovo">Lenovo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <Button variant="outline" onClick={handleClear}>
                      Clear All
                    </Button>
                    <Button onClick={handleSearch}>
                      Apply Filters
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </PopoverContent>
          </Popover>
          
          <Button onClick={handleSearch} size="sm" className="h-8 px-3">
            Search
          </Button>
        </div>
      </div>

      {/* Active Filters Display */}
      {activeFilters.length > 0 && (
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <span className="text-sm text-muted-foreground">Active filters:</span>
          {activeFilters.map((filterKey) => (
            <Badge key={filterKey} variant="secondary" className="flex items-center gap-1">
              <span className="capitalize">{filterKey.replace(/([A-Z])/g, ' $1').trim()}</span>
              <X 
                className="w-3 h-3 cursor-pointer hover:text-destructive" 
                onClick={() => removeFilter(filterKey)}
              />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}