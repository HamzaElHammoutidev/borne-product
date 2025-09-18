# BizSecure Portal Web Client

## Overview
Modern React application built with TypeScript, implementing feature-based architecture for the BizSecure Portal invoice management system.

## Architecture

This application follows feature-based architecture with clean separation of concerns:

```
src/
├── app/                           # Application-level configuration
│   ├── providers/                 # Global providers (Auth, Query, Theme)
│   ├── router/                    # Routing configuration and guards
│   ├── store/                     # Global state management (if needed)
│   ├── App.tsx                    # Main application component
│   ├── main.tsx                   # Application entry point
│   ├── App.css                    # Global application styles
│   └── index.css                  # Base CSS styles
├── features/                      # Feature-based organization
│   ├── authentication/           # Authentication and user management
│   ├── dashboard/                 # Dashboard and analytics
│   ├── invoices/                  # Invoice management
│   ├── clients/                   # Client management
│   ├── quotes/                    # Quote management
│   ├── products/                  # Product management (future)
│   ├── settings/                  # Application settings
│   └── shared/                    # Shared feature components
├── shared/                        # Shared application resources
│   ├── components/                # Reusable UI components
│   │   └── ui/                    # shadcn/ui components
│   ├── hooks/                     # Custom React hooks
│   ├── services/                  # API services and utilities
│   ├── types/                     # TypeScript type definitions
│   ├── utils/                     # Utility functions and helpers
│   ├── constants/                 # Application constants
│   └── translations/              # Internationalization
└── assets/                        # Static assets (images, fonts, etc.)
```

### Feature Structure
Each feature follows a consistent internal structure:

```
features/{feature-name}/
├── components/                    # Feature-specific components
├── hooks/                         # Feature-specific hooks
├── services/                      # Feature-specific API services
├── types/                         # Feature-specific types
├── utils/                         # Feature-specific utilities
├── {FeatureName}.tsx             # Main feature component/page
├── {FeatureName}Context.tsx      # Feature context (if needed)
└── index.ts                       # Feature exports
```

## Key Features

### Modern React Development
- **React 18**: Latest React features with concurrent rendering
- **TypeScript**: Type-safe development with comprehensive type coverage
- **Vite**: Fast development server and optimized production builds
- **ESLint + Prettier**: Code quality and consistent formatting

### UI/UX Excellence
- **shadcn/ui**: High-quality, accessible UI components
- **Tailwind CSS**: Utility-first styling with design system
- **Radix UI**: Unstyled, accessible UI primitives
- **Lucide React**: Beautiful, customizable icons
- **Dark/Light Theme**: System preference detection and toggle

### State Management
- **React Query**: Server state management with caching
- **React Context**: Local state management for features
- **React Hook Form**: Performant forms with validation
- **Zod**: Runtime type validation for forms and APIs

### Development Experience
- **Hot Module Replacement**: Instant feedback during development
- **TypeScript Strict Mode**: Enhanced type checking
- **Path Mapping**: Clean imports with @ aliases
- **Component Composition**: Reusable and composable components

### Testing Strategy
- **Vitest**: Fast unit testing with Jest-compatible API
- **React Testing Library**: Component testing best practices
- **Playwright**: End-to-end testing for critical user flows
- **Test Coverage**: Comprehensive coverage reporting

### Performance Optimizations
- **Code Splitting**: Automatic route-based code splitting
- **Tree Shaking**: Elimination of unused code
- **Asset Optimization**: Image and asset optimization
- **Bundle Analysis**: Webpack bundle analyzer integration

## Quick Start

### Prerequisites
- Node.js 18 or higher
- npm 9 or higher
- Modern web browser

### Development Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Environment Configuration**:
   ```bash
   # Copy environment template
   cp .env.example .env.local
   
   # Configure API endpoint
   VITE_API_URL=http://localhost:3001/api
   VITE_ENABLE_MOCK=false
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```

4. **Open Application**:
   Navigate to `http://localhost:5173`

### Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build:dev        # Build for development
npm run preview          # Preview production build

# Production
npm run build            # Build for production
npm run build:staging    # Build for staging
npm run build:production # Build for production

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint issues
npm run typecheck        # TypeScript type checking

