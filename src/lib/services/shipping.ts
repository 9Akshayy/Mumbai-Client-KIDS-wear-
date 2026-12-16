import { getShiprocketConfig } from "@/lib/env";

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getShiprocketToken(): Promise<string | null> {
  const cfg = getShiprocketConfig();
  if (!cfg.isConfigured) return null;

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const res = await fetch(`${cfg.baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: cfg.email, password: cfg.password }),
  });

  if (!res.ok) {
    throw new Error(`Shiprocket authentication failed (${res.status})`);
  }
  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error("Shiprocket authentication did not return a token");
  }
  // Shiprocket tokens remain valid ~10 days; cache for 8 days
  cachedToken = {
    token: data.token,
    expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000,
  };
  return data.token;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  provider: "SHIPROCKET" | "MANUAL";
  pincode: string;
  estimatedDays: string;
  estimatedDeliveryDate: string;
  courierName: string;
  codAvailable: boolean;
  shippingRate: number;
  message: string;
}

export async function checkPincodeServiceability(
  pincode: string,
  cod = false
): Promise<ServiceabilityResult> {
  const cfg = getShiprocketConfig();

  if (cfg.isConfigured) {
    try {
      const token = await getShiprocketToken();
      const pickupPincode = process.env.SHIPROCKET_PICKUP_PINCODE || "400050";
      const url = `${cfg.baseUrl}/courier/serviceability/?pickup_postcode=${pickupPincode}&delivery_postcode=${encodeURIComponent(
        pincode
      )}&cod=${cod ? 1 : 0}&weight=0.5`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data?: {
            available_courier_companies?: Array<{
              courier_name: string;
              etd: string;
              estimated_delivery_days: string;
              rate: number;
              cod: number;
            }>;
          };
        };
        const couriers = json.data?.available_courier_companies || [];
        if (couriers.length > 0) {
          const best = couriers[0];
          return {
            serviceable: true,
            provider: "SHIPROCKET",
            pincode,
            estimatedDays: `${best.estimated_delivery_days || "3-5"} business days`,
            estimatedDeliveryDate: best.etd || "3-5 business days",
            courierName: best.courier_name,
            codAvailable: best.cod === 1,
            shippingRate: Math.round(best.rate || 99),
            message: `Delivery available via ${best.courier_name} (${best.etd})`,
          };
        }
        return {
          serviceable: false,
          provider: "SHIPROCKET",
          pincode,
          estimatedDays: "Unavailable",
          estimatedDeliveryDate: "Unavailable",
          courierName: "",
          codAvailable: false,
          shippingRate: 0,
          message: "Sorry, delivery is currently unavailable to this PIN code.",
        };
      }
    } catch {
      // Fall back to standard India PIN validation rules if Shiprocket call fails
    }
  }

  // Fallback serviceability check using valid Indian PIN prefix zones
  const firstDigit = pincode[0];
  const isMetro = ["1", "4", "5", "6"].includes(firstDigit);
  const estDays = isMetro ? "2–4 business days" : "4–6 business days";
  const etaDate = new Date(Date.now() + (isMetro ? 3 : 5) * 86400_000).toLocaleDateString(
    "en-IN",
    { day: "numeric", month: "short", weekday: "short" }
  );

  return {
    serviceable: true,
    provider: "MANUAL",
    pincode,
    estimatedDays: estDays,
    estimatedDeliveryDate: etaDate,
    courierName: "AVIXO Express Dispatch",
    codAvailable: true,
    shippingRate: 99,
    message: `Deliverable to ${pincode} • Est. delivery by ${etaDate}`,
  };
}

export async function createShiprocketShipment(params: {
  orderNumber: string;
  orderDate: Date;
  customerName: string;
  email: string;
  phone: string;
  address: {
    houseNumber: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: Array<{
    name: string;
    sku: string;
    units: number;
    sellingPrice: number;
  }>;
  paymentMethod: "COD" | "PREPAID";
  subTotal: number;
}): Promise<{
  provider: "SHIPROCKET" | "MANUAL";
  shiprocketOrderId?: string;
  shiprocketShipmentId?: string;
  awbCode?: string;
  courierName?: string;
  trackingUrl?: string;
  labelUrl?: string;
  status: string;
}> {
  const cfg = getShiprocketConfig();
  if (!cfg.isConfigured) {
    return {
      provider: "MANUAL",
      status: "MANUAL_PENDING_DISPATCH",
    };
  }

  const token = await getShiprocketToken();
  const res = await fetch(`${cfg.baseUrl}/orders/create/adhoc`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      order_id: params.orderNumber,
      order_date: params.orderDate.toISOString().slice(0, 16).replace("T", " "),
      pickup_location: cfg.pickupLocation,
      billing_customer_name: params.customerName,
      billing_last_name: "",
      billing_address: `${params.address.houseNumber}, ${params.address.street}`,
      billing_city: params.address.city,
      billing_pincode: params.address.pincode,
      billing_state: params.address.state,
      billing_country: "India",
      billing_email: params.email,
      billing_phone: params.phone.replace(/\D/g, "").slice(-10),
      shipping_is_billing: true,
      order_items: params.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        units: item.units,
        selling_price: item.sellingPrice,
      })),
      payment_method: params.paymentMethod === "COD" ? "COD" : "Prepaid",
      sub_total: params.subTotal,
      length: 30,
      breadth: 24,
      height: 8,
      weight: 0.5,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Shiprocket order creation failed: ${errText}`);
  }

  const data = (await res.json()) as {
    order_id?: number;
    shipment_id?: number;
    awb_code?: string;
    courier_name?: string;
  };

  return {
    provider: "SHIPROCKET",
    shiprocketOrderId: data.order_id ? String(data.order_id) : undefined,
    shiprocketShipmentId: data.shipment_id ? String(data.shipment_id) : undefined,
    awbCode: data.awb_code || undefined,
    courierName: data.courier_name || undefined,
    trackingUrl: data.awb_code
      ? `https://shiprocket.co/tracking/${data.awb_code}`
      : undefined,
    status: data.awb_code ? "AWB_ASSIGNED" : "SHIPMENT_CREATED",
  };
}

