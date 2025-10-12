/**
 * WebSocket service using STOMP protocol for real-time client updates
 * Using the official @stomp/stompjs library
 */

import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

interface WebSocketMessage {
  type: string;
  data: any;
  message?: string;
  timestamp: number;
}

interface WebSocketCallbacks {
  onClientCreated?: (client: any) => void;
  onClientUpdated?: (client: any) => void;
  onClientDeleted?: (clientId: string) => void;
  onBulkOperation?: (operation: string, count: number) => void;
  onInvoiceCreated?: (invoice: any) => void;
  onInvoiceUpdated?: (invoice: any) => void;
  onInvoiceDeleted?: (invoiceId: string) => void;
  onInvoiceStatusChanged?: (invoice: any, oldStatus: string, newStatus: string) => void;
  onInvoiceItemAdded?: (invoice: any, item: any) => void;
  onInvoiceItemUpdated?: (invoice: any, item: any) => void;
  onInvoiceItemRemoved?: (invoice: any, itemId: string) => void;
  onPaymentAdded?: (invoice: any, payment: any) => void;
  onPaymentUpdated?: (invoice: any, payment: any) => void;
  onPaymentRemoved?: (invoice: any, paymentId: string) => void;
  onQuoteCreated?: (quote: any) => void;
  onQuoteUpdated?: (quote: any) => void;
  onQuoteDeleted?: (quoteId: string) => void;
  onQuoteStatusChanged?: (quote: any, oldStatus: string, newStatus: string) => void;
  onQuoteItemAdded?: (quote: any, item: any) => void;
  onQuoteItemUpdated?: (quote: any, item: any) => void;
  onQuoteItemRemoved?: (quote: any, itemId: string) => void;
  onQuoteConvertedToInvoice?: (quote: any, invoice: any) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: any) => void;
}

class WebSocketService {
  private client: Client | null = null;
  private callbacks: WebSocketCallbacks = {};
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private enterpriseId: string | null = null;
  private subscriptionId: string | null = null;

  public connect(enterpriseId: string, callbacks: WebSocketCallbacks = {}) {
    // Check if WebSocket is enabled
    if (import.meta.env.VITE_ENABLE_WEBSOCKET === 'false') {
      console.log('WebSocket is disabled via environment variable');
      return;
    }
    
    this.enterpriseId = enterpriseId;
    this.callbacks = callbacks;
    this.initializeClient();
  }

