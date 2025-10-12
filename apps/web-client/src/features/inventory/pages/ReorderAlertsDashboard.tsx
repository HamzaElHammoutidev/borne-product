import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Package, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthProvider';
import { useLowStockItems } from '../hooks/useInventoryItems';

const ReorderAlertsDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const businessId = user?.businessId || '';
  
  const { lowStockItems, isLoading, refetch } = useLowStockItems(businessId);
  
  // Group by urgency level
  const criticalItems = lowStockItems.filter(item => 
    item.reorderPoint && item.reorderPoint > 0 && 
    (item.reorderPoint * 0.5) > 0
  );
  
  const warningItems = lowStockItems.filter(item => 
    !criticalItems.includes(item)
  );
  
  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">Loading alerts...</div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reorder Alerts</h1>
          <p className="text-gray-500">Items below their reorder point</p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          Refresh
        </Button>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{lowStockItems.length}</div>
          </CardContent>
        </Card>
        
        <Card className="border-red-200 bg-red-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-red-700">
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-700">{criticalItems.length}</div>
          </CardContent>
        </Card>
        
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-orange-700">
              Warning
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-700">{warningItems.length}</div>
          </CardContent>
        </Card>
      </div>
      
      {/* Alerts List */}
      {lowStockItems.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Package className="h-16 w-16 mx-auto text-green-500 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No alerts!</h3>
            <p className="text-gray-500">All inventory items are above their reorder points</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Critical Items */}
          {criticalItems.length > 0 && (
            <Card className="border-red-200">
              <CardHeader>
                <CardTitle className="text-red-700 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Critical - Immediate Action Required
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {criticalItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        <div className="text-sm text-gray-500">{item.sku}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div className="text-sm text-gray-500">Reorder Point</div>
                        <div className="font-medium">{item.reorderPoint}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div className="text-sm text-gray-500">Suggested Order</div>
                        <div className="font-medium">{item.reorderQuantity || 10}</div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => navigate(`/inventory/items/${item.id}`)}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Warning Items */}
          {warningItems.length > 0 && (
            <Card className="border-orange-200">
              <CardHeader>
                <CardTitle className="text-orange-700 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Warning - Monitor Closely
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {warningItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{item.name}</div>
                        <div className="text-sm text-gray-500">{item.sku}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div className="text-sm text-gray-500">Reorder Point</div>
                        <div className="font-medium">{item.reorderPoint}</div>
                      </div>
                      <div className="text-right mr-4">
                        <div className="text-sm text-gray-500">Suggested Order</div>
                        <div className="font-medium">{item.reorderQuantity || 10}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/inventory/items/${item.id}`)}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default ReorderAlertsDashboard;

