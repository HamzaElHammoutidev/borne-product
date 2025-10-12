# Invoice Features

This directory contains invoice-related components and features.

## InvoiceFormWizard

A comprehensive multi-step form wizard component for invoice creation and management.

### Features

- **Multi-step Navigation**: Step-by-step form progression with visual indicators
- **Progress Tracking**: Integrated progress bar showing completion status
- **Step Management**: Navigate between steps with validation
- **Accessibility**: Full ARIA support and keyboard navigation
- **Customization**: Flexible step titles and content
- **Loading States**: Built-in loading and transition states
- **TypeScript**: Full type safety with comprehensive interfaces

### Usage

```tsx
import { InvoiceFormWizard } from '@/features/invoices/InvoiceFormWizard';

// Basic usage
<InvoiceFormWizard
  totalSteps={4}
  currentStep={0}
  stepTitles={['Step 1', 'Step 2', 'Step 3', 'Step 4']}
  onStepChange={(step) => setCurrentStep(step)}
  onComplete={() => console.log('Wizard completed!')}
>
  {/* Step content */}
</InvoiceFormWizard>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `totalSteps` | `number` | - | Total number of steps in the wizard |
| `currentStep` | `number` | - | Current step (0-based index) |
| `isLoading` | `boolean` | `false` | Whether the wizard is in a loading state |
| `stepTitles` | `string[]` | `[]` | Custom step titles |
| `onStepChange` | `(step: number) => void` | - | Callback when step changes |
| `onComplete` | `() => void` | - | Callback when wizard is completed |
| `className` | `string` | - | Custom CSS class |
| `children` | `React.ReactNode` | - | Step content to render |

### Step Navigation

The wizard provides several ways to navigate between steps:

1. **Programmatic**: Use the `onStepChange` callback
2. **Step Indicators**: Click on step indicators to jump to specific steps
3. **Navigation Buttons**: Previous/Next buttons for sequential navigation

### Styling

The component includes comprehensive CSS with:
- Responsive design for mobile and desktop
- Dark mode support
- High contrast mode support
- Reduced motion support
- Focus states for accessibility
- Smooth transitions and animations

### Examples

#### Basic Wizard
```tsx
const [currentStep, setCurrentStep] = useState(0);

<InvoiceFormWizard
  totalSteps={3}
  currentStep={currentStep}
  onStepChange={setCurrentStep}
  onComplete={() => alert('Done!')}
>
  <div>Step {currentStep + 1} content</div>
</InvoiceFormWizard>
```

#### Wizard with Custom Step Titles
```tsx
<InvoiceFormWizard
  totalSteps={4}
  currentStep={currentStep}
  stepTitles={[
    'Customer Information',
    'Invoice Details',
    'Items & Pricing',
    'Review & Submit'
  ]}
  onStepChange={setCurrentStep}
  onComplete={handleComplete}
>
  {/* Step content based on currentStep */}
</InvoiceFormWizard>
```

#### Loading State
```tsx
<InvoiceFormWizard
  totalSteps={3}
  currentStep={currentStep}
  isLoading={isSubmitting}
  onStepChange={setCurrentStep}
>
  {/* Content */}
</InvoiceFormWizard>
```

## File Structure

```
src/features/invoices/
├── InvoiceFormWizard.tsx        # Main wizard component
├── InvoiceFormWizard.css        # Component styles
├── InvoiceFormWizardExample.tsx # Usage example
├── index.ts                     # Export file
└── README.md                    # This documentation
```

## Integration with Progress Component

The `InvoiceFormWizard` uses the `@/components/ui/progress` component internally to display progress. This provides a consistent progress indication across the application.

The progress component is automatically configured with:
- Current step percentage calculation
- Animated progress updates
- Accessibility labels
- Responsive design