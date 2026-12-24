import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, User, Mail, Calendar, DollarSign, Package, Pill, Clock, CheckCircle, XCircle, AlertCircle, CreditCard, MapPin, RefreshCw, Hash, CalendarClock, Truck, Home, Building2, PackageCheck, Send, Inbox, Settings, FlaskConical, PackageOpen, ExternalLink, X, ClipboardCheck, FileText } from 'lucide-react';
import { useOrder, useUpdateOrder } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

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

const REFILL_INTERVALS = {
  '2_WEEKS': { label: '2 Weeks', days: 14 },
  '4_WEEKS': { label: '4 Weeks', days: 28 },
  '6_WEEKS': { label: '6 Weeks', days: 42 },
  '8_WEEKS': { label: '8 Weeks', days: 56 },
  '10_WEEKS': { label: '10 Weeks', days: 70 },
  '12_WEEKS': { label: '12 Weeks', days: 84 },
};

const getRefillIntervalLabel = (interval) => {
  if (!interval) return '—';
  return REFILL_INTERVALS[interval]?.label || interval;
};

// Pharmetika Workflow Status configuration
const PHARMETIKA_STATUS_CONFIG = {
  data_entry_verification: {
    label: 'Data Entry Verification',
    description: 'Verifying order data',
    icon: ClipboardCheck,
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    step: 1
  },
  submitted: {
    label: 'Order Submitted',
    description: 'Sent to pharmacy',
    icon: Send,
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    step: 2
  },
  received: {
    label: 'Received by Pharmacy',
    description: 'Pharmacy received order',
    icon: Inbox,
    className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    step: 3
  },
  prescription_entered: {
    label: 'Received by Pharmacy',
    description: 'Prescription entered',
    icon: Inbox,
    className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    step: 3
  },
  processing: {
    label: 'Processing',
    description: 'Being prepared',
    icon: Settings,
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    step: 4
  },
  filled: {
    label: 'Prescription Filled',
    description: 'Prescription filled',
    icon: FlaskConical,
    className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
    step: 5
  },
  dispensed: {
    label: 'Dispensed',
    description: 'Medication ready',
    icon: PackageOpen,
    className: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    step: 6
  },
  shipping: {
    label: 'Preparing Shipment',
    description: 'Preparing shipment',
    icon: Package,
    className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    step: 7
  },
  shipped: {
    label: 'Shipped',
    description: 'In transit',
    icon: Truck,
    className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
    step: 8
  },
  completed: {
    label: 'Delivered',
    description: 'Order delivered',
    icon: CheckCircle,
    className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    step: 9
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Order cancelled',
    icon: XCircle,
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    step: -1
  },
  submission_failed: {
    label: 'Error - Contact Support',
    description: 'Failed to send to pharmacy',
    icon: AlertCircle,
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    step: -1
  },
};

const getPharmetikaStatusConfig = (status) => {
  if (!status) return null;
  return PHARMETIKA_STATUS_CONFIG[status] || {
    label: status,
    description: status,
    icon: Clock,
    className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    step: 0
  };
};

