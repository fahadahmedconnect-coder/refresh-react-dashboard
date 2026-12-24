import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  ShoppingCart,
  DollarSign,
  Clock,
  Pill,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Gift,
  UserPlus,
  Trophy,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/shared/utils';
import { CountUp, MultiLocationFilter } from '@/shared/components/ui';
import { useDashboard } from './hooks';
import { useAuth } from '@/shared/context';

// Default empty data for loading states
const emptyStats = {
  total_patients: 0,
  total_providers: 0,
  total_orders: 0,
  total_revenue: 0,
  pending_orders: 0,
  active_medications: 0,
  patients_change: 0,
  orders_change: 0,
  revenue_change: 0,
};

// Helper functions
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const getOrderStatusConfig = (status) => {
  switch (status) {
    case 10: return { label: 'Payment Pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' };
    case 20: return { label: 'Paid', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
    case 30: return { label: 'Pending Approval', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' };
    case 40: return { label: 'Approved', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' };
    case 50: return { label: 'Overdue', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    case 60: return { label: 'Cancelled', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    default: return { label: 'Unknown', className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' };
  }
};

const getPaymentStatusConfig = (status) => {
  switch (status) {
    case 20: return { label: 'Paid', icon: CheckCircle, className: 'text-green-600' };
    case 10: return { label: 'Pending', icon: Clock, className: 'text-amber-600' };
    default: return { label: 'Unknown', icon: AlertCircle, className: 'text-gray-600' };
  }
};

// Stats Card Component with animated counter
function StatsCard({ title, value, change, trend, icon: Icon, iconColor, link, prefix = '', suffix = '', decimals = 0, delay = 0 }) {
  return (
    <Link to={link} className="block">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between gap-2">
          <div className={cn('h-10 w-10 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center shrink-0', iconColor)}>
            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
          </div>
          {change !== undefined && (
            <div className={cn(
              'flex items-center gap-0.5 sm:gap-1 text-xs sm:text-sm font-medium',
              trend === 'up' ? 'text-green-600' : 'text-red-600'
            )}>
              {trend === 'up' ? <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" /> : <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4" />}
              {change}%
            </div>
          )}
        </div>
        <div className="mt-3 sm:mt-4">
          <p className="text-lg sm:text-2xl font-bold text-foreground truncate">
            <CountUp
              end={value}
              prefix={prefix}
              suffix={suffix}
              decimals={decimals}
              duration={1800}
              delay={delay}
              easing="easeOutExpo"
            />
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 truncate">{title}</p>
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [selectedLocations, setSelectedLocations] = useState([]);
  const { data, isLoading, isError } = useDashboard({ locationIds: selectedLocations });
  const { user } = useAuth();

  // Check if user is a provider
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaffOrProvider = user?.user_type === 'STAFF' || user?.user_type === 'PROVIDER';

  // Extract data from API response with fallbacks
  const stats = data?.dashboardStats || emptyStats;
  const recentOrders = data?.recentOrders || [];
  const recentPatients = data?.newPatients || [];
  const topMedications = data?.topMedication || [];
  const orderStats = {
    pending: stats.pending_orders || 0,
    approved: stats.approved_orders || 0,
    paid: stats.paid_orders || 0,
    cancelled: stats.cancelled_orders || 0,
  };

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-foreground">Failed to load dashboard</h2>
          <p className="text-muted-foreground mt-1">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's an overview of your healthcare platform.
          </p>
        </div>
        {!isStaffOrProvider && (
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={setSelectedLocations}
          />
        )}
      </div>

      {/* Stats Grid */}
      <div className={cn(
        "grid gap-4 grid-cols-2 sm:grid-cols-2 md:grid-cols-3",
        isProvider ? "lg:grid-cols-4" : "lg:grid-cols-5"
      )}>
        <StatsCard
          title="Total Patients"
          value={stats.total_patients}
          change={stats.patients_change}
          trend="up"
          icon={Users}
          iconColor="bg-blue-500"
          link="/patients"
          delay={0}
        />
        {!isProvider && (
          <StatsCard
            title="Total Providers"
            value={stats.total_providers}
            icon={Stethoscope}
            iconColor="bg-emerald-500"
            link="/providers"
            delay={100}
          />
        )}
        <StatsCard
          title="Total Revenue"
          value={stats.total_revenue}
          change={stats.revenue_change}
          trend="up"
          icon={DollarSign}
          iconColor="bg-green-500"
          link="/orders"
          prefix="$"
          decimals={2}
          delay={isProvider ? 100 : 200}
        />
        <StatsCard
          title="Pending Orders"
          value={stats.pending_orders}
          icon={Clock}
          iconColor="bg-amber-500"
          link="/orders"
          delay={isProvider ? 200 : 300}
        />
        <StatsCard
          title="Active Medications"
          value={stats.active_medications}
          icon={Pill}
          iconColor="bg-pink-500"
          link="/medications"
          delay={isProvider ? 300 : 400}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Recent Orders */}
        <div className="lg:col-span-4 rounded-xl border border-border bg-card shadow-sm">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Recent Orders</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Latest orders from patients</p>
            </div>
            <Link to="/orders" className="text-sm text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentOrders.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                {isLoading ? 'Loading orders...' : 'No recent orders'}
              </div>
            ) : (
              recentOrders.map((order) => {
                const statusConfig = getOrderStatusConfig(order.status);
                const paymentConfig = getPaymentStatusConfig(order.payment_status);
                const PaymentIcon = paymentConfig.icon;
                const patient = order.order_patient || {};
                const patientName = patient.name || `${patient.firstname || ''} ${patient.lastname || ''}`.trim();
                const patientInitials = patient.name
                  ? patient.name.split(' ').map(n => n.charAt(0)).slice(0, 2).join('')
                  : `${patient.firstname?.charAt(0) || ''}${patient.lastname?.charAt(0) || ''}`;
                return (
                  <Link key={order.id} to={`/orders/${order.id}`} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold text-primary">
                        {patientInitials}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{order.order_number}</p>
                        <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', statusConfig.className)}>
                          {statusConfig.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {patientName || 'Unknown Patient'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-foreground">{formatCurrency(order.total_amount)}</p>
                      <p className={cn('text-xs flex items-center justify-end gap-1', paymentConfig.className)}>
                        <PaymentIcon className="h-3 w-3" />
                        {paymentConfig.label}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Patients */}
        <div className="lg:col-span-3 rounded-xl border border-border bg-card shadow-sm">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">New Patients</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Recently registered patients</p>
            </div>
            <Link to="/patients" className="text-sm text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentPatients.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                {isLoading ? 'Loading patients...' : 'No new patients'}
              </div>
            ) : (
              recentPatients.map((patient) => {
                const patientName = patient.name || `${patient.firstname || ''} ${patient.lastname || ''}`.trim();
                const patientInitials = patient.name
                  ? patient.name.split(' ').map(n => n.charAt(0)).slice(0, 2).join('')
                  : `${patient.firstname?.charAt(0) || ''}${patient.lastname?.charAt(0) || ''}`;
                return (
                  <Link key={patient.id} to={`/patients/${patient.id}`} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-semibold text-primary">
                        {patientInitials}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {patientName || 'Unknown'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{patient.email}</p>
                    </div>
                    <div className="flex items-center gap-1 text-amber-600 shrink-0">
                      <Trophy className="h-4 w-4" />
                      <span className="text-sm font-medium">{patient.total_points || 0}</span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Order Status Distribution */}
      
        {/* Top Medications */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Top Medications</h3>
              <p className="text-sm text-muted-foreground mt-0.5">Best selling medications by orders</p>
            </div>
            <Link to="/medications" className="text-sm text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {topMedications.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                {isLoading ? 'Loading medications...' : 'No medications data'}
              </div>
            ) : (
              topMedications.map((med, index) => (
                <div key={med.id} className="flex items-center gap-4 p-4">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">#{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{med.name}</p>
                    <p className="text-xs text-muted-foreground">{med.total_orders || 0} orders</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-foreground">{formatCurrency(med.revenue || 0)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border border-border bg-card shadow-sm p-6">
        <h3 className="font-semibold text-foreground mb-4">Quick Actions</h3>
        <div className={cn(
          "grid gap-4",
          isProvider
            ? "grid-cols-2 sm:grid-cols-3"
            : "grid-cols-2 sm:grid-cols-3 md:grid-cols-6"
        )}>
          <Link to="/orders/add" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
            <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center">
              <ShoppingCart className="h-5 w-5 text-purple-600" />
            </div>
            <span className="text-sm font-medium text-foreground">New Order</span>
          </Link>
          <Link to="/patients" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
            <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
              <Users className="h-5 w-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-foreground">Patients</span>
          </Link>
          {!isProvider && (
            <>
              <Link to="/providers/add" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-emerald-600" />
                </div>
                <span className="text-sm font-medium text-foreground">Add Provider</span>
              </Link>
              <Link to="/redeem-requests" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-10 w-10 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                  <Gift className="h-5 w-5 text-amber-600" />
                </div>
                <span className="text-sm font-medium text-foreground">Redeem</span>
              </Link>
              <Link to="/referrals" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-10 w-10 rounded-lg bg-pink-100 dark:bg-pink-900/40 flex items-center justify-center">
                  <UserPlus className="h-5 w-5 text-pink-600" />
                </div>
                <span className="text-sm font-medium text-foreground">Referrals</span>
              </Link>
              <Link to="/medications/add" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-10 w-10 rounded-lg bg-cyan-100 dark:bg-cyan-900/40 flex items-center justify-center">
                  <Pill className="h-5 w-5 text-cyan-600" />
                </div>
                <span className="text-sm font-medium text-foreground">Add Medication</span>
              </Link>
            </>
          )}
          {isProvider && (
            <Link to="/medications" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
              <div className="h-10 w-10 rounded-lg bg-cyan-100 dark:bg-cyan-900/40 flex items-center justify-center">
                <Pill className="h-5 w-5 text-cyan-600" />
              </div>
              <span className="text-sm font-medium text-foreground">Medications</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
