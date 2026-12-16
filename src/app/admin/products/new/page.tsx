import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductForm } from "@/components/admin/ProductForm";

export default function AdminNewProductPage() {
  return (
    <AdminShell title="Add New Product">
      <ProductForm />
    </AdminShell>
  );
}
