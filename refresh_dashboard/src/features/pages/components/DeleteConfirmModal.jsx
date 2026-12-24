import { AlertTriangle } from 'lucide-react';
import { Button } from '@/shared/components/ui';
import { useDeletePage } from '../hooks';

export function DeleteConfirmModal({ isOpen, onClose, page }) {
  const { mutate: deletePage, isPending } = useDeletePage();

  const handleDelete = () => {
    deletePage(page.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          onClose();
        }
      },
    });
  };

  if (!isOpen || !page) return null;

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
          <div className="mx-auto w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
            <AlertTriangle className="h-7 w-7 text-destructive" />
          </div>

          {/* Title */}
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Delete Page
          </h2>

          {/* Message */}
          <p className="text-muted-foreground mb-2">
            Are you sure you want to delete this page?
          </p>
          <p className="text-sm font-medium text-foreground bg-muted px-3 py-2 rounded-lg inline-block">
            "{page.title}"
          </p>
          <p className="text-xs text-muted-foreground mt-3">
            This action cannot be undone.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 p-6 pt-0">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </div>
    </div>
  );
}
