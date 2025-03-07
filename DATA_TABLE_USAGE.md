# Reusable DataTable Component

This document explains how to use the reusable DataTable component that has been implemented in the application.

## Overview

The DataTable component is a flexible, reusable table component that provides the following features:

- Sortable columns
- Searching
- Pagination
- Row actions (edit, delete, etc.)
- Bulk actions with checkbox selection
- Custom cell rendering
- Loading state

## Basic Usage

Here's a basic example of how to use the DataTable component:

```tsx
import { DataTable, Column, Action } from '@/components/ui/data-table';

// Define your data type
interface MyData {
  id: string;
  name: string;
  email: string;
  // ... other fields
}

// Define columns
const columns: Column<MyData>[] = [
  {
    header: 'Name',
    accessorKey: 'name',
    sortable: true,
  },
  {
    header: 'Email',
    accessorKey: 'email',
  },
];

// Define actions
const actions: Action<MyData>[] = [
  {
    label: 'Edit',
    onClick: (row) => handleEdit(row),
    icon: <Edit className="h-4 w-4" />,
  },
  {
    label: 'Delete',
    onClick: (row) => handleDelete(row),
    icon: <Trash2 className="h-4 w-4" />,
  },
];

// In your component
return (
  <DataTable
    data={myData}
    columns={columns}
    actions={actions}
    isLoading={isLoading}
    searchable={true}
    pagination={true}
    pageSize={10}
    keyExtractor={(row) => row.id}
  />
);
```

## Props

The DataTable component accepts the following props:

| Prop | Type | Description | Default |
|------|------|-------------|---------|
| `data` | `T[]` | The data to display in the table | Required |
| `columns` | `Column<T>[]` | The columns to display | Required |
| `actions` | `Action<T>[]` | Actions to display for each row | Optional |
| `bulkActions` | `BulkAction<T>[]` | Actions to display when rows are selected | Optional |
| `isLoading` | `boolean` | Whether the data is loading | `false` |
| `searchable` | `boolean` | Whether to show a search input | `false` |
| `searchPlaceholder` | `string` | Placeholder text for the search input | `'Search...'` |
| `pagination` | `boolean` | Whether to enable pagination | `false` |
| `pageSize` | `number` | Number of rows per page | `10` |
| `onRowClick` | `(row: T) => void` | Function to call when a row is clicked | Optional |
| `keyExtractor` | `(row: T) => string \| number` | Function to extract a unique key for each row | Required |
| `selectable` | `boolean` | Whether to show checkboxes for row selection | `false` |
| `onSelectionChange` | `(selectedRows: T[]) => void` | Function to call when selection changes | Optional |

## Column Definition

The `Column<T>` interface allows you to define how each column should be rendered:

```tsx
interface Column<T> {
  header: string;
  accessorKey: keyof T | ((row: T) => React.ReactNode);
  cell?: (row: T) => React.ReactNode;
  sortable?: boolean;
}
```

- `header`: The text to display in the column header
- `accessorKey`: The key to use to access the data in each row, or a function that returns a React node
- `cell`: Optional function to customize how the cell is rendered
- `sortable`: Whether the column can be sorted

## Action Definition

The `Action<T>` interface allows you to define actions that can be performed on each row:

```tsx
interface Action<T> {
  label: string;
  onClick: (row: T) => void;
  icon?: React.ReactNode;
  isVisible?: (row: T) => boolean;
}
```

- `label`: The text to display for the action
- `onClick`: Function to call when the action is clicked
- `icon`: Optional icon to display next to the action
- `isVisible`: Optional function to determine whether the action should be visible for a given row

## Bulk Action Definition

The `BulkAction<T>` interface allows you to define actions that can be performed on multiple selected rows:

```tsx
interface BulkAction<T> {
  label: string;
  onClick: (selectedRows: T[]) => void;
  icon?: React.ReactNode;
  isVisible?: (selectedRows: T[]) => boolean;
}
```

