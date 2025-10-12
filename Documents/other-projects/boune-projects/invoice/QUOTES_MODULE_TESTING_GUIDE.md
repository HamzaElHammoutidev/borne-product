# Quotes Module - Testing Guide

**Quick Reference for Manual Testing**

---

## Prerequisites

### Required Data
- ✅ At least 1 business/enterprise configured
- ✅ At least 2 clients created
- ✅ At least 5 products/services in catalog
- ✅ User with ADMIN or SUPERADMIN role
- ✅ Valid authentication token

### Test Environment
- Backend running on: `http://localhost:3001`
- Frontend running on: `http://localhost:5173` (or configured port)
- Database seeded with test data

---

## Test Scenario 1: Create Quote (Basic Flow)

### Steps:
1. Navigate to `/quotes`
2. Click "Nouveau devis" button
3. **Select Client**:
   - Choose client from dropdown
   - Verify client info box appears (blue background)
   - Check: name, email, ICE, phone, address displayed
4. **Choose Article Entry Mode**:
   - Select "Depuis produits & services"
   - Verify localStorage persists choice
5. **Add Line Items**:
   - Click "Ajouter un article"
   - Select product from dropdown
   - Verify: description, price, VAT auto-fill
   - Change quantity to 5
   - Verify: Line total updates (qty × price)
6. **Add Manual Item**:
   - Change mode to "Saisie manuelle"
   - Click "Ajouter un article"
   - Enter: description, quantity, price, VAT
   - Verify: Calculations correct
7. **Review Pricing Summary**:
   - Check: Subtotal HT = sum of line totals
   - Check: TVA = calculated correctly per line
   - Check: Total TTC = Subtotal + TVA
   - Scroll page → verify sticky summary appears at bottom
8. **Fill Quote Details**:
   - Issue date: Today's date
   - Valid until: Auto-filled (today + 30 days)
   - Notes: "Test quote - internal"
   - Terms: "Payment within 30 days"
9. **Submit**:
   - Click "Créer le devis"
   - Verify: Success toast appears
   - Verify: Redirected to `/quotes`
   - Verify: New quote appears in list

### Expected Result:
✅ Quote created with status DRAFT  
✅ Quote number auto-generated (format: 2025-QT-XXXXX)  
✅ All fields saved correctly  
✅ Calculations accurate

---

## Test Scenario 2: Quote Lifecycle

### Steps:
1. **Find Draft Quote**:
   - Locate quote created in Scenario 1
   - Verify status badge shows "Brouillon" (gray)
2. **Send Quote**:
   - Click ⋮ (actions menu)
   - Click "Envoyer"
   - Verify: Success toast
   - Verify: Status changes to "Envoyé" (blue)
   - Verify: "Envoyer" action no longer visible
3. **Accept Quote**:
   - Click ⋮ (actions menu)
   - Verify: "Marquer comme accepté" visible
   - Click "Marquer comme accepté"
   - Verify: Success toast
   - Verify: Status changes to "Accepté" (green)
4. **Convert to Invoice**:
   - Click ⋮ (actions menu)
   - Verify: "Convertir en facture" visible
   - Click "Convertir en facture"
   - Fill due date in dialog (or accept default)
   - Click "Créer facture"
   - Verify: Success toast
   - Verify: Redirected to invoice details
   - Verify: Invoice has all quote data
5. **Return to Quotes**:
   - Navigate back to `/quotes`
   - Find converted quote
   - Verify: Status still "Accepté"
   - Verify: Cannot be converted again

### Expected Result:
✅ Full lifecycle works  
✅ State machine enforced  
✅ Invoice created correctly  
✅ Quote-invoice link established

---

## Test Scenario 3: Search & Filter

### Steps:
1. **Search by Number**:
   - Enter quote number in search box
   - Verify: Only matching quotes shown
   - Clear search
2. **Filter by Status**:
   - Click "Filtres" button
   - Select status: "Envoyé"
   - Verify: Only SENT quotes shown
   - Change to "Accepté"
   - Verify: Only ACCEPTED quotes shown
3. **Filter by Client**:
   - Select client from dropdown
   - Verify: Only quotes for that client shown
4. **Combined Filters**:
   - Select status + client
   - Verify: Quotes match both criteria
5. **Sort**:
   - Click "Date" column header
   - Verify: Quotes reorder by date
   - Click again → verify reverse order
6. **Pagination**:
   - If >20 quotes, verify pagination appears
   - Change page size to 10
   - Verify: Only 10 quotes shown
   - Click next page
   - Verify: Next 10 quotes loaded

