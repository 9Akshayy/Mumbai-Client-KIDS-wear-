import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function safeAscii(text: string): string {
  return text.replace(/[^\x20-\x7E]/g, " ");
}

function fmtInrPdf(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}

export async function generateGstInvoicePdf(params: {
  brandName: string;
  storeAddress: string;
  contactEmail: string;
  orderNumber: string;
  createdAt: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod: string;
  paymentStatus: string;
  shippingAddress: {
    houseNumber?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items: Array<{
    productName: string;
    sku: string;
    sizeName: string;
    colourName: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    totalPrice: number;
  }>;
  subtotal: number;
  couponCode?: string | null;
  couponDiscount: number;
  shippingCharge: number;
  codFee: number;
  taxAmount: number;
  totalAmount: number;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let y = 795;
  const draw = (
    text: string,
    x: number,
    size = 10,
    isBold = false,
    color = rgb(0.16, 0.16, 0.16)
  ) => {
    page.drawText(safeAscii(text), {
      x,
      y,
      size,
      font: isBold ? bold : font,
      color,
    });
  };

  draw(params.brandName.toUpperCase(), 45, 20, true);
  draw("TAX INVOICE (GST)", 420, 14, true);
  y -= 18;
  draw(params.storeAddress, 45, 9, false, rgb(0.4, 0.38, 0.35));
  draw(`Invoice #: INV-${params.orderNumber}`, 420, 9, true);
  y -= 14;
  draw(`Support: ${params.contactEmail}`, 45, 9, false, rgb(0.4, 0.38, 0.35));
  draw(
    `Date: ${params.createdAt.toLocaleDateString("en-IN")}`,
    420,
    9
  );

  y -= 22;
  page.drawLine({
    start: { x: 45, y },
    end: { x: 550, y },
    thickness: 1,
    color: rgb(0.88, 0.85, 0.8),
  });

  y -= 22;
  draw("BILL / SHIP TO:", 45, 9, true, rgb(0.45, 0.4, 0.35));
  draw("PAYMENT DETAILS:", 340, 9, true, rgb(0.45, 0.4, 0.35));
  y -= 15;
  draw(params.customerName, 45, 10, true);
  draw(`Order #: ${params.orderNumber}`, 340, 10);
  y -= 14;
  draw(
    `${params.shippingAddress.houseNumber || ""}, ${params.shippingAddress.street || ""}`,
    45,
    9
  );
  draw(`Method: ${params.paymentMethod}`, 340, 9);
  y -= 14;
  draw(
    `${params.shippingAddress.city || ""}, ${params.shippingAddress.state || ""} - ${params.shippingAddress.pincode || ""}`,
    45,
    9
  );
  draw(`Status: ${params.paymentStatus}`, 340, 9);
  y -= 14;
  draw(`Phone: ${params.customerPhone} | ${params.customerEmail}`, 45, 9);

  y -= 26;
  page.drawRectangle({
    x: 45,
    y: y - 6,
    width: 505,
    height: 22,
    color: rgb(0.97, 0.96, 0.94),
  });
  draw("Item / Variant", 52, 9, true);
  draw("SKU", 265, 9, true);
  draw("Qty", 365, 9, true);
  draw("Unit", 410, 9, true);
  draw("Total", 485, 9, true);

  y -= 26;
  for (const item of params.items) {
    draw(
      `${item.productName.slice(0, 34)} (${item.colourName}/${item.sizeName})`,
      52,
      9
    );
    draw(item.sku.slice(0, 16), 265, 8);
    draw(String(item.quantity), 368, 9);
    draw(fmtInrPdf(item.unitPrice), 410, 9);
    draw(fmtInrPdf(item.totalPrice), 485, 9, true);
    y -= 18;
    if (y < 140) break;
  }

  y -= 12;
  page.drawLine({
    start: { x: 320, y },
    end: { x: 550, y },
    thickness: 0.75,
    color: rgb(0.85, 0.82, 0.78),
  });

  y -= 18;
  draw("Merchandise Subtotal:", 330, 9);
  draw(fmtInrPdf(params.subtotal), 485, 9);
  if (params.couponDiscount > 0) {
    y -= 15;
    draw(`Coupon (${params.couponCode || ""}):`, 330, 9);
    draw(`-${fmtInrPdf(params.couponDiscount)}`, 485, 9);
  }
  y -= 15;
  draw("Shipping Charge:", 330, 9);
  draw(fmtInrPdf(params.shippingCharge), 485, 9);
  if (params.codFee > 0) {
    y -= 15;
    draw("COD Handling Fee:", 330, 9);
    draw(fmtInrPdf(params.codFee), 485, 9);
  }
  y -= 15;
  draw("GST Included in Price:", 330, 9);
  draw(fmtInrPdf(params.taxAmount), 485, 9);
  y -= 20;
  draw("GRAND TOTAL:", 330, 11, true);
  draw(fmtInrPdf(params.totalAmount), 480, 11, true);

  y = 60;
  draw(
    "This is a computer-generated GST invoice. Thank you for shopping with us.",
    45,
    8,
    false,
    rgb(0.45, 0.45, 0.45)
  );

  return doc.save();
}

export async function generateShippingLabelPdf(params: {
  brandName: string;
  storeAddress: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  totalAmount: number;
  courierName: string;
  awbCode: string;
  shippingAddress: {
    houseNumber?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  itemsCount: number;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([420, 560]); // 4x6-ish shipping label
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  page.drawRectangle({
    x: 16,
    y: 16,
    width: 388,
    height: 528,
    borderColor: rgb(0.16, 0.16, 0.16),
    borderWidth: 1.5,
  });

  let y = 510;
  const draw = (text: string, x: number, size = 10, isBold = false) => {
    page.drawText(safeAscii(text), {
      x,
      y,
      size,
      font: isBold ? bold : font,
      color: rgb(0.15, 0.15, 0.15),
    });
  };

  draw(params.brandName.toUpperCase(), 30, 16, true);
  draw(params.paymentMethod === "COD" ? "COD" : "PREPAID", 330, 14, true);
  y -= 20;
  draw(`COURIER: ${params.courierName}`, 30, 10, true);
  y -= 16;
  draw(`AWB / TRACKING: ${params.awbCode || "MANUAL-DISPATCH"}`, 30, 11, true);
  y -= 18;
  page.drawLine({ start: { x: 24, y }, end: { x: 396, y }, thickness: 1 });

  y -= 24;
  draw("DELIVER TO:", 30, 9, true);
  y -= 18;
  draw(params.customerName, 30, 13, true);
  y -= 16;
  draw(`${params.shippingAddress.houseNumber || ""}`, 30, 10);
  y -= 15;
  draw(`${params.shippingAddress.street || ""}`, 30, 10);
  y -= 15;
  draw(
    `${params.shippingAddress.city || ""}, ${params.shippingAddress.state || ""}`,
    30,
    10
  );
  y -= 18;
  draw(`PIN: ${params.shippingAddress.pincode || ""}`, 30, 14, true);
  y -= 16;
  draw(`Mobile: ${params.customerPhone}`, 30, 10);

  y -= 24;
  page.drawLine({ start: { x: 24, y }, end: { x: 396, y }, thickness: 1 });
  y -= 22;
  draw(`Order Number: ${params.orderNumber}`, 30, 10, true);
  y -= 16;
  draw(`Total Units: ${params.itemsCount}`, 30, 10);
  if (params.paymentMethod === "COD") {
    y -= 18;
    draw(`COLLECT CASH ON DELIVERY: ${fmtInrPdf(params.totalAmount)}`, 30, 11, true);
  }

  y = 55;
  draw("SHIPPER / RETURN ADDRESS:", 30, 8, true);
  y -= 12;
  draw(`${params.brandName} — ${params.storeAddress.slice(0, 56)}`, 30, 8);

  return doc.save();
}
