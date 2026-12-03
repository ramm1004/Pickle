import "server-only";
import { randomUUID } from "node:crypto";
import type { CartLine, PricedLine } from "./products";

/**
 * Persistence boundary. The default adapter keeps data in memory so the site
 * runs with zero setup locally. For production, implement `Repository` with
 * Prisma against prisma/schema.prisma (PostgreSQL) — the API routes only
 * depend on this interface.
 */
export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  country: string;
}

export interface OrderRecord {
  id: string;
  number: string;
  createdAt: string;
  status: "PENDING_PAYMENT" | "CONFIRMED";
  paymentMethod: "upi" | "cod";
  customer: Customer;
  lines: PricedLine[];
  subtotal: number;
  shipping: number;
  total: number;
  subscriptions: { refId: string; months: number }[];
}

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface Repository {
  createOrder(o: Omit<OrderRecord, "id" | "number" | "createdAt">): Promise<OrderRecord>;
  createContact(c: Omit<ContactRecord, "id" | "createdAt">): Promise<ContactRecord>;
}

const g = globalThis as unknown as { __aamoraStore?: { orders: OrderRecord[]; contacts: ContactRecord[] } };
const store = (g.__aamoraStore ??= { orders: [], contacts: [] });

export const db: Repository = {
  async createOrder(o) {
    const rec: OrderRecord = {
      ...o,
      id: randomUUID(),
      number: `AAM-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      createdAt: new Date().toISOString(),
    };
    store.orders.push(rec);
    return rec;
  },
  async createContact(c) {
    const rec = { ...c, id: randomUUID(), createdAt: new Date().toISOString() };
    store.contacts.push(rec);
    return rec;
  },
};

export type { CartLine };