  private initializeClient() {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
    // For SockJS, we need to use the HTTP URL, not WebSocket URL
    const httpUrl = wsUrl.replace('ws://', 'http://').replace('wss://', 'https://');
    const brokerURL = httpUrl.includes('/api') ? `${httpUrl}/ws/clients` : `${httpUrl}/api/ws/clients`;
    
    console.log('Initializing SockJS connection to:', brokerURL);
    
    this.client = new Client({
      webSocketFactory: () => new SockJS(brokerURL),
      connectHeaders: {},
      debug: (str) => {
        if (import.meta.env.DEV) {
          console.log('STOMP Debug:', str);
        }
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.client.onConnect = (frame) => {
      console.log('✅ STOMP WebSocket connected successfully via SockJS:', frame);
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.subscribeToEnterprise();
      this.callbacks.onConnect?.();
    };

    this.client.onStompError = (frame) => {
      console.error('STOMP error:', frame);
      this.callbacks.onError?.(frame);
    };

    this.client.onWebSocketClose = (event) => {
      console.log('WebSocket closed:', event);
      this.isConnected = false;
      this.subscriptionId = null;
      this.callbacks.onDisconnect?.();
    };

    this.client.onWebSocketError = (error) => {
      console.error('❌ SockJS WebSocket error:', error);
      console.error('SockJS URL attempted:', brokerURL);
      console.error('WebSocket readyState:', error.target?.readyState);
      
      // Don't call onError callback for connection errors during initial setup
      // as the STOMP client will handle reconnection automatically
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        console.log(`🔄 SockJS connection attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts}`);
        this.reconnectAttempts++;
      } else {
        console.error('❌ Max SockJS reconnection attempts reached');
        this.callbacks.onError?.(error);
      }
    };

    // Activate the client
    try {
      this.client.activate();
      console.log('🚀 SockJS client activation initiated');
    } catch (error) {
      console.error('❌ Failed to activate SockJS client:', error);
      this.callbacks.onError?.(error);
    }
  }

  private subscribeToEnterprise() {
    if (!this.client || !this.enterpriseId) return;
    
    this.subscriptionId = `sub-${Date.now()}`;
    
    // Subscribe to client updates
    const clientDestination = `/topic/clients/enterprise/${this.enterpriseId}`;
    this.client.subscribe(clientDestination, (message) => {
      try {
        const data: WebSocketMessage = JSON.parse(message.body);
        this.handleMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }, { id: `${this.subscriptionId}-clients` });

    // Subscribe to invoice updates
    const invoiceDestination = `/topic/invoices/enterprise/${this.enterpriseId}`;
    this.client.subscribe(invoiceDestination, (message) => {
      try {
        const data: WebSocketMessage = JSON.parse(message.body);
        this.handleMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }, { id: `${this.subscriptionId}-invoices` });

    // Subscribe to quote updates (same topic as invoices for now)
    const quoteDestination = `/topic/invoices/enterprise/${this.enterpriseId}`;
    this.client.subscribe(quoteDestination, (message) => {
      try {
        const data: WebSocketMessage = JSON.parse(message.body);
        this.handleMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }, { id: `${this.subscriptionId}-quotes` });

    console.log(`📡 Subscribed to STOMP destinations: ${clientDestination}, ${invoiceDestination}, ${quoteDestination}`);
  }

  private handleMessage(message: WebSocketMessage) {
    console.log('Received WebSocket message:', message);

    switch (message.type) {
      // Client notifications
      case 'CLIENT_CREATED':
        this.callbacks.onClientCreated?.(message.data);
        break;
      case 'CLIENT_UPDATED':
        this.callbacks.onClientUpdated?.(message.data);
        break;
      case 'CLIENT_DELETED':
        this.callbacks.onClientDeleted?.(message.data);
        break;
      case 'CLIENT_BULK_UPDATED':
        this.callbacks.onBulkOperation?.(message.data.operation, message.data.count);
        break;
      
      // Invoice notifications
      case 'INVOICE_CREATED':
        this.callbacks.onInvoiceCreated?.(message.data);
        break;
      case 'INVOICE_UPDATED':
        this.callbacks.onInvoiceUpdated?.(message.data);
        break;
      case 'INVOICE_DELETED':
        this.callbacks.onInvoiceDeleted?.(message.data);
        break;
      case 'INVOICE_STATUS_CHANGED':
        this.callbacks.onInvoiceStatusChanged?.(message.data.invoice, message.data.oldStatus, message.data.newStatus);
        break;
      case 'INVOICE_ITEM_ADDED':
        this.callbacks.onInvoiceItemAdded?.(message.data.invoice, message.data.item);
        break;
      case 'INVOICE_ITEM_UPDATED':
        this.callbacks.onInvoiceItemUpdated?.(message.data.invoice, message.data.item);
        break;
      case 'INVOICE_ITEM_REMOVED':
        this.callbacks.onInvoiceItemRemoved?.(message.data.invoice, message.data.itemId);
        break;
      case 'INVOICE_PAYMENT_ADDED':
        this.callbacks.onPaymentAdded?.(message.data.invoice, message.data.payment);
        break;
      case 'INVOICE_PAYMENT_UPDATED':
        this.callbacks.onPaymentUpdated?.(message.data.invoice, message.data.payment);
        break;
      case 'INVOICE_PAYMENT_REMOVED':
        this.callbacks.onPaymentRemoved?.(message.data.invoice, message.data.paymentId);
        break;
      
      // Quote notifications
      case 'QUOTE_CREATED':
        this.callbacks.onQuoteCreated?.(message.data);
        break;
      case 'QUOTE_UPDATED':
        this.callbacks.onQuoteUpdated?.(message.data);
        break;
      case 'QUOTE_DELETED':
        this.callbacks.onQuoteDeleted?.(message.data);
        break;
      case 'QUOTE_STATUS_CHANGED':
        this.callbacks.onQuoteStatusChanged?.(message.data.quote, message.data.oldStatus, message.data.newStatus);
        break;
      case 'QUOTE_ITEM_ADDED':
        this.callbacks.onQuoteItemAdded?.(message.data.quote, message.data.item);
        break;
      case 'QUOTE_ITEM_UPDATED':
        this.callbacks.onQuoteItemUpdated?.(message.data.quote, message.data.item);
        break;
      case 'QUOTE_ITEM_REMOVED':
        this.callbacks.onQuoteItemRemoved?.(message.data.quote, message.data.itemId);
        break;
      case 'QUOTE_CONVERTED_TO_INVOICE':
        this.callbacks.onQuoteConvertedToInvoice?.(message.data.quote, message.data.invoice);
        break;
      
      default:
        console.log('Unknown WebSocket message type:', message.type);
    }
  }

  public disconnect() {
    if (this.client) {
      if (this.subscriptionId) {
        this.client.unsubscribe(this.subscriptionId);
      }
      this.client.deactivate();
      this.client = null;
    }
    
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.subscriptionId = null;
  }

  public isWebSocketConnected(): boolean {
    return this.isConnected && this.client?.connected === true;
  }
}

// Create and export a singleton instance
const webSocketService = new WebSocketService();

export default webSocketService;
export { WebSocketService };