- `label`: The text to display for the action
- `onClick`: Function to call when the action is clicked, receives an array of selected rows
- `icon`: Optional icon to display next to the action
- `isVisible`: Optional function to determine whether the action should be visible based on the selected rows

## Checkbox Selection

The DataTable component supports checkbox selection for performing bulk actions on multiple rows. When the `selectable` prop is set to `true`, checkboxes will be displayed for each row, allowing users to select multiple rows.

### How to Use Checkbox Selection

1. Set the `selectable` prop to `true`
2. Provide an `onSelectionChange` callback to receive the selected rows
3. Define `bulkActions` to perform actions on the selected rows

```tsx
const [selectedItems, setSelectedItems] = useState<Item[]>([]);

return (
  <DataTable
    data={items}
    columns={columns}
    selectable={true}
    onSelectionChange={setSelectedItems}
    bulkActions={[
      {
        label: 'Delete Selected',
        onClick: (items) => handleDeleteItems(items),
        icon: <Trash2 className="h-4 w-4" />,
      },
    ]}
    keyExtractor={(row) => row.id}
  />
);
```

### Selection Behavior

- Clicking a checkbox selects or deselects the row
- The "Select All" checkbox in the header selects or deselects all rows on the current page
- Selected rows are highlighted with a light background color
- When rows are selected, a dropdown menu appears with the available bulk actions
- The selection state persists across pagination and sorting
- The selection is cleared when the data changes

## Examples

### Custom Cell Rendering

```tsx
const columns: Column<Client>[] = [
  {
    header: 'Name',
    accessorKey: 'name',
    sortable: true,
  },
  {
    header: 'Status',
    accessorKey: 'status',
    cell: (row) => (
      <span className={`px-2 py-1 rounded-full text-xs ${
        row.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}>
        {row.status}
      </span>
    ),
  },
];
```

### Conditional Actions

```tsx
const actions: Action<User>[] = [
  {
    label: 'Delete',
    onClick: handleDeleteUser,
    icon: <Trash2 className="h-4 w-4" />,
    isVisible: (user) => {
      // Only show delete option for non-admin users
      return user.role !== 'admin';
    },
  },
];
```

### Row Click Handler

```tsx
<DataTable
  data={invoices}
  columns={columns}
  onRowClick={(invoice) => navigate(`/invoices/${invoice.id}`)}
  keyExtractor={(row) => row.id}
/>
```

### Selectable Rows with Bulk Actions

```tsx
const [selectedInvoices, setSelectedInvoices] = useState<Invoice[]>([]);

const bulkActions: BulkAction<Invoice>[] = [
  {
    label: 'Mark as Paid',
    onClick: (invoices) => handleMarkAsPaid(invoices),
    icon: <CheckCircle className="h-4 w-4" />,
    isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'paid'),
  },
  {
    label: 'Delete Selected',
    onClick: (invoices) => handleDeleteInvoices(invoices),
    icon: <Trash2 className="h-4 w-4" />,
  },
];

return (
  <DataTable
    data={invoices}
    columns={columns}
    actions={actions}
    bulkActions={bulkActions}
    selectable={true}
    onSelectionChange={setSelectedInvoices}
    keyExtractor={(row) => row.id}
  />
);
```

### Invoices List Example

Here's a complete example of how to use the DataTable component for the invoices list:

```tsx
// Define columns for the DataTable
const columns: Column<Invoice>[] = [
  {
    header: 'N°',
    accessorKey: 'number',
    sortable: true,
  },
  {
    header: 'Date',
    accessorKey: 'date',
    cell: (row) => new Date(row.date).toLocaleDateString('fr-FR'),
    sortable: true,
  },
  {
    header: 'Client',
    accessorKey: 'clientId',
    cell: (row) => {
      const client = clients.find(c => c.id === row.clientId);
      return client ? client.name : 'Client inconnu';
    },
    sortable: true,
  },
  {
    header: 'Statut',
    accessorKey: 'status',
    cell: (row) => <DocumentStatusBadge type="invoice" status={row.status} />,
    sortable: true,
  },
  {
    header: 'Montant HT',
    accessorKey: 'totalHT',
    cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalHT),
    sortable: true,
  },
  {
    header: 'Montant TTC',
    accessorKey: 'totalTTC',
    cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalTTC),
    sortable: true,
  },
];

