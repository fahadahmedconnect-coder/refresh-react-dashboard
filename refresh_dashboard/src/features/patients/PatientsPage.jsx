import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, ChevronLeft, ChevronRight, Eye, Phone, Calendar, Award, UserCheck, UserX, Search, X, ShieldCheck, ShieldX, Lock, MapPin } from 'lucide-react';
import { usePatients, useBlockPatient, useUnblockPatient, useChangePatientPassword } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Table, TableActions, TableActionButton, TableBadge, BlockUnblockModal, ChangePasswordModal, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function PatientsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [blockPatientData, setBlockPatientData] = useState(null);
  const [passwordPatientData, setPasswordPatientData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = usePatients({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
  });
  const { mutate: blockPatient, isPending: isBlocking } = useBlockPatient();
  const { mutate: unblockPatient, isPending: isUnblocking } = useUnblockPatient();
  const { mutate: changePassword, isPending: isChangingPassword } = useChangePatientPassword();

  const patients = response?.data || [];
  const pagination = response?.links || {};

  const handleBlockToggle = () => {
    if (!blockPatientData) return;

    const action = blockPatientData.is_blocked ? unblockPatient : blockPatient;
    action(blockPatientData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setBlockPatientData(null);
        }
      },
    });
  };

  const handleChangePassword = (newPassword, callbacks) => {
    if (!passwordPatientData) return;
    changePassword(
      { id: passwordPatientData.id, new_password: newPassword },
      {
        onSuccess: (response) => {
          if (response.code === 200) {
            callbacks?.onSuccess?.();
          }
        },
        onError: (err) => {
          callbacks?.onError?.(err);
        },
      }
    );
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < pagination.total) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Get display name for patient
  const getPatientName = (patient) => {
    if (patient.firstname && patient.lastname) {
      return `${patient.firstname} ${patient.lastname}`;
    }
    return patient.name || 'Unknown';
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    // Parse date string to avoid timezone issues (YYYY-MM-DD format)
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return '—';
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Memoize columns to prevent unnecessary re-renders
  const columns = useMemo(() => [
    {
      key: 'index',
      header: '#',
      className: 'w-16',
      render: (row, index, globalIndex) => (
        <span className="text-muted-foreground font-mono text-xs">{globalIndex}</span>
      ),
    },
    {
      key: 'name',
      header: 'Patient',
      render: (row) => {
        const name = row.firstname && row.lastname
          ? `${row.firstname} ${row.lastname}`
          : row.name || 'Unknown';
        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
              {row.image_url && !row.image_url.includes('placeholder') ? (
                <img src={row.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm font-semibold text-primary">
                  {name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{name}</p>
              <p className="text-xs text-muted-foreground truncate">{row.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'contact',
      header: 'Contact',
      className: 'w-40',
      render: (row) => (
        <div className="space-y-1">
          {row.mobile_no ? (
            <p className="text-sm text-foreground flex items-center gap-1.5">
              <Phone className="h-3 w-3 text-muted-foreground" />
              <span className="truncate">{row.mobile_no}</span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground/50">No phone</p>
          )}
        </div>
      ),
    },
    {
      key: 'dob',
      header: 'Date of Birth',
      className: 'w-48',
      render: (row) => {
        let formattedDate = '—';
        if (row.dob) {
          const [year, month, day] = row.dob.split('-');
          if (year && month && day) {
            const date = new Date(year, month - 1, day);
            formattedDate = date.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });
          }
        }
        return (
          <p className="text-sm text-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            {formattedDate}
          </p>
        );
      },
    },
    {
      key: 'points',
      header: 'Points',
      className: 'w-24',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-foreground">{row.total_points || 0}</span>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      className: 'w-32',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-sm text-foreground truncate">
            {row.location?.name || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'login_type',
      header: 'Login Type',
      className: 'w-28',
      render: (row) => {
        const type = row.login_type || 'custom';
        const config = {
          custom: { label: 'Email', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
          google: { label: 'Google', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
          apple: { label: 'Apple', className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' },
        };
        const { label, className } = config[type] || config.custom;
        return (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${className}`}>
            {label}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <TableBadge variant={row.is_blocked ? 'destructive' : 'success'}>
          {row.is_blocked ? (
            <span className="flex items-center gap-1">
              <UserX className="h-3 w-3" />
              Blocked
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <UserCheck className="h-3 w-3" />
              Active
            </span>
          )}
        </TableBadge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: isProvider ? 'w-16' : 'w-72',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/patients/${row.id}`);
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-border bg-background text-foreground text-xs font-medium hover:bg-muted transition-all shadow-sm"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </button>
          {!isProvider && (
            <>
              {row.login_type === 'custom' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setPasswordPatientData(row);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-primary/20 bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-all"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Password
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setBlockPatientData(row);
                }}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-all ${
                  row.is_blocked
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 dark:hover:bg-emerald-900'
                    : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900'
                }`}
              >
                {row.is_blocked ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Unblock
                  </>
                ) : (
                  <>
                    <ShieldX className="h-3.5 w-3.5" />
                    Block
                  </>
                )}
              </button>
            </>
          )}
        </div>
      ),
    },
  ], [isProvider, navigate]);

  // Only show full page error if there's an error and no data
  if (error && !patients.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Patients</h1>
          <p className="text-muted-foreground">
            Manage patient records and information
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Location Filter */}
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={(locations) => {
              setSelectedLocations(locations);
              setCurrentPage(1);
            }}
          />
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, email..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-72 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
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
          {/* Patient Count */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>{pagination.total_records || patients.length} patients</span>
          </div>
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !patients.length ? (
        /* Empty State */
        <EmptyState
          icon={<Users className="h-12 w-12" />}
          message={debouncedSearch ? `No patients found for "${debouncedSearch}"` : "No patients found"}
        />
      ) : (
        <>
          {/* Table with loading overlay for refetch */}
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <Table
              columns={columns}
              data={patients}
              keyField="id"
              onRowClick={(row) => navigate(`/patients/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{patients.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || patients.length}</span> patients
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: Math.min(pagination.total || 1, 5) }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                    currentPage === page
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={handleNextPage}
                disabled={currentPage >= (pagination.total || 1)}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Block/Unblock Modal */}
      <BlockUnblockModal
        isOpen={!!blockPatientData}
        onClose={() => setBlockPatientData(null)}
        onConfirm={handleBlockToggle}
        itemName={blockPatientData ? getPatientName(blockPatientData) : ''}
        isBlocked={blockPatientData?.is_blocked}
        isLoading={isBlocking || isUnblocking}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={!!passwordPatientData}
        onClose={() => setPasswordPatientData(null)}
        onSubmit={handleChangePassword}
        userName={passwordPatientData ? getPatientName(passwordPatientData) : ''}
        isLoading={isChangingPassword}
      />
    </div>
  );
}
