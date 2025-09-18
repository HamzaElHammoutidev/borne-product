Feature: Invoice Performance and Load Testing Suite

  Background:
    * def baseUrl = baseUrl
    * def businessId = '00000000-0000-0000-0000-000000000001'
    * def clientId = '11111111-1111-1111-1111-111111111111'
    
    # Login to get authentication token
    Given url baseUrl + '/auth/login'
    And header Content-Type = 'application/json'
    And request
    """
    {
      "email": "admin@bizsecure.com",
      "password": "password"
    }
    """
    When method POST
    Then status 200
    And def authToken = response.data.token
    * def performanceResults = {}

  @performance @bulk-operations @create
  Scenario: Bulk Invoice Creation Performance Test
    * def startTime = java.lang.System.currentTimeMillis()
    * def invoiceIds = []
    * def createInvoice = karate.read('classpath:invoice-test-helpers.js').createInvoice
    
    # Create 50 invoices
    * def invoice1 = createInvoice(1)
    * def invoice2 = createInvoice(2)
    * def invoice3 = createInvoice(3)
    * def invoice4 = createInvoice(4)
    * def invoice5 = createInvoice(5)
    * def invoice6 = createInvoice(6)
    * def invoice7 = createInvoice(7)
    * def invoice8 = createInvoice(8)
    * def invoice9 = createInvoice(9)
    * def invoice10 = createInvoice(10)
    * def invoice11 = createInvoice(11)
    * def invoice12 = createInvoice(12)
    * def invoice13 = createInvoice(13)
    * def invoice14 = createInvoice(14)
    * def invoice15 = createInvoice(15)
    * def invoice16 = createInvoice(16)
    * def invoice17 = createInvoice(17)
    * def invoice18 = createInvoice(18)
    * def invoice19 = createInvoice(19)
    * def invoice20 = createInvoice(20)
    * def invoice21 = createInvoice(21)
    * def invoice22 = createInvoice(22)
    * def invoice23 = createInvoice(23)
    * def invoice24 = createInvoice(24)
    * def invoice25 = createInvoice(25)
    * def invoice26 = createInvoice(26)
    * def invoice27 = createInvoice(27)
    * def invoice28 = createInvoice(28)
    * def invoice29 = createInvoice(29)
    * def invoice30 = createInvoice(30)
    * def invoice31 = createInvoice(31)
    * def invoice32 = createInvoice(32)
    * def invoice33 = createInvoice(33)
    * def invoice34 = createInvoice(34)
    * def invoice35 = createInvoice(35)
    * def invoice36 = createInvoice(36)
    * def invoice37 = createInvoice(37)
    * def invoice38 = createInvoice(38)
    * def invoice39 = createInvoice(39)
    * def invoice40 = createInvoice(40)
    * def invoice41 = createInvoice(41)
    * def invoice42 = createInvoice(42)
    * def invoice43 = createInvoice(43)
    * def invoice44 = createInvoice(44)
    * def invoice45 = createInvoice(45)
    * def invoice46 = createInvoice(46)
    * def invoice47 = createInvoice(47)
    * def invoice48 = createInvoice(48)
    * def invoice49 = createInvoice(49)
    * def invoice50 = createInvoice(50)
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerInvoice = totalTime / 50
    
    * print 'Bulk Creation Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per invoice: ' + avgTimePerInvoice + 'ms'
    
    # Verify all invoices were created
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 50
    
    # Performance assertions
    * assert totalTime < 30000  # Should complete within 30 seconds
    * assert avgTimePerInvoice < 1000  # Average should be under 1 second per invoice

  @performance @bulk-operations @status-updates
  Scenario: Bulk Status Update Performance Test
    * def startTime = java.lang.System.currentTimeMillis()
    * def invoiceIds = []
    
    # Create 20 invoices first
    * def createInvoice = karate.read('classpath:invoice-test-helpers.js').createInvoice
    
    * def invoice1 = createInvoice(1)
    * def invoice2 = createInvoice(2)
    * def invoice3 = createInvoice(3)
    * def invoice4 = createInvoice(4)
    * def invoice5 = createInvoice(5)
    * def invoice6 = createInvoice(6)
    * def invoice7 = createInvoice(7)
    * def invoice8 = createInvoice(8)
    * def invoice9 = createInvoice(9)
    * def invoice10 = createInvoice(10)
    * def invoice11 = createInvoice(11)
    * def invoice12 = createInvoice(12)
    * def invoice13 = createInvoice(13)
    * def invoice14 = createInvoice(14)
    * def invoice15 = createInvoice(15)
    * def invoice16 = createInvoice(16)
    * def invoice17 = createInvoice(17)
    * def invoice18 = createInvoice(18)
    * def invoice19 = createInvoice(19)
    * def invoice20 = createInvoice(20)
    
    * def invoiceIds = [invoice1.id, invoice2.id, invoice3.id, invoice4.id, invoice5.id, invoice6.id, invoice7.id, invoice8.id, invoice9.id, invoice10.id, invoice11.id, invoice12.id, invoice13.id, invoice14.id, invoice15.id, invoice16.id, invoice17.id, invoice18.id, invoice19.id, invoice20.id]
    
    # Bulk mark as sent
    * def markAsSent = 
    """
    function(id) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: id, 
        operation: 'mark-sent' 
      });
      return response;
    }
    """
    
    * def result1 = markAsSent(invoiceIds[0])
    * def result2 = markAsSent(invoiceIds[1])
    * def result3 = markAsSent(invoiceIds[2])
    * def result4 = markAsSent(invoiceIds[3])
    * def result5 = markAsSent(invoiceIds[4])
    * def result6 = markAsSent(invoiceIds[5])
    * def result7 = markAsSent(invoiceIds[6])
    * def result8 = markAsSent(invoiceIds[7])
    * def result9 = markAsSent(invoiceIds[8])
    * def result10 = markAsSent(invoiceIds[9])
    * def result11 = markAsSent(invoiceIds[10])
    * def result12 = markAsSent(invoiceIds[11])
    * def result13 = markAsSent(invoiceIds[12])
    * def result14 = markAsSent(invoiceIds[13])
    * def result15 = markAsSent(invoiceIds[14])
    * def result16 = markAsSent(invoiceIds[15])
    * def result17 = markAsSent(invoiceIds[16])
    * def result18 = markAsSent(invoiceIds[17])
    * def result19 = markAsSent(invoiceIds[18])
    * def result20 = markAsSent(invoiceIds[19])
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerUpdate = totalTime / 20
    
    * print 'Bulk Status Update Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per update: ' + avgTimePerUpdate + 'ms'
    
    # Verify all are marked as sent
    Given url baseUrl + '/invoices?status=sent'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length >= 20
    
    # Performance assertions
    * assert totalTime < 15000  # Should complete within 15 seconds
    * assert avgTimePerUpdate < 1000  # Average should be under 1 second per update

  @performance @bulk-operations @items
  Scenario: Bulk Item Operations Performance Test
    * def invoiceNumber = 'PERF-ITEMS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Initial Item",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Add 20 items
    * def addItem = function(itemNum) 
    """
    function(itemNum) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: '#(invoiceId)', 
        operation: 'add-item',
        itemData: {
          description: 'Performance Item ' + itemNum,
          quantity: 1,
          unitPrice: 50.00,
          vatRate: 20
        }
      });
      return response;
    }
    """
    
    * def item1 = addItem(1)
    * def item2 = addItem(2)
    * def item3 = addItem(3)
    * def item4 = addItem(4)
    * def item5 = addItem(5)
    * def item6 = addItem(6)
    * def item7 = addItem(7)
    * def item8 = addItem(8)
    * def item9 = addItem(9)
    * def item10 = addItem(10)
    * def item11 = addItem(11)
    * def item12 = addItem(12)
    * def item13 = addItem(13)
    * def item14 = addItem(14)
    * def item15 = addItem(15)
    * def item16 = addItem(16)
    * def item17 = addItem(17)
    * def item18 = addItem(18)
    * def item19 = addItem(19)
    * def item20 = addItem(20)
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerItem = totalTime / 20
    
    * print 'Bulk Item Addition Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per item: ' + avgTimePerItem + 'ms'
    
    # Verify all items were added
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.items.length == 21  # 1 initial + 20 added
    
    # Performance assertions
    * assert totalTime < 10000  # Should complete within 10 seconds
    * assert avgTimePerItem < 500  # Average should be under 500ms per item

  @performance @bulk-operations @payments
  Scenario: Bulk Payment Operations Performance Test
    * def invoiceNumber = 'PERF-PAYMENTS-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice with high amount
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "High Value Service",
          "quantity": 1,
          "unitPrice": 10000.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Add 10 payments
    * def addPayment = function(paymentNum) 
    """
    function(paymentNum) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: '#(invoiceId)', 
        operation: 'add-payment',
        paymentData: {
          amount: 1000.00,
          paymentDate: '2024-01-20',
          paymentMethod: 'BANK_TRANSFER',
          reference: 'PERF-TXN-' + paymentNum
        }
      });
      return response;
    }
    """
    
    * def payment1 = addPayment(1)
    * def payment2 = addPayment(2)
    * def payment3 = addPayment(3)
    * def payment4 = addPayment(4)
    * def payment5 = addPayment(5)
    * def payment6 = addPayment(6)
    * def payment7 = addPayment(7)
    * def payment8 = addPayment(8)
    * def payment9 = addPayment(9)
    * def payment10 = addPayment(10)
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerPayment = totalTime / 10
    
    * print 'Bulk Payment Addition Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per payment: ' + avgTimePerPayment + 'ms'
    
    # Verify all payments were added
    Given url baseUrl + '/invoices/' + invoiceId + '/payments'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.length == 10
    
    # Performance assertions
    * assert totalTime < 5000  # Should complete within 5 seconds
    * assert avgTimePerPayment < 500  # Average should be under 500ms per payment

  @performance @concurrent @read-operations
  Scenario: Concurrent Read Operations Performance Test
    * def invoiceNumber = 'PERF-CONCURRENT-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Concurrent Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Simulate concurrent reads (50 requests)
    * def readInvoice = function() 
    """
    function() {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: '#(invoiceId)', 
        operation: 'read' 
      });
      return response;
    }
    """
    
    * def read1 = readInvoice()
    * def read2 = readInvoice()
    * def read3 = readInvoice()
    * def read4 = readInvoice()
    * def read5 = readInvoice()
    * def read6 = readInvoice()
    * def read7 = readInvoice()
    * def read8 = readInvoice()
    * def read9 = readInvoice()
    * def read10 = readInvoice()
    * def read11 = readInvoice()
    * def read12 = readInvoice()
    * def read13 = readInvoice()
    * def read14 = readInvoice()
    * def read15 = readInvoice()
    * def read16 = readInvoice()
    * def read17 = readInvoice()
    * def read18 = readInvoice()
    * def read19 = readInvoice()
    * def read20 = readInvoice()
    * def read21 = readInvoice()
    * def read22 = readInvoice()
    * def read23 = readInvoice()
    * def read24 = readInvoice()
    * def read25 = readInvoice()
    * def read26 = readInvoice()
    * def read27 = readInvoice()
    * def read28 = readInvoice()
    * def read29 = readInvoice()
    * def read30 = readInvoice()
    * def read31 = readInvoice()
    * def read32 = readInvoice()
    * def read33 = readInvoice()
    * def read34 = readInvoice()
    * def read35 = readInvoice()
    * def read36 = readInvoice()
    * def read37 = readInvoice()
    * def read38 = readInvoice()
    * def read39 = readInvoice()
    * def read40 = readInvoice()
    * def read41 = readInvoice()
    * def read42 = readInvoice()
    * def read43 = readInvoice()
    * def read44 = readInvoice()
    * def read45 = readInvoice()
    * def read46 = readInvoice()
    * def read47 = readInvoice()
    * def read48 = readInvoice()
    * def read49 = readInvoice()
    * def read50 = readInvoice()
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerRead = totalTime / 50
    
    * print 'Concurrent Read Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per read: ' + avgTimePerRead + 'ms'
    
    # Performance assertions
    * assert totalTime < 10000  # Should complete within 10 seconds
    * assert avgTimePerRead < 200  # Average should be under 200ms per read

  @performance @concurrent @mixed-operations
  Scenario: Concurrent Mixed Operations Performance Test
    * def invoiceNumber = 'PERF-MIXED-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    
    # Create invoice
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Mixed Operations Test",
          "quantity": 1,
          "unitPrice": 1000.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Mix of operations: reads, updates, item additions, payment additions
    * def mixedOperation = function(operation, data) 
    """
    function(operation, data) {
      var response = karate.call('classpath:invoice-perf-helper.feature', { 
        invoiceId: '#(invoiceId)', 
        operation: operation,
        data: data
      });
      return response;
    }
    """
    
    # Perform 20 mixed operations
    * def op1 = mixedOperation('read', null)
    * def op2 = mixedOperation('update', { notes: 'Update 1' })
    * def op3 = mixedOperation('add-item', { description: 'Item 1', quantity: 1, unitPrice: 50, vatRate: 20 })
    * def op4 = mixedOperation('read', null)
    * def op5 = mixedOperation('add-payment', { amount: 200, paymentDate: '2024-01-20', paymentMethod: 'BANK_TRANSFER' })
    * def op6 = mixedOperation('update', { notes: 'Update 2' })
    * def op7 = mixedOperation('read', null)
    * def op8 = mixedOperation('add-item', { description: 'Item 2', quantity: 1, unitPrice: 75, vatRate: 20 })
    * def op9 = mixedOperation('add-payment', { amount: 300, paymentDate: '2024-01-21', paymentMethod: 'CREDIT_CARD' })
    * def op10 = mixedOperation('read', null)
    * def op11 = mixedOperation('update', { notes: 'Update 3' })
    * def op12 = mixedOperation('add-item', { description: 'Item 3', quantity: 1, unitPrice: 100, vatRate: 20 })
    * def op13 = mixedOperation('read', null)
    * def op14 = mixedOperation('add-payment', { amount: 400, paymentDate: '2024-01-22', paymentMethod: 'BANK_TRANSFER' })
    * def op15 = mixedOperation('update', { notes: 'Update 4' })
    * def op16 = mixedOperation('read', null)
    * def op17 = mixedOperation('add-item', { description: 'Item 4', quantity: 1, unitPrice: 125, vatRate: 20 })
    * def op18 = mixedOperation('add-payment', { amount: 500, paymentDate: '2024-01-23', paymentMethod: 'CREDIT_CARD' })
    * def op19 = mixedOperation('update', { notes: 'Update 5' })
    * def op20 = mixedOperation('read', null)
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    * def avgTimePerOperation = totalTime / 20
    
    * print 'Mixed Operations Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Average time per operation: ' + avgTimePerOperation + 'ms'
    
    # Verify final state
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.items.length >= 4  # At least 4 items added
    And match response.data.payments.length >= 4  # At least 4 payments added
    
    # Performance assertions
    * assert totalTime < 15000  # Should complete within 15 seconds
    * assert avgTimePerOperation < 750  # Average should be under 750ms per operation

  @performance @memory @large-datasets
  Scenario: Large Dataset Performance Test
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Create invoice with many items
    * def invoiceNumber = 'PERF-LARGE-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    * def items = []
    * def createItem = karate.read('classpath:invoice-test-helpers.js').createItem
    
    # Create 100 items
    * def i = 0
    * while (i < 100) 
    """
    function() {
      items.add(createItem(i));
      i++;
      return i < 100;
    }
    """
    
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": "#(items)"
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    
    * print 'Large Dataset Creation Performance:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Items created: 100'
    
    # Test retrieval performance
    * def readStartTime = java.lang.System.currentTimeMillis()
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    And match response.data.items.length == 100
    * def readEndTime = java.lang.System.currentTimeMillis()
    * def readTime = readEndTime - readStartTime
    
    * print 'Large Dataset Read Performance:'
    * print 'Read time: ' + readTime + 'ms'
    
    # Performance assertions
    * assert totalTime < 20000  # Should complete within 20 seconds
    * assert readTime < 2000  # Read should complete within 2 seconds

  @performance @stress @limits
  Scenario: Stress Test - System Limits
    * def startTime = java.lang.System.currentTimeMillis()
    * def successCount = 0
    * def failureCount = 0
    
    # Attempt to create many invoices rapidly
    * def createInvoice = karate.read('classpath:invoice-test-helpers.js').createInvoice
    
    # Create 100 invoices rapidly
    * def i = 1
    * while (i <= 100) 
    """
    function() {
      var result = createInvoice(i);
      if (result.success) {
        successCount++;
      } else {
        failureCount++;
      }
      i++;
      return i <= 100;
    }
    """
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    
    * print 'Stress Test Results:'
    * print 'Total time: ' + totalTime + 'ms'
    * print 'Successful creations: ' + successCount
    * print 'Failed creations: ' + failureCount
    * print 'Success rate: ' + (successCount / 100 * 100) + '%'
    
    # Performance assertions
    * assert successCount >= 80  # At least 80% should succeed
    * assert totalTime < 60000  # Should complete within 60 seconds
    * assert failureCount < 20  # Less than 20% should fail

  @performance @monitoring @metrics
  Scenario: Performance Monitoring and Metrics
    * def startTime = java.lang.System.currentTimeMillis()
    
    # Test various operations and collect metrics
    * def metrics = {}
    
    # Create operation
    * def createStart = java.lang.System.currentTimeMillis()
    * def invoiceNumber = 'METRICS-TEST-' + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase().toUpperCase()
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "clientId": "#(clientId)",
      "invoiceNumber": "#(invoiceNumber)",
      "issueDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "items": [
        {
          "description": "Metrics Test Service",
          "quantity": 1,
          "unitPrice": 100.00,
          "vatRate": 20
        }
      ]
    }
    """
    When method POST
    Then status 201
    And def invoiceId = response.data.id
    * def createEnd = java.lang.System.currentTimeMillis()
    * def createTime = createEnd - createStart
    * metrics.createTime = createTime
    
    # Read operation
    * def readStart = java.lang.System.currentTimeMillis()
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    * def readEnd = java.lang.System.currentTimeMillis()
    * def readTime = readEnd - readStart
    * metrics.readTime = readTime
    
    # Update operation
    * def updateStart = java.lang.System.currentTimeMillis()
    Given url baseUrl + '/invoices/' + invoiceId
    And header Authorization = 'Bearer ' + authToken
    And header Content-Type = 'application/json'
    And request
    """
    {
      "notes": "Performance metrics test"
    }
    """
    When method PUT
    Then status 200
    * def updateEnd = java.lang.System.currentTimeMillis()
    * def updateTime = updateEnd - updateStart
    * metrics.updateTime = updateTime
    
    # List operation
    * def listStart = java.lang.System.currentTimeMillis()
    Given url baseUrl + '/invoices'
    And header Authorization = 'Bearer ' + authToken
    When method GET
    Then status 200
    * def listEnd = java.lang.System.currentTimeMillis()
    * def listTime = listEnd - listStart
    * metrics.listTime = listTime
    
    * def endTime = java.lang.System.currentTimeMillis()
    * def totalTime = endTime - startTime
    
    * print 'Performance Metrics:'
    * print 'Create time: ' + metrics.createTime + 'ms'
    * print 'Read time: ' + metrics.readTime + 'ms'
    * print 'Update time: ' + metrics.updateTime + 'ms'
    * print 'List time: ' + metrics.listTime + 'ms'
    * print 'Total time: ' + totalTime + 'ms'
    
    # Performance assertions
    * assert metrics.createTime < 2000  # Create should be under 2 seconds
    * assert metrics.readTime < 500  # Read should be under 500ms
    * assert metrics.updateTime < 1000  # Update should be under 1 second
    * assert metrics.listTime < 2000  # List should be under 2 seconds
    * assert totalTime < 5000  # Total should be under 5 seconds