// Define actions for the DataTable
const actions: Action<Invoice>[] = [
  {
    label: 'Voir',
    onClick: (invoice) => handleViewInvoice(invoice.id),
    icon: <Eye className="h-4 w-4" />,
  },
  {
    label: 'Archiver',
    onClick: handleArchiveInvoice,
    icon: <Archive className="h-4 w-4" />,
  },
];

// Define bulk actions for the DataTable
const bulkActions: BulkAction<Invoice>[] = [
  {
    label: 'Marquer comme payées',
    onClick: handleMarkAsPaid,
    icon: <CheckCircle className="h-4 w-4" />,
    isVisible: (invoices) => invoices.some(invoice => invoice.status !== 'paid'),
  },
  {
    label: 'Télécharger PDFs',
    onClick: handleDownloadPdfs,
    icon: <Download className="h-4 w-4" />,
  },
];

// In your component
return (
  <DataTable
    data={filteredInvoices}
    columns={columns}
    actions={actions}
    bulkActions={bulkActions}
    isLoading={isGeneratingPdfs}
    searchable={true}
    searchPlaceholder="Rechercher par client ou numéro de facture..."
    pagination={true}
    pageSize={10}
    keyExtractor={(row) => row.id}
    selectable={true}
    onSelectionChange={setSelectedInvoices}
    onRowClick={(invoice) => handleViewInvoice(invoice.id)}
  />
);
```

### Quotes List Example

Here's a complete example of how to use the DataTable component for the quotes list:

```tsx
// Define columns for the DataTable
const columns: Column<Quote>[] = [
  {
    header: 'N°',
    accessorKey: 'number',
    sortable: true,
  },
  {
    header: 'Date',
    accessorKey: 'date',
    cell: (row) => new Date(row.date).toLocaleDateString('fr-FR'),
    sortable: true,
  },
  {
    header: 'Client',
    accessorKey: 'clientId',
    cell: (row) => {
      const client = clients.find(c => c.id === row.clientId);
      return client ? client.name : 'Client inconnu';
    },
    sortable: true,
  },
  {
    header: 'Statut',
    accessorKey: 'status',
    cell: (row) => <DocumentStatusBadge type="quote" status={row.status} />,
    sortable: true,
  },
  {
    header: 'Montant HT',
    accessorKey: 'totalHT',
    cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalHT),
    sortable: true,
  },
  {
    header: 'Montant TTC',
    accessorKey: 'totalTTC',
    cell: (row) => new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(row.totalTTC),
    sortable: true,
  },
];

// Define actions for the DataTable
const actions: Action<Quote>[] = [
  {
    label: 'Voir',
    onClick: (quote) => handleViewQuote(quote.id),
    icon: <Eye className="h-4 w-4" />,
  },
  {
    label: 'Créer Facture',
    onClick: (quote) => handleCreateInvoice(quote.id),
    icon: <FileText className="h-4 w-4" />,
  },
  {
    label: 'Archiver',
    onClick: handleArchiveQuote,
    icon: <Archive className="h-4 w-4" />,
  },
];

// Define bulk actions for the DataTable
const bulkActions: BulkAction<Quote>[] = [
  {
    label: 'Marquer comme acceptés',
    onClick: handleMarkAsAccepted,
    icon: <CheckCircle className="h-4 w-4" />,
    isVisible: (quotes) => quotes.some(quote => quote.status !== 'accepted'),
  },
  {
    label: 'Télécharger PDFs',
    onClick: handleDownloadPdfs,
    icon: <Download className="h-4 w-4" />,
  },
];

