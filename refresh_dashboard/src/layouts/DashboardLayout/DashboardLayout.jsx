import { Outlet } from 'react-router-dom';
import { cn } from '@/shared/utils';
import { useSidebar } from '@/shared/context';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function DashboardLayout() {
  const { collapsed, isMobile } = useSidebar();

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <div
        className={cn(
          'transition-all duration-300',
          // No margin on mobile (sidebar is overlay)
          // On desktop: margin based on collapsed state
          !isMobile && (collapsed ? 'ml-20' : 'ml-[250px]')
        )}
      >
        <Header />

        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
