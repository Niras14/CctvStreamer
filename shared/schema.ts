import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const cameras = pgTable("cameras", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  ip: text("ip").notNull().unique(),
  port: integer("port").notNull().default(554),
  username: text("username"),
  password: text("password"),
  streamUrl: text("stream_url"),
  resolution: text("resolution").default("1920x1080"),
  fps: integer("fps").default(30),
  isOnline: boolean("is_online").default(false),
  isStreaming: boolean("is_streaming").default(false),
  isRecording: boolean("is_recording").default(false),
  lastSeen: timestamp("last_seen"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const discoverySettings = pgTable("discovery_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  networkRange: text("network_range").notNull().default("192.168.1.0/24"),
  isAutoDiscoveryEnabled: boolean("is_auto_discovery_enabled").default(true),
  discoveryInterval: integer("discovery_interval").default(30000), // 30 seconds
  updatedAt: timestamp("updated_at").default(sql`now()`),
});

export const insertCameraSchema = createInsertSchema(cameras).omit({
  id: true,
  createdAt: true,
  lastSeen: true,
});

export const insertDiscoverySettingsSchema = createInsertSchema(discoverySettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertCamera = z.infer<typeof insertCameraSchema>;
export type Camera = typeof cameras.$inferSelect;
export type InsertDiscoverySettings = z.infer<typeof insertDiscoverySettingsSchema>;
export type DiscoverySettings = typeof discoverySettings.$inferSelect;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("camera_discovered"),
    payload: z.object({
      camera: z.object({
        ip: z.string(),
        name: z.string(),
        resolution: z.string().optional(),
        fps: z.number().optional(),
      }),
    }),
  }),
  z.object({
    type: z.literal("camera_status_changed"),
    payload: z.object({
      cameraId: z.string(),
      isOnline: z.boolean(),
      isStreaming: z.boolean(),
    }),
  }),
  z.object({
    type: z.literal("discovery_progress"),
    payload: z.object({
      progress: z.number(),
      currentIp: z.string(),
      found: z.number(),
      cameras: z.number(),
    }),
  }),
  z.object({
    type: z.literal("stream_started"),
    payload: z.object({
      cameraId: z.string(),
      streamUrl: z.string(),
    }),
  }),
  z.object({
    type: z.literal("stream_stopped"),
    payload: z.object({
      cameraId: z.string(),
    }),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;
