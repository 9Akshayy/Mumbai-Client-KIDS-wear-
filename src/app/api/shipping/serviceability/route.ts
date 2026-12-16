import { NextResponse } from "next/server";
import { indianPincodeRegex } from "@/lib/validators";
import { checkPincodeServiceability } from "@/lib/services/shipping";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pincode = (searchParams.get("pincode") || "").trim();
  const cod = searchParams.get("cod") === "true";

  if (!indianPincodeRegex.test(pincode)) {
    return NextResponse.json(
      { error: "Please enter a valid 6-digit Indian PIN code." },
      { status: 400 }
    );
  }

  const result = await checkPincodeServiceability(pincode, cod);
  return NextResponse.json(result);
}
