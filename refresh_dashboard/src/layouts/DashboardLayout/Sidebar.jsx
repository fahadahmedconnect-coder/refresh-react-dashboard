import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  FileText,
  UserRound,
  HelpCircle,
  Pill,
  ClipboardList,
  Activity,
  Stethoscope,
  Gift,
  UserPlus,
  Layers,
  MessageSquare,
  ShoppingCart,
  Trophy,
  LogOut,
  Bell,
  UserCog,
  Cog,
  CreditCard,
  ArrowLeftRight,
  MapPin,
  Users,
  ChevronRight,
  Briefcase,
  Building2,
  DollarSign,
  Shield,
  Send,
  Calendar,
  BarChart3,
  Workflow,
  ImageIcon,
  FolderOpen,
  Syringe,
  HeartPulse,
  Bot,
  Ticket,
  Zap,
  Flame,
  Award,
  Package,
  Tag,
} from 'lucide-react';
import { cn } from '@/shared/utils';
import { useSidebar } from '@/shared/context';
import { useAuth } from '@/shared/context';
import { ROUTES } from '@/config/routes';
import logo from '@/assets/images/logo.png';

// Navigation structure with groups
const navConfig = [
  // Standalone Dashboard
  {
    type: 'item',
    label: 'Dashboard',
    path: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
    providerAccess: true,
    staffAccess: true,
  },
  // Reports
  {
    type: 'item',
    label: 'Reports',
    path: ROUTES.REPORTS,
    icon: BarChart3,
    providerAccess: false,
    staffAccess: false,
  },
  // Patients Group
  {
    type: 'group',
    label: 'Patients',
    icon: UserRound,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'Patients', path: ROUTES.PATIENTS, icon: UserRound, providerAccess: true, staffAccess: true },
      { label: 'Orders', path: ROUTES.ORDERS, icon: ShoppingCart, providerAccess: true, staffAccess: true },
      { label: 'Redeem', path: ROUTES.REDEEM_REQUESTS, icon: Gift, providerAccess: true, staffAccess: true },
      { label: 'Transactions', path: ROUTES.TRANSACTIONS, icon: ArrowLeftRight, providerAccess: true, staffAccess: true },
      { label: 'Support Tickets', path: ROUTES.SUPPORT_TICKETS, icon: Ticket, providerAccess: false, staffAccess: false },
      { label: 'Contact Us', path: ROUTES.SUPPORT, icon: MessageSquare, providerAccess: true, staffAccess: true },
    ],
  },
  // Medication Group
  {
    type: 'group',
    label: 'Medication',
    icon: Pill,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'Medications', path: ROUTES.MEDICATIONS, icon: Pill, providerAccess: true, staffAccess: true },
      { label: 'Med Program', path: ROUTES.MEDICATION_PROGRAM, icon: Activity, providerAccess: true, staffAccess: true },
      { label: 'Med Questions', path: ROUTES.MEDICATION_QUESTIONS, icon: ClipboardList, providerAccess: false, staffAccess: false },
      { label: 'Recommendation Quiz', path: ROUTES.RECOMMENDATION_QUIZ, icon: HelpCircle, providerAccess: false, staffAccess: false },
      { label: 'Quiz Tags', path: ROUTES.RECOMMENDATION_TAGS, icon: Tag, providerAccess: false, staffAccess: false },
    ],
  },
  // Financial Programs Group
  {
    type: 'group',
    label: 'Financial',
    icon: DollarSign,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'Applications', path: ROUTES.CONSENT, icon: ClipboardCheck, providerAccess: true, staffAccess: true },
      { label: 'Application Questions', path: ROUTES.PAYMENT_QUESTIONS, icon: CreditCard, providerAccess: false, staffAccess: false },
    ],
  },
  // Notifications Group
  {
    type: 'group',
    label: 'Notifications',
    icon: Bell,
    providerAccess: false,
    staffAccess: false,
    children: [
      { label: 'Send', path: ROUTES.NOTIFICATIONS_SEND, icon: Send, providerAccess: false, staffAccess: false },
      { label: 'Scheduled', path: ROUTES.NOTIFICATIONS_SCHEDULED, icon: Calendar, providerAccess: false, staffAccess: false },
      { label: 'Workflows', path: ROUTES.WORKFLOWS, icon: Workflow, providerAccess: false, staffAccess: false },
    ],
  },
  // Back Office Group
  {
    type: 'group',
    label: 'Back Office',
    icon: Briefcase,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'Referrals', path: ROUTES.REFERRALS, icon: UserPlus, providerAccess: true, staffAccess: true },
      { label: 'Locations', path: ROUTES.LOCATIONS, icon: MapPin, providerAccess: true, staffAccess: true },
      { label: 'Services', path: ROUTES.SERVICES, icon: Layers, providerAccess: false, staffAccess: true },
    ],
  },
  // Care Group
  {
    type: 'group',
    label: 'Care',
    icon: HeartPulse,
    providerAccess: false,
    staffAccess: false,
    children: [
      { label: 'Categories', path: ROUTES.CARE_CATEGORIES, icon: FolderOpen, providerAccess: false, staffAccess: false },
      { label: 'Guides', path: ROUTES.CARE_GUIDES, icon: BookOpen, providerAccess: false, staffAccess: false },
    ],
  },
  // Gallery Group
  {
    type: 'group',
    label: 'Gallery',
    icon: ImageIcon,
    providerAccess: false,
    staffAccess: false,
    children: [
      { label: 'Categories', path: ROUTES.GALLERY_CATEGORIES, icon: FolderOpen, providerAccess: false, staffAccess: false },
      { label: 'Treatments', path: ROUTES.GALLERY_TREATMENTS, icon: Syringe, providerAccess: false, staffAccess: false },
      { label: 'Results', path: ROUTES.GALLERY_RESULTS, icon: ImageIcon, providerAccess: false, staffAccess: false },
    ],
  },
  // AI Group
  {
    type: 'group',
    label: 'AI',
    icon: Bot,
    providerAccess: false,
    staffAccess: false,
    children: [
      { label: 'Knowledge Base', path: ROUTES.AI_DOCS, icon: FileText, providerAccess: false, staffAccess: false },
      { label: 'Quick Replies', path: ROUTES.QUICK_REPLIES, icon: Zap, providerAccess: false, staffAccess: false },
      // { label: 'Support Tickets', path: ROUTES.SUPPORT_TICKETS, icon: Ticket, providerAccess: false, staffAccess: false }, // Moved to Patients section
    ],
  },
  // Streaks & Rewards Group
  {
    type: 'group',
    label: 'Streaks & Rewards',
    icon: Trophy,
    providerAccess: false,
    staffAccess: false,
    children: [
      { label: 'Badges', path: ROUTES.BADGES, icon: Award, providerAccess: false, staffAccess: false },
      { label: 'Streaks', path: ROUTES.STREAKS, icon: Flame, providerAccess: false, staffAccess: false },
      { label: 'User Streaks', path: ROUTES.USER_STREAKS, icon: Flame, providerAccess: false, staffAccess: false },
    ],
  },
  // Staff Group
  {
    type: 'group',
    label: 'Staff',
    icon: Users,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'Patient Coordinators', path: ROUTES.STAFF, icon: Users, providerAccess: true, staffAccess: true },
      { label: 'Providers', path: ROUTES.PROVIDERS, icon: Stethoscope, providerAccess: true, staffAccess: true },
    ],
  },
  // Admin Group
  {
    type: 'group',
    label: 'Admin',
    icon: Shield,
    providerAccess: true,
    staffAccess: true,
    children: [
      { label: 'App Settings', path: ROUTES.APP_SETTINGS, icon: Cog, providerAccess: false, staffAccess: false },
      { label: 'Pharmetika Products', path: ROUTES.PHARMETIKA_PRODUCTS, icon: Package, providerAccess: false, staffAccess: false },
      { label: 'Pages', path: ROUTES.PAGES, icon: FileText, providerAccess: false, staffAccess: false },
      { label: 'Blogs', path: ROUTES.BLOGS, icon: BookOpen, providerAccess: false, staffAccess: false },
      { label: 'FAQs', path: ROUTES.FAQS, icon: HelpCircle, providerAccess: true, staffAccess: true },
      { label: 'Point Tiers', path: ROUTES.POINT_TIERS, icon: Trophy, providerAccess: true, staffAccess: true },
    ],
  },
  // Standalone Account
  {
    type: 'item',
    label: 'Account',
    path: ROUTES.SETTINGS,
    icon: UserCog,
    providerAccess: true,
    staffAccess: true,
  },
];

