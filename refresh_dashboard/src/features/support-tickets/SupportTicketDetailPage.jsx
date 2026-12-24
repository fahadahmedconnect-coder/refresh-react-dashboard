import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Ticket, ArrowLeft, User, Bot, Clock, CheckCircle, AlertCircle, Save, Loader2, Mail, Phone, Calendar, MessageSquare } from 'lucide-react';
import { useSupportTicket, useUpdateSupportTicket } from './hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Status options
const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', icon: Clock, color: 'text-yellow-600' },
  { value: 'in_progress', label: 'In Progress', icon: AlertCircle, color: 'text-blue-600' },
  { value: 'resolved', label: 'Resolved', icon: CheckCircle, color: 'text-green-600' },
];

export default function SupportTicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    status: 'pending',
    admin_notes: '',
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { data: response, isLoading, error } = useSupportTicket(id);
  const { mutate: updateTicket, isPending: isUpdating } = useUpdateSupportTicket();

  const ticket = response?.data;

  // Populate form data when ticket loads
  useEffect(() => {
    if (ticket) {
      setFormData({
        status: ticket.status || 'pending',
        admin_notes: ticket.admin_notes || '',
      });
      setHasChanges(false);
    }
  }, [ticket]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setHasChanges(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    updateTicket(
      { id, ...formData },
      {
        onSuccess: () => {
          setHasChanges(false);
        },
      }
    );
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100 text-yellow-700', icon: Clock, label: 'Pending' },
      in_progress: { bg: 'bg-blue-100 text-blue-700', icon: AlertCircle, label: 'In Progress' },
      resolved: { bg: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Resolved' },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </span>
    );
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/support-tickets')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3 flex-1">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Ticket className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">
                Ticket #{ticket?.id}
              </h1>
              {getStatusBadge(ticket?.status)}
            </div>
            <p className="text-muted-foreground">
              {ticket?.session?.title || 'Support Request'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content - Chat History */}
        <div className="lg:col-span-2 space-y-6">
          {/* Flagged Messages - Commented out */}
          {/* {ticket?.failed_messages?.length > 0 && (
            <div className="bg-card rounded-2xl border border-border p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-500" />
                Flagged Messages ({ticket.failed_messages.length})
              </h2>
              <div className="space-y-4">
                {ticket.failed_messages.map((msg, index) => (
                  <div key={index} className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{msg.user_question}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(msg.asked_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 pl-11">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <Bot className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{msg.bot_response}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )} */}

          {/* Full Chat History */}
          {ticket?.chat_history?.length > 0 && (
            <div className="bg-card rounded-2xl border border-border p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Full Chat History ({ticket.chat_history.length} messages)
              </h2>
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {ticket.chat_history.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      msg.sender_type === 'user' ? '' : 'flex-row-reverse'
                    }`}
                  >
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                      msg.sender_type === 'user' ? 'bg-primary/10' : 'bg-muted'
                    }`}>
                      {msg.sender_type === 'user' ? (
                        <User className="h-4 w-4 text-primary" />
                      ) : (
                        <Bot className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className={`flex-1 max-w-[80%] ${
                      msg.sender_type === 'user' ? '' : 'text-right'
                    }`}>
                      <div className={`inline-block rounded-2xl px-4 py-2 ${
                        msg.sender_type === 'user'
                          ? 'bg-primary text-white'
                          : 'bg-muted text-foreground'
                      }`}>
                        <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs text-muted-foreground">{formatDate(msg.created_at)}</p>
                        {msg.feedback && (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            msg.feedback === 'unresolved'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          }`}>
                            {msg.feedback}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* User Info */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">User Information</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{ticket?.user?.name || 'Unknown'}</p>
                  <p className="text-sm text-muted-foreground">Customer</p>
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">{ticket?.user?.email || '—'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">{ticket?.user?.phone || '—'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Ticket Info */}
          <div className="bg-card rounded-2xl border border-border p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Ticket Details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Session ID</span>
                <span className="font-medium text-foreground">{ticket?.session_id || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span className="font-medium text-foreground">{formatDate(ticket?.created_at)}</span>
              </div>
              {ticket?.resolved_at && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Resolved</span>
                  <span className="font-medium text-foreground">{formatDate(ticket?.resolved_at)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Update Form */}
          <form onSubmit={handleSubmit} className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Update Ticket</h2>

            {/* Status */}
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
                placeholder="Add notes about this ticket..."
                rows={4}
                maxLength={1000}
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
              />
            </div>

            {/* Submit */}
            <Button type="submit" disabled={isUpdating || !hasChanges} className="w-full">
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Ticket
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
