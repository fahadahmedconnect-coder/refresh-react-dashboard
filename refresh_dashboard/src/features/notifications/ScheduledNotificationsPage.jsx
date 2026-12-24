import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  Calendar,
  Clock,
  Users,
  MapPin,
  Globe,
  X,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import {
  useScheduledNotifications,
  useCreateScheduledNotification,
  useDeleteScheduledNotification,
} from './hooks';
import { useLocations } from '@/features/locations/hooks';
import { usePatientSearch } from '@/features/patients/hooks';
import { useDebounce } from '@/shared/hooks';
import { Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

const TARGET_TYPES = [
  { value: 'all', label: 'All Users', icon: Globe },
  { value: 'users', label: 'Specific Users', icon: Users },
  { value: 'locations', label: 'By Location', icon: MapPin },
];

const USER_TYPE = ['USER'];

const CRON_PRESETS = [
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Daily at 9 AM', value: '0 9 * * *' },
  { label: 'Weekly (Mon 9 AM)', value: '0 9 * * 1' },
  { label: 'Monthly (1st at 9 AM)', value: '0 9 1 * *' },
];

export default function ScheduledNotificationsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const perPage = 10;
  const debouncedSearch = useDebounce(searchQuery, 500);

  // Queries
  const { data: response, isLoading, isFetching, error } = useScheduledNotifications({
    page: currentPage,
    limit: perPage,
    search: debouncedSearch,
  });
  const { mutate: deleteScheduled, isPending: isDeleting } = useDeleteScheduledNotification();

  const scheduledNotifications = response?.data || [];
  const pagination = response?.links || {};

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleDelete = () => {
    if (!deleteItem) return;
    deleteScheduled(deleteItem.id, {
      onSuccess: () => setDeleteItem(null),
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTargetLabel = (item) => {
    if (item.target_type === 'all') return 'All Users';
    if (item.target_type === 'users') return `${item.target_users?.length || 0} Users`;
    if (item.target_type === 'locations') return `${item.target_locations?.length || 0} Locations`;
    return '—';
  };

  const columns = useMemo(
    () => [
      {
        key: 'index',
        header: '#',
        className: 'w-16',
        render: (row, index, globalIndex) => <span className="text-muted-foreground font-mono text-xs">{globalIndex}</span>,
      },
      {
        key: 'title',
        header: 'Notification',
        render: (row) => (
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.title}</p>
            <p className="text-xs text-muted-foreground truncate">{row.message}</p>
          </div>
        ),
      },
      {
        key: 'target',
        header: 'Target',
        className: 'w-32',
        render: (row) => (
          <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
            {row.target_type === 'all' && <Globe className="h-3.5 w-3.5 text-muted-foreground" />}
            {row.target_type === 'users' && <Users className="h-3.5 w-3.5 text-muted-foreground" />}
            {row.target_type === 'locations' && <MapPin className="h-3.5 w-3.5 text-muted-foreground" />}
            {getTargetLabel(row)}
          </span>
        ),
      },
      {
        key: 'schedule',
        header: 'Schedule',
        className: 'w-44',
        render: (row) => (
          <div className="text-sm">
            {row.is_recurring ? (
              <span className="flex items-center gap-1.5 text-foreground">
                <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{row.cron_expression}</code>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-foreground">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {formatDate(row.scheduled_at)}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'type',
        header: 'Type',
        className: 'w-28',
        render: (row) => (
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              row.is_recurring
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
            }`}
          >
            {row.is_recurring ? <RefreshCw className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            {row.is_recurring ? 'Recurring' : 'One-Time'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        className: 'w-24',
        render: (row) => (
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              row.is_active
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
            }`}
          >
            {row.is_active ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
            {row.is_active ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: '',
        className: 'w-16',
        render: (row) => (
          <TableActions>
            <TableActionButton onClick={() => setDeleteItem(row)} variant="destructive" title="Delete">
              <Trash2 className="h-4 w-4" />
            </TableActionButton>
          </TableActions>
        ),
      },
    ],
    []
  );

  if (error && !scheduledNotifications.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Scheduled Notifications</h1>
          <p className="text-muted-foreground">Manage recurring and one-time scheduled notifications</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-64 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {/* Add Button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create Schedule
          </button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !scheduledNotifications.length ? (
        <EmptyState
          icon={<Bell className="h-12 w-12" />}
          message={debouncedSearch ? `No notifications found for "${debouncedSearch}"` : 'No scheduled notifications found'}
        />
      ) : (
        <>
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <Table columns={columns} data={scheduledNotifications} keyField="id" currentPage={currentPage} perPage={perPage} />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{scheduledNotifications.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || scheduledNotifications.length}</span>{' '}
              notifications
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: Math.min(pagination.total || 1, 5) }, (_, i) => {
                let pageNum;
                const totalPages = pagination.total || 1;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                      currentPage === pageNum
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage((p) => Math.min(pagination.total || 1, p + 1))}
                disabled={currentPage >= (pagination.total || 1)}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Create Modal */}
      <CreateScheduleModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} />

      {/* Delete Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        title="Delete Scheduled Notification"
        message="Are you sure you want to delete this scheduled notification?"
        itemName={deleteItem?.title}
        isLoading={isDeleting}
      />
    </div>
  );
}

// Create Schedule Modal Component
function CreateScheduleModal({ isOpen, onClose }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [cronExpression, setCronExpression] = useState('0 9 * * *');
  const [scheduledAt, setScheduledAt] = useState('');
  const locationDropdownRef = useRef(null);

  const { mutate: createScheduled, isPending: isCreating, isSuccess, reset } = useCreateScheduledNotification();
  const { data: locationsData } = useLocations();
  const { data: patientsData, isLoading: isLoadingPatients } = usePatientSearch(userSearch);

  const locations = locationsData?.data || [];
  const patients = patientsData?.data || [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationDropdownRef.current && !locationDropdownRef.current.contains(event.target)) {
        setIsLocationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPatientName = (patient) => {
    if (patient.firstname && patient.lastname) {
      return `${patient.firstname} ${patient.lastname}`;
    }
    return patient.name || 'Unknown';
  };

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setTargetType('all');
    setSelectedUsers([]);
    setSelectedLocations([]);
    setUserSearch('');
    setIsLocationDropdownOpen(false);
    setIsRecurring(false);
    setCronExpression('0 9 * * *');
    setScheduledAt('');
  };

  const handleClose = () => {
    resetForm();
    reset();
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid()) return;

    const payload = {
      title: title.trim(),
      message: message.trim(),
      target_type: targetType,
      is_recurring: isRecurring,
      is_active: true,
    };

    if (targetType === 'all') {
      payload.user_type = USER_TYPE;
    } else if (targetType === 'users') {
      payload.target_users = selectedUsers.map((u) => u.id);
    } else if (targetType === 'locations') {
      payload.target_locations = selectedLocations;
      payload.user_type = USER_TYPE;
    }

    if (isRecurring) {
      payload.cron_expression = cronExpression;
    } else {
      payload.scheduled_at = new Date(scheduledAt).toISOString();
    }

    createScheduled(payload, {
      onSuccess: () => {
        setTimeout(() => {
          handleClose();
        }, 1500);
      },
    });
  };

  const isFormValid = () => {
    if (!title.trim() || !message.trim()) return false;
    if (targetType === 'users' && selectedUsers.length === 0) return false;
    if (targetType === 'locations' && selectedLocations.length === 0) return false;
    if (!isRecurring && !scheduledAt) return false;
    if (isRecurring && !cronExpression) return false;
    return true;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={handleClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Create Scheduled Notification</h2>
              <p className="text-sm text-muted-foreground">Set up a recurring or one-time notification</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {isSuccess && (
            <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-sm">
              Scheduled notification created successfully!
            </div>
          )}

          {/* Title & Message */}
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Notification title"
                className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Notification message"
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
              />
            </div>
          </div>

          {/* Target Type */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Target Audience</label>
            <div className="grid grid-cols-3 gap-3">
              {TARGET_TYPES.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setTargetType(type.value)}
                    className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${
                      targetType === type.value
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border hover:border-muted-foreground/50 text-muted-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-sm font-medium">{type.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* User Selection */}
          {targetType === 'users' && (
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Select Users <span className="text-red-500">*</span>
              </label>
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50">
                  {selectedUsers.map((user) => (
                    <span key={user.id} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">
                      {getPatientName(user)}
                      <button type="button" onClick={() => setSelectedUsers((prev) => prev.filter((u) => u.id !== user.id))} className="ml-1 hover:text-red-500">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
                {userSearch.length >= 2 && (
                  <div className="absolute z-20 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {isLoadingPatients ? (
                      <div className="px-4 py-3 text-sm text-muted-foreground text-center">Searching...</div>
                    ) : patients.filter((p) => !selectedUsers.find((u) => u.id === p.id)).length > 0 ? (
                      patients
                        .filter((p) => !selectedUsers.find((u) => u.id === p.id))
                        .map((patient) => (
                          <button
                            key={patient.id}
                            type="button"
                            onClick={() => {
                              setSelectedUsers((prev) => [...prev, patient]);
                              setUserSearch('');
                            }}
                            className="w-full px-4 py-2 text-left hover:bg-muted/50 text-sm text-foreground"
                          >
                            {getPatientName(patient)} - {patient.email}
                          </button>
                        ))
                    ) : (
                      <div className="px-4 py-3 text-sm text-muted-foreground text-center">No users found</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Location Selection */}
          {targetType === 'locations' && (
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Select Locations <span className="text-red-500">*</span>
              </label>
              {selectedLocations.length > 0 && (
                <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-muted/50">
                  {selectedLocations.map((locationId) => {
                    const location = locations.find((l) => l.id === locationId);
                    return (
                      <span key={locationId} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">
                        <MapPin className="h-3 w-3" />
                        {location?.name || locationId}
                        <button
                          type="button"
                          onClick={() => setSelectedLocations((prev) => prev.filter((id) => id !== locationId))}
                          className="ml-1 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              <div className="relative" ref={locationDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsLocationDropdownOpen(!isLocationDropdownOpen)}
                  className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <span className={selectedLocations.length === 0 ? 'text-muted-foreground' : ''}>
                    {selectedLocations.length === 0 ? 'Select locations...' : `${selectedLocations.length} selected`}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isLocationDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {isLocationDropdownOpen && (
                  <div className="absolute z-20 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {locations.map((location) => (
                      <button
                        key={location.id}
                        type="button"
                        onClick={() =>
                          setSelectedLocations((prev) =>
                            prev.includes(location.id) ? prev.filter((id) => id !== location.id) : [...prev, location.id]
                          )
                        }
                        className="w-full px-4 py-2 text-left hover:bg-muted/50 text-sm text-foreground flex items-center justify-between"
                      >
                        <span>{location.name}</span>
                        {selectedLocations.includes(location.id) && <span className="text-primary">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Schedule Type */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Schedule Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsRecurring(false)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${
                  !isRecurring ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground'
                }`}
              >
                <Calendar className="h-4 w-4" />
                <span className="text-sm font-medium">One-Time</span>
              </button>
              <button
                type="button"
                onClick={() => setIsRecurring(true)}
                className={`flex items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${
                  isRecurring ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground'
                }`}
              >
                <RefreshCw className="h-4 w-4" />
                <span className="text-sm font-medium">Recurring</span>
              </button>
            </div>
          </div>

          {/* One-Time Schedule */}
          {!isRecurring && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Schedule Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          )}

          {/* Recurring Schedule */}
          {isRecurring && (
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">
                Cron Expression <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {CRON_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setCronExpression(preset.value)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                      cronExpression === preset.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={cronExpression}
                onChange={(e) => setCronExpression(e.target.value)}
                placeholder="* * * * *"
                className="w-full h-11 px-4 rounded-lg border border-input bg-background text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <p className="text-xs text-muted-foreground">Format: minute hour day month weekday</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              className="h-11 px-6 rounded-lg border border-border text-foreground font-medium hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || !isFormValid()}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? (
                <>
                  <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Schedule'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
