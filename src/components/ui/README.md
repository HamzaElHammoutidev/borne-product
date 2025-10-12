# UI Components

This directory contains reusable UI components for the billing application.

## Progress Component

A comprehensive progress bar component with enterprise-level features.

### Features

- **Multiple Variants**: Default, success, warning, error, and info color schemes
- **Size Options**: Small, medium, and large sizes
- **Accessibility**: Full ARIA support and keyboard navigation
- **Animations**: Smooth transitions and striped animations
- **Customization**: Extensive styling options and custom CSS support
- **TypeScript**: Full type safety with comprehensive interfaces

### Usage

```tsx
import { Progress } from '@/components/ui/progress';

// Basic usage
<Progress value={75} />

// With all options
<Progress
  value={60}
  max={100}
  size="lg"
  variant="success"
  showPercentage={true}
  label="Upload Progress"
  animated={true}
  striped={true}
  aria-label="File upload progress"
/>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `number` | - | Current progress value (0-100) |
| `max` | `number` | `100` | Maximum value |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size variant |
| `variant` | `'default' \| 'success' \| 'warning' \| 'error' \| 'info'` | `'default'` | Color variant |
| `showPercentage` | `boolean` | `false` | Show percentage text |
| `label` | `string` | - | Label text |
| `animated` | `boolean` | `false` | Enable animations |
| `striped` | `boolean` | `false` | Show striped pattern |
| `className` | `string` | - | Custom CSS class |
| `style` | `React.CSSProperties` | - | Custom styles |
| `aria-label` | `string` | - | ARIA label for accessibility |
| `aria-describedby` | `string` | - | ARIA describedby for accessibility |

### Styling

The component includes comprehensive CSS with:
- Responsive design
- Dark mode support
- High contrast mode support
- Reduced motion support
- Focus states for accessibility

### Examples

#### Basic Progress Bar
```tsx
<Progress value={50} />
```

#### Success Progress with Label
```tsx
<Progress
  value={100}
  variant="success"
  label="Completed"
  showPercentage={true}
/>
```

#### Animated Striped Progress
```tsx
<Progress
  value={75}
  animated={true}
  striped={true}
  variant="info"
  showPercentage={true}
/>
```

## File Structure

```
src/components/ui/
├── progress.tsx          # Main component
├── progress.css          # Component styles
├── index.ts             # Export file
└── README.md            # This documentation
```