import { useState, useRef, useEffect } from 'react';
import { MapPin, ChevronDown, X } from 'lucide-react';
import { useLocations } from '@/features/locations/hooks';
import { useAuth } from '@/shared/context';
import { cn } from '@/shared/utils';

export function LocationFilter({ value, onChange, className = '', showAllOption = true, label = 'Location' }) {
  const { user } = useAuth();
  const { data: response, isLoading } = useLocations();
  const locations = response?.data || [];

  // Hide location filter for staff and provider users
  const isStaffOrProvider = user?.user_type === 'STAFF' || user?.user_type === 'PROVIDER';
  if (isStaffOrProvider) return null;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          {label}
        </label>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={isLoading}
        className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
      >
        {showAllOption && <option value="">All Locations</option>}
        {isLoading ? (
          <option disabled>Loading...</option>
        ) : (
          locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))
        )}
      </select>
    </div>
  );
}

// Compact version for inline use in headers
export function LocationFilterInline({ value, onChange, className = '' }) {
  const { user } = useAuth();
  const { data: response, isLoading } = useLocations();
  const locations = response?.data || [];

  // Hide location filter for staff and provider users
  const isStaffOrProvider = user?.user_type === 'STAFF' || user?.user_type === 'PROVIDER';
  if (isStaffOrProvider) return null;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={isLoading}
      className={`h-10 px-3 pr-8 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50 ${className}`}
    >
      <option value="">All Locations</option>
      {isLoading ? (
        <option disabled>Loading...</option>
      ) : (
        locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))
      )}
    </select>
  );
}

// Multi-select Location Filter Component
export function MultiLocationFilter({ selectedLocations, onChange, className = '' }) {
  const { user } = useAuth();
  const { data: response, isLoading } = useLocations();
  const locations = response?.data || [];
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Hide location filter for staff and provider users
  const isStaffOrProvider = user?.user_type === 'STAFF' || user?.user_type === 'PROVIDER';
  if (isStaffOrProvider) return null;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleLocation = (locationId) => {
    const id = Number(locationId);
    if (selectedLocations.includes(id)) {
      onChange(selectedLocations.filter((l) => l !== id));
    } else {
      onChange([...selectedLocations, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedLocations.length === locations.length) {
      onChange([]);
    } else {
      onChange(locations.map((l) => l.id));
    }
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const getDisplayText = () => {
    if (selectedLocations.length === 0) return 'All Locations';
    if (selectedLocations.length === 1) {
      const loc = locations.find((l) => l.id === selectedLocations[0]);
      return loc?.name || '1 Location';
    }
    return `${selectedLocations.length} Locations`;
  };

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 h-10 px-3 pr-2 rounded-xl border border-border bg-background text-sm text-foreground hover:bg-muted/50 transition-colors"
      >
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="max-w-[120px] truncate">{getDisplayText()}</span>
        {selectedLocations.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearAll();
            }}
            className="p-0.5 hover:bg-muted rounded"
          >
            <X className="h-3 w-3 text-muted-foreground" />
          </button>
        )}
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 min-w-[280px] max-h-64 overflow-auto rounded-xl border border-border bg-card shadow-lg z-50">
          {isLoading ? (
            <div className="p-3 text-sm text-muted-foreground text-center">Loading...</div>
          ) : (
            <>
              <div className="p-2 border-b border-border">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="w-full text-left px-2 py-1.5 text-sm text-primary hover:bg-muted/50 rounded-lg transition-colors"
                >
                  {selectedLocations.length === locations.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div className="p-2 space-y-1">
                {locations.map((location) => (
                  <label
                    key={location.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                    title={location.name}
                  >
                    <input
                      type="checkbox"
                      checked={selectedLocations.includes(location.id)}
                      onChange={() => handleToggleLocation(location.id)}
                      className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20 shrink-0"
                    />
                    <span className="text-sm text-foreground">{location.name}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
