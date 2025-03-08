/**
 * This script simulates API requests for different user roles to verify the enterprise filtering functionality.
 */

const fetchWithAuth = async (url, token, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
};

const simulateRequests = async () => {
  // Step 1: Login as different users to get tokens
  console.log('🔐 Logging in as different users...');
  
  // 1.1 Login as super admin
  const superAdminResponse = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'superadmin@example.com',
      password: 'password123'
    })
  });
  const superAdminData = await superAdminResponse.json();
  const superAdminToken = superAdminData.token;
  console.log('✅ Logged in as Super Admin');
  
  // 1.2 Login as ABC Consulting admin
  const enterpriseAdminResponse = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'admin@abcconsulting.com',
      password: 'password123'
    })
  });
  const enterpriseAdminData = await enterpriseAdminResponse.json();
  const enterpriseAdminToken = enterpriseAdminData.token;
  console.log('✅ Logged in as Enterprise Admin (ABC Consulting)');
  
  // 1.3 Login as regular user
  const userResponse = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: 'bob@xyzsolutions.com',
      password: 'password123'
    })
  });
  const userData = await userResponse.json();
  const userToken = userData.token;
  console.log('✅ Logged in as Regular User (XYZ Solutions)');
  
  // Step 2: Make requests and compare results
  console.log('\n📊 Comparing data access across different user roles:');
  
  // 2.1 Fetch clients
  console.log('\n🔍 Fetching Clients:');
  
  // Super admin should see all clients
  const superAdminClients = await fetchWithAuth('/api/clients', superAdminToken);
  console.log(`Super Admin can see ${superAdminClients.length} clients (all clients across all enterprises)`);
  
  // Enterprise admin should only see their enterprise's clients
  const enterpriseAdminClients = await fetchWithAuth('/api/clients', enterpriseAdminToken);
  console.log(`Enterprise Admin can see ${enterpriseAdminClients.length} clients (only clients from ABC Consulting)`);
  
  // Regular user should only see their enterprise's clients
  const userClients = await fetchWithAuth('/api/clients', userToken);
  console.log(`Regular User can see ${userClients.length} clients (only clients from XYZ Solutions)`);
  
  // 2.2 Fetch invoices
  console.log('\n🔍 Fetching Invoices:');
  
  // Super admin should see all invoices
  const superAdminInvoices = await fetchWithAuth('/api/invoices', superAdminToken);
  console.log(`Super Admin can see ${superAdminInvoices.length} invoices (all invoices across all enterprises)`);
  
  // Enterprise admin should only see their enterprise's invoices
  const enterpriseAdminInvoices = await fetchWithAuth('/api/invoices', enterpriseAdminToken);
  console.log(`Enterprise Admin can see ${enterpriseAdminInvoices.length} invoices (only invoices from ABC Consulting)`);
  
  // Regular user should only see their enterprise's invoices
  const userInvoices = await fetchWithAuth('/api/invoices', userToken);
  console.log(`Regular User can see ${userInvoices.length} invoices (only invoices from XYZ Solutions)`);
  
  // 2.3 Try accessing specific client
  console.log('\n🔍 Testing Access to Specific Clients:');
  
  // Get a client ID from ABC Consulting
  const abcClientId = enterpriseAdminClients[0]?.id;
  if (abcClientId) {
    try {
      // Super admin should be able to access this client
      await fetchWithAuth(`/api/clients/${abcClientId}`, superAdminToken);
      console.log('✅ Super Admin can access ABC Consulting client');
      
      // ABC Admin should be able to access this client
      await fetchWithAuth(`/api/clients/${abcClientId}`, enterpriseAdminToken);
      console.log('✅ ABC Admin can access ABC Consulting client');
      
      // XYZ User should NOT be able to access this client
      try {
        await fetchWithAuth(`/api/clients/${abcClientId}`, userToken);
        console.log('❌ XYZ User incorrectly accessed ABC Consulting client!');
      } catch (error) {
        console.log('✅ XYZ User correctly denied access to ABC Consulting client');
      }
    } catch (error) {
      console.error('Error testing client access:', error);
    }
  }
  
  console.log('\n✅ Enterprise-based filtering test complete!');
};

// Run the simulation
simulateRequests().catch(error => console.error('Test failed:', error)); 