import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

const expenseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(60).default("Operations"),
  amount: z.number().int().positive(),
  incurredAt: z.string().optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function GET() {
  try {
    await requireAdmin("reports.read");
    const expenses = await prisma.expense.findMany({
      orderBy: { incurredAt: "desc" },
    });
    return NextResponse.json({ expenses });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load expenses" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin("reports.read");
    const body = await request.json();
    const parsed = expenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid expense" },
        { status: 400 }
      );
    }

    const expense = await prisma.expense.create({
      data: {
        title: parsed.data.title,
        category: parsed.data.category,
        amount: parsed.data.amount,
        incurredAt: parsed.data.incurredAt
          ? new Date(parsed.data.incurredAt)
          : new Date(),
        notes: parsed.data.notes || null,
      },
    });
    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save expense" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin("reports.read");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete expense" }, { status: 400 });
  }
}
