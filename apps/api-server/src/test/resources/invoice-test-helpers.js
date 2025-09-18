// Invoice Test Helper Functions
// This file contains JavaScript functions used in Karate tests

function createInvoice(invoiceNum) {
  var invoiceNumber = 'PERF-BULK-' + invoiceNum + '-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
  return {
    invoiceNumber: invoiceNumber,
    clientId: '11111111-1111-1111-1111-111111111111'
  };
}

function createInvoiceWithStatus(invoiceNum, status) {
  var invoiceNumber = 'STATS-' + invoiceNum + '-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
  return {
    invoiceNumber: invoiceNumber,
    clientId: '11111111-1111-1111-1111-111111111111',
    status: status
  };
}

function createItem(i) {
  return {
    description: 'Performance Test Item ' + i,
    quantity: 1,
    unitPrice: 10.00 + (i * 0.5),
    vatRate: 20
  };
}

function rapidRequests() {
  var results = [];
  for (var i = 0; i < 10; i++) {
    results.push({ 
      requestId: i,
      timestamp: Date.now(),
      status: 'completed'
    });
  }
  return results;
}

function generateTestInvoiceData(invoiceNumber, clientId) {
  return {
    clientId: clientId,
    invoiceNumber: invoiceNumber,
    issueDate: "2024-01-15",
    dueDate: "2024-02-15",
    items: [
      {
        description: "Test Service",
        quantity: 1,
        unitPrice: 100.00,
        vatRate: 20
      }
    ]
  };
}

function generateTestItemData(index) {
  return {
    description: 'Test Item ' + index,
    quantity: 1,
    unitPrice: 10.00 + (index * 0.5),
    vatRate: 20
  };
}

function generateTestPaymentData(amount) {
  return {
    amount: amount,
    paymentDate: "2024-01-20",
    paymentMethod: "BANK_TRANSFER",
    reference: "PAY-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase()
  };
}

function authenticate(baseUrl) {
  var response = karate.call('classpath:auth-helper.feature', {
    baseUrl: baseUrl
  });
  return response.authToken;
}