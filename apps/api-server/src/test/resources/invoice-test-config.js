function fn() {
  var config = {
    baseUrl: 'http://localhost:8080',
    wsUrl: 'ws://localhost:8080/ws/invoices',
    authToken: '',
    businessId: '00000000-0000-0000-0000-000000000001',
    clientId: '11111111-1111-1111-1111-111111111111',
    
    // Test data generators
    generateInvoiceNumber: function(prefix) {
      return prefix + '-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    },
    
    generateTestInvoice: function(overrides) {
      var defaults = {
        clientId: config.clientId,
        invoiceNumber: config.generateInvoiceNumber('TEST'),
        issueDate: '2024-01-15',
        dueDate: '2024-02-15',
        items: [
          {
            description: 'Test Service',
            quantity: 1,
            unitPrice: 100.00,
            vatRate: 20
          }
        ]
      };
      return karate.merge(defaults, overrides || {});
    },
    
    generateTestItem: function(overrides) {
      var defaults = {
        description: 'Test Item',
        quantity: 1,
        unitPrice: 50.00,
        vatRate: 20
      };
      return karate.merge(defaults, overrides || {});
    },
    
    generateTestPayment: function(overrides) {
      var defaults = {
        amount: 100.00,
        paymentDate: '2024-01-20',
        paymentMethod: 'BANK_TRANSFER',
        reference: 'TEST-REF-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
      };
      return karate.merge(defaults, overrides || {});
    },
    
    // WebSocket helpers
    connectWebSocket: function(enterpriseId) {
      var ws = karate.webSocket(config.wsUrl);
      ws.send('{"type": "subscribe", "enterpriseId": "' + enterpriseId + '"}');
      return ws;
    },
    
    waitForWebSocketMessage: function(ws, expectedType, timeout) {
      timeout = timeout || 5000;
      var startTime = java.lang.System.currentTimeMillis();
      while (java.lang.System.currentTimeMillis() - startTime < timeout) {
        try {
          var message = ws.receive();
          if (message && message.type === expectedType) {
            return message;
          }
        } catch (e) {
          // Continue waiting
        }
        java.lang.Thread.sleep(100);
      }
      throw new Error('WebSocket message timeout: expected ' + expectedType);
    },
    
    // Performance helpers
    measureTime: function(operation) {
      var startTime = java.lang.System.currentTimeMillis();
      var result = operation();
      var endTime = java.lang.System.currentTimeMillis();
      return {
        result: result,
        duration: endTime - startTime
      };
    },
    
    // Validation helpers
    validateInvoiceResponse: function(response, expectedFields) {
      karate.assert(response.success === true, 'Response should be successful');
      karate.assert(response.data, 'Response should contain data');
      
      if (expectedFields) {
        for (var field in expectedFields) {
          karate.assert(response.data[field] === expectedFields[field], 
                       'Field ' + field + ' should be ' + expectedFields[field]);
        }
      }
    },
    
    validateWebSocketMessage: function(message, expectedType, expectedData) {
      karate.assert(message.type === expectedType, 
                   'WebSocket message type should be ' + expectedType);
      
      if (expectedData) {
        for (var field in expectedData) {
          karate.assert(message.data[field] === expectedData[field], 
                       'WebSocket data field ' + field + ' should be ' + expectedData[field]);
        }
      }
    },
    
    // Security helpers
    testUnauthorizedAccess: function(url, method, data) {
      var response = karate.call('classpath:invoice-perf-helper.feature', {
        url: url,
        method: method,
        data: data,
        authToken: null
      });
      karate.assert(response.status === 401, 'Should return 401 for unauthorized access');
    },
    
    testCrossBusinessAccess: function(url, method, data, businessToken) {
      var response = karate.call('classpath:invoice-perf-helper.feature', {
        url: url,
        method: method,
        data: data,
        authToken: businessToken
      });
      karate.assert(response.status === 403, 'Should return 403 for cross-business access');
    },
    
    // Error handling helpers
    testValidationError: function(url, method, data, expectedStatus) {
      expectedStatus = expectedStatus || 400;
      var response = karate.call('classpath:invoice-perf-helper.feature', {
        url: url,
        method: method,
        data: data,
        authToken: config.authToken
      });
      karate.assert(response.status === expectedStatus, 
                   'Should return ' + expectedStatus + ' for validation error');
    },
    
    // Performance assertions
    assertPerformance: function(operation, maxDuration, description) {
      var result = config.measureTime(operation);
      karate.assert(result.duration < maxDuration, 
                   (description || 'Operation') + ' should complete within ' + maxDuration + 'ms');
      return result.result;
    },
    
    // Data consistency helpers
    verifyInvoiceCalculations: function(invoice) {
      var expectedSubtotal = 0;
      for (var i = 0; i < invoice.items.length; i++) {
        var item = invoice.items[i];
        expectedSubtotal += item.quantity * item.unitPrice;
      }
      
      var expectedVat = expectedSubtotal * (invoice.items[0].vatRate / 100);
      var expectedTotal = expectedSubtotal + expectedVat;
      
      karate.assert(Math.abs(invoice.subtotal - expectedSubtotal) < 0.01, 
                   'Subtotal calculation is incorrect');
      karate.assert(Math.abs(invoice.totalVat - expectedVat) < 0.01, 
                   'VAT calculation is incorrect');
      karate.assert(Math.abs(invoice.totalAmount - expectedTotal) < 0.01, 
                   'Total amount calculation is incorrect');
    },
    
    verifyPaymentCalculations: function(invoice) {
      var expectedPaidAmount = 0;
      for (var i = 0; i < invoice.payments.length; i++) {
        expectedPaidAmount += invoice.payments[i].amount;
      }
      
      karate.assert(Math.abs(invoice.paidAmount - expectedPaidAmount) < 0.01, 
                   'Paid amount calculation is incorrect');
    },
    
    // Test data cleanup
    cleanupTestData: function(invoiceIds) {
      if (invoiceIds && invoiceIds.length > 0) {
        for (var i = 0; i < invoiceIds.length; i++) {
          try {
            karate.call('classpath:invoice-perf-helper.feature', {
              invoiceId: invoiceIds[i],
              operation: 'delete'
            });
          } catch (e) {
            // Ignore cleanup errors
          }
        }
      }
    },
    
    // Bulk operations
    createBulkInvoices: function(count, prefix) {
      prefix = prefix || 'BULK';
      var invoices = [];
      for (var i = 0; i < count; i++) {
        var invoiceData = config.generateTestInvoice({
          invoiceNumber: config.generateInvoiceNumber(prefix + '-' + i)
        });
        var response = karate.call('classpath:invoice-perf-helper.feature', {
          invoiceData: invoiceData
        });
        invoices.push(response);
      }
      return invoices;
    },
    
    // Status workflow helpers
    executeStatusWorkflow: function(invoiceId, workflow) {
      var results = [];
      for (var i = 0; i < workflow.length; i++) {
        var step = workflow[i];
        var response = karate.call('classpath:invoice-perf-helper.feature', {
          invoiceId: invoiceId,
          operation: step.operation,
          data: step.data
        });
        results.push(response);
      }
      return results;
    }
  };
  
  return config;
}
