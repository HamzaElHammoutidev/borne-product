function fn() {
  var env = karate.env; // get system property 'karate.env'
  karate.log('karate.env system property was:', env);
  if (!env) {
    env = 'test';
  }
  var config = {
    env: env,
    baseUrl: 'http://localhost:8080'
  }
  if (env == 'test') {
    // Use Spring Boot test server port
    var port = karate.properties['local.server.port'] || '8080';
    config.baseUrl = 'http://localhost:' + port;
  } else if (env == 'dev') {
    config.baseUrl = 'http://localhost:8080';
  } else if (env == 'prod') {
    config.baseUrl = 'https://api.bizsecure.com';
  }
  
  // Test data configuration - seeded users
  config.seededUsers = {
    admin: {
      email: 'admin@bizsecure.com',
      password: 'password',
      name: 'Admin User',
      businessName: 'BizSecure Corp',
      role: 'ADMIN'
    },
    user: {
      email: 'user@bizsecure.com', 
      password: 'password',
      name: 'Regular User',
      businessName: 'User Business',
      role: 'USER'
    },
    businessOwner: {
      email: 'businessowner@bizsecure.com',
      password: 'password',
      name: 'Business Owner',
      businessName: 'My Awesome Business LLC',
      role: 'ADMIN'
    },
    specialChars: {
      email: 'specialchars@bizsecure.com',
      password: 'password',
      name: 'José María O\'Connor-Smith',
      businessName: 'Special Characters & Co.',
      role: 'USER'
    },
    concurrent: {
      email: 'concurrentuser@bizsecure.com',
      password: 'password',
      name: 'Concurrent Login User',
      businessName: 'Concurrent Business',
      role: 'USER'
    },
    rateLimit: {
      email: 'ratelimituser@bizsecure.com',
      password: 'password',
      name: 'Rate Limit Test User',
      businessName: 'Rate Limit Business',
      role: 'USER'
    },
    session: {
      email: 'sessionuser@bizsecure.com',
      password: 'password',
      name: 'Session Test User',
      businessName: 'Session Business',
      role: 'USER'
    },
    reset: {
      email: 'resetuser@bizsecure.com',
      password: 'password',
      name: 'Password Reset User',
      businessName: 'Reset Business',
      role: 'USER'
    },
    verify: {
      email: 'verifyuser@bizsecure.com',
      password: 'password',
      name: 'Verification User',
      businessName: 'Verify Business',
      role: 'USER'
    },
    multiBusiness: {
      email: 'multibusiness@bizsecure.com',
      password: 'password',
      name: 'Multi Business User',
      businessName: 'Multi Business Corp',
      role: 'ADMIN'
    }
  };
  
  // Test data generation functions
  config.generateTestUser = function() {
    var timestamp = Date.now();
    return {
      email: 'testuser' + timestamp + '@bizsecure-test.com',
      password: 'TestPass123!',
      name: 'Test User',
      businessName: 'Test Business'
    };
  };
  
  config.generateBusinessUser = function() {
    var timestamp = Date.now();
    return {
      email: 'business' + timestamp + '@bizsecure-test.com',
      password: 'BusinessPass123!',
      name: 'Business Owner',
      businessName: 'My Awesome Business LLC'
    };
  };
  
  config.generateConcurrentUser = function() {
    var timestamp = Date.now();
    return {
      email: 'concurrent' + timestamp + '@bizsecure-test.com',
      password: 'ConcurrentPass123!',
      name: 'Concurrent User',
      businessName: 'Concurrent Business'
    };
  };
  
  config.generateInternationalUser = function() {
    var timestamp = Date.now();
    return {
      email: 'intluser' + timestamp + '@bizsecure-test.com',
      password: 'IntlPass123!',
      name: 'José María García-López ' + timestamp,
      businessName: 'Empresa Internacional S.A. ' + timestamp
    };
  };
  
  config.generateInvalidUser = function() {
    return {
      email: 'invalid-email-format',
      password: '123',
      name: '',
      businessName: 'Invalid Business'
    };
  };
  
  config.generateEdgeCaseUser = function() {
    var timestamp = Date.now();
    return {
      email: 'edgecase' + timestamp + '@bizsecure-test.com',
      password: 'EdgeCasePass123!',
      name: 'This is a very long name that might exceed normal database limits and should be handled gracefully by the system ' + timestamp,
      businessName: 'Edge Case Business ' + timestamp
    };
  };
  
  // Password test data
  config.weakPasswords = ['123', 'password', '12345678', 'Password', 'PASSWORD123'];
  config.strongPasswords = ['StrongPass123!', 'MySecure@Pass1', 'Complex#Pass99'];
  
  // Test scenarios configuration
  config.testScenarios = {
    smoke: ['health', 'register', 'login'],
    regression: ['health', 'register', 'login', 'validation', 'edgeCases'],
    integration: ['userJourney', 'concurrent', 'rateLimit', 'session']
  };
  
  karate.log('config:', config);
  return config;
}
