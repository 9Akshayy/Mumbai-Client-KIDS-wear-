import readline from "readline";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function ask(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => rl.question(prompt, (ans) => resolve(ans.trim())));
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const emailInput =
      process.env.INITIAL_ADMIN_EMAIL ||
      (await ask(rl, "Admin Email (e.g. owner@avixo.in): "));
    const nameInput =
      process.env.INITIAL_ADMIN_NAME ||
      (await ask(rl, "Admin Full Name (e.g. Store Owner): "));
    const passwordInput =
      process.env.INITIAL_ADMIN_PASSWORD ||
      (await ask(
        rl,
        "Admin Password (min 8 chars, 1 uppercase, 1 number): "
      ));

    const email = emailInput.toLowerCase();
    if (!email.includes("@")) {
      throw new Error("A valid email address is required.");
    }
    if (
      passwordInput.length < 8 ||
      !/[A-Z]/.test(passwordInput) ||
      !/[0-9]/.test(passwordInput)
    ) {
      throw new Error(
        "Password must be at least 8 characters with 1 uppercase letter and 1 number."
      );
    }

    const role = await prisma.adminRole.findUnique({
      where: { slug: "super-admin" },
    });
    if (!role) {
      throw new Error(
        "Admin roles not found. Run `npm run prisma:seed` first."
      );
    }

    const passwordHash = await bcrypt.hash(passwordInput, 12);
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: nameInput || "Store Owner",
        passwordHash,
        userType: "ADMIN",
        roleId: role.id,
        isActive: true,
        emailVerified: new Date(),
      },
      create: {
        email,
        name: nameInput || "Store Owner",
        passwordHash,
        userType: "ADMIN",
        roleId: role.id,
        isActive: true,
        emailVerified: new Date(),
      },
    });

    console.log(`Super Admin ready: ${user.email} (role: ${role.name})`);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Admin setup error:", err.message);
  process.exit(1);
});
