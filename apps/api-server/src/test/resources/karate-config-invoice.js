function fn() {
  var config = {
    baseUrl: 'http://localhost:8080/api',
    authToken: '',
    businessId: '00000000-0000-0000-0000-000000000001',
    clientId: '11111111-1111-1111-1111-111111111111'
  };

  // Get auth token from environment or use default
  if (karate.env === 'test') {
    config.authToken = karate.properties['test.auth.token'] || 'test-token';
  } else if (karate.env === 'dev') {
    config.authToken = karate.properties['dev.auth.token'] || 'dev-token';
  } else {
    config.authToken = karate.properties['auth.token'] || '';
  }

  // Set default headers
  karate.configure('headers', {
    'Authorization': 'Bearer ' + config.authToken,
    'Content-Type': 'application/json'
  });

  // Configure logging
  karate.configure('logPrettyRequest', true);
  karate.configure('logPrettyResponse', true);

  // Configure timeouts
  karate.configure('connectTimeout', 10000);
  karate.configure('readTimeout', 10000);

  return config;
}
