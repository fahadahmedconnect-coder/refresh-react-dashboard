import { ShieldCheck, ShieldX } from 'lucide-react';
import { Button } from './Button';

export function BlockUnblockModal({
  isOpen,
  onClose,
  onConfirm,
  itemName,
  isBlocked = false,
  isLoading = false,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-card border border-border rounded-2xl shadow-xl w-full max-w-md mx-4">
        {/* Content */}
        <div className="p-6 text-center">
          {/* Icon */}
          <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4 ${
            isBlocked ? 'bg-green-100' : 'bg-destructive/10'
          }`}>
            {isBlocked ? (
              <ShieldCheck className="h-7 w-7 text-green-600" />
            ) : (
              <ShieldX className="h-7 w-7 text-destructive" />
            )}
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-foreground mb-2">
            {isBlocked ? 'Unblock User' : 'Block User'}
          </h2>

          {/* Message */}
          <p className="text-muted-foreground mb-2">
            {isBlocked
              ? 'Are you sure you want to unblock this user?'
              : 'Are you sure you want to block this user?'}
          </p>
          {itemName && (
            <p className="text-sm font-medium text-foreground bg-muted px-3 py-2 rounded-lg inline-block max-w-full truncate">
              "{itemName}"
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-3">
            {isBlocked
              ? 'This user will regain access to their account.'
              : 'This user will lose access to their account.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 p-6 pt-0">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant={isBlocked ? 'default' : 'destructive'}
            className={`flex-1 ${isBlocked ? 'bg-green-600 hover:bg-green-700' : ''}`}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading
              ? (isBlocked ? 'Unblocking...' : 'Blocking...')
              : (isBlocked ? 'Unblock' : 'Block')}
          </Button>
        </div>
      </div>
    </div>
  );
}