// In your component
return (
  <DataTable
    data={filteredQuotes}
    columns={columns}
    actions={actions}
    bulkActions={bulkActions}
    isLoading={isGeneratingPdfs}
    searchable={true}
    searchPlaceholder="Rechercher par client ou numéro de devis..."
    pagination={true}
    pageSize={10}
    keyExtractor={(row) => row.id}
    selectable={true}
    onSelectionChange={setSelectedQuotes}
    onRowClick={(quote) => handleViewQuote(quote.id)}
  />
);
```

## Troubleshooting

### Checkbox Selection Not Working

If checkbox selection is not working properly, check the following:

1. Make sure you're providing a unique `keyExtractor` function that returns a stable identifier for each row
2. Ensure that the `selectable` prop is set to `true`
3. Verify that the `onSelectionChange` callback is correctly handling the selected rows
4. Check that your component is correctly updating its state when the selection changes

#### Checkboxes Getting Unselected Immediately

If checkboxes are getting unselected immediately after selection, it could be due to one of these issues:

1. **State Management**: Ensure that the state for selected rows is properly maintained in your component. The DataTable component uses a record of IDs to boolean values to track selection.

2. **Key Extraction**: Make sure your `keyExtractor` function returns consistent, unique identifiers for each row. If the keys change between renders, the selection state will be lost.

3. **Component Re-rendering**: If your component is re-rendering frequently, it might be resetting the selection state. Use the React DevTools to check for unnecessary re-renders.

4. **Data Changes**: The DataTable component is designed to maintain selection state even when data changes, but it will reset selection if the data changes completely (e.g., if you switch to a different dataset).

#### Infinite Loops with Selection State

If you're experiencing infinite loops with the selection state (continuous console logs or re-renders), check the following:

1. **Avoid Debug Logging in useEffect**: If you're logging the selected rows in a `useEffect` hook that depends on the selection state, and also logging in the `onSelectionChange` callback, you'll create an infinite loop. Remove any debug logging that watches the selection state.

```tsx
// This will cause an infinite loop
useEffect(() => {
  console.log('Selected rows:', selectedRows);
}, [selectedRows]);

// ...

<DataTable
  // ...
  onSelectionChange={(rows) => {
    console.log('Selection changed:', rows);
    setSelectedRows(rows);
  }}
/>
```

2. **Direct State Updates**: Always use the state setter function directly for the `onSelectionChange` prop, rather than wrapping it in another function that might cause re-renders:

```tsx
// Good - direct state update
<DataTable
  // ...
  onSelectionChange={setSelectedRows}
/>

// Avoid - unnecessary wrapper function
<DataTable
  // ...
  onSelectionChange={(rows) => setSelectedRows(rows)}
/>
```

3. **Memoize Complex Functions**: If you need to perform additional operations in the `onSelectionChange` callback, consider using `useCallback` to memoize the function:

```tsx
const handleSelectionChange = useCallback((rows) => {
  // Additional operations...
  setSelectedRows(rows);
}, [/* dependencies */]);

// ...

<DataTable
  // ...
  onSelectionChange={handleSelectionChange}
/>
```

### Bulk Actions Not Appearing

If bulk actions are not appearing when rows are selected, check the following:

1. Make sure you've defined `bulkActions` correctly
2. Verify that the `isVisible` function (if provided) is returning `true` for the current selection
3. Ensure that the selection state is being updated correctly

## Migrating Existing Tables

To migrate an existing table to use the DataTable component:

1. Define your columns using the `Column<T>` interface
2. Define your actions using the `Action<T>` interface
3. Define bulk actions using the `BulkAction<T>` interface if you need selection functionality
4. Replace your existing table with the DataTable component
5. Remove any custom search, sort, or pagination logic as it's handled by the DataTable component

## Styling

The DataTable component uses the same styling as the existing table components in the application. You can customize the appearance by modifying the component or by passing additional className props to the container elements. 