"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  role: { id: string; name: string } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setUsers(json.users || []);
      setRoles(json.roles || []);
      if (!roleId && json.roles?.[0]?.id) setRoleId(json.roles[0].id);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, roleId }),
    });
    if (res.ok) {
      setName("");
      setEmail("");
      setPassword("");
      await load();
    } else {
      const j = await res.json();
      alert(j.error || "Failed to add admin user");
    }
  };

  const toggleActive = async (u: AdminUserRow) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    if (!res.ok) {
      const j = await res.json();
      alert(j.error || "Failed");
    }
    await load();
  };

  return (
    <AdminShell title="Admin Staff & Users">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3 h-fit"
        >
          <h2 className="font-serif text-xl font-semibold">Invite Admin Staff</h2>
          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <input
            type="email"
            required
            placeholder="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <input
            type="password"
            required
            placeholder="Initial Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
          >
            Create Staff Account
          </button>
        </form>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Staff Member</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4">
                    <p className="font-semibold text-sm">{u.name}</p>
                    <p className="text-[#6B635B]">{u.email}</p>
                  </td>
                  <td className="p-4">{u.role?.name || "Unassigned"}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className={`px-3 py-1 rounded-full font-semibold ${
                        u.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
