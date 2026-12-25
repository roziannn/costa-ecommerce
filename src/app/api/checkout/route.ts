import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { getCustomerSession } from "@/lib/auth/customer-session";

import { db } from "@/db/client";
import {
  cartItems, carts, customerAddresses, customers, inventories, orderAddresses, orderItems,
  orderStatusHistories, orders, paymentTransactions, payments, productVariants,
  products, shipments, stores, vouchers, voucherUsages,
} from "@/db/schema";
import { createDokuCheckout } from "@/lib/payments/doku";
import { releaseOrderVoucher, reserveOrderInventory, settleOrderInventory } from "@/lib/orders/transaction-inventory";

export const runtime = "nodejs";

const CART_COOKIE = "costa_cart";
const STORE_SLUG = "costa-demo";
const RAJAONGKIR_URL = "https://rajaongkir.komerce.id/api/v1";
const ALLOWED_COURIERS = ["jne", "sicepat", "ide", "sap", "jnt", "ninja", "tiki", "lion", "anteraja", "pos", "ncs", "rex", "rpx", "sentral", "star", "wahana", "spx"];

type CheckoutBody = {
  name?: string; email?: string; phone?: string; address?: string;
  province?: string; city?: string; district?: string; postalCode?: string;
  addressId?: string; destinationId?: number; courierCode?: string; courierName?: string;
  service?: string; shippingCost?: number; voucherId?: string | null; notes?: string;
};

const fail = (message: string, status = 400) => NextResponse.json({ message }, { status });

function discountFor(type: string, value: number, subtotal: number) {
  const normalized = type.toLowerCase();
  const amount = normalized.includes("percent") || normalized.includes("percentage") || normalized.includes("persen")
    ? subtotal * value / 100 : value;
  return Math.max(0, Math.min(Math.round(amount), subtotal));
}