// Delivery type labels
const getDeliveryTypeLabel = (type) => {
  switch (type) {
    case 'patient':
      return { label: 'Ship to Patient', icon: Home, description: "Patient's address" };
    case 'clinic':
      return { label: 'Ship to Clinic', icon: Building2, description: "Provider's clinic" };
    default:
      return { label: type || '—', icon: Truck, description: '' };
  }
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [submissionMessage, setSubmissionMessage] = useState(null);

  const { data: response, isLoading, error } = useOrder(id);
  const { mutate: updateOrder, isPending: isUpdating } = useUpdateOrder();

  const order = response?.data;

  const handleUpdateStatus = () => {
    if (!order || !selectedStatus) return;
    const updateData = {
      id: order.id,
      status: parseInt(selectedStatus),
    };
    setSubmissionMessage(null);
    updateOrder(updateData, {
      onSuccess: (response) => {
        setShowStatusModal(false);
        setSelectedStatus('');

        // Handle pharmetika_submission response
        const pharmetikaSubmission = response?.data?.pharmetika_submission;
        if (pharmetikaSubmission) {
          if (pharmetikaSubmission.success) {
            setSubmissionMessage({
              type: 'success',
              title: 'Pharmacy Submission',
              message: pharmetikaSubmission.message || 'Order submitted to pharmacy successfully!'
            });
          } else {
            setSubmissionMessage({
              type: 'error',
              title: 'Pharmacy Submission Failed',
              message: pharmetikaSubmission.error || 'Failed to submit order to pharmacy'
            });
          }
          // Auto-dismiss success message after 5 seconds
          if (pharmetikaSubmission.success) {
            setTimeout(() => setSubmissionMessage(null), 5000);
          }
        }

        // Handle pharmetika_cancellation response
        const pharmetikaCancellation = response?.data?.pharmetika_cancellation;
        if (pharmetikaCancellation) {
          if (pharmetikaCancellation.success) {
            setSubmissionMessage({
              type: 'success',
              title: 'Pharmacy Cancellation',
              message: pharmetikaCancellation.message || 'Order cancelled in pharmacy successfully!'
            });
          } else {
            setSubmissionMessage({
              type: 'error',
              title: 'Pharmacy Cancellation Failed',
              message: pharmetikaCancellation.error || 'Failed to cancel order in pharmacy'
            });
          }
          // Auto-dismiss success message after 5 seconds
          if (pharmetikaCancellation.success) {
            setTimeout(() => setSubmissionMessage(null), 5000);
          }
        }
      },
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getUserName = (user) => {
    if (!user) return '—';
    if (user.name) return user.name;
    if (user.firstname || user.lastname) {
      return `${user.firstname || ''} ${user.lastname || ''}`.trim();
    }
    return user.email?.split('@')[0] || '—';
  };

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

  if (!order) {
    return <ErrorMessage message="Order not found" />;
  }

  const orderStatusConfig = getOrderStatusConfig(order.status);
  const paymentStatusConfig = getPaymentStatusConfig(order.payment_status);
  const PaymentIcon = paymentStatusConfig.icon;

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Orders</span>
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Order {order.order_number}</h1>
            <p className="text-muted-foreground mt-1">View order details and manage status</p>
          </div>
          {isProvider && order.status !== ORDER_STATUS.CANCELLED && (
            <button
              onClick={() => setShowStatusModal(true)}
              className="h-10 px-4 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors w-full sm:w-auto"
            >
              Update Status
            </button>
          )}
        </div>
      </div>

      {/* Pharmetika Submission Message */}
      {submissionMessage && (
        <div className={`mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded-xl ${
          submissionMessage.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center gap-2">
            {submissionMessage.type === 'success' ? (
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            )}
            <div>
              <p className={`text-sm font-medium ${
                submissionMessage.type === 'success'
                  ? 'text-green-700 dark:text-green-300'
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {submissionMessage.title}
              </p>
              <p className={`text-sm ${
                submissionMessage.type === 'success'
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {submissionMessage.message}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSubmissionMessage(null)}
            className={`p-1 rounded-lg transition-colors ${
              submissionMessage.type === 'success'
                ? 'hover:bg-green-100 dark:hover:bg-green-800 text-green-600 dark:text-green-400'
                : 'hover:bg-red-100 dark:hover:bg-red-800 text-red-600 dark:text-red-400'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Order Summary Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden mb-6">
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-6 flex items-center gap-4 border-b border-border/50">
          <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <ShoppingCart className="h-7 w-7 text-primary" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-foreground">{order.order_number}</h2>
            <p className="text-sm text-muted-foreground">Total: {formatCurrency(order.total_amount)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${orderStatusConfig.className}`}>
              {orderStatusConfig.label}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${paymentStatusConfig.className}`}>
              <PaymentIcon className="h-4 w-4" />
              {paymentStatusConfig.label}
            </span>
          </div>
        </div>

        {/* Order Info Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 border-b border-border/50">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Due Date</label>
            <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              {formatDate(order.due_date)}
            </p>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Location</label>
            <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              {order.location?.name || '—'}
            </p>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Paid At</label>
            <p className="text-sm font-medium text-foreground">
              {order.paid_at ? formatDate(order.paid_at) : '—'}
            </p>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Created</label>
            <p className="text-sm font-medium text-foreground">{formatDate(order.createdAt)}</p>
          </div>
        </div>

        {/* Shipping & Delivery Info */}
        {(order.delivery_type || order.shipping_method) && (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 border-b border-border/50 bg-blue-50/50 dark:bg-blue-900/10">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Delivery Type</label>
              {(() => {
                const deliveryConfig = getDeliveryTypeLabel(order.delivery_type);
                const DeliveryIcon = deliveryConfig.icon;
                return (
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <DeliveryIcon className="h-4 w-4 text-blue-500" />
                    {deliveryConfig.label}
                  </p>
                );
              })()}
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Shipping Method</label>
              <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-blue-500" />
                {order.shipping_method?.customer_description || order.shipping_method?.identifier || '—'}
                {order.shipping_method?.price != null && (
                  <span className="text-muted-foreground">
                    ({formatCurrency(order.shipping_method.price)})
                  </span>
                )}
              </p>
            </div>
            {order.tracking_id && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tracking</label>
                <a
                  href={order.tracking_url || `https://www.google.com/search?q=${order.tracking_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5"
                >
                  {order.tracking_id}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Order Notes */}
        {order.notes && (
          <div className="p-6 border-b border-border/50">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Order Notes</label>
                <p className="text-sm text-foreground mt-1 whitespace-pre-wrap">{order.notes}</p>
              </div>
            </div>
          </div>
        )}

        {/* Pharmetika Workflow Status */}
        {order.pharmetika_workflow_status && (
          <div className="p-6 border-b border-border/50">
            <div className="flex items-center gap-2 mb-4">
              <PackageCheck className="h-5 w-5 text-primary" />
              <h3 className="text-sm font-medium text-foreground">Pharmacy Workflow Status</h3>
            </div>
            {(() => {
              const statusConfig = getPharmetikaStatusConfig(order.pharmetika_workflow_status);
              const StatusIcon = statusConfig?.icon || Clock;
              const currentStep = statusConfig?.step || 0;
              const isError = currentStep === -1;

              // Define workflow steps for the progress tracker
              const workflowSteps = [
                { key: 'data_entry_verification', label: 'Verification', step: 1 },
                { key: 'submitted', label: 'Submitted', step: 2 },
                { key: 'received', label: 'Received', step: 3 },
                { key: 'processing', label: 'Processing', step: 4 },
                { key: 'filled', label: 'Filled', step: 5 },
                { key: 'dispensed', label: 'Dispensed', step: 6 },
                { key: 'shipping', label: 'Shipping', step: 7 },
                { key: 'shipped', label: 'Shipped', step: 8 },
                { key: 'completed', label: 'Delivered', step: 9 },
              ];

              return (
                <div className="space-y-4">
                  {/* Current Status Badge */}
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${statusConfig?.className}`}>
                      <StatusIcon className="h-4 w-4" />
                      {statusConfig?.label}
                    </span>
                    {statusConfig?.description && (
                      <span className="text-sm text-muted-foreground">{statusConfig.description}</span>
                    )}
                  </div>

                  {/* Progress Tracker - Only show if not error/cancelled */}
                  {!isError && (
                    <div className="relative">
                      {/* Progress Bar Background */}
                      <div className="absolute top-4 left-0 right-0 h-1 bg-muted rounded-full" />
                      {/* Progress Bar Fill */}
                      <div
                        className="absolute top-4 left-0 h-1 bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${((currentStep - 1) / (workflowSteps.length - 1)) * 100}%` }}
                      />
                      {/* Steps */}
                      <div className="relative flex justify-between">
                        {workflowSteps.map((step) => {
                          const isCompleted = currentStep >= step.step;
                          const isCurrent = currentStep === step.step;
                          const StepIcon = PHARMETIKA_STATUS_CONFIG[step.key]?.icon || Clock;

                          return (
                            <div key={step.key} className="flex flex-col items-center">
                              <div
                                className={`h-8 w-8 rounded-full flex items-center justify-center transition-all ${
                                  isCompleted
                                    ? 'bg-primary text-white'
                                    : 'bg-muted text-muted-foreground'
                                } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
                              >
                                {isCompleted ? (
                                  <CheckCircle className="h-4 w-4" />
                                ) : (
                                  <StepIcon className="h-4 w-4" />
                                )}
                              </div>
                              <span className={`mt-2 text-xs font-medium ${isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Tracking Link for shipped status */}
                  {order.pharmetika_workflow_status === 'shipped' && (
                    <div className="mt-4 p-3 bg-sky-50 dark:bg-sky-900/20 rounded-xl border border-sky-200 dark:border-sky-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Truck className="h-5 w-5 text-sky-600" />
                          <span className="text-sm font-medium text-foreground">Tracking Number:</span>
                          {order.tracking_id ? (
                            <span className="text-sm text-muted-foreground">{order.tracking_id}</span>
                          ) : (
                            <span className="text-sm text-muted-foreground italic">Pending...</span>
                          )}
                        </div>
                        {order.tracking_id && (
                          <a
                            href={order.tracking_url || `https://www.google.com/search?q=${order.tracking_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
                          >
                            Track Package
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Refill Info - Only show if order has refill settings */}
        {(order.total_refills > 0 || order.is_refill) && (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 border-b border-border/50 bg-primary/5">
            {order.is_refill ? (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Refill Order</label>
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <RefreshCw className="h-4 w-4 text-primary" />
                    Refill #{order.refill_number}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Parent Order</label>
                  {order.parent_order ? (
                    <Link
                      to={`/orders/${order.parent_order_id}`}
                      className="text-sm font-medium text-primary hover:underline flex items-center gap-1.5"
                    >
                      <Hash className="h-4 w-4" />
                      {order.parent_order.order_number || `Order #${order.parent_order_id}`}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium text-foreground">#{order.parent_order_id}</p>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Refills</label>
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <RefreshCw className="h-4 w-4 text-primary" />
                    {order.total_refills}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Remaining Refills</label>
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    {order.remaining_refills}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Refill Interval</label>
                  <p className="text-sm font-medium text-foreground">
                    {getRefillIntervalLabel(order.refill_interval)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Next Refill Date</label>
                  <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <CalendarClock className="h-4 w-4 text-muted-foreground" />
                    {order.next_refill_date ? formatDate(order.next_refill_date) : '—'}
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* Patient & Provider Info */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Patient */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Patient</h3>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center overflow-hidden">
                {order.patient?.image_url ? (
                  <img src={order.patient.image_url} alt={getUserName(order.patient)} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-6 w-6 text-primary" />
                )}
              </div>
              <div>
                <p className="font-medium text-foreground">{getUserName(order.patient)}</p>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {order.patient?.email || '—'}
                </p>
              </div>
            </div>
          </div>
          {/* Provider */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Provider</h3>
            {order.provider ? (
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center overflow-hidden">
                  {order.provider?.image_url ? (
                    <img src={order.provider.image_url} alt={getUserName(order.provider)} className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-foreground">{getUserName(order.provider)}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {order.provider?.email || '—'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No provider assigned</p>
            )}
          </div>
        </div>
      </div>

      {/* Order Items Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Order Items</h3>
            <p className="text-sm text-muted-foreground">{order.order_items?.length || 0} items</p>
          </div>
        </div>

        {/* Items List */}
        <div className="divide-y divide-border/50">
          {order.order_items?.map((item) => {
            // Support both field names: medication or item_medication
            const medication = item.medication || item.item_medication;
            return (
              <div key={item.id} className="px-6 py-4">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 rounded-xl bg-muted/50 flex items-center justify-center shrink-0 overflow-hidden">
                    {medication?.image_url ? (
                      <img src={medication.image_url} alt={medication.name} className="h-full w-full object-cover" />
                    ) : (
                      <Pill className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-foreground">{medication?.name || 'Unknown Medication'}</p>
                        <p className="text-sm text-muted-foreground mt-0.5">{medication?.description || '—'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-semibold text-foreground">{formatCurrency(item.price)}</p>
                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span>RX#: {item.rx_number || '—'}</span>
                      <span>Lot#: {item.lot_number || '—'}</span>
                      <span>Prescribed: {formatDate(item.date_prescribed)}</span>
                      <span className="flex items-center gap-1">
                        Tracking: {item.tracking_id ? (
                          <a
                            href={`https://www.google.com/search?q=${item.tracking_id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            {item.tracking_id}
                          </a>
                        ) : '—'}
                      </span>
                    </div>
                    {/* Sig (Directions) */}
                    <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Sig: </span>
                        {item.sig || '—'}
                      </p>
                    </div>
                    {/* Medication Instructions */}
                    {medication?.instruction && (
                      <div className="mt-2 p-2 bg-primary/5 rounded-lg">
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Instructions: </span>
                          {medication.instruction}
                        </p>
                      </div>
                    )}
                    {/* Item Workflow Status & Tracking */}
                    {item.pharmetika_workflow_status && (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {(() => {
                          const itemStatusConfig = getPharmetikaStatusConfig(item.pharmetika_workflow_status);
                          const ItemStatusIcon = itemStatusConfig?.icon || Clock;
                          return (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${itemStatusConfig?.className || 'bg-gray-100 text-gray-700'}`}>
                              <ItemStatusIcon className="h-3.5 w-3.5" />
                              {itemStatusConfig?.label || item.pharmetika_workflow_status}
                            </span>
                          );
                        })()}
                        {item.pharmetika_workflow_status === 'shipped' && (
                          <div className="flex items-center gap-2">
                            <Truck className="h-4 w-4 text-sky-600" />
                            {item.tracking_id ? (
                              <a
                                href={`https://www.google.com/search?q=${item.tracking_id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                              >
                                {item.tracking_id}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Tracking pending...</span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {(!order.order_items || order.order_items.length === 0) && (
            <div className="px-6 py-8 text-center">
              <p className="text-sm text-muted-foreground">No items in this order</p>
            </div>
          )}
        </div>

        {/* Total */}
        {order.order_items?.length > 0 && (
          <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center justify-between">
            <span className="font-medium text-foreground">Total Amount</span>
            <span className="text-xl font-bold text-foreground">{formatCurrency(order.total_amount)}</span>
          </div>
        )}
      </div>

      {/* Refills Card - Only show for parent orders with refills */}
      {order.refills && order.refills.length > 0 && (
        <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden mt-6">
          <div className="px-6 py-4 border-b border-border/50 flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <RefreshCw className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Refill Orders</h3>
              <p className="text-sm text-muted-foreground">
                {order.refills.length} refill{order.refills.length !== 1 ? 's' : ''} created
              </p>
            </div>
          </div>

          {/* Refills List */}
          <div className="divide-y divide-border/50">
            {order.refills.map((refill) => {
              const refillStatusConfig = getOrderStatusConfig(refill.status);
              const refillPaymentConfig = getPaymentStatusConfig(refill.payment_status);
              const RefillPaymentIcon = refillPaymentConfig.icon;

              return (
                <Link
                  key={refill.id}
                  to={`/orders/${refill.id}`}
                  className="px-6 py-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
                      <span className="text-sm font-semibold text-muted-foreground">
                        R{refill.refill_number}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{refill.order_number}</p>
                      <p className="text-sm text-muted-foreground">
                        Due: {formatDate(refill.due_date)} • Created: {formatDate(refill.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {formatCurrency(refill.total_amount)}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${refillStatusConfig.className}`}>
                      {refillStatusConfig.label}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${refillPaymentConfig.className}`}>
                      <RefillPaymentIcon className="h-3 w-3" />
                      {refillPaymentConfig.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Back Button */}
      <div className="mt-6">
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="w-full h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
        >
          Back to Orders
        </button>
      </div>

      {/* Status Update Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowStatusModal(false)} />
          <div className="relative bg-card rounded-2xl shadow-lg border border-border w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Update Order Status</h3>

            <div className="space-y-4">
              {/* Order Status */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Order Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Select status</option>
                  <option value={ORDER_STATUS.PAYMENT_PENDING}>Payment Pending</option>
                  <option value={ORDER_STATUS.PAID}>Paid</option>
                  <option value={ORDER_STATUS.PENDING_APPROVAL}>Pending Approval</option>
                  {/* Only allow Approved if payment is paid */}
                  {order.payment_status === PAYMENT_STATUS.PAID && (
                    <option value={ORDER_STATUS.APPROVED}>Approved</option>
                  )}
                  <option value={ORDER_STATUS.OVERDUE}>Overdue</option>
                  {/* Only allow Cancel if payment is not paid AND pharmetika workflow is in early stages */}
                  {order.payment_status !== PAYMENT_STATUS.PAID &&
                   !['received', 'processing', 'filled', 'dispensed', 'shipping', 'shipped', 'completed'].includes(order.pharmetika_workflow_status) && (
                    <option value={ORDER_STATUS.CANCELLED}>Cancelled</option>
                  )}
                </select>
              </div>

              <p className="text-xs text-muted-foreground">
                Note: Payment status changes automatically and cannot be modified manually.
                {order.payment_status !== PAYMENT_STATUS.PAID && (
                  <span className="block mt-1 text-amber-600 dark:text-amber-400">
                    Order can only be approved after payment is completed.
                  </span>
                )}
                {order.payment_status === PAYMENT_STATUS.PAID && (
                  <span className="block mt-1 text-amber-600 dark:text-amber-400">
                    Paid orders cannot be cancelled.
                  </span>
                )}
                {['received', 'processing', 'filled', 'dispensed', 'shipping', 'shipped', 'completed'].includes(order.pharmetika_workflow_status) && (
                  <span className="block mt-1 text-amber-600 dark:text-amber-400">
                    Orders in pharmacy processing cannot be cancelled.
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => setShowStatusModal(false)}
                disabled={isUpdating}
                className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateStatus}
                disabled={isUpdating || !selectedStatus}
                className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {isUpdating ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
