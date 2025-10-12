/**
 * Enhanced Dashboard Implementation Example
 * 
 * Demonstrates enterprise-level API usage:
 * - Parallel data fetching with query orchestration
 * - Background sync for real-time updates
 * - Intelligent prefetching
 * - Error boundaries
 * - Performance monitoring
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Receipt, 
  Users, 
  Hash,
  TrendingUp,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '@/context/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTranslation } from '@/context/TranslationContext';

// Enterprise API Infrastructure
import { 
  useDashboardData, 
  useBackgroundSync,
  usePrefetching 
} from '@/shared/infrastructure/api/queryOrchestrator';
import { ApiErrorBoundary } from '@/shared/components/errors/ApiErrorBoundary';
import { apiMonitor } from '@/shared/infrastructure/api/apiMonitor';

/**
 * Dashboard Card Component with Prefetching
 */
const DashboardCard: React.FC<{
  title: string;
  icon: React.ReactNode;
  description: string;
  count: number;
  trend?: number;
  onClick: () => void;
  isLoading?: boolean;
  actionText: string;
}> = ({ title, icon, description, count, trend, onClick, isLoading, actionText }) => (
  <Card className="hover:shadow-lg transition-all duration-200">
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-lg font-medium">{title}</CardTitle>
      <div className="p-2 bg-primary/10 rounded-full">
        {icon}
      </div>
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <Skeleton className="h-10 w-24" />
      ) : (
        <div className="space-y-1">
          <div className="text-3xl font-bold">{count}</div>
          {trend !== undefined && (
            <div className={`flex items-center text-sm ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp className="h-3 w-3 mr-1" />
              {trend >= 0 ? '+' : ''}{trend}% from last month
            </div>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-2">{description}</p>
    </CardContent>
    <CardFooter>
      <Button 
        variant="ghost" 
        className="w-full justify-between hover:bg-primary/5"
        onClick={onClick}
      >
        <span>{actionText}</span>
        <span>→</span>
      </Button>
    </CardFooter>
  </Card>
);

/**
 * API Health Indicator Component
 */
const ApiHealthIndicator: React.FC = () => {
  const [health, setHealth] = useState(apiMonitor.getHealthStatus());
  
  useEffect(() => {
    const interval = setInterval(() => {
      setHealth(apiMonitor.getHealthStatus());
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (health.status === 'healthy') return null;
  
  return (
    <Alert variant={health.status === 'critical' ? 'destructive' : 'default'} className="mb-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>API {health.status === 'critical' ? 'Critical' : 'Degraded'}</AlertTitle>
      <AlertDescription>
        <ul className="list-disc list-inside text-sm">
          {health.issues.map((issue, idx) => (
            <li key={idx}>{issue}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
};

/**
 * Recent Activity Component with Prefetching
 */
const RecentActivity: React.FC<{
  activities: Array<{
    type: string;
    description: string;
    date: Date;
    id: string;
  }>;
}> = ({ activities }) => {
  const navigate = useNavigate();
  const { prefetchInvoice, prefetchClient } = usePrefetching();
  
  const handleActivityHover = (activity: any) => {
    if (activity.type === 'invoice') {
      prefetchInvoice(activity.id);
    } else if (activity.type === 'client') {
      prefetchClient(activity.id);
    }
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Latest changes across your workspace</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 rounded-md hover:bg-muted/50 cursor-pointer transition-colors"
              onMouseEnter={() => handleActivityHover(activity)}
              onClick={() => navigate(`/${activity.type}s/${activity.id}`)}
            >
              <div className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${
                  activity.type === 'invoice' ? 'bg-blue-500' : 
                  activity.type === 'quote' ? 'bg-green-500' : 
                  'bg-purple-500'
                }`} />
                <div>
                  <p className="text-sm font-medium">{activity.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {activity.date.toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

/**
 * Enhanced Dashboard Component
 */
const EnhancedDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  // Use enterprise query orchestration for efficient data fetching
  const {
    clients,
    invoices,
    clientStats,
    invoiceStats,
    isLoading,
    error,
    refetch,
  } = useDashboardData();
  
  // Enable background sync to keep dashboard fresh (every 2 minutes)
  useBackgroundSync(['clients', 'invoices', 'quotes'], 120000);
  
  // Compute derived data
  const recentActivity = useMemo(() => {
    if (!clients?.data || !invoices?.data) return [];
    
    const clientActivities = (clients.data || []).slice(0, 5).map(client => ({
      type: 'client',
      description: `New client: ${client.name}`,
      date: new Date(client.createdAt),
      id: client.id,
    }));
    
    const invoiceActivities = (invoices.data || []).slice(0, 5).map(invoice => ({
      type: 'invoice',
      description: `Invoice #${invoice.number} - ${invoice.status}`,
      date: new Date(invoice.createdAt),
      id: invoice.id,
    }));
    
    return [...clientActivities, ...invoiceActivities]
      .sort((a, b) => b.date.getTime() - a.date.getTime())
      .slice(0, 10);
  }, [clients, invoices]);
  
  const metrics = useMemo(() => {
    const totalClients = clients?.data?.length || 0;
    const totalInvoices = invoices?.data?.length || 0;
    const activeClients = clients?.data?.filter(c => c.isActive !== false).length || 0;
    
    const totalRevenue = invoices?.data
      ?.filter(inv => inv.status === 'paid')
      ?.reduce((sum, inv) => sum + (inv.totalTTC || 0), 0) || 0;
    
    const pendingInvoices = invoices?.data?.filter(inv => inv.status === 'pending').length || 0;
    
    return {
      totalClients,
      activeClients,
      totalInvoices,
      pendingInvoices,
      totalRevenue,
    };
  }, [clients, invoices]);
  
  if (!user) {
    return null;
  }
  
  // Error state
  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error Loading Dashboard</AlertTitle>
          <AlertDescription>
            {error.message || 'Failed to load dashboard data'}
          </AlertDescription>
        </Alert>
        <Button onClick={() => refetch()} className="mt-4">
          <RefreshCw className="mr-2 h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t('common.dashboard')}</h1>
        <p className="text-muted-foreground">
          {t('dashboard.welcome')}, {user.name}
        </p>
      </div>
      
      {/* API Health Indicator */}
      <ApiHealthIndicator />
      
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title={t('common.clients')}
          icon={<Users className="h-5 w-5 text-primary" />}
          description={`${metrics.activeClients} active clients`}
          count={metrics.totalClients}
          trend={15} // Calculate from historical data
          onClick={() => navigate('/clients')}
          isLoading={isLoading}
          actionText={t('dashboard.viewAll')}
        />
        
        <DashboardCard
          title={t('common.invoices')}
          icon={<Receipt className="h-5 w-5 text-primary" />}
          description={`${metrics.pendingInvoices} pending`}
          count={metrics.totalInvoices}
          trend={8}
          onClick={() => navigate('/invoices')}
          isLoading={isLoading}
          actionText={t('dashboard.viewAll')}
        />
        
        <DashboardCard
          title="Revenue"
          icon={<TrendingUp className="h-5 w-5 text-primary" />}
          description="Total earned this month"
          count={metrics.totalRevenue}
          trend={12}
          onClick={() => navigate('/reports/revenue')}
          isLoading={isLoading}
          actionText="View Reports"
        />
        
        <DashboardCard
          title="Pending Payments"
          icon={<FileText className="h-5 w-5 text-primary" />}
          description="Awaiting payment"
          count={metrics.pendingInvoices}
          onClick={() => navigate('/invoices?status=pending')}
          isLoading={isLoading}
          actionText="View Pending"
        />
      </div>
      
      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity activities={recentActivity} />
        
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => navigate('/invoices/new')}
            >
              <Receipt className="mr-2 h-4 w-4" />
              Create New Invoice
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => navigate('/clients/new')}
            >
              <Users className="mr-2 h-4 w-4" />
              Add New Client
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => navigate('/quotes/new')}
            >
              <FileText className="mr-2 h-4 w-4" />
              Create New Quote
            </Button>
          </CardContent>
        </Card>
      </div>
      
      {/* Performance Stats (Dev Only) */}
      {import.meta.env.DEV && (
        <Card>
          <CardHeader>
            <CardTitle>API Performance</CardTitle>
            <CardDescription>Development metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted p-4 rounded-md overflow-auto">
              {JSON.stringify(apiMonitor.getPerformanceSummary(), null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

/**
 * Export with Error Boundary
 */
export default function DashboardWithErrorBoundary() {
  return (
    <ApiErrorBoundary showDetails={import.meta.env.DEV}>
      <EnhancedDashboard />
    </ApiErrorBoundary>
  );
}