### Expected Result:
✅ All filters work correctly  
✅ Sorting works  
✅ Pagination works  
✅ Combined filters work  
✅ Results count accurate

---

## Test Scenario 4: Edit Quote

### Steps:
1. **Find Draft Quote**:
   - Locate quote with status DRAFT
2. **Click Edit**:
   - Click ⋮ → "Modifier"
   - Verify: Opens edit form
   - Verify: All fields pre-filled
3. **Modify Fields**:
   - Change client
   - Update line item quantity
   - Verify: Calculations update
   - Change notes
4. **Save Changes**:
   - Click "Mettre à jour"
   - Verify: Success toast
   - Verify: Changes saved
5. **Try Edit SENT Quote**:
   - Find quote with status SENT
   - Verify: "Modifier" action not visible
   - (Or shows error if clicked)

### Expected Result:
✅ DRAFT quotes editable  
✅ Changes save correctly  
✅ Calculations recalculate  
✅ SENT/ACCEPTED quotes not editable

---

## Test Scenario 5: Delete & Archive

### Steps:
1. **Delete Draft**:
   - Find DRAFT quote
   - Click ⋮ → "Supprimer"
   - Confirm deletion
   - Verify: Quote removed from list
   - Verify: Success toast
2. **Try Delete SENT Quote**:
   - Find SENT quote
   - Verify: "Supprimer" action not visible
3. **Archive Quote**:
   - Find any non-draft quote
   - Click ⋮ → "Archiver"
   - Verify: Quote archived
   - Verify: No longer in main list
   - (Check archived view if available)

### Expected Result:
✅ Only DRAFT quotes deletable  
✅ Any quote archivable  
✅ Confirmation dialogs shown  
✅ Actions complete successfully

---

## Test Scenario 6: Bulk Operations

### Steps:
1. **Select Multiple Quotes**:
   - Check 3 quotes in list
   - Verify: Bulk actions menu appears
2. **Bulk Mark as Accepted**:
   - Select 2 SENT quotes
   - Click "⋮" → "Marquer X comme accepté"
   - Verify: Both marked as accepted
3. **Bulk Archive**:
   - Select 3 quotes
   - Click "⋮" → "Archiver X sélectionnés"
   - Confirm
   - Verify: All archived
4. **Bulk Delete**:
   - Select 2 DRAFT quotes
   - Click "⋮" → "Supprimer X sélectionnés"
   - Confirm
   - Verify: All deleted

### Expected Result:
✅ Bulk selection works  
✅ Bulk operations complete  
✅ Correct counts shown  
✅ State validation enforced

---

## Test Scenario 7: Real-Time Updates (WebSocket)

### Setup:
- Open app in 2 browser windows (Window A & Window B)
- Both viewing `/quotes` page

### Steps:
1. **Create in Window A**:
   - Create new quote in Window A
   - Verify: Toast appears in Window B
   - Verify: Quote appears in Window B list (no refresh)
2. **Update in Window B**:
   - Send quote in Window B
   - Verify: Status updates in Window A (no refresh)
   - Verify: Toast appears in Window A
3. **Delete in Window A**:
   - Delete quote in Window A
   - Verify: Quote removed from Window B (no refresh)
   - Verify: Toast appears in Window B

### Expected Result:
✅ Real-time updates work  
✅ Toasts appear in all windows  
✅ No manual refresh needed  
✅ Data stays synchronized

---

## Test Scenario 8: Validation & Errors

### Steps:
1. **Missing Required Fields**:
   - Start creating quote
   - Don't select client
   - Try to submit
   - Verify: Error message shown
   - Verify: Cannot submit
2. **Invalid Date Range**:
   - Select client
   - Set validUntil < issueDate
   - Verify: Validation error
3. **No Line Items**:
   - Fill all fields
   - Don't add any items
   - Try to submit
   - Verify: Error "Au moins un article est requis"
4. **Negative Quantity**:
   - Add line item
   - Enter negative quantity
   - Verify: Error or auto-correct to positive
5. **API Error Handling**:
   - Simulate network error (disconnect internet)
   - Try to create quote
   - Verify: User-friendly error message
   - Verify: Form data not lost

### Expected Result:
✅ All validations work  
✅ Error messages clear  
✅ Cannot submit invalid data  
✅ Graceful error handling

---

## Test Scenario 9: Business Settings Integration

### Prerequisites:
- Configure business settings:
  - `quote_validity_days` = 45
  - `default_vat_rate` = 21

### Steps:
1. **Create Quote**:
   - Start new quote
   - Set issue date
   - Don't set validUntil
   - Verify: Auto-calculated as issueDate + 45 days
