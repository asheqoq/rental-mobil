import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  captchaToken: z.string().optional().default(""),
});

export const categorySchema = z.object({
  name: z.string().min(2, "Nama kategori minimal 2 karakter"),
  vehicleType: z.enum(["CAR", "BUS"]),
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  isActive: z.boolean().optional().default(true),
});

export const vehicleSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().min(2, "Nama kendaraan minimal 2 karakter"),
  plateNumber: z.string().min(3, "Plat nomor wajib diisi"),
  brand: z.string().min(2, "Merek wajib diisi"),
  capacity: z.coerce.number().int().min(1).max(100),
  basePrice: z.coerce.number().positive("Harga harus lebih dari 0"),
  facilities: z.array(z.string()).optional().default([]),
  images: z.array(z.string()).optional().default([]),
  seatLayoutType: z.string().nullable().optional(),
  status: z.enum(["AVAILABLE", "MAINTENANCE", "INACTIVE"]).optional().default("AVAILABLE"),
});

export const routeSchema = z.object({
  origin: z.string().min(2, "Kota asal wajib diisi"),
  destination: z.string().min(2, "Kota tujuan wajib diisi"),
  distanceKm: z.coerce.number().positive().nullable().optional(),
  estimatedMinutes: z.coerce.number().int().positive().nullable().optional(),
  baseFare: z.coerce.number().positive("Tarif dasar harus lebih dari 0"),
  isActive: z.boolean().optional().default(true),
});

export const scheduleSchema = z.object({
  vehicleId: z.coerce.number().int().positive(),
  routeId: z.coerce.number().int().positive(),
  departureAt: z.string().min(1, "Waktu berangkat wajib diisi"),
  arrivalAt: z.string().min(1, "Waktu tiba wajib diisi"),
  seatPrice: z.coerce.number().positive("Harga kursi harus lebih dari 0"),
  status: z.enum(["SCHEDULED", "DEPARTED", "COMPLETED", "CANCELLED"]).optional().default("SCHEDULED"),
});

export const bookingSchema = z.object({
  serviceType: z.enum(["CAR", "BUS"]),
  vehicleId: z.coerce.number().int().positive(),
  scheduleId: z.coerce.number().int().positive().nullable().optional(),
  seatIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  startAt: z.string().min(1, "Tanggal mulai wajib diisi"),
  endAt: z.string().min(1, "Tanggal selesai wajib diisi"),
  pickupLocation: z.string().min(3, "Lokasi penjemputan minimal 3 karakter"),
  dropoffLocation: z.string().min(3, "Lokasi tujuan/pengembalian minimal 3 karakter"),
  fullName: z.string().min(3, "Nama lengkap minimal 3 karakter"),
  ktpNumber: z
    .string()
    .regex(/^\d{16}$/, "Nomor KTP harus tepat 16 digit angka"),
  whatsappNumber: z
    .string()
    .regex(/^[0-9+]{9,16}$/, "Nomor WhatsApp tidak valid"),
  email: z.string().email("Format email tidak valid").optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  customerNotes: z.string().optional().or(z.literal("")),
  paymentMethod: z
    .enum(["BANK_TRANSFER", "EWALLET_MANUAL", "GATEWAY_SANDBOX"])
    .optional()
    .default("BANK_TRANSFER"),
  captchaToken: z.string().optional().default(""),
});
