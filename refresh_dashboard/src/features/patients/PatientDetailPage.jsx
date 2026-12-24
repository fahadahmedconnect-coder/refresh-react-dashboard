import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  Award,
  Users,
  Hash,
  Bell,
  Shield,
  UserCheck,
  UserX,
  MapPin,
  ShoppingCart,
  Pill,
  Gift,
  Eye,
  ChevronRight,
  Clock,
  CheckCircle,
  XCircle,
  Minus
} from 'lucide-react';
import { usePatient } from './hooks';
import { useOrders } from '@/features/orders/hooks';
import { useMedicationPrograms } from '@/features/medication-program/hooks';
import { useRedeemRequests } from '@/features/redeem/hooks';
import { useAppSettings } from '@/features/settings/hooks';
import { useAuth } from '@/shared/context';
import { AssignProviderModal } from './components';
import { Table, TableActions, TableActionButton } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

export default function PatientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  const { data: response, isLoading, error } = usePatient(id);
  const patient = response?.data;

  // Fetch patient-specific data
  const { data: ordersResponse, isLoading: ordersLoading } = useOrders({ patient_id: id });
  const { data: medicationResponse, isLoading: medicationLoading } = useMedicationPrograms({ patient_id: id });
  const { data: redeemResponse, isLoading: redeemLoading } = useRedeemRequests({ patient_id: id });
  const { data: appSettingsResponse } = useAppSettings();

  const conversionRate = appSettingsResponse?.data?.conversion_rate || 0;

  const orders = ordersResponse?.data || [];
  const medicationApplications = medicationResponse?.data || [];
  const redeemRequests = redeemResponse?.data || [];

  // Get display name
  const getPatientName = () => {
    if (patient?.firstname && patient?.lastname) {
      return `${patient.firstname} ${patient.lastname}`;
    }
    return patient?.name || 'Unknown';
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Format date short
  const formatDateShort = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Get order status badge (numeric status codes)
  const getOrderStatusBadge = (status) => {
    const statusConfig = {
      10: { label: 'Draft', className: 'bg-gray-100 text-gray-700', icon: Clock },
      20: { label: 'Payment Pending', className: 'bg-amber-100 text-amber-700', icon: Clock },
      30: { label: 'Paid', className: 'bg-green-100 text-green-700', icon: CheckCircle },
      40: { label: 'Pending Approval', className: 'bg-blue-100 text-blue-700', icon: Clock },
      50: { label: 'Approved', className: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
      60: { label: 'Overdue', className: 'bg-red-100 text-red-700', icon: XCircle },
      70: { label: 'Cancelled', className: 'bg-red-100 text-red-700', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig[10];
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </span>
    );
  };

  // Get medication application status badge
  const getMedicationStatusBadge = (status) => {
    const statusConfig = {
      10: { label: 'Pending', className: 'bg-amber-100 text-amber-700', icon: Clock },
      20: { label: 'Accepted', className: 'bg-green-100 text-green-700', icon: CheckCircle },
      30: { label: 'Rejected', className: 'bg-red-100 text-red-700', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig[10];
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </span>
    );
  };

  // Get redeem status badge
  const getRedeemStatusBadge = (status) => {
    const statusConfig = {
      10: { label: 'Pending', className: 'bg-amber-100 text-amber-700', icon: Clock },
      20: { label: 'Completed', className: 'bg-green-100 text-green-700', icon: CheckCircle },
      30: { label: 'Cancelled', className: 'bg-red-100 text-red-700', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig[10];
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </span>
    );
  };

  // Orders table columns
  const ordersColumns = useMemo(() => [
    {
      key: 'order_number',
      header: 'Order #',
      className: 'w-28',
      render: (row) => (
        <span className="font-mono text-sm font-medium text-foreground">{row.order_number || `#${row.id}`}</span>
      ),
    },
    {
      key: 'item',
      header: 'Item',
      render: (row) => (
        <span className="text-sm text-foreground">
          {row.order_items?.[0]?.item_medication?.name || row.medication?.name || row.service?.name || '—'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      className: 'w-28',
      render: (row) => (
        <span className="text-sm font-medium text-foreground">
          ${Number(row.total_amount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-36',
      render: (row) => getOrderStatusBadge(row.status),
    },
    {
      key: 'date',
      header: 'Date',
      className: 'w-32',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDateShort(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-16',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/orders/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  // Medication applications table columns
  const medicationColumns = useMemo(() => [
    {
      key: 'id',
      header: '#',
      className: 'w-16',
      render: (row) => (
        <span className="text-muted-foreground font-mono text-xs">{row.id}</span>
      ),
    },
    {
      key: 'medication',
      header: 'Medication',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-purple-100 flex items-center justify-center overflow-hidden">
            {row.medication?.image_url ? (
              <img src={row.medication.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <Pill className="h-4 w-4 text-purple-600" />
            )}
          </div>
          <span className="text-sm font-medium text-foreground">{row.medication?.name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      className: 'w-40',
      render: (row) => (
        <span className="text-sm text-foreground">
          {row.provider?.firstname ? `Dr. ${row.provider.firstname} ${row.provider.lastname}` : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => getMedicationStatusBadge(row.status),
    },
    {
      key: 'date',
      header: 'Date',
      className: 'w-32',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDateShort(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-16',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/medication-program/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  // Redeem requests table columns
  const redeemColumns = useMemo(() => [
    {
      key: 'id',
      header: '#',
      className: 'w-16',
      render: (row) => (
        <span className="text-muted-foreground font-mono text-xs">{row.id}</span>
      ),
    },
    {
      key: 'points',
      header: 'Points',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-foreground">{row.points?.toLocaleString() || 0}</span>
        </div>
      ),
    },
    {
      key: 'value',
      header: 'Value',
      className: 'w-28',
      render: (row) => (
        <span className="text-sm font-medium text-foreground">
          ${Number(row.value || 0).toFixed(2)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => getRedeemStatusBadge(row.status),
    },
    {
      key: 'date',
      header: 'Date',
      className: 'w-32',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDateShort(row.createdAt)}</span>
      ),
    },
  ], []);

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error.message} />;
  }

  if (!patient) {
    return <ErrorMessage message="Patient not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/patients')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Patients</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">Patient Details</h1>
        <p className="text-muted-foreground mt-1">View and manage patient information</p>
      </div>

      {/* Main Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Profile Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 border-b border-border/50">
          <div className="flex items-start gap-5">
            {/* Avatar */}
            <div className="h-20 w-20 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
              {patient.image_url && !patient.image_url.includes('placeholder') ? (
                <img src={patient.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-primary">
                  {getPatientName().charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            {/* Name & Status */}
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-foreground">{getPatientName()}</h2>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                  patient.is_blocked
                    ? 'bg-red-100 text-red-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {patient.is_blocked ? (
                    <>
                      <UserX className="h-3 w-3" />
                      Blocked
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3 w-3" />
                      Active
                    </>
                  )}
                </span>
              </div>
              <p className="text-muted-foreground mt-1">{patient.email}</p>
              {patient.code && (
                <p className="text-sm text-muted-foreground mt-2 font-mono">
                  Referral Code: <span className="text-primary font-semibold">{patient.code}</span>
                </p>
              )}
            </div>

            {/* Stats & Actions */}
            <div className="flex flex-col items-end gap-3">
              <div className="flex gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1.5 text-amber-500">
                    <Award className="h-5 w-5" />
                    <span className="text-2xl font-bold">{patient.total_points || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Total Points</p>
                </div>
                {conversionRate > 0 && (
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1.5 text-green-600">
                      <span className="text-lg font-bold">$</span>
                      <span className="text-2xl font-bold">{((patient.total_points || 0) * conversionRate).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Points Value</p>
                  </div>
                )}
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1.5 text-primary">
                    <Users className="h-5 w-5" />
                    <span className="text-2xl font-bold">{patient.total_referrals || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Referrals</p>
                </div>
              </div>
              {/* Redeem Button */}
              {(patient.total_points || 0) > 0 && (
                <button
                  onClick={() => navigate(`/transactions?patient_id=${patient.id}&points=${patient.total_points || 0}&conversion_rate=${conversionRate}`)}
                  className="inline-flex items-center gap-2 px-4 h-9 rounded-xl bg-amber-500 text-white text-sm font-medium hover:bg-amber-600 transition-colors shadow-sm"
                >
                  <Minus className="h-4 w-4" />
                  Redeem Points
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
              Contact Information
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm font-medium text-foreground">{patient.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Phone className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="text-sm font-medium text-foreground">
                    {patient.mobile_no || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date of Birth</p>
                  <p className="text-sm font-medium text-foreground">
                    {formatDate(patient.dob)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Account Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
              Account Information
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Hash className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Patient ID</p>
                  <p className="text-sm font-medium text-foreground font-mono">#{patient.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="text-sm font-medium text-foreground">
                    {patient.location?.name || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Login Type</p>
                  <p className="text-sm font-medium text-foreground capitalize">
                    {patient.login_type || 'Custom'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Bell className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Push Notifications</p>
                  <p className="text-sm font-medium text-foreground">
                    {patient.push_notification ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Provider Section */}
        <div className="px-6 pb-6">
          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider mb-4">
            Assigned Provider
          </h3>
          <div className="p-4 bg-muted/20 rounded-xl border border-border/50">
            {patient.provider ? (
              <div className="space-y-4">
                {/* Provider Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
                      {patient.provider.image_url && !patient.provider.image_url.includes('placeholder') ? (
                        <img
                          src={patient.provider.image_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-lg font-bold text-primary">
                          {patient.provider.firstname?.charAt(0).toUpperCase() || 'P'}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {patient.provider.firstname} {patient.provider.lastname}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Provider ID: #{patient.provider.id}
                      </p>
                    </div>
                  </div>
                  {!isProvider && (
                    <button
                      onClick={() => setIsAssignModalOpen(true)}
                      className="px-4 h-10 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                      Change Provider
                    </button>
                  )}
                </div>

                {/* Provider Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-border/50">
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">License Number</p>
                    <p className="text-sm font-medium text-foreground mt-1 font-mono">
                      {patient.provider.license_number || '—'}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">NPI Number</p>
                    <p className="text-sm font-medium text-foreground mt-1 font-mono">
                      {patient.provider.npi_number || '—'}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">DEA Number</p>
                    <p className="text-sm font-medium text-foreground mt-1 font-mono">
                      {patient.provider.dea_number || '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">No Provider Assigned</p>
                    <p className="text-xs text-muted-foreground">
                      Assign a provider to this patient
                    </p>
                  </div>
                </div>
                {!isProvider && (
                  <button
                    onClick={() => setIsAssignModalOpen(true)}
                    className="px-4 h-10 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
                  >
                    Assign Provider
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Orders Section */}
      <div className="mt-6 bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <ShoppingCart className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Orders</h3>
              <p className="text-xs text-muted-foreground">{orders.length} order(s)</p>
            </div>
          </div>
          {orders.length > 0 && (
            <button
              onClick={() => navigate(`/orders?patient_id=${id}`)}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="p-4">
          {ordersLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No orders found</p>
            </div>
          ) : (
            <Table
              columns={ordersColumns}
              data={orders.slice(0, 5)}
              keyField="id"
              onRowClick={(row) => navigate(`/orders/${row.id}`)}
            />
          )}
        </div>
      </div>

      {/* Medication Applications Section */}
      <div className="mt-6 bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Pill className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Medication Applications</h3>
              <p className="text-xs text-muted-foreground">{medicationApplications.length} application(s)</p>
            </div>
          </div>
          {medicationApplications.length > 0 && (
            <button
              onClick={() => navigate(`/medication-program?patient_id=${id}`)}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="p-4">
          {medicationLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : medicationApplications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Pill className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No medication applications found</p>
            </div>
          ) : (
            <Table
              columns={medicationColumns}
              data={medicationApplications.slice(0, 5)}
              keyField="id"
              onRowClick={(row) => navigate(`/medication-program/${row.id}`)}
            />
          )}
        </div>
      </div>

      {/* Redeem Requests Section */}
      <div className="mt-6 bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <Gift className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">Redemption History</h3>
              <p className="text-xs text-muted-foreground">{redeemRequests.length} request(s)</p>
            </div>
          </div>
          {redeemRequests.length > 0 && (
            <button
              onClick={() => navigate(`/redeem-requests?patient_id=${id}`)}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="p-4">
          {redeemLoading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : redeemRequests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Gift className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No redemption requests found</p>
            </div>
          ) : (
            <Table
              columns={redeemColumns}
              data={redeemRequests.slice(0, 5)}
              keyField="id"
            />
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={() => navigate('/patients')}
          className="flex-1 h-11 rounded-xl border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
        >
          Back to List
        </button>
      </div>

      {/* Assign Provider Modal */}
      <AssignProviderModal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        patient={patient}
      />
    </div>
  );
}
