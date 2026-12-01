"use client";

/**
 * @title Permission Guard
 * @description Role-based access control and wildcard permission gating components.
 * @categories react, component
 */
import { Lock } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export type PermissionKey = string;

export interface PermissionContextValue {
  user: unknown;
  permissions: string[];
  roles: string[];
  hasPermission: (permission: PermissionKey | (string & {})) => boolean;
  hasRole: (role: string | string[], match?: "any" | "all") => boolean;
}

export interface PermissionProviderProps {
  children: React.ReactNode;
  user?: unknown;
  permissions?: string[];
  roles?: string[];
}

export interface GuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  mode?: "hide" | "disable" | "blur";
  className?: string;
}

export interface CanProps extends GuardProps {
  permission: PermissionKey | (string & {});
}

export interface RoleGuardProps extends GuardProps {
  roles: string | string[];
  match?: "any" | "all";
}

interface GuardableChildProps {
  className?: string;
  disabled?: boolean;
  "aria-disabled"?: boolean;
}

const FALLBACK_PERMISSION_CONTEXT: PermissionContextValue = {
  user: null,
  permissions: [],
  roles: [],
  hasPermission: () => false,
  hasRole: () => false,
};

const PermissionContext = React.createContext<
  PermissionContextValue | undefined
>(undefined);

export function PermissionProvider({
  children,
  user,
  permissions: initialPermissions = [],
  roles: initialRoles = [],
}: PermissionProviderProps) {
  const permissions = React.useMemo(() => {
    const rawPerms = Array.isArray(initialPermissions)
      ? initialPermissions
      : [];

    return Array.from(new Set(rawPerms.map((p) => String(p).toLowerCase())));
  }, [initialPermissions]);

  // Pre-compile wildcard patterns once per permission list change rather than on every check
  const compiledPermissions = React.useMemo(() => {
    return permissions.map((pattern) => {
      if (
        pattern === "*" ||
        (!pattern.includes("*") && !pattern.includes("?"))
      ) {
        return { pattern, regex: null };
      }

      try {
        const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");
        const regexStr =
          "^" + escaped.replace(/\*/g, ".*").replace(/\?/g, ".") + "$";

        return { pattern, regex: new RegExp(regexStr) };
      } catch {
        return { pattern, regex: null };
      }
    });
  }, [permissions]);

  const roles = React.useMemo(() => {
    const rawRoles = Array.isArray(initialRoles) ? initialRoles : [];

    return Array.from(new Set(rawRoles.map((r) => String(r).toLowerCase())));
  }, [initialRoles]);

  const hasPermission = React.useCallback(
    (permission: PermissionKey | (string & {})) => {
      const target = permission.toLowerCase();

      return compiledPermissions.some(({ pattern, regex }) => {
        if (pattern === "*") return true;
        if (pattern === target) return true;
        return regex ? regex.test(target) : false;
      });
    },
    [compiledPermissions],
  );

  const hasRole = React.useCallback(
    (inputRole: string | string[], match: "any" | "all" = "any") => {
      const required = (
        Array.isArray(inputRole) ? inputRole : [inputRole]
      ).map((r) => r.toLowerCase());

      if (required.length === 0) {
        return true;
      }

      if (match === "all") {
        return required.every((r) => roles.includes(r));
      }

      return required.some((r) => roles.includes(r));
    },
    [roles],
  );

  const contextValue = React.useMemo(
    () => ({
      user: user ?? null,
      permissions,
      roles,
      hasPermission,
      hasRole,
    }),
    [user, permissions, roles, hasPermission, hasRole],
  );

  return (
    <PermissionContext.Provider value={contextValue}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermission(): PermissionContextValue {
  const context = React.useContext(PermissionContext);
  return context ?? FALLBACK_PERMISSION_CONTEXT;
}

function GuardedOverlay({
  mode,
  children,
  fallback,
  requirementLabel,
  requirementValue,
  className,
}: {
  mode: "hide" | "disable" | "blur";
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requirementLabel: string;
  requirementValue: string;
  className?: string;
}) {
  if (mode === "hide") {
    return <>{fallback ?? null}</>;
  }

  if (mode === "disable") {
    return (
      <div
        className={cn(
          "group relative inline-block cursor-not-allowed",
          className,
        )}
      >
        {React.Children.map(children, (child) => {
          if (React.isValidElement<GuardableChildProps>(child)) {
            return React.cloneElement(child, {
              disabled: true,
              "aria-disabled": true,
              className: cn(
                child.props.className,
                "pointer-events-none cursor-not-allowed opacity-50 selection:bg-transparent",
              ),
            });
          }

          return child;
        })}
        <div
          role="tooltip"
          className="pointer-events-none absolute -bottom-8 left-1/2 z-50 -translate-x-1/2 scale-90 rounded bg-destructive px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-destructive-foreground opacity-0 shadow-sm transition-[opacity,transform] duration-200 group-hover:scale-100 group-hover:opacity-100"
        >
          {requirementLabel}: {requirementValue}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border/60 p-1",
        className,
      )}
    >
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none opacity-35 blur-xs filter select-none"
      >
        {children}
      </div>

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/5 p-4 text-center">
        <div className="rounded-full border border-border bg-background p-2.5 shadow-sm">
          <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <p className="mt-2 text-xs font-semibold text-foreground">
          Restricted Access
        </p>
        {fallback ? (
          <div className="mt-2.5">{fallback}</div>
        ) : (
          <p className="mt-1 text-[10px] text-muted-foreground">
            {requirementLabel}:{" "}
            <code className="rounded bg-muted/60 px-1 py-0.5 font-mono font-medium text-destructive">
              {requirementValue}
            </code>
          </p>
        )}
      </div>
    </div>
  );
}

export function Can({
  permission,
  children,
  fallback,
  mode = "hide",
  className,
}: CanProps) {
  const { hasPermission } = usePermission();

  if (hasPermission(permission)) {
    return <>{children}</>;
  }

  return (
    <GuardedOverlay
      mode={mode}
      fallback={fallback}
      requirementLabel="Requires permission"
      requirementValue={permission}
      className={className}
    >
      {children}
    </GuardedOverlay>
  );
}

export function RoleGuard({
  roles,
  match = "any",
  children,
  fallback,
  mode = "hide",
  className,
}: RoleGuardProps) {
  const { hasRole } = usePermission();

  if (hasRole(roles, match)) {
    return <>{children}</>;
  }

  const roleText = Array.isArray(roles)
    ? roles.join(match === "all" ? " & " : " | ")
    : roles;

  return (
    <GuardedOverlay
      mode={mode}
      fallback={fallback}
      requirementLabel="Requires role"
      requirementValue={roleText}
      className={className}
    >
      {children}
    </GuardedOverlay>
  );
}
