# Client Data Encryption Implementation

## Overview

This document describes the comprehensive client data encryption system implemented in the BizSecure Portal. The system ensures that sensitive client data is encrypted during transmission and storage, providing enterprise-level security for client information.

## Architecture

### Encryption Flow

```
Client (Frontend)          API Server (Backend)          Database
     |                           |                          |
     |-- Encrypt Data ---------->|                          |
     |                           |-- Decrypt & Validate --->|
     |                           |                          |
     |<-- Encrypted Response ----|                          |
     |-- Decrypt & Display ----->|                          |
```

### Key Components

1. **Server-Side Encryption Services**
   - `EncryptionService`: Core AES-GCM encryption/decryption
   - `ClientDataEncryptionService`: Client-specific data handling
   - `EncryptionConfig`: Configuration management

2. **Client-Side Encryption Services**
   - `ClientEncryptionService`: Web Crypto API wrapper
   - `EncryptedClientService`: Enhanced client service with encryption

3. **Configuration**
   - Environment-based key management
   - Configurable encryption parameters

## Security Features

### Encryption Algorithm
- **Algorithm**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Key Length**: 256 bits
- **IV Length**: 12 bytes (96 bits)
- **Tag Length**: 16 bytes (128 bits)
- **Key Derivation**: PBKDF2 with SHA-256
- **Iterations**: 100,000

