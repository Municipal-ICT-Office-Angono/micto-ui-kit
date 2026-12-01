"use client";

/**
 * @title Inertia Permission Provider
 * @description An Inertia.js permission provider that reads shared auth props from usePage().
 * @categories react, hook, global
 */
import { usePage } from "@inertiajs/react";
import * as React from "react";
import { PermissionProvider } from "@/components/micto/permission-guard";

type InertiaRoleEntry = string | { name?: string };

interface InertiaAuthUser {
  role?: InertiaRoleEntry;
  roles?: InertiaRoleEntry[];
  permissions?: unknown[];
  [key: string]: unknown;
}

interface InertiaAuthProps {
  user?: InertiaAuthUser | null;
  permissions?: unknown[];
  roles?: InertiaRoleEntry[];
}

interface InertiaSharedProps {
  auth?: InertiaAuthProps;
  [key: string]: unknown;
}

function normalizeRoles(entries: InertiaRoleEntry[]): string[] {
  return entries
    .map((entry) => (typeof entry === "string" ? entry : entry?.name ?? ""))
    .filter((name) => name.length > 0);
}

function normalizePermissions(raw: unknown[] | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string");
}

export function InertiaPermissionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const page = usePage<InertiaSharedProps>();
  const auth = page.props.auth;

  const permissions = React.useMemo(
    () => normalizePermissions(auth?.permissions ?? auth?.user?.permissions),
    [auth],
  );

  const roles = React.useMemo(() => {
    const userRole = auth?.user?.role;

    if (userRole) {
      if (typeof userRole === "string") {
        return [userRole];
      }
      if (typeof userRole === "object" && userRole.name) {
        return [userRole.name];
      }
    }

    if (Array.isArray(auth?.user?.roles)) {
      return normalizeRoles(auth.user.roles);
    }

    if (Array.isArray(auth?.roles)) {
      return normalizeRoles(auth.roles);
    }

    return [];
  }, [auth]);

  return (
    <PermissionProvider
      user={auth?.user ?? null}
      permissions={permissions}
      roles={roles}
    >
      {children}
    </PermissionProvider>
  );
}
