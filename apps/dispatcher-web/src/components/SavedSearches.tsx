import React, { useState } from 'react';
import { Bookmark, Check, Trash2, Plus } from 'lucide-react';

interface SavedSearch {
  id: string;
  name: string;
  filters: any;
  createdAt: Date;
}

interface SavedSearchesProps {
  currentFilters: any;
  onLoadSearch: (filters: any) => void;
}

export function SavedSearches({ currentFilters, onLoadSearch }: SavedSearchesProps) {
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => {
    const saved = localStorage.getItem('dispatcher_saved_searches');
    return saved ? JSON.parse(saved) : [];
  });
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [searchName, setSearchName] = useState('');

  const saveSearch = () => {
    if (!searchName.trim()) return;

    const newSearch: SavedSearch = {
      id: Date.now().toString(),
      name: searchName.trim(),
      filters: currentFilters,
      createdAt: new Date(),
    };

    const updated = [...savedSearches, newSearch];
    setSavedSearches(updated);
    localStorage.setItem('dispatcher_saved_searches', JSON.stringify(updated));
    
    setSearchName('');
    setShowSaveModal(false);
  };

  const deleteSearch = (id: string) => {
    const updated = savedSearches.filter(search => search.id !== id);
    setSavedSearches(updated);
    localStorage.setItem('dispatcher_saved_searches', JSON.stringify(updated));
  };

  const loadSearch = (search: SavedSearch) => {
    onLoadSearch(search.filters);
  };

  const hasActiveFilters = () => {
    return Object.entries(currentFilters).some(([key, value]) => {
      if (key === 'dateRange') return (value as any)?.start || (value as any)?.end;
      if (key === 'confidenceRange') return (value as any)?.min !== 0 || (value as any)?.max !== 100;
      return value && value !== 'all' && value !== '';
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-900">Saved Searches</h3>
        {hasActiveFilters() && (
          <button
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded hover:bg-blue-100"
          >
            <Plus className="h-3 w-3 mr-1" />
            Save Current
          </button>
        )}
      </div>

      {savedSearches.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          No saved searches yet. Apply some filters and save them for quick access.
        </p>
      ) : (
        <div className="space-y-2">
          {savedSearches.map((search) => (
            <div
              key={search.id}
              className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
            >
              <button
                onClick={() => loadSearch(search)}
                className="flex-1 text-left flex items-center space-x-2"
              >
                <Check className="h-4 w-4 text-blue-500" />
                <div>
                  <div className="text-sm font-medium text-gray-900">{search.name}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(search.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </button>
              <button
                onClick={() => deleteSearch(search.id)}
                className="p-1 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Save Search
              </h3>
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                placeholder="Enter search name..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                onKeyDown={(e) => e.key === 'Enter' && saveSearch()}
                autoFocus
              />
              <div className="flex items-center justify-end space-x-3 mt-4">
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={saveSearch}
                  disabled={!searchName.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}