# Testing
npm run test             # Run unit tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with coverage
npm run test:e2e         # Run end-to-end tests
npm run test:e2e:ui      # Run E2E tests with UI
npm run test:e2e:report  # Show E2E test report
```

## Feature Documentation

### Authentication
- **Login/Register**: User authentication with JWT tokens
- **Password Recovery**: Forgot password and reset functionality
- **Profile Management**: User profile updates and settings
- **Role-Based Access**: Admin, User, and Super Admin roles

### Dashboard
- **Analytics**: Business performance metrics and charts
- **Quick Actions**: Shortcuts to common tasks
- **Recent Activity**: Overview of recent invoices and quotes
- **Statistics**: Revenue, client, and document statistics

### Invoice Management
- **CRUD Operations**: Create, read, update, delete invoices
- **PDF Generation**: Professional invoice PDF exports
- **Payment Tracking**: Payment status and history
- **Number Sequences**: Automatic invoice numbering

### Client Management
- **Client Database**: Complete client information management
- **Contact Details**: Multiple contact methods per client
- **Client History**: View all documents for a specific client
- **Client Statistics**: Revenue and activity metrics

### Quote Management
- **Quote Creation**: Convert to invoices seamlessly
- **Quote Templates**: Reusable quote templates
- **Approval Workflow**: Quote approval and revision tracking
- **PDF Export**: Professional quote presentations

### Settings
- **Business Settings**: Company information and branding
- **User Preferences**: Personal settings and preferences
- **Document Settings**: Invoice and quote customization
- **System Configuration**: Application-wide settings

## Component Library

### UI Components (shadcn/ui)
All UI components are based on shadcn/ui with Tailwind CSS styling:

- **Form Controls**: Input, Select, Checkbox, Radio, Switch
- **Navigation**: Tabs, Breadcrumbs, Pagination, Menu
- **Feedback**: Toast, Alert, Progress, Skeleton
- **Overlay**: Dialog, Sheet, Popover, Tooltip
- **Data Display**: Table, Card, Badge, Avatar
- **Layout**: Separator, ScrollArea, Resizable

### Custom Components
- **DocumentTable**: Reusable table for invoices/quotes
- **DocumentStatusBadge**: Status indicators for documents
- **RoleBasedAccess**: Conditional rendering based on user roles
- **ErrorBoundary**: Error handling and recovery
- **AppLoading**: Application loading states

## Routing Structure

```
/                           # Landing page
/login                      # User authentication
/register                   # User registration
/forgot-password           # Password recovery
/reset-password            # Password reset

/dashboard                 # Main dashboard
/clients                   # Client management
/clients/:id               # Client details
/clients/new               # New client form

/invoices                  # Invoice list
/invoices/new              # New invoice form
/invoices/:id              # Invoice details
/invoices/:id/edit         # Edit invoice

/quotes                    # Quote list
/quotes/new                # New quote form
/quotes/:id                # Quote details
/quotes/:id/edit           # Edit quote

/settings                  # Application settings
/settings/business         # Business settings
/settings/profile          # User profile
/settings/numbering        # Document numbering

/admin/users               # User management (admin only)
/admin/enterprises         # Enterprise management (super admin)
```

## Environment Configuration

### Environment Variables
| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:3001/api` | `https://api.bizsecure.com/api` |
| `VITE_ENABLE_MOCK` | Enable mock data mode | `false` | `true` |
| `VITE_APP_TITLE` | Application title | `BizSecure Portal` | `My Invoice App` |
| `VITE_APP_VERSION` | Application version | From package.json | `1.0.0` |

### Build Modes
- **development**: Development build with source maps and debugging
- **staging**: Staging build with production optimizations
- **production**: Production build with full optimizations

## Performance Guidelines

### Code Splitting
- Routes are automatically code-split
- Large components should use React.lazy()
- Third-party libraries should be split when possible

### Bundle Optimization
```bash
# Analyze bundle size
npm run build
npx vite-bundle-analyzer dist
```

### Performance Monitoring
- Lighthouse CI integration
- Web Vitals tracking
- Bundle size monitoring

## Testing Guidelines

### Unit Testing
```bash
# Test file naming
ComponentName.test.tsx      # Component tests
utils.test.ts              # Utility function tests
hooks.test.ts              # Custom hook tests
```

### E2E Testing
```bash
# Test file structure
tests/e2e/auth.spec.ts     # Authentication flows
tests/e2e/invoices.spec.ts # Invoice management
tests/e2e/clients.spec.ts  # Client management
```

### Testing Best Practices
- Test user interactions, not implementation details
- Use accessible queries (getByRole, getByLabelText)
- Mock external dependencies
- Maintain test isolation

## Deployment

### Development Deployment
```bash
npm run build:dev
# Deploy dist/ folder to development server
```

### Production Deployment
```bash
npm run build:production
# Deploy dist/ folder to production server
```

### Docker Deployment
```bash
# Build container
docker build -t bizsecure/portal-web:latest .

# Run container
docker run -p 80:80 bizsecure/portal-web:latest
```

## Troubleshooting

### Common Issues

1. **Module Resolution Errors**:
   ```bash
   # Clear node_modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **TypeScript Errors**:
   ```bash
   # Run type checking
   npm run typecheck
   
   # Clear TypeScript cache
   rm -rf node_modules/.cache
   ```

3. **Build Errors**:
   ```bash
   # Clean build cache
   rm -rf dist .vite
   npm run build
   ```

### Debug Mode
```bash
# Run with debug output
DEBUG=vite:* npm run dev

# TypeScript verbose mode
npm run typecheck -- --verbose
```

## Contributing

1. Follow the established architecture patterns
2. Write comprehensive tests for new features
3. Update documentation for component changes
4. Follow TypeScript best practices
5. Use meaningful commit messages

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

This project is licensed under the MIT License - see the LICENSE file for details.
