import { cn } from '@/shared/utils';

/**
 * Modern Table component with professional styling
 */
export function Table({
  columns = [],
  data = [],
  keyField = 'id',
  className,
  onRowClick,
  currentPage = 1,
  perPage = 0,
}) {
  return (
    <div
      className={cn(
        'w-full bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden',
        className
      )}
    >
      {/* Scrollable container */}
      <div className="overflow-x-auto">
        {/* Table */}
        <table className="w-full min-w-[600px]">
        {/* Table Header */}
        <thead>
          <tr className="bg-muted/50 border-b border-border/50">
            {columns.map((column) => (
              <th
                key={column.key}
                className={cn(
                  'px-5 py-4 text-left text-sm font-semibold text-muted-foreground uppercase tracking-wider',
                  column.headerClassName || column.className
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-border/30">
          {data.map((row, rowIndex) => {
            // Calculate global index for pagination (1-based)
            const globalIndex = perPage > 0
              ? (currentPage - 1) * perPage + rowIndex + 1
              : rowIndex + 1;

            return (
              <tr
                key={row[keyField] || rowIndex}
                className={cn(
                  'transition-all duration-150',
                  'hover:bg-muted/30',
                  onRowClick && 'cursor-pointer'
                )}
                onClick={() => onRowClick?.(row, rowIndex)}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      'px-5 py-4 text-sm text-foreground',
                      column.className
                    )}
                  >
                    {column.render
                      ? column.render(row, rowIndex, globalIndex)
                      : row[column.key] ?? '—'}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>

      {/* Empty State */}
      {data.length === 0 && (
        <div className="px-5 py-16 text-center">
          <p className="text-muted-foreground">No data available</p>
        </div>
      )}
    </div>
  );
}

/**
 * TableCell - Wrapper for custom cell content
 */
export function TableCell({ children, className }) {
  return (
    <div className={cn('flex items-center', className)}>
      {children}
    </div>
  );
}

/**
 * TableActions - Container for action buttons
 */
export function TableActions({ children, className }) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      {children}
    </div>
  );
}

/**
 * TableActionButton - Modern action button with icon
 */
export function TableActionButton({
  children,
  onClick,
  variant = 'default',
  title,
  className,
}) {
  const variants = {
    default: 'text-muted-foreground hover:text-primary hover:bg-primary/10',
    destructive: 'text-muted-foreground hover:text-destructive hover:bg-destructive/10',
    success: 'text-muted-foreground hover:text-success hover:bg-success/10',
  };

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={cn(
        'p-2 rounded-lg transition-all duration-150',
        variants[variant],
        className
      )}
      title={title}
    >
      {children}
    </button>
  );
}

/**
 * TableBadge - Status badge with modern styling
 */
export function TableBadge({ children, variant = 'default', className }) {
  const variants = {
    default: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    primary: 'bg-primary/10 text-primary',
    success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    destructive: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