export async function POST(request: NextRequest) {
  let body: CheckoutBody;
  try { body = await request.json() as CheckoutBody; } catch { return fail("Data checkout tidak valid."); }

  const accountUser = await getCustomerSession();
  let name = String(accountUser?.fullName ?? body.name ?? "").trim();
  const email = String(accountUser?.email ?? body.email ?? "").trim().toLowerCase();
  let phone = "";
  let address = "";
  let province = "";
  let city = "";
  let district = "";
  let postalCode = "";
  const addressId = String(body.addressId ?? "").trim();
  const destinationId = Number(body.destinationId);
  const courierCode = String(body.courierCode ?? "").trim().toLowerCase();
  const courierName = String(body.courierName ?? "").trim();
  const service = String(body.service ?? "").trim();
  const shippingCost = Number(body.shippingCost);

  if (!name || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255
    || !Number.isInteger(destinationId) || destinationId <= 0
    || !courierCode || !courierName || courierName.length > 120 || !service || service.length > 120
    || !Number.isSafeInteger(shippingCost) || shippingCost < 0) {
    return fail("Lengkapi informasi penerima dan pilih layanan pengiriman yang valid.");
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(CART_COOKIE)?.value;
  if (!token) return fail("Keranjang tidak ditemukan. Silakan muat ulang halaman.", 409);
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, STORE_SLUG), eq(stores.status, "active"))).limit(1);
  if (!store) return fail("Toko tidak ditemukan.", 404);

  if (accountUser) {
    if (!addressId) return fail("Pilih alamat pengiriman yang tersimpan di profil.", 422);
    const [saved] = await db.select({
      recipientName: customerAddresses.recipientName, phone: customerAddresses.phone,
      addressLine: customerAddresses.addressLine, province: customerAddresses.province,
      city: customerAddresses.city, district: customerAddresses.district, postalCode: customerAddresses.postalCode,
    }).from(customerAddresses)
      .innerJoin(customers, and(eq(customers.id, customerAddresses.customerId), eq(customers.storeId, store.id)))
      .where(and(eq(customerAddresses.id, addressId), eq(customers.userId, accountUser.id), eq(customerAddresses.storeId, store.id)))
      .limit(1);
    if (!saved) return fail("Alamat tidak ditemukan pada akun ini. Muat ulang checkout.", 404);
    const digits = saved.phone.replace(/\D/g, "");
    phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
    address = saved.addressLine.trim(); province = saved.province.trim(); city = saved.city.trim();
    district = (saved.district ?? "").trim(); postalCode = (saved.postalCode ?? "").trim();
    name = saved.recipientName.trim();
    if (!name || !/^62[0-9]{8,13}$/.test(phone) || !address || !province || !city || !district || !postalCode) {
      return fail("Alamat tersimpan belum lengkap. Perbarui alamat melalui halaman profil.", 422);
    }
  } else {
    const digits = String(body.phone ?? "").replace(/\D/g, "");
    phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
    address = String(body.address ?? "").trim(); province = String(body.province ?? "").trim();
    city = String(body.city ?? "").trim(); district = String(body.district ?? "").trim(); postalCode = String(body.postalCode ?? "").trim();
    if (!phone || phone.length < 9 || phone.length > 16 || !address || !province || !city || !district) return fail("Lengkapi informasi penerima dan alamat pengiriman.", 422);
  }

  const [cart] = await db.select({ id: carts.id }).from(carts)
    .where(and(eq(carts.storeId, store.id), eq(carts.guestTokenHash, tokenHash), eq(carts.status, "active"))).limit(1);
  if (!cart) return fail("Keranjang tidak ditemukan.", 409);

  const rows = await db.select({
    variantId: productVariants.id, productId: products.id, productName: products.name,
    productStatus: products.status, sku: productVariants.sku, variantName: productVariants.name,
    price: productVariants.price, currencyCode: productVariants.currencyCode,
    weightGram: products.weightGram, quantity: cartItems.quantity, stock: inventories.quantityOnHand, reserved: inventories.quantityReserved,
  }).from(cartItems)
    .innerJoin(productVariants, and(eq(productVariants.id, cartItems.variantId), eq(productVariants.storeId, store.id), eq(productVariants.isActive, true)))
    .innerJoin(products, and(eq(products.id, productVariants.productId), eq(products.storeId, store.id), eq(products.status, "active")))
    .leftJoin(inventories, and(eq(inventories.variantId, productVariants.id), eq(inventories.storeId, store.id), eq(inventories.locationCode, "default")) )
    .where(eq(cartItems.cartId, cart.id));

  if (!rows.length) return fail("Keranjang kosong.", 409);
  if (rows.some((item) => Number(item.quantity) < 1 || Number(item.quantity) > Number(item.stock ?? 0) - Number(item.reserved ?? 0))) {
    return fail("Stok salah satu produk tidak mencukupi. Perbarui keranjang terlebih dahulu.", 409);
  }

  const currency = rows[0].currencyCode;
  if (currency !== "IDR" || rows.some((item) => item.currencyCode !== currency)) {
    return fail("Mata uang produk belum didukung untuk pembayaran DOKU.", 422);
  }

  const subtotal = rows.reduce((sum, item) => sum + Math.round(Number(item.price) * Number(item.quantity)), 0);
  const weight = Math.max(1, Math.ceil(rows.reduce((sum, item) => sum + Number(item.weightGram || 1000) * Number(item.quantity), 0)));
  if (weight > 50000) return fail("Berat pesanan melebihi batas layanan pengiriman.", 422);

  const apiKey = process.env.RAJAONGKIR_API_KEY;
  const origin = process.env.RAJAONGKIR_ORIGIN_ID;
  if (!apiKey || !origin || !/^\d+$/.test(origin)) return fail("Konfigurasi RajaOngkir belum lengkap di server.", 503);

  try {
    if (!ALLOWED_COURIERS.includes(courierCode)) return fail("Pilihan kurir tidak valid.");

    const rateForm = new URLSearchParams({
      origin, destination: String(destinationId), weight: String(weight),
      courier: ALLOWED_COURIERS.join(":"), price: "lowest",
    });
    const rateResponse = await fetch(`${RAJAONGKIR_URL}/calculate/domestic-cost`, {
      method: "POST", headers: { key: apiKey, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: rateForm, cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    const ratePayload = await rateResponse.json();
    const returnedRates = Array.isArray(ratePayload?.data) ? ratePayload.data : [];
    const matchingRate = returnedRates.find((item: {
      service?: string; cost?: number | string; name?: string; code?: string;
    }) => String(item.service ?? "").trim().toLowerCase() === service.toLowerCase()
      && Number(item.cost) === shippingCost
      && String(item.code ?? "").trim().toLowerCase() === courierCode);

    // Diagnostic only: never log API keys, customer details, or the full provider payload.
    if (!rateResponse.ok || !matchingRate) {
      console.error("[checkout][shipping-rate-validation]", {
        httpStatus: rateResponse.status,
        destinationId,
        weightGram: weight,
        courierCode,
        requestedService: service,
        requestedShippingCost: shippingCost,
        providerMeta: ratePayload?.meta ?? null,
        returnedRates: returnedRates.map((item: {
          service?: string; cost?: number | string; name?: string; code?: string;
        }) => ({
          courierCode: String(item.code ?? ""),
          courierName: String(item.name ?? ""),
          service: String(item.service ?? ""),
          cost: Number(item.cost),
        })),
      });
      return fail("Tarif pengiriman berubah atau tidak valid. Hitung ulang ongkir.", 409);
    }

    let discount = 0;
    let voucherRecord: { id: string; code: string } | undefined;

    const invoiceNumber = `CST-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const now = new Date();

    const created = await db.transaction(async (tx) => {
      const [lockedCart] = await tx.select({ id: carts.id })
        .from(carts).where(and(eq(carts.id, cart.id), eq(carts.status, "active")))
        .for("update").limit(1);
      if (!lockedCart) throw new Error("Checkout keranjang ini sudah diproses. Silakan muat ulang halaman.");

      await tx.update(carts).set({ status: "checkout", updatedAt: now })
        .where(and(eq(carts.id, cart.id), eq(carts.status, "active")));

      if (body.voucherId) {
        const [voucher] = await tx.select({
          id: vouchers.id, code: vouchers.code, discountType: vouchers.discountType,
          value: vouchers.value, minOrderAmount: vouchers.minOrderAmount,
          maxOrderAmount: vouchers.maxOrderAmount, usageLimit: vouchers.usageLimit,
          usageCount: vouchers.usageCount, startsAt: vouchers.startsAt, endsAt: vouchers.endsAt,
        }).from(vouchers).where(and(
          eq(vouchers.id, body.voucherId), eq(vouchers.storeId, store.id), eq(vouchers.isActive, true),
        )).for("update").limit(1);
        const checkAt = new Date();
        if (!voucher || (voucher.startsAt && voucher.startsAt > checkAt) || (voucher.endsAt && voucher.endsAt < checkAt)
          || (voucher.usageLimit !== null && Number(voucher.usageCount) >= Number(voucher.usageLimit))
          || (voucher.minOrderAmount !== null && subtotal < Number(voucher.minOrderAmount))
          || (voucher.maxOrderAmount !== null && subtotal > Number(voucher.maxOrderAmount))) {
          throw new Error("Voucher tidak tersedia, di luar periode, kuota habis, atau subtotal belum memenuhi ketentuan.");
        }
        discount = discountFor(voucher.discountType, Number(voucher.value), subtotal);
        voucherRecord = { id: voucher.id, code: voucher.code };
      }
      const grandTotal = subtotal - discount + shippingCost;
      if (!Number.isSafeInteger(grandTotal) || grandTotal < 1 || grandTotal > 999999999999) {
        throw new Error("Total pembayaran tidak valid.");
      }
      const [customer] = await tx.insert(customers).values({
        storeId: store.id, userId: accountUser?.id ?? null, email, fullName: name, phone, status: "active",
      }).onConflictDoUpdate({
        target: [customers.storeId, customers.email],
        set: { userId: accountUser?.id ?? null, fullName: name, phone, updatedAt: now },
      }).returning({ id: customers.id });

      const [order] = await tx.insert(orders).values({
        storeId: store.id, customerId: customer.id, orderNumber: invoiceNumber, customerEmail: email,
        status: "pending", currencyCode: "IDR", subtotal: String(subtotal),
        discountTotal: String(discount), shippingTotal: String(shippingCost), taxTotal: "0",
        grandTotal: String(grandTotal), notes: body.notes?.trim().slice(0, 2000) || null, placedAt: now,
      }).returning({ id: orders.id });

      await tx.insert(shipments).values({
        storeId: store.id,
        orderId: order.id,
        courierNameSnapshot: String(matchingRate.name ?? courierName).slice(0, 120),
        serviceNameSnapshot: service,
        shippingCost: String(shippingCost),
        currencyCode: "IDR",
        status: "pending",
      });

      await reserveOrderInventory(tx, {
        storeId: store.id, orderId: order.id,
        items: rows.map((item) => ({ variantId: item.variantId, quantity: Number(item.quantity) })),
        expiresAt: new Date(now.getTime() + 65 * 60 * 1000),
      });

      await tx.insert(orderItems).values(rows.map((item) => ({
        orderId: order.id, productId: item.productId, variantId: item.variantId,
        productNameSnapshot: item.productName, skuSnapshot: item.sku,
        variantSnapshot: item.variantName, quantity: String(item.quantity),
        unitPrice: String(item.price), lineTotal: String(Math.round(Number(item.price) * Number(item.quantity))),
        currencyCode: "IDR",
      })));

      await tx.insert(orderAddresses).values({
        orderId: order.id, addressType: "shipping", recipientName: name, phone,
        addressLine: address, city: district + ", " + city, province,
        postalCode: postalCode || null, countryCode: "ID",
      });

      const [payment] = await tx.insert(payments).values({
        storeId: store.id, orderId: order.id, status: "pending",
        amount: String(grandTotal), currencyCode: "IDR",
      }).returning({ id: payments.id });

      await tx.insert(orderStatusHistories).values({
        orderId: order.id, fromStatus: null, toStatus: "pending", note: "Order dibuat; menunggu pembayaran DOKU.",
      });

      if (voucherRecord) {
        await tx.insert(voucherUsages).values({
          storeId: store.id, voucherId: voucherRecord.id, customerId: customer.id,
          orderId: order.id, discountAmount: String(discount),
        });
        await tx.update(vouchers).set({ usageCount: sql`${vouchers.usageCount} + 1`, updatedAt: now })
          .where(eq(vouchers.id, voucherRecord.id));
      }

      await tx.insert(paymentTransactions).values({
        paymentId: payment.id, idempotencyKey: invoiceNumber, status: "initiated",
        amount: String(grandTotal), rawResponse: { provider: "DOKU", environment: process.env.DOKU_ENV ?? "sandbox" },
      });

      return { orderId: order.id, paymentId: payment.id, cartId: cart.id, grandTotal };
    });

    try {
      // Use the origin that actually received this checkout request so Preview/staging and Production callbacks stay on their respective domains.
      const appUrl = request.nextUrl.origin.replace(/\/$/, "");
      const doku = await createDokuCheckout({
        order: {
          amount: created.grandTotal, invoice_number: invoiceNumber, currency: "IDR",
          callback_url: `${appUrl}/checkout/payment/callback?order=${encodeURIComponent(invoiceNumber)}`,
          callback_url_result: `${appUrl}/checkout/payment/callback?order=${encodeURIComponent(invoiceNumber)}`,
          auto_redirect: true, language: "ID",
        },
        payment: { payment_due_date: 60 },
        customer: { name, phone, email, address, city, state: province, postcode: postalCode, country: "ID" },
        shipping_address: {
          first_name: name, address, city, postal_code: postalCode, phone, country_code: "IDN",
        },
      });

      await db.update(paymentTransactions).set({
        providerTransactionId: doku.requestId,
        rawResponse: doku.response as unknown as Record<string, unknown>,
      }).where(eq(paymentTransactions.paymentId, created.paymentId));
      await db.transaction(async (tx) => {
        await tx.delete(cartItems).where(eq(cartItems.cartId, created.cartId));
        await tx.update(carts).set({ status: "converted", updatedAt: new Date() }).where(eq(carts.id, created.cartId));
      });

      return NextResponse.json({ paymentUrl: doku.paymentUrl, orderNumber: invoiceNumber });
    } catch (error) {
      await db.transaction(async (tx) => {
        await tx.update(payments).set({ status: "failed", updatedAt: new Date() })
          .where(and(eq(payments.id, created.paymentId), eq(payments.status, "pending")));
        await tx.update(paymentTransactions).set({ status: "failed" })
          .where(eq(paymentTransactions.paymentId, created.paymentId));
        await tx.update(carts).set({ status: "active", updatedAt: new Date() }).where(eq(carts.id, created.cartId));
        await tx.update(orders).set({ status: "payment_failed", updatedAt: new Date() })
          .where(eq(orders.id, created.orderId));
        await tx.delete(shipments).where(eq(shipments.orderId, created.orderId));
        await tx.insert(orderStatusHistories).values({
          orderId: created.orderId, fromStatus: "pending", toStatus: "payment_failed",
          note: "DOKU checkout initialization failed.",
        });
        await settleOrderInventory(tx, created.orderId, false);
        await releaseOrderVoucher(tx, created.orderId);
      });
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout gagal diproses.";
    const status = /voucher|stok|total pembayaran/i.test(message) ? 409 : 502;
    return fail(message, status);
  }
}
