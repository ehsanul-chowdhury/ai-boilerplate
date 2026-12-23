# Generic UI Components Guide

Guide to the reusable UI components in the web app.

## Overview

This boilerplate includes production-ready, generic UI components built on top of shadcn/ui primitives. All components are:
- **Type-safe** with TypeScript
- **Accessible** following WCAG guidelines
- **Customizable** via className props
- **Responsive** and mobile-friendly
- **Dark mode** compatible

---

## Table of Contents

1. [DataTable](#datatable) - Table with pagination, sorting, filtering
2. [Empty States](#empty-states) - No data, no results, error states
3. [Error Boundary](#error-boundary) - Graceful error handling
4. [Loading Components](#loading-components) - Spinners, skeletons, overlays
5. [Toast Notifications](#toast-notifications) - User feedback (already wired)

---

## DataTable

**File:** `components/ui/data-table.tsx`

Full-featured table component with built-in pagination, sorting, and loading states.

### Features

- ✅ Pagination controls (first, prev, next, last)
- ✅ Column sorting (asc/desc)
- ✅ Loading skeleton
- ✅ Empty state integration
- ✅ Row click handlers
- ✅ Custom cell renderers
- ✅ Responsive layout

### Basic Usage

```tsx
import { DataTable } from "@/components/ui/data-table"

const columns = [
  {
    id: "name",
    header: "Name",
    accessorKey: "name",
    sortable: true,
  },
  {
    id: "email",
    header: "Email",
    accessorKey: "email",
  },
  {
    id: "role",
    header: "Role",
    cell: (row) => <Badge>{row.role}</Badge>,
  },
]

function UsersTable() {
  const [data, setData] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  })

  return (
    <DataTable
      columns={columns}
      data={data}
      pagination={pagination}
      onPageChange={(page) => fetchData(page)}
      onSort={(columnId, direction) => sortData(columnId, direction)}
      loading={isLoading}
    />
  )
}
```

### Column Definition

```tsx
interface Column<T> {
  id: string                        // Unique identifier
  header: string | React.ReactNode  // Column header
  accessorKey?: keyof T             // Direct object key access
  cell?: (row: T) => React.ReactNode // Custom cell renderer
  sortable?: boolean                // Enable sorting
  className?: string                // Column styling
}
```

### Pagination Meta

```tsx
interface PaginationMeta {
  page: number        // Current page (1-indexed)
  limit: number       // Items per page
  total: number       // Total items
  totalPages: number  // Total pages
}
```

### Advanced Example: Organizations Table

```tsx
const columns = [
  {
    id: "name",
    header: "Organization",
    accessorKey: "name",
    sortable: true,
    cell: (org) => (
      <div className="flex items-center gap-2">
        <Avatar>
          <AvatarFallback>{org.name[0]}</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-medium">{org.name}</div>
          <div className="text-sm text-muted-foreground">{org.slug}</div>
        </div>
      </div>
    ),
  },
  {
    id: "members",
    header: "Members",
    cell: (org) => <Badge variant="secondary">{org.memberCount}</Badge>,
  },
  {
    id: "plan",
    header: "Plan",
    cell: (org) => (
      <Badge variant={org.plan === "pro" ? "default" : "outline"}>
        {org.plan}
      </Badge>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: (org) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Edit</DropdownMenuItem>
          <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
]

<DataTable
  columns={columns}
  data={organizations}
  pagination={pagination}
  onPageChange={setPage}
  onRowClick={(org) => router.push(`/organizations/${org.id}`)}
  rowClassName={(org) => org.plan === "pro" && "bg-accent/50"}
/>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `columns` | `Column<T>[]` | required | Column definitions |
| `data` | `T[]` | required | Table data |
| `loading` | `boolean` | `false` | Show loading skeleton |
| `pagination` | `PaginationMeta` | - | Pagination state |
| `onPageChange` | `(page: number) => void` | - | Page change handler |
| `onSort` | `(columnId, direction) => void` | - | Sort handler |
| `sortBy` | `string` | - | Current sort column |
| `sortOrder` | `"asc" \| "desc"` | `"asc"` | Current sort direction |
| `emptyMessage` | `string` | "No data available" | Empty state message |
| `onRowClick` | `(row: T) => void` | - | Row click handler |
| `rowClassName` | `string \| (row) => string` | - | Row styling |

---

## Empty States

**File:** `components/ui/empty-state.tsx`

Generic empty state components for various scenarios.

### EmptyState (Generic)

```tsx
import { EmptyState } from "@/components/ui/empty-state"

<EmptyState
  icon={<UsersIcon className="h-6 w-6" />}
  title="No members yet"
  description="Get started by inviting your first team member"
  action={{
    label: "Invite member",
    onClick: () => openInviteModal(),
  }}
/>
```

### Preset Variants

#### EmptyStateNoData

For empty lists/tables when starting fresh:

```tsx
import { EmptyStateNoData } from "@/components/ui/empty-state"

<EmptyStateNoData
  title="No organizations yet"
  description="Create your first organization to get started"
  action={{
    label: "Create organization",
    onClick: () => openCreateModal(),
  }}
/>
```

#### EmptyStateNoResults

For empty search/filter results:

```tsx
import { EmptyStateNoResults } from "@/components/ui/empty-state"

<EmptyStateNoResults
  description="Try adjusting your search or filter"
/>
```

#### EmptyStateError

For error states:

```tsx
import { EmptyStateError } from "@/components/ui/empty-state"

<EmptyStateError
  title="Failed to load data"
  description="An error occurred while loading organizations"
  action={{
    label: "Try again",
    onClick: () => refetch(),
  }}
/>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `React.ReactNode` | `<InboxIcon />` | Icon to display |
| `title` | `string` | required | Main heading |
| `description` | `string` | - | Descriptive text |
| `action` | `{ label, onClick }` | - | Call-to-action button |
| `className` | `string` | - | Custom styling |

---

## Error Boundary

**File:** `components/ui/error-boundary.tsx`

Gracefully handle runtime errors in React components.

### Basic Usage

```tsx
import { ErrorBoundary } from "@/components/ui/error-boundary"

function App() {
  return (
    <ErrorBoundary>
      <YourComponent />
    </ErrorBoundary>
  )
}
```

### Custom Fallback

```tsx
<ErrorBoundary
  fallback={
    <div className="p-4 text-center">
      <h2>Oops! Something went wrong</h2>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </div>
  }
>
  <YourComponent />
</ErrorBoundary>
```

### With Error Logging

```tsx
<ErrorBoundary
  onError={(error, errorInfo) => {
    // Log to error tracking service
    console.error("Error caught:", error, errorInfo)
    // Sentry.captureException(error)
  }}
>
  <YourComponent />
</ErrorBoundary>
```

### HOC Pattern

```tsx
import { withErrorBoundary } from "@/components/ui/error-boundary"

const SafeComponent = withErrorBoundary(MyComponent)
```

### Hook-based Error Handling

For functional components:

```tsx
import { useErrorHandler } from "@/components/ui/error-boundary"

function MyComponent() {
  const handleError = useErrorHandler()

  const fetchData = async () => {
    try {
      const data = await api.get("/data")
    } catch (error) {
      handleError(error) // Triggers error boundary
    }
  }
}
```

---

## Loading Components

**File:** `components/ui/loading.tsx`

Various loading states and utilities.

### Spinner

Simple loading spinner:

```tsx
import { Spinner } from "@/components/ui/loading"

<Spinner size="md" />
<Spinner size="sm" className="text-primary" />
<Spinner size="lg" />
```

### LoadingOverlay

Full-page or container overlay:

```tsx
import { LoadingOverlay } from "@/components/ui/loading"

<div className="relative min-h-[400px]">
  <YourContent />
  <LoadingOverlay visible={isLoading} message="Loading data..." />
</div>
```

### PageLoader

Centered page loader:

```tsx
import { PageLoader } from "@/components/ui/loading"

function MyPage() {
  if (isLoading) {
    return <PageLoader message="Loading organizations..." />
  }

  return <YourContent />
}
```

### LoadingDots

Animated dots (great for inline loading):

```tsx
import { LoadingDots } from "@/components/ui/loading"

<Button disabled>
  Processing <LoadingDots />
</Button>
```

### Skeleton Components

#### LoadingSkeleton (Generic)

```tsx
import { LoadingSkeleton } from "@/components/ui/loading"

<LoadingSkeleton rows={5} />
```

#### LoadingCard

Dashboard widget skeleton:

```tsx
import { LoadingCard } from "@/components/ui/loading"

<div className="grid grid-cols-3 gap-4">
  <LoadingCard />
  <LoadingCard />
  <LoadingCard />
</div>
```

#### LoadingList

List/table skeleton:

```tsx
import { LoadingList } from "@/components/ui/loading"

{isLoading ? <LoadingList rows={10} /> : <DataTable ... />}
```

#### LoadingForm

Form skeleton:

```tsx
import { LoadingForm } from "@/components/ui/loading"

{isLoading ? <LoadingForm /> : <YourForm />}
```

### useLoading Hook

Manage loading state:

```tsx
import { useLoading } from "@/components/ui/loading"

function MyComponent() {
  const { isLoading, startLoading, stopLoading } = useLoading()

  const fetchData = async () => {
    startLoading()
    try {
      await api.get("/data")
    } finally {
      stopLoading()
    }
  }

  return <Spinner visible={isLoading} />
}
```

### withLoading Utility

Wrap async functions:

```tsx
import { withLoading, useLoading } from "@/components/ui/loading"

function MyComponent() {
  const { isLoading, setIsLoading } = useLoading()

  const fetchData = withLoading(
    async () => {
      const data = await api.get("/data")
      return data
    },
    setIsLoading
  )

  return (
    <div>
      {isLoading && <Spinner />}
      <Button onClick={fetchData}>Fetch</Button>
    </div>
  )
}
```

---

## Toast Notifications

**File:** `components/ui/toast.tsx` (already included)

Toast system using Base UI.

### Setup

Wrap your app with `Toaster`:

```tsx
// app/layout.tsx
import { Toaster } from "@/components/ui/toast"

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <Toaster />
        {children}
      </body>
    </html>
  )
}
```

### Usage

```tsx
import { toast, useToastManager } from "@/components/ui/toast"

function MyComponent() {
  const toastManager = useToastManager()

  const showToast = () => {
    toastManager.show("User updated successfully", {
      type: "success",
      duration: 3000,
    })
  }

  return <Button onClick={showToast}>Save</Button>
}
```

### Toast Types

```tsx
// Success
toastManager.show("Changes saved!", { type: "success" })

// Error
toastManager.show("Failed to save", { type: "error" })

// Warning
toastManager.show("Please review your changes", { type: "warning" })

// Info
toastManager.show("New feature available", { type: "info" })

// Loading
toastManager.show("Processing...", { type: "loading" })
```

### With Actions

```tsx
toastManager.show("File uploaded", {
  type: "success",
  action: {
    label: "View",
    onClick: () => router.push("/files"),
  },
})
```

---

## Best Practices

### 1. Loading States

Always show loading feedback:

```tsx
function OrganizationsList() {
  const { data, isLoading } = useQuery(["organizations"], fetchOrgs)

  if (isLoading) {
    return <LoadingList rows={5} />
  }

  if (data.length === 0) {
    return <EmptyStateNoData title="No organizations" />
  }

  return <DataTable columns={columns} data={data} />
}
```

### 2. Error Handling

Wrap critical sections:

```tsx
<ErrorBoundary onError={(error) => logToSentry(error)}>
  <CriticalFeature />
</ErrorBoundary>
```

### 3. Empty States

Provide clear next actions:

```tsx
<EmptyStateNoData
  title="No members yet"
  description="Invite team members to collaborate"
  action={{
    label: "Invite member",
    onClick: openInviteModal,
  }}
/>
```

### 4. Toast Feedback

Confirm user actions:

```tsx
const handleDelete = async () => {
  try {
    await api.delete(`/orgs/${orgId}`)
    toast.show("Organization deleted", { type: "success" })
    router.push("/dashboard")
  } catch (error) {
    toast.show("Failed to delete", { type: "error" })
  }
}
```

### 5. Pagination

Always include pagination meta:

```tsx
const { data } = await api.get("/organizations", {
  params: { page: 1, limit: 20 },
})

// Backend response:
{
  "organizations": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "totalPages": 8
  }
}
```

---

## Examples

### Complete CRUD List Page

```tsx
"use client"

import { useState } from "react"
import { DataTable } from "@/components/ui/data-table"
import { EmptyStateNoData } from "@/components/ui/empty-state"
import { LoadingList } from "@/components/ui/loading"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { toast } from "@/components/ui/toast"

export default function OrganizationsPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useOrganizations(page)

  const columns = [
    { id: "name", header: "Name", accessorKey: "name", sortable: true },
    { id: "members", header: "Members", cell: (org) => org.memberCount },
  ]

  if (error) {
    return (
      <EmptyStateError
        description="Failed to load organizations"
        action={{ label: "Try again", onClick: () => refetch() }}
      />
    )
  }

  if (isLoading) {
    return <LoadingList rows={10} />
  }

  if (!data.organizations.length) {
    return (
      <EmptyStateNoData
        title="No organizations yet"
        action={{
          label: "Create organization",
          onClick: () => router.push("/organizations/new"),
        }}
      />
    )
  }

  return (
    <ErrorBoundary>
      <DataTable
        columns={columns}
        data={data.organizations}
        pagination={data.meta}
        onPageChange={setPage}
        loading={isLoading}
      />
    </ErrorBoundary>
  )
}
```

---

## Component Checklist

When building pages, use this checklist:

- [ ] Wrap critical sections with `<ErrorBoundary>`
- [ ] Show loading state with skeleton/spinner
- [ ] Handle empty state with `<EmptyState>`
- [ ] Provide pagination for lists
- [ ] Show toast feedback for user actions
- [ ] Add loading overlay for async operations
- [ ] Include "Try again" action for errors

---

## Related Documentation

- [Pagination Backend](./pagination-guide.md) - Backend pagination utilities
- [shadcn/ui Components](https://ui.shadcn.com) - Primitive components
- [Base UI Toast](https://base-ui.com/components/toast) - Toast documentation

---

**Feature 7: Generic UI Components**
