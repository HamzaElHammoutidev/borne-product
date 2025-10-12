# Numbering Service - Developer Usage Guide

## Quick Start

### Basic Usage

```tsx
import { useNumbering } from '@/context/NumberingContext';

function MyComponent() {
  const { 
    formats,              // All numbering sequences
    generateNumber,       // Generate next number
    createDefaultFormats, // Create default sequences
    isLoading,           // Loading state
    error                // Error state
  } = useNumbering();
  
  // Generate invoice number
  const handleCreateInvoice = async () => {
    try {
      const invoiceNumber = await generateNumber('INVOICE');
      console.log('Generated:', invoiceNumber); // e.g., "FAC-00001"
    } catch (err) {
      console.error('Failed to generate number:', err);
    }
  };
  
  return (
    <div>
      {isLoading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      <button onClick={handleCreateInvoice}>Create Invoice</button>
    </div>
  );
}
```

## API Reference

### `useNumbering()` Hook

Returns an object with the following properties and methods:

#### Properties

| Property | Type | Description |
|----------|------|-------------|
| `formats` | `NumberingSequence[]` | Array of all numbering sequences for current business |
| `isLoading` | `boolean` | True while fetching or updating sequences |
| `error` | `string \| null` | Error message if operation failed |

#### Methods

##### `generateNumber(docType, prefix?)`
Generate the next sequential number for a document type.

```tsx
const invoiceNum = await generateNumber('INVOICE'); // "FAC-00001"
const quoteNum = await generateNumber('QUOTE', 'CUST'); // "CUST-DEVIS-00001"
```

**Parameters:**
- `docType`: `'INVOICE' | 'QUOTE'` - Document type
- `prefix?`: `string` - Optional custom prefix (overrides default)

**Returns:** `Promise<string>` - Generated number

**Throws:** Error if generation fails

---

##### `createDefaultFormats(businessPrefix)`
Create default numbering sequences for a new business.

```tsx
await createDefaultFormats('ABC'); // Creates ABC-FACT and ABC-DEVIS sequences
```

**Parameters:**
- `businessPrefix`: `string` - Business prefix (will be uppercased and truncated to 3 chars)

**Returns:** `Promise<void>`

**Creates:**
- Quote sequence: `{PREFIX}-DEVIS-00001`
- Invoice sequence: `{PREFIX}-FACT-00001`

---

##### `addFormat(format)`
Add a new numbering sequence.

```tsx
await addFormat({
  sequenceType: 'INVOICE',
  prefix: 'INV',
  currentNumber: 1,
  suffix: '',
  formatPattern: '{prefix}{number:05d}{suffix}'
});
```

---

##### `updateFormat(id, updates)`
Update an existing sequence.

```tsx
await updateFormat('seq-123', {
  currentNumber: 100,
  prefix: 'NEW-PREFIX'
});
```

---

##### `deleteFormat(id)`
Delete a numbering sequence.

```tsx
await deleteFormat('seq-123');
```

---

##### `hasRequiredFormats()`
Check if both Invoice and Quote sequences exist.

```tsx
if (!hasRequiredFormats()) {
  await createDefaultFormats('BIZ');
}
```

**Returns:** `boolean`

---

##### `getFormatByType(docType)`
Get a specific sequence by document type.

```tsx
const invoiceSeq = getFormatByType('INVOICE');
console.log(invoiceSeq?.currentNumber); // 42
```

**Parameters:**
- `docType`: `'INVOICE' | 'QUOTE'`

**Returns:** `NumberingSequence | undefined`

## Types

### NumberingSequence

```typescript
interface NumberingSequence {
  id: string;
  sequenceType: 'INVOICE' | 'QUOTE';
  prefix: string;
  currentNumber: number;
  suffix: string;
  formatPattern: string;
  createdAt: string;
  updatedAt: string;
}
```

### Format Pattern

The `formatPattern` uses placeholders:

| Placeholder | Description | Example |
|-------------|-------------|---------|
| `{prefix}` | Sequence prefix | `FAC-` |
| `{number:05d}` | Zero-padded number (5 digits) | `00042` |
| `{suffix}` | Sequence suffix | `-2025` |

Example patterns:
- `{prefix}{number:05d}` → `FAC-00042`
- `{prefix}{number:05d}{suffix}` → `INV-00042-2025`
- `{number:06d}` → `000042`

## Common Patterns

### 1. Check and Create Sequences on First Use

