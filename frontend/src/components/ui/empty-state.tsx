"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { InboxIcon } from "lucide-react"

export interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center animate-in fade-in-50",
        className
      )}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        {icon || <InboxIcon className="h-6 w-6 text-muted-foreground" />}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          {description}
        </p>
      )}
      {action && (
        <Button onClick={action.onClick} className="mt-6">
          {action.label}
        </Button>
      )}
    </div>
  )
}

// Preset variants for common use cases
export function EmptyStateNoData({
  title = "No data found",
  description = "Get started by creating your first item",
  action,
  className,
}: Partial<EmptyStateProps>) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={action}
      className={className}
    />
  )
}

export function EmptyStateNoResults({
  title = "No results found",
  description = "Try adjusting your search or filter to find what you're looking for",
  action,
  className,
}: Partial<EmptyStateProps>) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={action}
      className={className}
    />
  )
}

export function EmptyStateError({
  title = "Something went wrong",
  description = "We couldn't load the data. Please try again",
  action = {
    label: "Try again",
    onClick: () => window.location.reload(),
  },
  className,
}: Partial<EmptyStateProps>) {
  return (
    <EmptyState
      title={title}
      description={description}
      action={action}
      className={className}
    />
  )
}
