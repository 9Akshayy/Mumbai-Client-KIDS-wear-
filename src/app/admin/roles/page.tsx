"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface RoleItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  permissions: Array<{ permission: { id: string; key: string } }>;
  _count: { users: number };
}

interface PermItem {
  id: string;
  key: string;
  name: string;
  module: string;
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<PermItem[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/roles", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setRoles(json.roles || []);
      setPermissions(json.permissions || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const togglePerm = async (role: RoleItem, permId: string) => {
    if (role.slug === "super-admin") return;
    const current = role.permissions.map((p) => p.permission.id);
    const next = current.includes(permId)
      ? current.filter((id) => id !== permId)
      : [...current, permId];

    await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId: role.id, permissionIds: next }),
    });
    await load();
  };

  return (
    <AdminShell title="Role-Based Access Control (RBAC)">
      <div className="space-y-6">
        {roles.map((r) => {
          const assignedIds = new Set(r.permissions.map((p) => p.permission.id));
          return (
            <div
              key={r.id}
              className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold">{r.name}</h2>
                  <p className="text-xs text-[#6B635B]">{r.description}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[var(--ll-ivory)] text-xs font-medium">
                  {r._count.users} staff user(s)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {permissions.map((p) => (
                  <label
                    key={p.id}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs ${
                      r.slug === "super-admin"
                        ? "opacity-70 bg-[var(--ll-ivory)]"
                        : "cursor-pointer hover:bg-[var(--ll-ivory)]"
                    } border-[var(--ll-beige)]`}
                  >
                    <input
                      type="checkbox"
                      disabled={r.slug === "super-admin"}
                      checked={assignedIds.has(p.id)}
                      onChange={() => togglePerm(r, p.id)}
                    />
                    <span>
                      <strong>{p.module}:</strong> {p.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
