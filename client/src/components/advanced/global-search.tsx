import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X, FileText, User, Package, Ticket, ArrowRight, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Link } from 'wouter';
import { formatDistanceToNow } from 'date-fns';

interface SearchResult {
  id: string;
  type: 'device' | 'customer' | 'ticket' | 'vendor';
  title: string;
  subtitle: string;
  description: string;
  url: string;
  metadata?: Record<string, any>;
  relevance: number;
  createdAt?: string;
  updatedAt?: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (url: string) => void;
}

export default function GlobalSearch({ isOpen, onClose, onNavigate }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Search API call
  const { data: results = [], isLoading } = useQuery<SearchResult[]>({
    queryKey: ['/api/search', query],
    enabled: query.length >= 2,
    staleTime: 30000, // Cache for 30 seconds
  });

  // Handle search input
  const handleSearch = (value: string) => {
    setQuery(value);
    setIsSearching(value.length >= 2);
  };

  // Handle result click
  const handleResultClick = (result: SearchResult) => {
    if (onNavigate) {
      onNavigate(result.url);
    }
    onClose();
  };

  // Get result icon
  const getResultIcon = (type: string) => {
    switch (type) {
      case 'device':
        return <Package className="w-4 h-4" />;
      case 'customer':
        return <User className="w-4 h-4" />;
      case 'ticket':
        return <Ticket className="w-4 h-4" />;
      case 'vendor':
        return <FileText className="w-4 h-4" />;
      default:
        return <Search className="w-4 h-4" />;
    }
  };

  // Get result type badge
  const getTypeBadge = (type: string) => {
    const typeColors = {
      device: 'bg-blue-100 text-blue-800',
      customer: 'bg-green-100 text-green-800',
      ticket: 'bg-orange-100 text-orange-800',
      vendor: 'bg-purple-100 text-purple-800',
    };

    return (
      <Badge variant="secondary" className={typeColors[type as keyof typeof typeColors]}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    );
  };

  // Group results by type
  const groupedResults = results.reduce((acc, result) => {
    if (!acc[result.type]) {
      acc[result.type] = [];
    }
    acc[result.type].push(result);
    return acc;
  }, {} as Record<string, SearchResult[]>);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-20">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-96 overflow-hidden">
        {/* Search Header */}
        <div className="p-4 border-b">
          <div className="flex items-center space-x-2">
            <Search className="w-5 h-5 text-gray-400" />
            <Input
              ref={inputRef}
              placeholder="Search devices, customers, tickets, vendors..."
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="border-0 p-0 text-lg focus:ring-0"
            />
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Search Results */}
        <div className="max-h-80 overflow-y-auto">
          {query.length < 2 ? (
            <div className="p-6 text-center text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Start typing to search across all data...</p>
              <div className="flex justify-center space-x-2 mt-3">
                <Badge variant="outline">Devices</Badge>
                <Badge variant="outline">Customers</Badge>
                <Badge variant="outline">Tickets</Badge>
                <Badge variant="outline">Vendors</Badge>
              </div>
            </div>
          ) : isLoading ? (
            <div className="p-6 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-sm text-gray-500">Searching...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No results found for "{query}"</p>
              <p className="text-xs mt-1">Try different keywords or check spelling</p>
            </div>
          ) : (
            <div className="divide-y">
              {Object.entries(groupedResults).map(([type, typeResults]) => (
                <div key={type} className="p-2">
                  <div className="flex items-center space-x-2 mb-2 px-2">
                    {getResultIcon(type)}
                    <span className="text-sm font-medium text-gray-700">
                      {type.charAt(0).toUpperCase() + type.slice(1)}s
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {typeResults.length}
                    </Badge>
                  </div>
                  
                  {typeResults.slice(0, 5).map((result) => (
                    <div
                      key={result.id}
                      onClick={() => handleResultClick(result)}
                      className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer group"
                    >
                      <div className="flex-shrink-0">
                        {getResultIcon(result.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {result.title}
                          </p>
                          {getTypeBadge(result.type)}
                        </div>
                        <p className="text-xs text-gray-500 truncate">
                          {result.subtitle}
                        </p>
                        {result.description && (
                          <p className="text-xs text-gray-400 truncate mt-1">
                            {result.description}
                          </p>
                        )}
                        {result.updatedAt && (
                          <div className="flex items-center space-x-1 mt-1">
                            <Clock className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-400">
                              Updated {formatDistanceToNow(new Date(result.updatedAt), { addSuffix: true })}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  ))}
                  
                  {typeResults.length > 5 && (
                    <div className="p-2 text-center">
                      <Button variant="ghost" size="sm" className="text-xs">
                        View {typeResults.length - 5} more {type}s
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search Footer */}
        {results.length > 0 && (
          <div className="p-3 border-t bg-gray-50">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Found {results.length} results</span>
              <div className="flex items-center space-x-2">
                <kbd className="px-2 py-1 bg-white border rounded">↑↓</kbd>
                <span>Navigate</span>
                <kbd className="px-2 py-1 bg-white border rounded">Enter</kbd>
                <span>Select</span>
                <kbd className="px-2 py-1 bg-white border rounded">Esc</kbd>
                <span>Close</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Hook for keyboard shortcuts
export function useGlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K to open search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      
      // Escape to close
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return {
    isOpen,
    setIsOpen,
    openSearch: () => setIsOpen(true),
    closeSearch: () => setIsOpen(false),
  };
}