2. **Add Item Without VAT**:
   - Add manual item
   - Leave VAT rate blank
   - Submit quote
   - Verify: VAT rate set to 21% automatically
3. **Convert to Invoice**:
   - Accept quote
   - Convert to invoice
   - Don't set due date
   - Verify: Due date = today + payment_terms (from settings)

### Expected Result:
✅ Settings defaults applied  
✅ Manual override still possible  
✅ Consistent behavior

---

## Test Scenario 10: Permissions & Security

### Setup:
- Test with different user roles:
  - ADMIN
  - USER
  - SUPERADMIN

### Steps:
1. **As USER**:
   - Verify: Can view quotes
   - Verify: Can create quotes
   - Verify: Can edit own quotes
   - Verify: Cannot delete quotes
2. **As ADMIN**:
   - Verify: All USER permissions +
   - Verify: Can delete quotes
   - Verify: Can see all business quotes
3. **As SUPERADMIN**:
   - Verify: All ADMIN permissions +
   - Verify: Can view quotes from all enterprises
   - Verify: Can switch between enterprises
4. **Tenant Isolation**:
   - As USER from Business A
   - Verify: Cannot see Business B quotes
   - Verify: API blocks cross-tenant access

### Expected Result:
✅ RBAC enforced  
✅ Tenant isolation works  
✅ Appropriate error messages  
✅ No data leakage

---

## API Testing (Optional - Using curl/Postman)

### Get Auth Token
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@bizsecure.com",
    "password": "your_password"
  }'
```

### Create Quote
```bash
curl -X POST http://localhost:3001/api/quotes \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "client-uuid-here",
    "quoteNumber": "TEST-001",
    "issueDate": "2025-01-15",
    "validUntil": "2025-02-15",
    "status": "DRAFT",
    "currency": "MAD",
    "businessId": "business-uuid-here",
    "items": [{
      "description": "Test Product",
      "quantity": 1,
      "unitPrice": 100,
      "vatRate": 20,
      "unit": "pcs",
      "sortOrder": 0
    }]
  }'
```

### List Quotes
```bash
curl -X GET "http://localhost:3001/api/quotes?page=0&size=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Send Quote
```bash
curl -X POST "http://localhost:3001/api/quotes/{quote-id}/send" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Convert to Invoice
```bash
curl -X POST "http://localhost:3001/api/quotes/{quote-id}/convert" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "dueDate": "2025-02-15"
  }'
```

---

## Performance Testing

### Load Test Parameters:
- **Concurrent Users**: 10
- **Duration**: 5 minutes
- **Operations**: Create, list, update, delete quotes

### Expected Performance:
- List quotes: < 500ms (with 1000 quotes)
- Create quote: < 1000ms
- Update quote: < 800ms
- Delete quote: < 300ms
- Convert to invoice: < 1500ms

### Monitor:
- Server CPU usage < 70%
- Memory usage stable
- Database connections pooled efficiently
- No memory leaks
- Error rate < 1%

---

## Browser Compatibility

### Test in:
- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)

### Mobile Testing:
- ✅ iOS Safari
- ✅ Android Chrome
- ✅ Responsive layouts work
- ✅ Touch interactions smooth

---

## Accessibility Testing

### Checklist:
- [ ] All interactive elements keyboard accessible
- [ ] Tab order logical
- [ ] Focus indicators visible
- [ ] Screen reader friendly (ARIA labels)
- [ ] Color contrast meets WCAG AA
- [ ] Forms have proper labels
- [ ] Error messages announced
- [ ] Success messages announced

---

## Bug Reporting Template

When you find a bug, report it with:

```markdown
**Title**: [Module] Brief description

**Severity**: Critical / High / Medium / Low

**Steps to Reproduce**:
1. Step one
2. Step two
3. Step three

**Expected Behavior**:
What should happen

**Actual Behavior**:
What actually happens

**Environment**:
- Browser: Chrome 120
- OS: macOS 14
- User Role: ADMIN
- Quote Status: DRAFT

**Screenshots**:
[Attach if applicable]

**Console Errors**:
```
[Paste any errors]
```

**Additional Context**:
Any other relevant information
```

---

## Test Completion Checklist

- [ ] All 10 test scenarios completed
- [ ] Critical bugs documented
- [ ] Non-critical bugs documented
- [ ] Performance acceptable
- [ ] Security validated
- [ ] Accessibility checked
- [ ] Cross-browser tested
- [ ] Mobile tested
- [ ] API tested
- [ ] Test report generated

---

**Testing Guide Version**: 1.0  
**Last Updated**: 2025-10-11  
**Status**: READY FOR USE

