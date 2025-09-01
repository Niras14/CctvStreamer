import { type Camera, type InsertCamera, type DiscoverySettings, type InsertDiscoverySettings } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Camera operations
  getCamera(id: string): Promise<Camera | undefined>;
  getCameraByIp(ip: string): Promise<Camera | undefined>;
  getAllCameras(): Promise<Camera[]>;
  createCamera(camera: InsertCamera): Promise<Camera>;
  updateCamera(id: string, updates: Partial<Camera>): Promise<Camera | undefined>;
  deleteCamera(id: string): Promise<boolean>;
  
  // Discovery settings operations
  getDiscoverySettings(): Promise<DiscoverySettings | undefined>;
  updateDiscoverySettings(settings: Partial<InsertDiscoverySettings>): Promise<DiscoverySettings>;
}

export class MemStorage implements IStorage {
  private cameras: Map<string, Camera>;
  private discoverySettings: DiscoverySettings;

  constructor() {
    this.cameras = new Map();
    this.discoverySettings = {
      id: randomUUID(),
      networkRange: "192.168.1.0/24",
      isAutoDiscoveryEnabled: true,
      discoveryInterval: 30000,
      updatedAt: new Date(),
    };
  }

  async getCamera(id: string): Promise<Camera | undefined> {
    return this.cameras.get(id);
  }

  async getCameraByIp(ip: string): Promise<Camera | undefined> {
    return Array.from(this.cameras.values()).find(camera => camera.ip === ip);
  }

  async getAllCameras(): Promise<Camera[]> {
    return Array.from(this.cameras.values());
  }

  async createCamera(insertCamera: InsertCamera): Promise<Camera> {
    const id = randomUUID();
    const camera: Camera = {
      id,
      name: insertCamera.name,
      ip: insertCamera.ip,
      port: insertCamera.port ?? 554,
      username: insertCamera.username ?? null,
      password: insertCamera.password ?? null,
      streamUrl: insertCamera.streamUrl ?? null,
      resolution: insertCamera.resolution ?? "1920x1080",
      fps: insertCamera.fps ?? 30,
      isOnline: insertCamera.isOnline ?? false,
      isStreaming: insertCamera.isStreaming ?? false,
      isRecording: insertCamera.isRecording ?? false,
      createdAt: new Date(),
      lastSeen: new Date(),
    };
    this.cameras.set(id, camera);
    return camera;
  }

  async updateCamera(id: string, updates: Partial<Camera>): Promise<Camera | undefined> {
    const camera = this.cameras.get(id);
    if (!camera) return undefined;

    const updatedCamera = { ...camera, ...updates };
    this.cameras.set(id, updatedCamera);
    return updatedCamera;
  }

  async deleteCamera(id: string): Promise<boolean> {
    return this.cameras.delete(id);
  }

  async getDiscoverySettings(): Promise<DiscoverySettings | undefined> {
    return this.discoverySettings;
  }

  async updateDiscoverySettings(settings: Partial<InsertDiscoverySettings>): Promise<DiscoverySettings> {
    this.discoverySettings = {
      ...this.discoverySettings,
      ...settings,
      updatedAt: new Date(),
    };
    return this.discoverySettings;
  }
}

export const storage = new MemStorage();
