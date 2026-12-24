import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, User, Mail, FileText, Calendar, CheckCircle, Clock, AlertCircle, Save, Loader2, StickyNote } from 'lucide-react';
import { useSupportQueries, useUpdateSupportQuery } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Status constants (10=pending, 15=in_progress, 20=resolved)
const STATUS_OPTIONS = [
  { value: 10, label: 'Pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: Clock },
  { value: 15, label: 'In Progress', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: AlertCircle },
  { value: 20, label: 'Resolved', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
];

const getStatusConfig = (status) => {
  const found = STATUS_OPTIONS.find(opt => opt.value === status);
  if (found) return found;
  return STATUS_OPTIONS[0]; // default to submitted
};

export default function SupportDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    status: 10,
    admin_notes: '',
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { data: response, isLoading, error } = useSupportQueries();
  const { mutate: updateSupportQuery, isPending: isUpdating } = useUpdateSupportQuery();

  const queryData = id ? response?.data?.find(q => q.id === parseInt(id)) : null;

  // Populate form when data loads
  useEffect(() => {
    if (queryData) {
      setFormData({
        status: queryData.status || 10,
        admin_notes: queryData.admin_notes || '',
      });
      setHasChanges(false);
    }
  }, [queryData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'status' ? parseInt(value) : value
    }));
    setHasChanges(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!queryData) return;
    updateSupportQuery(
      { id: queryData.id, ...formData },
      {
        onSuccess: () => {
          setHasChanges(false);
        },
      }
    );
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

  if (!queryData) {
    return <ErrorMessage message="Support query not found" />;
  }

  const statusConfig = getStatusConfig(queryData.status);
  const StatusIcon = statusConfig.icon;

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/support')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Support Queries</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">Support Query Details</h1>
        <p className="text-muted-foreground mt-1">View support query information</p>
      </div>

      {/* Detail Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <MessageSquare className="h-8 w-8 text-primary" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-foreground">{queryData.name}</h2>
            <p className="text-sm text-muted-foreground">ID: {queryData.id}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.className}`}>
            <StatusIcon className="h-4 w-4" />
            {statusConfig.label}
          </span>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-6">
          {/* Name Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <User className="h-4 w-4 text-muted-foreground" />
              Name
            </label>
            <div className="bg-muted/30 rounded-xl px-4 py-3">
              <p className="text-sm text-foreground">{queryData.name}</p>
            </div>
          </div>

          {/* Email Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Mail className="h-4 w-4 text-muted-foreground" />
              Email
            </label>
            <div className="bg-muted/30 rounded-xl px-4 py-3">
              <a
                href={`mailto:${queryData.email}`}
                className="text-sm text-primary hover:underline"
              >
                {queryData.email}
              </a>
            </div>
          </div>

          {/* Message Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Message
            </label>
            <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[100px]">
              <p className="text-sm text-foreground whitespace-pre-wrap">{queryData.message}</p>
            </div>
          </div>

          {/* Existing Admin Notes (if any) */}
          {queryData.admin_notes && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <StickyNote className="h-4 w-4 text-muted-foreground" />
                Admin Notes
              </label>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl px-4 py-4 border border-blue-200 dark:border-blue-800">
                <p className="text-sm text-foreground whitespace-pre-wrap">{queryData.admin_notes}</p>
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                <Calendar className="h-3 w-3" />
                Created At
              </label>
              <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                {formatDate(queryData.createdAt)}
              </p>
            </div>
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                <Calendar className="h-3 w-3" />
                Updated At
              </label>
              <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                {formatDate(queryData.updatedAt)}
              </p>
            </div>
          </div>
        </div>

        {/* Admin Notes Section */}
        <form onSubmit={handleSubmit} className="p-6 border-t border-border/50 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <StickyNote className="h-4 w-4 text-muted-foreground" />
            Admin Response
          </h3>

          {/* Status Dropdown */}
          <div className="space-y-2">
            <label htmlFor="status" className="block text-sm font-medium text-foreground">
              Status
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Admin Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="admin_notes" className="block text-sm font-medium text-foreground">
                Admin Notes
              </label>
              <span className={`text-xs ${formData.admin_notes.length >= 1000 ? 'text-red-500' : 'text-muted-foreground'}`}>
                {formData.admin_notes.length}/1000
              </span>
            </div>
            <textarea
              id="admin_notes"
              name="admin_notes"
              value={formData.admin_notes}
              onChange={handleChange}
              placeholder="Add notes or response for this query..."
              rows={4}
              maxLength={1000}
              className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/support')}
              className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
            >
              Back to List
            </button>
            <button
              type="submit"
              disabled={isUpdating || !hasChanges}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Update Query
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
