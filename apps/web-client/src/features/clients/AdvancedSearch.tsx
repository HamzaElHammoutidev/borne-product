import React, { useState, useEffect, useMemo } from 'react';
import { Search, Clock, X, TrendingUp } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover';
import { Client } from '@/shared/types/client';

interface AdvancedSearchProps {
  value: string;
  onChange: (value: string) => void;
  clients: Client[];
  placeholder?: string;
  onClientSelect?: (client: Client) => void;
}

const SEARCH_HISTORY_KEY = 'clientSearchHistory';
const MAX_HISTORY_ITEMS = 5;

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  value,
  onChange,
  clients,
  placeholder = 'Search clients...',
  onClientSelect,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load search history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load search history:', e);
      }
    }
  }, []);

  // Save search to history
  const saveToHistory = (searchTerm: string) => {
    if (!searchTerm.trim() || searchTerm.length < 2) return;

    const newHistory = [
      searchTerm,
      ...searchHistory.filter(item => item !== searchTerm)
    ].slice(0, MAX_HISTORY_ITEMS);

    setSearchHistory(newHistory);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(newHistory));
  };

  // Clear search history
  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem(SEARCH_HISTORY_KEY);
  };

  // Remove individual history item
  const removeHistoryItem = (item: string) => {
    const newHistory = searchHistory.filter(h => h !== item);
    setSearchHistory(newHistory);
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(newHistory));
  };

  // Determine which field matched
  const getMatchedField = (client: Client, query: string): string => {
    if (client.name.toLowerCase().includes(query)) return 'name';
    if (client.email?.toLowerCase().includes(query)) return 'email';
    if (client.phone?.includes(query)) return 'phone';
    if (client.ice?.includes(query)) return 'ice';
    return 'name';
  };

  // Get search suggestions based on current input
  const suggestions = useMemo(() => {
    if (!value.trim() || value.length < 2) return [];

    const query = value.toLowerCase().trim();
    const matches = clients.filter(client => 
      client.name.toLowerCase().includes(query) ||
      client.email?.toLowerCase().includes(query) ||
      client.phone?.includes(query) ||
      client.ice?.includes(query)
    ).slice(0, 5); // Limit to 5 suggestions

    return matches.map(client => ({
      client,
      matchedField: getMatchedField(client, query)
    }));
  }, [value, clients]);

  // Handle search input change
  const handleChange = (newValue: string) => {
    onChange(newValue);
    setShowSuggestions(true);
  };

  // Handle search submit (Enter key)
  const handleSubmit = () => {
    if (value.trim()) {
      saveToHistory(value.trim());
      setShowSuggestions(false);
    }
  };

  // Handle history item click
  const handleHistoryClick = (historyItem: string) => {
    onChange(historyItem);
    setShowSuggestions(false);
  };

  // Handle suggestion click
  const handleSuggestionClick = (client: Client) => {
    if (onClientSelect) {
      onClientSelect(client);
    }
    setShowSuggestions(false);
  };

  // Result count
  const resultCount = useMemo(() => {
    if (!value.trim()) return 0;
    const query = value.toLowerCase().trim();
    return clients.filter(client => 
      client.name.toLowerCase().includes(query) ||
      client.email?.toLowerCase().includes(query) ||
      client.phone?.includes(query) ||
      client.ice?.includes(query) ||
      client.rc?.includes(query) ||
      client.address?.toLowerCase().includes(query)
    ).length;
  }, [value, clients]);

  const shouldShowDropdown = isFocused && showSuggestions && (
    (value.trim().length >= 2 && suggestions.length > 0) ||
    (value.trim().length === 0 && searchHistory.length > 0)
  );

  return (
    <Popover open={shouldShowDropdown} onOpenChange={setShowSuggestions}>
      <PopoverTrigger asChild>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => {
              setIsFocused(true);
              setShowSuggestions(true);
            }}
            onBlur={() => {
              // Delay to allow clicks on suggestions
              setTimeout(() => setIsFocused(false), 200);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSubmit();
              } else if (e.key === 'Escape') {
                setShowSuggestions(false);
              }
            }}
            placeholder={placeholder}
            className="pl-10 pr-24 h-11 shadow-sm border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            aria-label="Search clients"
            aria-autocomplete="list"
            aria-controls="search-suggestions"
            aria-expanded={shouldShowDropdown}
          />
          
          {/* Result count & Clear button */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {value.trim() && resultCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {resultCount} {resultCount === 1 ? 'result' : 'results'}
              </Badge>
            )}
            {value && (
              <button
                onClick={() => {
                  onChange('');
                  setShowSuggestions(false);
                }}
                className="text-muted-foreground hover:text-gray-900 transition-colors"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </PopoverTrigger>
      
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        id="search-suggestions"
        role="listbox"
      >
        {/* Search History */}
        {value.trim().length === 0 && searchHistory.length > 0 && (
          <div className="p-2">
            <div className="flex items-center justify-between px-2 py-1.5 mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Recent Searches
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearHistory}
                className="h-6 text-xs hover:bg-red-50 hover:text-red-600"
              >
                Clear All
              </Button>
            </div>
            <div className="space-y-1">
              {searchHistory.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between px-3 py-2 hover:bg-gray-50 rounded-md cursor-pointer group transition-colors"
                  onClick={() => handleHistoryClick(item)}
                  role="option"
                  aria-selected="false"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm truncate">{item}</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeHistoryItem(item);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded transition-opacity"
                    aria-label={`Remove ${item} from history`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggestions */}
        {value.trim().length >= 2 && suggestions.length > 0 && (
          <div className="p-2">
            <div className="px-2 py-1.5 mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                Suggestions ({suggestions.length})
              </span>
            </div>
            <div className="space-y-1">
              {suggestions.map(({ client, matchedField }) => (
                <div
                  key={client.id}
                  className="px-3 py-2 hover:bg-blue-50 rounded-md cursor-pointer transition-colors"
                  onClick={() => handleSuggestionClick(client)}
                  role="option"
                  aria-selected="false"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">
                        {highlightMatch(client.name, value)}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {matchedField === 'email' && client.email && (
                          <span>{highlightMatch(client.email, value)}</span>
                        )}
                        {matchedField === 'phone' && client.phone && (
                          <span>{highlightMatch(client.phone, value)}</span>
                        )}
                        {matchedField === 'ice' && client.ice && (
                          <span>ICE: {highlightMatch(client.ice, value)}</span>
                        )}
                        {matchedField === 'name' && client.email && (
                          <span>{client.email}</span>
                        )}
                      </div>
                    </div>
                    {client.ice && (
                      <Badge variant="outline" className="text-xs flex-shrink-0">
                        ICE
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No results */}
        {value.trim().length >= 2 && suggestions.length === 0 && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No suggestions found</p>
            <p className="text-xs mt-1">Try different keywords</p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

// Helper function to highlight matched text
const highlightMatch = (text: string, query: string): React.ReactNode => {
  if (!query.trim()) return text;

  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text;

  const before = text.slice(0, index);
  const match = text.slice(index, index + query.length);
  const after = text.slice(index + query.length);

  return (
    <>
      {before}
      <span className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-900 dark:text-yellow-200 font-semibold">
        {match}
      </span>
      {after}
    </>
  );
};

export default AdvancedSearch;

