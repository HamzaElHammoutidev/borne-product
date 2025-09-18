/**
 * Debug component to help identify issues causing blank pages
 */

import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

interface DebugInfoProps {
  show?: boolean;
}

const DebugInfo: React.FC<DebugInfoProps> = ({ show = false }) => {
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!show) return;

    const info: any = {
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      localStorage: {
        available: typeof Storage !== 'undefined',
        keys: Object.keys(localStorage),
      },
      sessionStorage: {
        available: typeof Storage !== 'undefined',
        keys: Object.keys(sessionStorage),
      },
      crypto: {
        available: typeof crypto !== 'undefined',
        subtle: typeof crypto?.subtle !== 'undefined',
      },
      webCrypto: {
        available: typeof window.crypto !== 'undefined',
        subtle: typeof window.crypto?.subtle !== 'undefined',
      },
      environment: {
        nodeEnv: import.meta.env.MODE,
        viteMode: import.meta.env.MODE,
        viteDev: import.meta.env.DEV,
        viteProd: import.meta.env.PROD,
        encryptionEnabled: import.meta.env.VITE_ENABLE_CLIENT_ENCRYPTION !== 'false',
        encryptionKey: import.meta.env.VITE_ENCRYPTION_MASTER_KEY ? 'Set' : 'Not Set',
        websocketEnabled: import.meta.env.VITE_ENABLE_WEBSOCKET !== 'false',
        websocketUrl: import.meta.env.VITE_WS_URL || 'ws://localhost:3001',
      },
    };

    // Check for console errors
    const originalError = console.error;
    const originalWarn = console.warn;
    const errorMessages: string[] = [];

    console.error = (...args) => {
      errorMessages.push(`ERROR: ${args.join(' ')}`);
      originalError.apply(console, args);
    };

    console.warn = (...args) => {
      errorMessages.push(`WARN: ${args.join(' ')}`);
      originalWarn.apply(console, args);
    };

    // Restore after a short delay
    setTimeout(() => {
      console.error = originalError;
      console.warn = originalWarn;
      setErrors(errorMessages);
    }, 1000);

    setDebugInfo(info);
  }, [show]);

  if (!show) return null;

  const getStatusIcon = (condition: boolean) => {
    return condition ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <XCircle className="h-4 w-4 text-red-500" />
    );
  };

  const getStatusBadge = (condition: boolean) => {
    return condition ? (
      <Badge variant="default" className="bg-green-500">OK</Badge>
    ) : (
      <Badge variant="destructive">FAIL</Badge>
    );
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      <Card className="bg-white shadow-lg border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Info className="h-4 w-4" />
            Debug Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Environment */}
          <div>
            <h4 className="font-medium text-sm mb-2">Environment</h4>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Mode:</span>
                <Badge variant="outline">{debugInfo.environment?.viteMode}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Development:</span>
                {getStatusBadge(debugInfo.environment?.viteDev)}
              </div>
              <div className="flex justify-between">
                <span>Encryption:</span>
                {getStatusBadge(debugInfo.environment?.encryptionEnabled)}
              </div>
              <div className="flex justify-between">
                <span>Encryption Key:</span>
                <Badge variant="outline">{debugInfo.environment?.encryptionKey}</Badge>
              </div>
              <div className="flex justify-between">
                <span>WebSocket:</span>
                {getStatusBadge(debugInfo.environment?.websocketEnabled)}
              </div>
              <div className="flex justify-between">
                <span>WS URL:</span>
                <Badge variant="outline" className="text-xs">{debugInfo.environment?.websocketUrl}</Badge>
              </div>
            </div>
          </div>

          {/* Browser Support */}
          <div>
            <h4 className="font-medium text-sm mb-2">Browser Support</h4>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between items-center">
                <span>Crypto API:</span>
                <div className="flex items-center gap-1">
                  {getStatusIcon(debugInfo.crypto?.available)}
                  {getStatusBadge(debugInfo.crypto?.available)}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span>Web Crypto:</span>
                <div className="flex items-center gap-1">
                  {getStatusIcon(debugInfo.webCrypto?.available)}
                  {getStatusBadge(debugInfo.webCrypto?.available)}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span>Subtle Crypto:</span>
                <div className="flex items-center gap-1">
                  {getStatusIcon(debugInfo.crypto?.subtle)}
                  {getStatusBadge(debugInfo.crypto?.subtle)}
                </div>
              </div>
            </div>
          </div>

          {/* Storage */}
          <div>
            <h4 className="font-medium text-sm mb-2">Storage</h4>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between items-center">
                <span>LocalStorage:</span>
                <div className="flex items-center gap-1">
                  {getStatusIcon(debugInfo.localStorage?.available)}
                  {getStatusBadge(debugInfo.localStorage?.available)}
                </div>
              </div>
              <div className="flex justify-between">
                <span>Keys:</span>
                <Badge variant="outline">{debugInfo.localStorage?.keys?.length || 0}</Badge>
              </div>
            </div>
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-1">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                Console Errors ({errors.length})
              </h4>
              <div className="max-h-32 overflow-y-auto">
                {errors.slice(0, 5).map((error, index) => (
                  <div key={index} className="text-xs text-red-600 bg-red-50 p-1 rounded mb-1">
                    {error}
                  </div>
                ))}
                {errors.length > 5 && (
                  <div className="text-xs text-gray-500">
                    ... and {errors.length - 5} more errors
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                console.log('Debug Info:', debugInfo);
                console.log('Errors:', errors);
              }}
            >
              Log to Console
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                localStorage.clear();
                sessionStorage.clear();
                window.location.reload();
              }}
            >
              Clear Storage & Reload
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                // Toggle encryption by setting a flag in localStorage
                const currentState = localStorage.getItem('disable_encryption') === 'true';
                localStorage.setItem('disable_encryption', (!currentState).toString());
                window.location.reload();
              }}
            >
              Toggle Encryption
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  const { default: clientEncryptionService } = await import('../services/encryptionService');
                  const testData = 'Test Client Name';
                  console.log('🧪 Testing encryption with:', testData);
                  
                  const encrypted = await clientEncryptionService.encryptClientData(testData);
                  console.log('🔒 Encrypted:', encrypted);
                  
                  const decrypted = await clientEncryptionService.decryptClientData(encrypted);
                  console.log('🔓 Decrypted:', decrypted);
                  
                  if (testData === decrypted) {
                    console.log('✅ Encryption test PASSED!');
                    alert('Encryption test PASSED! Check console for details.');
                  } else {
                    console.log('❌ Encryption test FAILED!');
                    alert('Encryption test FAILED! Check console for details.');
                  }
                } catch (error) {
                  console.error('❌ Encryption test error:', error);
                  alert('Encryption test ERROR! Check console for details.');
                }
              }}
            >
              Test Encryption
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DebugInfo;
