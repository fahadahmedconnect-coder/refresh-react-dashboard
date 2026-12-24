import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pill, User, Mail, Phone, Calendar, HelpCircle, MessageSquare, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useMedicationPrograms, useUpdateMedicationProgram } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  PENDING: 10,
  ACCEPTED: 20,
  REJECTED: 30,
};

const getStatusConfig = (status) => {
  switch (status) {
    case STATUS.ACCEPTED:
      return {
        label: 'Accepted',
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        icon: CheckCircle,
      };
    case STATUS.REJECTED:
      return {
        label: 'Rejected',
        className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        icon: XCircle,
      };
    case STATUS.PENDING:
    default:
      return {
        label: 'Pending',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        icon: Clock,
      };
  }
};

export default function MedicationProgramDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.user_type === 'ADMIN';

  const { data: response, isLoading, error } = useMedicationPrograms(id ? { id } : {});
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateMedicationProgram();

  const program = id ? (Array.isArray(response?.data) ? response?.data?.[0] : response?.data) : null;

  const handleStatusChange = (newStatus) => {
    if (!program) return;
    updateStatus({ id: program.id, status: newStatus }, {
      onSuccess: () => {
        // If accepted, redirect to order form with patient pre-selected
        if (newStatus === STATUS.ACCEPTED && program.user?.id) {
          navigate(`/orders/add?patient_id=${program.user.id}`);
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get user display name
  const getUserName = (user) => {
    if (!user) return '—';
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

  if (!program) {
    return <ErrorMessage message="Medication program application not found" />;
  }

  const statusConfig = getStatusConfig(program.status);
  const StatusIcon = statusConfig.icon;

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/medication-program')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Medication Program</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">Application Details</h1>
        <p className="text-muted-foreground mt-1">Review medication program application</p>
      </div>

      {/* User Info Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden mb-6">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-6 flex items-center gap-4 border-b border-border/50">
          <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {program.user?.image_url ? (
              <img src={program.user.image_url} alt={getUserName(program.user)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-7 w-7 text-primary" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-foreground">{getUserName(program.user)}</h2>
            <div className="flex items-center gap-4 mt-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {program.user?.email || '—'}
              </p>
              {program.user?.mobile_no && !program.user.mobile_no.startsWith('null') && (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {program.user.mobile_no}
                </p>
              )}
            </div>
          </div>
          <div className="text-right">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.className}`}>
              <StatusIcon className="h-4 w-4" />
              {statusConfig.label}
            </span>
          </div>
        </div>

        {/* Dates & ID */}
        <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 border-b border-border/50">
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Application ID
            </label>
            <p className="text-sm font-semibold text-foreground">#{program.id}</p>
          </div>
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Calendar className="h-3 w-3" />
              Created At
            </label>
            <p className="text-sm text-foreground">{formatDate(program.createdAt)}</p>
          </div>
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Calendar className="h-3 w-3" />
              Updated At
            </label>
            <p className="text-sm text-foreground">{formatDate(program.updatedAt)}</p>
          </div>
        </div>

        {/* Action Buttons for Pending Status */}
        {program.status === STATUS.PENDING && (
          <div className="px-6 py-4 bg-muted/30 flex flex-col gap-3">
            {isAdmin && (
              <p className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-3 py-2 rounded-lg text-center">
                Only providers can accept medication program applications
              </p>
            )}
            <div className="flex items-center gap-3">
              {!isAdmin && (
                <button
                  onClick={() => handleStatusChange(STATUS.ACCEPTED)}
                  disabled={isUpdating}
                  className="flex-1 h-11 rounded-xl bg-green-500 text-white text-sm font-medium hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  {isUpdating ? 'Processing...' : 'Accept Application'}
                </button>
              )}
              <button
                onClick={() => handleStatusChange(STATUS.REJECTED)}
                disabled={isUpdating}
                className={`${isAdmin ? 'w-full' : 'flex-1'} h-11 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
              >
                <XCircle className="h-4 w-4" />
                {isUpdating ? 'Processing...' : 'Reject Application'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Questionnaire Details Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-4 border-b border-border/50 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Pill className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Health Questionnaire</h3>
            <p className="text-sm text-muted-foreground">{program.questionnaire?.length || 0} questions answered</p>
          </div>
        </div>

        {/* Questions List */}
        <div className="divide-y divide-border/50">
          {program.questionnaire?.map((item, index) => (
            <div key={index} className="px-6 py-4">
              <div className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-medium text-muted-foreground">{index + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-start gap-2">
                    <HelpCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    {item.question}
                  </p>
                  <div className="mt-2 ml-6 bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground flex items-start gap-2">
                      <MessageSquare className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      {item.answer || '—'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {(!program.questionnaire || program.questionnaire.length === 0) && (
            <div className="px-6 py-8 text-center">
              <p className="text-sm text-muted-foreground">No questionnaire responses found</p>
            </div>
          )}
        </div>
      </div>

      {/* Back Button */}
      <div className="mt-6">
        <button
          type="button"
          onClick={() => navigate('/medication-program')}
          className="w-full h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
        >
          Back to List
        </button>
      </div>
    </div>
  );
}