```tsx
function InvoiceCreation() {
  const { hasRequiredFormats, createDefaultFormats, generateNumber } = useNumbering();
  
  useEffect(() => {
    if (!hasRequiredFormats()) {
      createDefaultFormats('MYBIZ');
    }
  }, []);
  
  const handleCreate = async () => {
    const number = await generateNumber('INVOICE');
    // ... create invoice with number
  };
}
```

### 2. Display Current Sequence Info

```tsx
function SequenceInfo() {
  const { formats, getFormatByType } = useNumbering();
  const invoiceSeq = getFormatByType('INVOICE');
  
  return (
    <div>
      <p>Next Invoice: {invoiceSeq?.prefix}{invoiceSeq?.currentNumber}</p>
      <p>Format: {invoiceSeq?.formatPattern}</p>
    </div>
  );
}
```

### 3. Handle Errors Gracefully

```tsx
function NumberGenerator() {
  const { generateNumber, error } = useNumbering();
  const [localError, setLocalError] = useState<string | null>(null);
  
  const generate = async () => {
    try {
      setLocalError(null);
      const num = await generateNumber('INVOICE');
      // Success
    } catch (err) {
      setLocalError(err.message);
      // Fallback to manual entry or retry
    }
  };
  
  return (
    <div>
      {(error || localError) && <Alert>{error || localError}</Alert>}
      <button onClick={generate}>Generate</button>
    </div>
  );
}
```

### 4. Refresh Sequences After External Changes

```tsx
function SequenceManager() {
  const { formats } = useNumbering();
  
  useEffect(() => {
    // Listen for enterprise changes
    const handleChange = () => {
      // Sequences will auto-refresh via enterpriseChanged event
      console.log('Enterprise changed, sequences will refresh');
    };
    
    window.addEventListener('enterpriseChanged', handleChange);
    return () => window.removeEventListener('enterpriseChanged', handleChange);
  }, []);
  
  return <SequenceList sequences={formats} />;
}
```

## Best Practices

### ✅ DO

- Always use the hook inside components wrapped by `NumberingProvider`
- Handle errors when generating numbers
- Check `hasRequiredFormats()` before using sequences
- Use the provided `isLoading` state for UI feedback
- Let the context manage state - don't duplicate it

### ❌ DON'T

- Don't use `useNumbering()` outside a component (in utility functions)
- Don't wrap the hook in try-catch at component level
- Don't manually modify the `formats` array
- Don't call `generateNumber()` multiple times for the same document
- Don't create sequences with duplicate `sequenceType` values

## Troubleshooting

### Error: "useNumbering must be used within a NumberingProvider"

**Cause:** Component is rendering outside the `NumberingProvider` tree.

**Solution:** Verify your component is wrapped by providers in `App.tsx`. The provider hierarchy should be:
```
NumberingProvider
  └─ YourComponent
```

### Error: "No valid business context found"

**Cause:** User doesn't have a valid `enterpriseId` set.

**Solutions:**
1. For regular users: Ensure they've completed business registration
2. For superadmins: Select a specific business from the enterprise selector
3. Check `userDataService.getEnterpriseId()` returns a valid ID

### Sequences Not Updating

**Cause:** Cache not refreshing after external changes.

**Solution:** Dispatch an `enterpriseChanged` event:
```tsx
window.dispatchEvent(new CustomEvent('enterpriseChanged', {
  detail: { enterpriseId: newId }
}));
```

## Advanced Usage

### Custom Sequence Format

```tsx
await addFormat({
  sequenceType: 'INVOICE',
  prefix: 'CUSTOM-',
  currentNumber: 1000,
  suffix: '-' + new Date().getFullYear(),
  formatPattern: '{prefix}{number:06d}{suffix}'
});
// Generates: CUSTOM-001000-2025
```

### Reset Sequence Number

```tsx
const seq = getFormatByType('INVOICE');
if (seq) {
  await updateFormat(seq.id, {
    currentNumber: 1  // Reset to start from 1
  });
}
```

### Year-Based Sequences

```tsx
useEffect(() => {
  const updateYearSuffix = async () => {
    const seq = getFormatByType('INVOICE');
    if (seq) {
      const currentYear = new Date().getFullYear();
      if (!seq.suffix.includes(currentYear.toString())) {
        await updateFormat(seq.id, {
          suffix: `-${currentYear}`,
          currentNumber: 1  // Reset for new year
        });
      }
    }
  };
  
  updateYearSuffix();
}, []);
```

---

**Need Help?** Check the main documentation or contact the development team.