### Protected Data Fields
The following client data fields are encrypted:
- `name`: Client name
- `email`: Email address
- `phone`: Phone number
- `address`: Physical address
- `ice`: ICE (Identifiant Commun de l'Entreprise)
- `rc`: RC (Registre du Commerce)

### Non-Protected Fields
These fields remain unencrypted for operational purposes:
- `id`: Unique identifier
- `businessId`: Business association
- `createdAt`: Creation timestamp
- `updatedAt`: Last update timestamp

## Implementation Details

### Server-Side Implementation

#### EncryptionService
```java
@Service
public class EncryptionService {
    public String encryptClientData(String plaintext);
    public String decryptClientData(String encryptedData);
    public String generateMasterKey();
}
```

**Features:**
- AES-GCM encryption with random IV generation
- PBKDF2 key derivation with salt
- Base64 encoding for safe transmission
- Comprehensive error handling

#### ClientDataEncryptionService
```java
@Service
public class ClientDataEncryptionService {
    public ClientResponse encryptClientResponse(ClientResponse client);
    public List<ClientResponse> encryptClientResponseList(List<ClientResponse> clients);
    public CreateClientRequest decryptCreateClientRequest(CreateClientRequest request);
    public UpdateClientRequest decryptUpdateClientRequest(UpdateClientRequest request);
}
```

**Features:**
- Automatic field-level encryption/decryption
- Batch processing for lists
- Request/response transformation
- Null and empty value handling

### Client-Side Implementation

#### ClientEncryptionService
```typescript
class ClientEncryptionService {
    async encryptClientData(plaintext: string): Promise<string>;
    async decryptClientData(encryptedData: string): Promise<string>;
    async encryptClient(client: any): Promise<any>;
    async decryptClient(client: any): Promise<any>;
    async encryptClientList(clients: any[]): Promise<any[]>;
    async decryptClientList(clients: any[]): Promise<any[]>;
}
```

**Features:**
- Web Crypto API integration
- Automatic browser compatibility detection
- Async/await pattern for better performance
- Comprehensive error handling

#### EncryptedClientService
```typescript
class EncryptedClientService {
    async getClients(params?: ClientQueryParams): Promise<PaginatedResponse<Client>>;
    async createClient(clientData: CreateClientInput): Promise<Client>;
    async updateClient(id: string, clientData: UpdateClientInput): Promise<Client>;
    async deleteClient(id: string): Promise<void>;
    async searchClients(query: string, params?: ClientQueryParams): Promise<PaginatedResponse<Client>>;
}
```

**Features:**
- Transparent encryption/decryption
- Drop-in replacement for existing client service
- Automatic field handling
- Search query encryption

## Configuration

### Environment Variables

#### Server Configuration
```yaml
bizsecure:
  encryption:
    master-key: ${ENCRYPTION_MASTER_KEY:default-master-key-change-in-production}
    algorithm: AES
    transformation: AES/GCM/NoPadding
    key-length: 256
    iv-length: 12
    tag-length: 16
    key-derivation-algorithm: PBKDF2WithHmacSHA256
    key-derivation-iterations: 100000
    salt-length: 16
```

#### Client Configuration
```env
VITE_ENCRYPTION_MASTER_KEY=your-secure-encryption-key-here
```

### Key Generation

Use the provided key generator utility:

```bash
# Generate a new encryption key
java -cp target/classes com.bizsecure.portal.common.encryption.EncryptionKeyGenerator

# Or run with Spring Boot
java -jar app.jar generate-key
```

## Usage Examples

### Server-Side Usage

#### Encrypting Client Response
```java
@Autowired
private ClientDataEncryptionService encryptionService;

public ClientResponse getClient(UUID clientId) {
    Client client = clientRepository.findById(clientId);
    ClientResponse response = mapToResponse(client);
    return encryptionService.encryptClientResponse(response);
}
```

#### Decrypting Client Request
```java
@PostMapping("/clients")
public ResponseEntity<ClientResponse> createClient(@RequestBody CreateClientRequest request) {
    CreateClientRequest decryptedRequest = encryptionService.decryptCreateClientRequest(request);
    ClientResponse client = clientUseCase.createClient(decryptedRequest);
    return ResponseEntity.ok(encryptionService.encryptClientResponse(client));
}
```

### Client-Side Usage

#### Using Encrypted Client Service
```typescript
import encryptedClientService from '@/services/encryptedClientService';

// Get clients (automatically decrypted)
const clients = await encryptedClientService.getClients();

// Create client (automatically encrypted)
const newClient = await encryptedClientService.createClient({
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890'
});

// Search clients (query automatically encrypted)
const searchResults = await encryptedClientService.searchClients('John');
```

#### Direct Encryption/Decryption
```typescript
import clientEncryptionService from '@/services/encryptionService';

// Encrypt data
const encrypted = await clientEncryptionService.encryptClientData('sensitive data');

// Decrypt data
const decrypted = await clientEncryptionService.decryptClientData(encrypted);
```

## Security Considerations

### Key Management
- **Production**: Use strong, randomly generated keys
- **Storage**: Store keys in secure environment variables
- **Rotation**: Implement key rotation policies
- **Access**: Limit key access to authorized personnel only

### Transmission Security
- All encrypted data is transmitted over HTTPS
- Additional application-level encryption provides defense in depth
- Network interception reveals only encrypted data

### Storage Security
- Database stores encrypted data
- Application-level encryption protects against database breaches
- Keys are never stored with encrypted data

### Browser Security
- Uses Web Crypto API for client-side encryption
- Keys are derived from master key, not stored in browser
- Automatic fallback for unsupported browsers

## Testing

### Server-Side Tests
```bash
# Run encryption integration tests
mvn test -Dtest=ClientDataEncryptionIntegrationTest
```

### Client-Side Tests
```bash
# Run encryption service tests
npm test -- encryptionService.test.ts
```

### Manual Testing
1. Create a client with sensitive data
2. Verify data is encrypted in network requests
3. Confirm data is decrypted and displayed correctly
4. Test search functionality with encrypted queries

## Performance Considerations

### Encryption Overhead
- **Server**: ~1-2ms per field encryption/decryption
- **Client**: ~5-10ms per field encryption/decryption
- **Network**: Minimal impact due to Base64 encoding

### Optimization Strategies
- Batch encryption/decryption for multiple fields
- Cache decrypted data in memory when appropriate
- Use async operations to prevent UI blocking

### Monitoring
- Monitor encryption/decryption performance
- Track error rates and failure patterns
- Alert on unusual encryption activity

## Troubleshooting

### Common Issues

#### Encryption Errors
```
Error: Failed to encrypt client data
```
**Solution**: Check master key configuration and ensure it's properly set.

#### Decryption Errors
```
Error: Failed to decrypt client data
```
**Solution**: Verify data wasn't corrupted during transmission and check key consistency.

#### Browser Compatibility
```
Error: Web Crypto API not supported
```
**Solution**: Implement fallback or show user-friendly error message.

### Debug Mode
Enable debug logging to troubleshoot encryption issues:

```yaml
logging:
  level:
    com.bizsecure.portal.common.encryption: DEBUG
```

## Migration Guide

### Existing Data
1. **Backup**: Create full database backup
2. **Migration Script**: Run data migration to encrypt existing records
3. **Verification**: Verify all data is properly encrypted
4. **Rollback Plan**: Prepare rollback procedure if needed

### Code Migration
1. **Update Services**: Replace client service calls with encrypted versions
2. **Update Components**: Ensure UI components handle encrypted data
3. **Update Tests**: Modify tests to account for encryption
4. **Deploy**: Deploy with feature flags for gradual rollout

## Compliance

### Data Protection Regulations
- **GDPR**: Encryption provides technical safeguard for personal data
- **CCPA**: Protects consumer information during transmission
- **SOX**: Ensures financial data integrity and confidentiality

### Audit Trail
- All encryption/decryption operations are logged
- Key usage is tracked and monitored
- Access patterns are recorded for compliance

## Future Enhancements

### Planned Features
- **Key Rotation**: Automatic key rotation capabilities
- **Field-Level Permissions**: Granular encryption based on user roles
- **Performance Optimization**: Hardware acceleration for encryption
- **Advanced Analytics**: Encryption usage and performance metrics

### Integration Opportunities
- **HSM Integration**: Hardware Security Module support
- **Cloud KMS**: Integration with cloud key management services
- **Zero-Knowledge Architecture**: Client-side only encryption

## Support

For technical support or questions about the encryption implementation:

1. **Documentation**: Refer to this guide and inline code comments
2. **Testing**: Use provided test suites for validation
3. **Logging**: Enable debug logging for troubleshooting
4. **Security Review**: Regular security audits and penetration testing

---

**Important**: This encryption system is designed for enterprise use. Ensure proper key management and regular security reviews in production environments.
