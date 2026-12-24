import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardCheck, User, Mail, Calendar, HelpCircle, MessageSquare, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useConsentSubmissions, useApproveSubmission, useRejectSubmission } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  PENDING: 10,
  APPROVED: 20,
  REJECTED: 30,
};

const getStatusConfig = (status) => {
  switch (status) {
    case STATUS.APPROVED:
      return {
        label: 'Approved',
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

export default function ConsentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: response, isLoading, error } = useConsentSubmissions();
  const submission = id ? response?.data?.find(s => s.id === parseInt(id)) : null;

  const { mutate: approveSubmission, isPending: isApproving } = useApproveSubmission();
  const { mutate: rejectSubmission, isPending: isRejecting } = useRejectSubmission();

  const isUpdating = isApproving || isRejecting;

  const handleApprove = () => {
    approveSubmission(id, {
      onSuccess: () => {
        navigate('/consent');
      },
    });
  };

  const handleReject = () => {
    rejectSubmission(id, {
      onSuccess: () => {
        navigate('/consent');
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

  const formatShortDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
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

  if (!submission) {
    return <ErrorMessage message="Consent submission not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/consent')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Consent Submissions</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">Consent Submission Details</h1>
        <p className="text-muted-foreground mt-1">View questionnaire responses</p>
      </div>

      {/* User Info Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden mb-6">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-6 flex items-center gap-4 border-b border-border/50">
          <div className="h-14 w-14 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {submission.user?.image_url ? (
              <img src={submission.user.image_url} alt={getUserName(submission.user)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-7 w-7 text-primary" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-foreground">{getUserName(submission.user)}</h2>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {submission.user?.email || '—'}
            </p>
          </div>
          <div className="text-right space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Submission ID</p>
            <p className="text-lg font-semibold text-foreground">#{submission.id}</p>
            {(() => {
              const config = getStatusConfig(submission.status);
              const Icon = config.icon;
              return (
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
                  <Icon className="h-3 w-3" />
                  {config.label}
                </span>
              );
            })()}
          </div>
        </div>

        {/* Dates */}
        <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-border/50">
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Calendar className="h-3 w-3" />
              Submission Date
            </label>
            <p className="text-sm text-foreground">{formatShortDate(submission.submission_date)}</p>
          </div>
          <div className="space-y-1">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Calendar className="h-3 w-3" />
              Created At
            </label>
            <p className="text-sm text-foreground">{formatDate(submission.createdAt)}</p>
          </div>
        </div>
      </div>

      {/* Questionnaire Details Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-4 border-b border-border/50 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <ClipboardCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Questionnaire Responses</h3>
            <p className="text-sm text-muted-foreground">{submission.questionnaire_details?.length || 0} questions answered</p>
          </div>
        </div>

        {/* Questions List */}
        <div className="divide-y divide-border/50">
          {submission.questionnaire_details?.map((item, index) => (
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

          {(!submission.questionnaire_details || submission.questionnaire_details.length === 0) && (
            <div className="px-6 py-8 text-center">
              <p className="text-sm text-muted-foreground">No questionnaire responses found</p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/consent')}
          className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
        >
          Back to List
        </button>
        {submission.status === STATUS.PENDING && (
          <>
            <button
              type="button"
              onClick={handleReject}
              disabled={isUpdating}
              className="flex-1 h-11 rounded-xl bg-destructive text-white text-sm font-medium hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <XCircle className="h-4 w-4" />
              {isRejecting ? 'Rejecting...' : 'Reject'}
            </button>
            <button
              type="button"
              onClick={handleApprove}
              disabled={isUpdating}
              className="flex-1 h-11 rounded-xl bg-green-500 text-white text-sm font-medium hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              {isApproving ? 'Approving...' : 'Approve'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
