"use client";

/**
 * @title Confirm Dialog
 * @description A global, stacked confirmation system with a promise-based API and async support.
 * @categories react, component, global
 */
import { AlertOctagon, AlertTriangle, Info, Loader2, X } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type ConfirmVariant = "warning" | "danger" | "info" | "ghost";

export interface ConfirmOptions {
  title?: string;
  body: string | React.ReactNode;
  icon?: ConfirmVariant;
  cancelText?: string;
  confirmText?: string;
  onConfirm?: () => Promise<boolean | void> | boolean | void;
  onCancel?: () => void;
  size?: "sm" | "md" | "lg";
  className?: string;
  dismissable?: boolean;
}

interface ConfirmRequest extends ConfirmOptions {
  id: string;
  resolve: (value: boolean) => void;
  isLoading?: boolean;
}

let confirmCount = 0;
const subscribers = new Set<(requests: ConfirmRequest[]) => void>();
let requests: ConfirmRequest[] = [];

const notify = () => {
  subscribers.forEach((callback) => callback([...requests]));
};

const updateLoading = (id: string, isLoading: boolean) => {
  requests = requests.map((r) => (r.id === id ? { ...r, isLoading } : r));
  notify();
};

const dismissRequest = (target: ConfirmRequest) => {
  requests = requests.filter((r) => r.id !== target.id);
  target.onCancel?.();
  target.resolve(false);
  notify();
};

export const confirmDialog = (options: ConfirmOptions): Promise<boolean> => {
  return new Promise((resolve) => {
    const id = `confirm-${confirmCount++}`;
    requests.push({
      ...options,
      id,
      resolve,
    });
    notify();
  });
};

export function ConfirmProvider({
  defaultSize = "md",
  className,
}: {
  defaultSize?: "sm" | "md" | "lg";
  className?: string;
} = {}) {
  const [activeRequests, setActiveRequests] = React.useState<ConfirmRequest[]>(
    [],
  );

  React.useEffect(() => {
    const unsubscribe = (newRequests: ConfirmRequest[]) => {
      setActiveRequests(newRequests);
    };
    subscribers.add(unsubscribe);

    return () => {
      subscribers.delete(unsubscribe);
    };
  }, []);

  React.useEffect(() => {
    if (activeRequests.length === 0) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      const top = activeRequests[activeRequests.length - 1];
      if (top && top.dismissable !== false && !top.isLoading) {
        event.preventDefault();
        dismissRequest(top);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeRequests]);

  if (activeRequests.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-100 flex items-center justify-center overscroll-contain p-4",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-background/80 transition-opacity"
        onClick={() => {
          const top = activeRequests[activeRequests.length - 1];

          if (top && top.dismissable !== false && !top.isLoading) {
            dismissRequest(top);
          }
        }}
      />

      <div className="relative flex w-full items-center justify-center">
        {activeRequests.map((request, index) => (
          <ConfirmDialog
            key={request.id}
            request={{
              ...request,
              size: request.size || defaultSize,
            }}
            index={index}
            total={activeRequests.length}
          />
        ))}
      </div>
    </div>
  );
}

function renderVariantIcon(icon?: ConfirmVariant) {
  switch (icon) {
    case "danger":
      return <AlertOctagon className="size-5" aria-hidden="true" />;
    case "info":
      return <Info className="size-5" aria-hidden="true" />;
    case "ghost":
      return null;
    default:
      return <AlertTriangle className="size-5" aria-hidden="true" />;
  }
}

function getVariantStyles(icon?: ConfirmVariant) {
  switch (icon) {
    case "danger":
      return "text-destructive bg-destructive/10";
    case "info":
      return "text-blue-700 bg-blue-50 dark:text-blue-400 dark:bg-blue-900/20";
    default:
      return "text-amber-700 bg-amber-50 dark:text-amber-400 dark:bg-amber-900/20";
  }
}

function ConfirmDialog({
  request,
  index,
  total,
}: {
  request: ConfirmRequest;
  index: number;
  total: number;
}) {
  const [isLoading, setIsLoading] = React.useState(false);
  const mountedRef = React.useRef(true);
  const titleId = React.useId();
  const bodyId = React.useId();

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isTop = index === total - 1;
  const offset = (total - 1 - index) * 12;
  const scale = 1 - (total - 1 - index) * 0.05;
  const opacity = 1 - (total - 1 - index) * 0.3;

  const handleConfirm = async () => {
    if (isLoading) {
      return;
    }

    if (request.onConfirm) {
      setIsLoading(true);
      updateLoading(request.id, true);

      try {
        const result = await request.onConfirm();

        if (result === false) {
          if (mountedRef.current) {
            setIsLoading(false);
          }
          updateLoading(request.id, false);
          return;
        }
      } catch (error) {
        if (mountedRef.current) {
          setIsLoading(false);
        }
        updateLoading(request.id, false);
        console.error(error);
        return;
      }
    }

    requests = requests.filter((r) => r.id !== request.id);
    request.resolve(true);
    notify();
  };

  const handleCancel = () => {
    if (isLoading) {
      return;
    }

    dismissRequest(request);
  };

  const variantIcon = renderVariantIcon(request.icon);
  const variantStyles = getVariantStyles(request.icon);
  const buttonSize =
    request.size === "sm" ? "sm" : request.size === "lg" ? "lg" : "default";

  return (
    <Card
      role={isTop ? "dialog" : undefined}
      aria-modal={isTop ? true : undefined}
      aria-labelledby={isTop && request.title ? titleId : undefined}
      aria-describedby={isTop ? bodyId : undefined}
      aria-hidden={!isTop || undefined}
      className={cn(
        "absolute border border-border shadow-lg transition-[transform,opacity] duration-200 ease-out",
        request.size === "sm" && "p-4",
        (request.size === "md" || !request.size) && "p-6",
        request.size === "lg" && "p-8",
        !isTop && "pointer-events-none",
        request.className ||
          cn(
            "w-full",
            request.size === "sm" && "max-w-sm",
            (request.size === "md" || !request.size) && "max-w-md",
            request.size === "lg" && "max-w-lg",
          ),
      )}
      style={{
        transform: `translateY(${offset}px) scale(${scale})`,
        opacity,
        zIndex: index,
      }}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-4">
          {variantIcon && (
            <div
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                variantStyles,
              )}
            >
              {variantIcon}
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {request.title && (
              <h3
                id={titleId}
                className={cn(
                  "leading-none font-bold tracking-tight",
                  request.size === "sm" ? "text-base" : "text-lg",
                )}
              >
                {request.title}
              </h3>
            )}
            <div
              id={bodyId}
              className={cn(
                "leading-relaxed text-muted-foreground",
                request.size === "sm" ? "text-xs" : "text-sm",
              )}
            >
              {request.body}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            className="-mt-2 -mr-2 size-7 opacity-60 hover:opacity-100"
            onClick={handleCancel}
            disabled={isLoading}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size={buttonSize}
            onClick={handleCancel}
            disabled={isLoading}
            className="rounded-lg font-medium"
          >
            {request.cancelText || "Cancel"}
          </Button>
          <Button
            type="button"
            variant={request.icon === "danger" ? "destructive" : "default"}
            size={buttonSize}
            onClick={() => {
              void handleConfirm();
            }}
            disabled={isLoading}
            className={cn(
              "min-w-[80px] rounded-lg border font-semibold",
              request.icon === "danger"
                ? "border-destructive/30"
                : "border-primary/30",
            )}
          >
            {isLoading ? (
              <>
                <Loader2
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span className="sr-only">Processing…</span>
              </>
            ) : (
              request.confirmText || "Confirm"
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
