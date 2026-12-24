import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Plus, Search, X, Eye, Trash2, Calendar, User, DollarSign, Filter, Clock, CheckCircle, XCircle, AlertCircle, CreditCard, ChevronLeft, ChevronRight, Truck, Send, Inbox, Settings, FlaskConical, PackageOpen, Package, ClipboardCheck } from 'lucide-react';
import { useOrders, useDeleteOrder } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal, LocationFilterInline } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Order Status constants
const ORDER_STATUS = {
  PAYMENT_PENDING: 10,
  PAID: 20,
  PENDING_APPROVAL: 30,
  APPROVED: 40,
  OVERDUE: 50,
  CANCELLED: 60,
};

// Payment Status constants
const PAYMENT_STATUS = {
  PENDING: 10,
  PAID: 20,
  FAILED: 30,
  REFUNDED: 40,
};

const getOrderStatusConfig = (status) => {
  switch (status) {
    case ORDER_STATUS.PAYMENT_PENDING:
      return { label: 'Payment Pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' };
    case ORDER_STATUS.PAID:
      return { label: 'Paid', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
    case ORDER_STATUS.PENDING_APPROVAL:
      return { label: 'Pending Approval', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' };
    case ORDER_STATUS.APPROVED:
      return { label: 'Approved', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' };
    case ORDER_STATUS.OVERDUE:
      return { label: 'Overdue', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    case ORDER_STATUS.CANCELLED:
      return { label: 'Cancelled', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    default:
      return { label: 'Unknown', className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' };
  }
};

const getPaymentStatusConfig = (status) => {
  switch (status) {
    case PAYMENT_STATUS.PENDING:
      return { label: 'Pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: Clock };
    case PAYMENT_STATUS.PAID:
      return { label: 'Paid', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle };
    case PAYMENT_STATUS.FAILED:
      return { label: 'Failed', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: XCircle };
    case PAYMENT_STATUS.REFUNDED:
      return { label: 'Refunded', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: AlertCircle };
    default:
      return { label: 'Unknown', className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400', icon: Clock };
  }
};

// Pharmetika Workflow Status configuration
const PHARMETIKA_STATUSES = [
  { value: 'data_entry_verification', label: 'Verification' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'received', label: 'Received' },
  { value: 'prescription_entered', label: 'Received (Rx Entered)' },
  { value: 'processing', label: 'Processing' },
  { value: 'filled', label: 'Filled' },
  { value: 'dispensed', label: 'Dispensed' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'completed', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'submission_failed', label: 'Error' },
];

const getPharmetikaStatusConfig = (status) => {
  switch (status) {
    case 'data_entry_verification':
      return { label: 'Verification', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: ClipboardCheck };
    case 'submitted':
      return { label: 'Submitted', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: Send };
    case 'received':
    case 'prescription_entered':
      return { label: 'Received', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400', icon: Inbox };
    case 'processing':
      return { label: 'Processing', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: Settings };
    case 'filled':
      return { label: 'Filled', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400', icon: FlaskConical };
    case 'dispensed':
      return { label: 'Dispensed', className: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400', icon: PackageOpen };
    case 'shipping':
      return { label: 'Shipping', className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', icon: Package };
    case 'shipped':
      return { label: 'Shipped', className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400', icon: Truck };
    case 'completed':
      return { label: 'Delivered', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle };
    case 'cancelled':
      return { label: 'Cancelled', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: XCircle };
    case 'submission_failed':
      return { label: 'Error', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: AlertCircle };
    default:
      return null;
  }
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [pharmetikaStatusFilter, setPharmetikaStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [deleteOrderData, setDeleteOrderData] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 20;
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useOrders({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && { status: statusFilter }),
    ...(paymentStatusFilter && { payment_status: paymentStatusFilter }),
    ...(pharmetikaStatusFilter && { pharmetika_workflow_status: pharmetikaStatusFilter }),
    ...(locationFilter && { location_id: locationFilter }),
  });
  const { mutate: deleteOrder, isPending: isDeleting } = useDeleteOrder();

  const orders = response?.data || [];
  const pagination = response?.links || {};

  const handleDeleteOrder = () => {
    if (!deleteOrderData) return;
    deleteOrder(deleteOrderData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteOrderData(null);
        }
      },
    });
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setStatusFilter('');
    setPaymentStatusFilter('');
    setPharmetikaStatusFilter('');
    setLocationFilter('');
    setCurrentPage(1);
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

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Get user display name
  const getUserName = (user) => {
    if (!user) return '—';
    if (user.name) return user.name;
    if (user.firstname || user.lastname) {
      return `${user.firstname || ''} ${user.lastname || ''}`.trim();
    }
    return user.email?.split('@')[0] || '—';
  };

  // Memoize columns to prevent unnecessary re-renders
  const columns = useMemo(() => [
    {
      key: 'order_number',
      header: 'Order #',
      className: 'w-32',
      render: (row) => (
        <span className="font-mono text-sm font-medium text-foreground">{row.order_number}</span>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.patient?.image_url ? (
              <img src={row.patient.image_url} alt={getUserName(row.patient)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-4 w-4 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate text-sm">{getUserName(row.patient)}</p>
            <p className="text-xs text-muted-foreground truncate">{row.patient?.email || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'total_amount',
      header: 'Amount',
      className: 'w-28',
      render: (row) => (
        <p className="text-sm font-semibold text-foreground flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          {formatCurrency(row.total_amount).replace('$', '')}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-36',
      render: (row) => {
        const config = getOrderStatusConfig(row.status);
        return (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
            {config.label}
          </span>
        );
      },
    },
    {
      key: 'payment_status',
      header: 'Payment',
      className: 'w-28',
      render: (row) => {
        const config = getPaymentStatusConfig(row.payment_status);
        const Icon = config.icon;
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
            <Icon className="h-3 w-3" />
            {config.label}
          </span>
        );
      },
    },
    {
      key: 'pharmetika_workflow_status',
      header: 'Pharmacy',
      className: 'w-32',
      render: (row) => {
        const config = getPharmetikaStatusConfig(row.pharmetika_workflow_status);
        if (!config) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400">
              <Clock className="h-3 w-3" />
              Pending
            </span>
          );
        }
        const Icon = config.icon;
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
            <Icon className="h-3 w-3" />
            {config.label}
          </span>
        );
      },
    },
    {
      key: 'due_date',
      header: 'Due Date',
      className: 'w-32',
      render: (row) => (
        <p className="text-sm text-foreground flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          {formatDate(row.due_date)}
        </p>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: isStaff ? 'w-16' : 'w-24',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/orders/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isStaff && (
            <TableActionButton
              onClick={() => setDeleteOrderData(row)}
              variant="destructive"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </TableActionButton>
          )}
        </TableActions>
      ),
    },
  ], [navigate, isStaff]);

  // Only show full page error if there's an error and no data
  if (error && !orders.length) {
    return <ErrorMessage message={error.message} />;
  }

  const hasActiveFilters = statusFilter || paymentStatusFilter || pharmetikaStatusFilter || locationFilter;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground">
            Manage patient orders and payments
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-56 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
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
          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-10 px-4 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              hasActiveFilters
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border text-foreground hover:bg-muted'
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="h-5 w-5 rounded-full bg-primary text-white text-xs flex items-center justify-center">
                {(statusFilter ? 1 : 0) + (paymentStatusFilter ? 1 : 0) + (pharmetikaStatusFilter ? 1 : 0) + (locationFilter ? 1 : 0)}
              </span>
            )}
          </button>
          {/* Add Button - Only visible to Providers */}
          {isProvider && (
            <Button onClick={() => navigate('/orders/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              New Order
            </Button>
          )}
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-foreground">Filter Orders</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Location Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Location</label>
              <LocationFilterInline
                value={locationFilter}
                onChange={(value) => {
                  setLocationFilter(value);
                  setCurrentPage(1);
                }}
                className="w-full"
              />
            </div>
            {/* Order Status Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Order Status</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Statuses</option>
                <option value={ORDER_STATUS.PAYMENT_PENDING}>Payment Pending</option>
                <option value={ORDER_STATUS.PAID}>Paid</option>
                <option value={ORDER_STATUS.PENDING_APPROVAL}>Pending Approval</option>
                <option value={ORDER_STATUS.APPROVED}>Approved</option>
                <option value={ORDER_STATUS.OVERDUE}>Overdue</option>
                <option value={ORDER_STATUS.CANCELLED}>Cancelled</option>
              </select>
            </div>
            {/* Payment Status Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Payment Status</label>
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Payments</option>
                <option value={PAYMENT_STATUS.PENDING}>Pending</option>
                <option value={PAYMENT_STATUS.PAID}>Paid</option>
                <option value={PAYMENT_STATUS.FAILED}>Failed</option>
                <option value={PAYMENT_STATUS.REFUNDED}>Refunded</option>
              </select>
            </div>
            {/* Pharmetika Workflow Status Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Pharmacy Status</label>
              <select
                value={pharmetikaStatusFilter}
                onChange={(e) => {
                  setPharmetikaStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Pharmacy</option>
                {PHARMETIKA_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !orders.length ? (
        /* Empty State */
        <EmptyState
          icon={<ShoppingCart className="h-12 w-12" />}
          message={debouncedSearch || hasActiveFilters ? "No orders found matching your criteria" : "No orders found"}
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
              data={orders}
              keyField="id"
              onRowClick={(row) => navigate(`/orders/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{orders.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || orders.length}</span> orders
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: Math.min(pagination.total || 1, 5) }, (_, i) => {
                // Show pages around current page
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

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteOrderData}
        onClose={() => setDeleteOrderData(null)}
        onConfirm={handleDeleteOrder}
        title="Delete Order"
        message="Are you sure you want to delete this order?"
        itemName={deleteOrderData?.order_number}
        isLoading={isDeleting}
      />
    </div>
  );
}
