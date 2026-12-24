import { useState, useRef, useEffect } from 'react';
import { Bell, Send, Users, MapPin, Globe, X, Search, ChevronDown } from 'lucide-react';
import { useSendNotification } from './hooks';
import { useLocations } from '@/features/locations/hooks';
import { usePatientSearch } from '@/features/patients/hooks';

const TARGET_TYPES = [
  { value: 'all', label: 'All Users', icon: Globe, description: 'Send to all users by type' },
  { value: 'users', label: 'Specific Users', icon: Users, description: 'Send to selected users' },
  { value: 'locations', label: 'By Location', icon: MapPin, description: 'Send to users in selected locations' },
];

const USER_TYPE = ['USER'];

export default function NotificationsPage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const locationDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
        setIsLocationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { mutate: sendNotification, isPending, isSuccess, isError, error, reset } = useSendNotification();

  // Fetch locations for dropdown
  const { data: locationsData } = useLocations();

  // Search patients only when user types (has built-in enabled: search.length >= 2)
  const { data: patientsData, isLoading: isLoadingPatients } = usePatientSearch(userSearch);

  const locations = locationsData?.data || [];
  const patients = patientsData?.data || [];

  // Get patient display name
  const getPatientName = (patient) => {
    if (patient.firstname && patient.lastname) {
      return `${patient.firstname} ${patient.lastname}`;
    }
    return patient.name || 'Unknown';
  };

  const handleUserSelect = (user) => {
    if (!selectedUsers.find((u) => u.id === user.id)) {
      setSelectedUsers((prev) => [...prev, user]);
    }
    setUserSearch('');
  };

  const handleUserRemove = (userId) => {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const handleLocationToggle = (locationId) => {
    setSelectedLocations((prev) =>
      prev.includes(locationId) ? prev.filter((id) => id !== locationId) : [...prev, locationId]
    );
  };

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setImageUrl('');
    setTargetType('all');
    setSelectedUsers([]);
    setSelectedLocations([]);
    setUserSearch('');
    setIsLocationDropdownOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    // Validate target-specific requirements
    if (targetType === 'users' && selectedUsers.length === 0) return;
    if (targetType === 'locations' && selectedLocations.length === 0) return;

    const payload = {
      title: title.trim(),
      message: message.trim(),
      target_type: targetType,
    };

    if (imageUrl.trim()) {
      payload.image_url = imageUrl.trim();
    }

    if (targetType === 'all') {
      payload.user_type = USER_TYPE;
    } else if (targetType === 'users') {
      payload.target_users = selectedUsers.map((u) => u.id);
    } else if (targetType === 'locations') {
      payload.target_locations = selectedLocations;
      payload.user_type = USER_TYPE;
    }

    sendNotification(payload, {
      onSuccess: () => {
        // Reset form after showing success message
        setTimeout(() => {
          resetForm();
          reset();
        }, 3000);
      },
    });
  };

  const isFormValid = () => {
    if (!title.trim() || !message.trim()) return false;
    if (targetType === 'users' && selectedUsers.length === 0) return false;
    if (targetType === 'locations' && selectedLocations.length === 0) return false;
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Send Notification</h1>
        <p className="text-muted-foreground">Send push notifications to app users.</p>
      </div>

      {/* Notification Form */}
      <div className="max-w-2xl">
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Bell className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Push Notification</h3>
                <p className="text-sm text-muted-foreground">Configure and send notifications</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Success Message */}
            {isSuccess && (
              <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-sm">
                Notification sent successfully!
              </div>
            )}

            {/* Error Message */}
            {isError && (
              <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm">
                {error?.response?.data?.message || 'Failed to send notification. Please try again.'}
              </div>
            )}

            {/* Title Input */}
            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium text-foreground">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter notification title"
                className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                required
              />
            </div>

            {/* Message Input */}
            <div className="space-y-2">
              <label htmlFor="message" className="text-sm font-medium text-foreground">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter notification message"
                rows={4}
                className="w-full px-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                required
              />
            </div>

            {/* Target Type Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Target Audience <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TARGET_TYPES.map((type) => {
                  const Icon = type.icon;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setTargetType(type.value)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        targetType === type.value
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border hover:border-muted-foreground/50 text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                      <span className="text-sm font-medium">{type.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional Fields based on Target Type */}

            {/* User Selection - for 'users' target type */}
            {targetType === 'users' && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground">
                  Select Users <span className="text-red-500">*</span>
                </label>

                {/* Selected Users */}
                {selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50">
                    {selectedUsers.map((user) => (
                      <span
                        key={user.id}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm"
                      >
                        {getPatientName(user)}
                        <button
                          type="button"
                          onClick={() => handleUserRemove(user.id)}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* User Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name, email..."
                    className="w-full h-11 pl-10 pr-4 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                  {userSearch && (
                    <button
                      type="button"
                      onClick={() => setUserSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}

                  {/* Search Results Dropdown */}
                  {userSearch.length >= 2 && (
                    <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {isLoadingPatients ? (
                        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
                          Searching...
                        </div>
                      ) : patients.filter((p) => !selectedUsers.find((u) => u.id === p.id)).length > 0 ? (
                        patients
                          .filter((p) => !selectedUsers.find((u) => u.id === p.id))
                          .map((patient) => (
                            <button
                              key={patient.id}
                              type="button"
                              onClick={() => handleUserSelect(patient)}
                              className="w-full px-4 py-2.5 text-left hover:bg-muted/50 text-sm text-foreground flex items-center gap-3 border-b border-border last:border-0"
                            >
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                <span className="text-xs font-medium text-primary">
                                  {getPatientName(patient).charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium truncate">{getPatientName(patient)}</p>
                                <p className="text-xs text-muted-foreground truncate">{patient.email}</p>
                              </div>
                            </button>
                          ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
                          No users found
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {selectedUsers.length === 0 && (
                  <p className="text-xs text-red-500">Please select at least one user</p>
                )}
              </div>
            )}

            {/* Location Selection - for 'locations' target type */}
            {targetType === 'locations' && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground">
                  Select Locations <span className="text-red-500">*</span>
                </label>

                {/* Selected Locations */}
                {selectedLocations.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50">
                    {selectedLocations.map((locationId) => {
                      const location = locations.find((l) => l.id === locationId);
                      return (
                        <span
                          key={locationId}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm"
                        >
                          <MapPin className="h-3 w-3" />
                          {location?.name || locationId}
                          <button
                            type="button"
                            onClick={() => handleLocationToggle(locationId)}
                            className="ml-1 hover:text-red-500"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Location Dropdown */}
                <div className="relative" ref={locationDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsLocationDropdownOpen(!isLocationDropdownOpen)}
                    className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <span className={selectedLocations.length === 0 ? 'text-muted-foreground' : ''}>
                      {selectedLocations.length === 0
                        ? 'Select locations...'
                        : `${selectedLocations.length} location${selectedLocations.length > 1 ? 's' : ''} selected`}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isLocationDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {isLocationDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {locations.length > 0 ? (
                        locations.map((location) => (
                          <button
                            key={location.id}
                            type="button"
                            onClick={() => handleLocationToggle(location.id)}
                            className="w-full px-4 py-2.5 text-left hover:bg-muted/50 text-sm text-foreground flex items-center justify-between border-b border-border last:border-0"
                          >
                            <span className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              {location.name}
                            </span>
                            {selectedLocations.includes(location.id) && (
                              <span className="h-5 w-5 rounded bg-primary text-primary-foreground flex items-center justify-center text-xs">
                                ✓
                              </span>
                            )}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-muted-foreground text-center">
                          No locations available
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {selectedLocations.length === 0 && (
                  <p className="text-xs text-red-500">Please select at least one location</p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isPending || !isFormValid()}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isPending ? (
                  <>
                    <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Notification
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
