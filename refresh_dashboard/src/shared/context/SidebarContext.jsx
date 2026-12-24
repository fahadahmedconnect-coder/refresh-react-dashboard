import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const SidebarContext = createContext(undefined);

// Breakpoint for large screens (matches Tailwind's lg)
const LG_BREAKPOINT = 1024;

export function SidebarProvider({ children }) {
  // Check if we're on mobile initially
  const getIsMobile = () => typeof window !== 'undefined' && window.innerWidth < LG_BREAKPOINT;

  const [isOpen, setIsOpen] = useState(() => !getIsMobile());
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(getIsMobile);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < LG_BREAKPOINT;
      setIsMobile(mobile);

      // Auto-close sidebar when switching to mobile, auto-open when switching to desktop
      if (mobile) {
        setIsOpen(false);
      } else {
        setIsOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const toggleCollapse = useCallback(() => setCollapsed((prev) => !prev), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  // Close sidebar on mobile (for navigation clicks)
  const closeMobile = useCallback(() => {
    if (isMobile) {
      setIsOpen(false);
    }
  }, [isMobile]);

  return (
    <SidebarContext.Provider
      value={{ isOpen, collapsed, isMobile, toggle, toggleCollapse, open, close, closeMobile }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within SidebarProvider');
  }
  return context;
}
