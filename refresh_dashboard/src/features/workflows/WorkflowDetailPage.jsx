import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Workflow,
  Edit2,
  Trash2,
  Zap,
  Clock,
  Bell,
  MapPin,
  Globe,
  Play,
  Pause,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  RefreshCw,
  Mail,
  MessageSquare,
  Smartphone,
  ChevronLeft,
  Eye,
  X,
  User,
  Package,
  Hash,
} from 'lucide-react';
import { useWorkflow, useWorkflowExecutions, useDeleteWorkflow, useToggleWorkflow } from './hooks';
import { Button, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Step type configurations
const STEP_TYPE_CONFIG = {
  trigger: {
    icon: Zap,
    label: 'Trigger',
    bgClass: 'bg-indigo-50 dark:bg-indigo-900/20',
    borderClass: 'border-indigo-200 dark:border-indigo-800',
    iconBgClass: 'bg-indigo-100 dark:bg-indigo-900/40',
    iconClass: 'text-indigo-600 dark:text-indigo-400',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
  },
  delay: {
    icon: Clock,
    label: 'Delay',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
    borderClass: 'border-amber-200 dark:border-amber-800',
    iconBgClass: 'bg-amber-100 dark:bg-amber-900/40',
    iconClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  },
  action: {
    icon: Bell,
    label: 'Action',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    borderClass: 'border-emerald-200 dark:border-emerald-800',
    iconBgClass: 'bg-emerald-100 dark:bg-emerald-900/40',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  },
};

// Action type icons
const ACTION_TYPE_ICONS = {
  send_push: Smartphone,
  send_sms: MessageSquare,
  send_email: Mail,
};

// Execution status configurations
const EXECUTION_STATUS_CONFIG = {
  completed: {
    icon: CheckCircle,
    label: 'Completed',
    bgClass: 'bg-green-100 dark:bg-green-900/30',
    textClass: 'text-green-700 dark:text-green-400',
  },
  failed: {
    icon: XCircle,
    label: 'Failed',
    bgClass: 'bg-red-100 dark:bg-red-900/30',
    textClass: 'text-red-700 dark:text-red-400',
  },
  pending: {
    icon: Clock,
    label: 'Pending',
    bgClass: 'bg-amber-100 dark:bg-amber-900/30',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  running: {
    icon: RefreshCw,
    label: 'Running',
    bgClass: 'bg-blue-100 dark:bg-blue-900/30',
    textClass: 'text-blue-700 dark:text-blue-400',
  },
};

// Format delay minutes to readable string
const formatDelay = (minutes) => {
  if (!minutes) return 'No delay';
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  }
  const days = Math.floor(minutes / 1440);
  return `${days} day${days !== 1 ? 's' : ''}`;
};

// Format date
const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Trigger type labels
const TRIGGER_LABELS = {
  order_created: 'Order Created',
  order_paid: 'Order Paid',
  order_approved: 'Order Approved',
  order_cancelled: 'Order Cancelled',
  order_shipped: 'Order Shipped',
  order_delivered: 'Order Delivered',
  refill_due: 'Refill Due',
  patient_created: 'Patient Created',
  payment_failed: 'Payment Failed',
};

// Action type labels
const ACTION_LABELS = {
  send_push: 'Push Notification',
  send_sms: 'SMS Message',
  send_email: 'Email',
};

// Execution Detail Modal
function ExecutionDetailModal({ execution, onClose }) {
  if (!execution) return null;

  const statusConfig = EXECUTION_STATUS_CONFIG[execution.status] || EXECUTION_STATUS_CONFIG.pending;
  const StatusIcon = statusConfig.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-card rounded-2xl shadow-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-hidden m-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <RefreshCw className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Execution Details</h3>
              <p className="text-sm text-muted-foreground">ID: {execution.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Status & Timing */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-muted/30 rounded-xl p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Status</p>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.bgClass} ${statusConfig.textClass}`}>
                <StatusIcon className="h-4 w-4" />
                {statusConfig.label}
              </span>
            </div>
            <div className="bg-muted/30 rounded-xl p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Trigger</p>
              <p className="text-sm font-medium text-foreground">
                {TRIGGER_LABELS[execution.trigger_type] || execution.trigger_type}
              </p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Started</p>
              <p className="text-sm font-medium text-foreground">
                {formatDate(execution.started_at)}
              </p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Completed</p>
              <p className="text-sm font-medium text-foreground">
                {execution.completed_at ? formatDate(execution.completed_at) : 'In Progress'}
              </p>
            </div>
          </div>

          {/* Reference Info */}
          {execution.reference_id && (
            <div className="mb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Reference</p>
              <div className="bg-muted/30 rounded-xl p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Package className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {execution.reference_type === 'orders' ? 'Order' : execution.reference_type} #{execution.reference_id}
                  </p>
                  {execution.context?.order?.order_number && (
                    <p className="text-xs text-muted-foreground">
                      {execution.context.order.order_number}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Patient Info */}
          {execution.context?.patient && (
            <div className="mb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Patient</p>
              <div className="bg-muted/30 rounded-xl p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <User className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {execution.context.patient.firstname} {execution.context.patient.lastname}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {execution.context.patient.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Execution Log */}
          {execution.execution_log && execution.execution_log.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Execution Log</p>
              <div className="space-y-3">
                {execution.execution_log.map((log, index) => {
                  const stepConfig = STEP_TYPE_CONFIG[log.step_type] || STEP_TYPE_CONFIG.action;
                  const StepIcon = stepConfig.icon;

                  return (
                    <div
                      key={index}
                      className={`rounded-xl border-2 ${stepConfig.borderClass} ${stepConfig.bgClass} p-4`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`h-8 w-8 rounded-lg ${stepConfig.iconBgClass} flex items-center justify-center shrink-0`}>
                          <StepIcon className={`h-4 w-4 ${stepConfig.iconClass}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-semibold uppercase tracking-wider ${stepConfig.iconClass}`}>
                                Step {log.step_order}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${stepConfig.badgeClass}`}>
                                {stepConfig.label}
                              </span>
                              {log.success ? (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {new Date(log.executed_at).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm text-foreground mt-1">
                            {log.step_type === 'trigger' && (TRIGGER_LABELS[log.trigger_type] || log.trigger_type)}
                            {log.step_type === 'action' && (ACTION_LABELS[log.action_type] || log.action_type)}
                            {log.step_type === 'delay' && `Waited ${log.delay_minutes} minutes`}
                          </p>
                          {log.message && (
                            <p className="text-xs text-muted-foreground mt-1">{log.message}</p>
                          )}
                          {log.error && (
                            <p className="text-xs text-destructive mt-1">{log.error}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error Message */}
          {execution.error_message && (
            <div className="mt-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <p className="text-sm font-medium text-destructive">Error</p>
              </div>
              <p className="text-sm text-destructive">{execution.error_message}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WorkflowDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: workflowResponse, isLoading, error } = useWorkflow(id);
  const [executionPage, setExecutionPage] = useState(1);
  const { data: executionsResponse, isLoading: isLoadingExecutions } = useWorkflowExecutions(id, {
    page: executionPage,
    limit: 10,
  });

  const { mutate: deleteWorkflow, isPending: isDeleting } = useDeleteWorkflow();
  const { mutate: toggleWorkflow, isPending: isToggling } = useToggleWorkflow();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedExecution, setSelectedExecution] = useState(null);

  const workflow = workflowResponse?.data;
  // API returns { data: { total, page, limit, executions: [...] } }
  const executionsData = executionsResponse?.data;
  const executions = executionsData?.executions || [];
  const executionTotal = executionsData?.total || 0;
  const executionPages = Math.ceil(executionTotal / 10);

  const handleDelete = () => {
    deleteWorkflow(id, {
      onSuccess: () => navigate('/workflows'),
    });
  };

  const handleToggle = () => {
    toggleWorkflow(id);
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

  if (!workflow) {
    return <EmptyState icon={<Workflow className="h-12 w-12" />} message="Workflow not found" />;
  }

  const steps = workflow.steps || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/workflows')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Workflows</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 ${
              workflow.is_active ? 'bg-primary/10' : 'bg-muted'
            }`}>
              <Workflow className={`h-7 w-7 ${workflow.is_active ? 'text-primary' : 'text-muted-foreground'}`} />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-foreground">{workflow.name}</h1>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                  workflow.is_active
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400'
                }`}>
                  {workflow.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-muted-foreground">{workflow.description || 'No description'}</p>
              <div className="flex items-center gap-4 mt-2">
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  {workflow.location_id ? (
                    <>
                      <MapPin className="h-4 w-4" />
                      {workflow.location?.name || `Location ${workflow.location_id}`}
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4" />
                      Global (All Locations)
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  Created {formatDate(workflow.created_at)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggle}
              disabled={isToggling}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors ${
                workflow.is_active
                  ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:hover:bg-amber-900/50'
                  : 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50'
              }`}
            >
              {workflow.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {workflow.is_active ? 'Deactivate' : 'Activate'}
            </button>
            <Button variant="outline" onClick={() => navigate(`/workflows/${id}/edit`)}>
              <Edit2 className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Workflow Steps */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Workflow Steps</h2>
              <p className="text-sm text-muted-foreground">{steps.length} step{steps.length !== 1 ? 's' : ''} in this workflow</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Flow Preview */}
          <div className="flex items-center gap-2 flex-wrap mb-6">
            {steps.map((step, index) => {
              const config = STEP_TYPE_CONFIG[step.step_type];
              const Icon = config.icon;
              return (
                <div key={index} className="flex items-center gap-2">
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${config.badgeClass}`}>
                    <Icon className="h-4 w-4" />
                    <span className="text-sm font-medium">{config.label}</span>
                  </div>
                  {index < steps.length - 1 && (
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              );
            })}
            <div className="flex items-center gap-2">
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">End</span>
              </div>
            </div>
          </div>

          {/* Step Details */}
          <div className="space-y-4">
            {steps.map((step, index) => {
              const config = STEP_TYPE_CONFIG[step.step_type];
              const Icon = config.icon;
              const ActionIcon = step.step_type === 'action' ? ACTION_TYPE_ICONS[step.config?.action_type] : null;

              return (
                <div
                  key={index}
                  className={`rounded-xl border-2 ${config.borderClass} ${config.bgClass} p-4`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`h-10 w-10 rounded-xl ${config.iconBgClass} flex items-center justify-center shrink-0`}>
                      <Icon className={`h-5 w-5 ${config.iconClass}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs font-semibold uppercase tracking-wider ${config.iconClass}`}>
                          Step {index + 1}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.badgeClass}`}>
                          {config.label}
                        </span>
                      </div>

                      {/* Trigger Details */}
                      {step.step_type === 'trigger' && (
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {TRIGGER_LABELS[step.config?.type] || step.config?.type || 'Unknown trigger'}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Triggers when this event occurs
                          </p>
                        </div>
                      )}

                      {/* Delay Details */}
                      {step.step_type === 'delay' && (
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Wait {formatDelay(step.config?.delay_minutes)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Pauses the workflow before the next step
                          </p>
                        </div>
                      )}

                      {/* Action Details */}
                      {step.step_type === 'action' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {ActionIcon && <ActionIcon className="h-4 w-4 text-muted-foreground" />}
                            <p className="text-sm font-medium text-foreground">
                              {ACTION_LABELS[step.config?.action_type] || step.config?.action_type}
                            </p>
                          </div>

                          {step.config?.action_type === 'send_push' && (
                            <div className="bg-white/50 dark:bg-black/20 rounded-lg p-3 space-y-2">
                              <div>
                                <span className="text-xs text-muted-foreground">Title:</span>
                                <p className="text-sm text-foreground">{step.config?.title || '-'}</p>
                              </div>
                              <div>
                                <span className="text-xs text-muted-foreground">Message:</span>
                                <p className="text-sm text-foreground">{step.config?.message || '-'}</p>
                              </div>
                            </div>
                          )}

                          {step.config?.action_type === 'send_sms' && (
                            <div className="bg-white/50 dark:bg-black/20 rounded-lg p-3">
                              <span className="text-xs text-muted-foreground">Message:</span>
                              <p className="text-sm text-foreground">{step.config?.message || '-'}</p>
                            </div>
                          )}

                          {step.config?.action_type === 'send_email' && (
                            <div className="bg-white/50 dark:bg-black/20 rounded-lg p-3 space-y-2">
                              <div>
                                <span className="text-xs text-muted-foreground">Subject:</span>
                                <p className="text-sm text-foreground">{step.config?.subject || '-'}</p>
                              </div>
                              <div>
                                <span className="text-xs text-muted-foreground">Body:</span>
                                <p className="text-sm text-foreground line-clamp-3">{step.config?.body || '-'}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Execution History */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Execution History</h2>
              <p className="text-sm text-muted-foreground">Recent workflow runs</p>
            </div>
          </div>
          {executionTotal > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
              {executionTotal} total
            </span>
          )}
        </div>

        <div className="p-6">
          {isLoadingExecutions ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="md" />
            </div>
          ) : executions.length === 0 ? (
            <div className="text-center py-8">
              <div className="h-12 w-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                <RefreshCw className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No executions yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                This workflow hasn't been triggered yet
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Status
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Triggered By
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Started
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Completed
                      </th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {executions.map((execution) => {
                      const statusConfig = EXECUTION_STATUS_CONFIG[execution.status] || EXECUTION_STATUS_CONFIG.pending;
                      const StatusIcon = statusConfig.icon;

                      return (
                        <tr key={execution.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.bgClass} ${statusConfig.textClass}`}>
                              <StatusIcon className="h-3.5 w-3.5" />
                              {statusConfig.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-foreground">
                              {execution.trigger_type ? TRIGGER_LABELS[execution.trigger_type] || execution.trigger_type : '-'}
                            </div>
                            {execution.reference_id && (
                              <div className="text-xs text-muted-foreground">
                                {execution.reference_type === 'orders' ? 'Order' : execution.reference_type} #{execution.reference_id}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {formatDate(execution.started_at)}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {execution.completed_at ? formatDate(execution.completed_at) : '-'}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setSelectedExecution(execution)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {executionPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border mt-4">
                  <p className="text-sm text-muted-foreground">
                    Showing <span className="font-medium text-foreground">{executions.length}</span> of{' '}
                    <span className="font-medium text-foreground">{executionTotal}</span> executions
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setExecutionPage((p) => Math.max(1, p - 1))}
                      disabled={executionPage <= 1}
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="px-3 text-sm text-muted-foreground">
                      Page {executionPage} of {executionPages}
                    </span>
                    <button
                      onClick={() => setExecutionPage((p) => Math.min(executionPages, p + 1))}
                      disabled={executionPage >= executionPages}
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Workflow"
        message="Are you sure you want to delete this workflow? This action cannot be undone and all execution history will be lost."
        itemName={workflow.name}
        isLoading={isDeleting}
      />

      {/* Execution Detail Modal */}
      {selectedExecution && (
        <ExecutionDetailModal
          execution={selectedExecution}
          onClose={() => setSelectedExecution(null)}
        />
      )}
    </div>
  );
}