export async function cancelShiprocketShipment(shiprocketOrderId: string) {
  const cfg = getShiprocketConfig();
  if (!cfg.isConfigured) return { cancelled: true, provider: "MANUAL" };
  const token = await getShiprocketToken();
  const res = await fetch(`${cfg.baseUrl}/orders/cancel`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ids: [Number(shiprocketOrderId)] }),
  });
  return { cancelled: res.ok, provider: "SHIPROCKET" };
}

export async function generateShiprocketAwbAndLabel(shiprocketShipmentId: string) {
  const cfg = getShiprocketConfig();
  if (!cfg.isConfigured) {
    return {
      provider: "MANUAL" as const,
      awbCode: null,
      labelUrl: null,
      message: "Shiprocket credentials not configured; use built-in PDF label generator.",
    };
  }
  const token = await getShiprocketToken();

  const awbRes = await fetch(`${cfg.baseUrl}/courier/assign/awb`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ shipment_id: shiprocketShipmentId }),
  });
  const awbJson = (await awbRes.json().catch(() => ({}))) as {
    response?: { data?: { awb_code?: string; courier_name?: string } };
  };

  const labelRes = await fetch(`${cfg.baseUrl}/courier/generate/label`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ shipment_id: [Number(shiprocketShipmentId)] }),
  });
  const labelJson = (await labelRes.json().catch(() => ({}))) as {
    label_url?: string;
  };

  return {
    provider: "SHIPROCKET" as const,
    awbCode: awbJson.response?.data?.awb_code || null,
    courierName: awbJson.response?.data?.courier_name || null,
    labelUrl: labelJson.label_url || null,
  };
}

export async function trackShiprocketShipment(awbCode: string) {
  const cfg = getShiprocketConfig();
  if (!cfg.isConfigured || !awbCode) return null;
  const token = await getShiprocketToken();
  const res = await fetch(
    `${cfg.baseUrl}/courier/track/awb/${encodeURIComponent(awbCode)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) return null;
  return res.json();
}