export function Sidebar() {
  const { isOpen, collapsed, isMobile, closeMobile } = useSidebar();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState({});

  // Check user type
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';

  // Check if user has access to an item
  const hasAccess = (item) => {
    if (isProvider) return item.providerAccess;
    if (isStaff) return item.staffAccess;
    return true; // Admin has access to everything
  };

  // Filter children based on user access
  const filterChildren = (children) => {
    return children.filter(hasAccess);
  };

  // Check if any child in a group is active
  const isGroupActive = (children) => {
    return children.some((child) => location.pathname.startsWith(child.path));
  };

  // Toggle group open/close
  const toggleGroup = (label) => {
    setOpenGroups((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  // Filter nav items based on user type
  const filteredNavConfig = navConfig.filter((item) => {
    if (item.type === 'group') {
      const accessibleChildren = filterChildren(item.children);
      return accessibleChildren.length > 0;
    }
    return hasAccess(item);
  });

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-40 h-screen bg-card transition-all duration-300 shadow-lg',
          collapsed ? 'w-20' : 'w-[250px]',
          isMobile && !isOpen && '-translate-x-full',
          isMobile && isOpen && 'translate-x-0',
          !isMobile && 'translate-x-0',
          'flex flex-col'
        )}
      >
        {/* Logo Section */}
        <div className={cn(
          'flex items-center justify-center py-2 px-4',
          collapsed ? 'h-18' : 'h-28'
        )}>
          <img
            src={logo}
            alt="Logo"
            className={cn(
              'object-contain rounded-xl',
              collapsed ? 'w-14 h-14' : 'w-[160px] h-[120px]'
            )}
          />
        </div>

        {/* Separator */}
        <div className="mx-4 border-t border-border" />

        {/* Navigation */}
        <nav className="flex-1 min-h-0 overflow-y-auto p-4 custom-scrollbar">
          <ul className="space-y-1">
            {filteredNavConfig.map((item) => {
              if (item.type === 'item') {
                // Standalone item
                const Icon = item.icon;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={closeMobile}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </NavLink>
                  </li>
                );
              }

              // Group item
              const Icon = item.icon;
              const accessibleChildren = filterChildren(item.children);
              const isActive = isGroupActive(accessibleChildren);
              const isExpanded = openGroups[item.label] ?? isActive;

              return (
                <li key={item.label}>
                  {/* Group Header */}
                  <button
                    onClick={() => !collapsed && toggleGroup(item.label)}
                    className={cn(
                      'w-full flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left">{item.label}</span>
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform duration-200',
                            isExpanded && 'rotate-90'
                          )}
                        />
                      </>
                    )}
                  </button>

                  {/* Group Children */}
                  {!collapsed && isExpanded && (
                    <ul className="mt-1 ml-4 pl-3 border-l border-border space-y-1">
                      {accessibleChildren.map((child) => {
                        const ChildIcon = child.icon;
                        return (
                          <li key={child.path}>
                            <NavLink
                              to={child.path}
                              onClick={closeMobile}
                              className={({ isActive }) =>
                                cn(
                                  'flex items-center gap-3 h-10 px-3 rounded-lg text-sm transition-colors',
                                  isActive
                                    ? 'bg-primary text-primary-foreground font-medium'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                )
                              }
                            >
                              <ChildIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>{child.label}</span>
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Separator */}
        <div className="mx-4 border-t border-border" />

        {/* User Profile Section */}
        <div className="p-4">
          <div className={cn(
            'flex items-center gap-3 rounded-xl p-3',
            collapsed ? 'justify-center' : ''
          )}>
            {/* Avatar */}
            <div className="h-9 w-9 rounded-full bg-white overflow-hidden shrink-0 ring-2 ring-border flex items-center justify-center">
              {user?.image_url ? (
                <img
                  src={user.image_url}
                  alt={user?.firstname || 'User'}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary text-primary-foreground text-sm font-medium">
                  {user?.firstname?.charAt(0) || 'U'}
                </div>
              )}
            </div>

            {/* User Info */}
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {user?.firstname} {user?.lastname}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
              </div>
            )}

            {/* Logout Button */}
            {!collapsed && (
              <button
                onClick={logout}
                className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Collapsed Logout */}
          {collapsed && (
            <button
              onClick={logout}
              className="w-full mt-2 p-3 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors flex items-center justify-center"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
