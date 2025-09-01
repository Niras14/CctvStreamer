import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { cameraDiscovery } from "./services/cameraDiscovery";
import { streamManager } from "./services/streamManager";
import { insertCameraSchema, insertDiscoverySettingsSchema } from "@shared/schema";
import express from "express";
import path from "path";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Serve HLS streams
  app.use("/streams", express.static(path.join(process.cwd(), "dist/streams")));

  // Camera routes
  app.get("/api/cameras", async (req, res) => {
    try {
      const cameras = await storage.getAllCameras();
      res.json(cameras);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cameras" });
    }
  });

  app.post("/api/cameras", async (req, res) => {
    try {
      const cameraData = insertCameraSchema.parse(req.body);
      
      // Check if camera with this IP already exists
      const existingCamera = await storage.getCameraByIp(cameraData.ip);
      if (existingCamera) {
        return res.status(409).json({ message: "Camera with this IP already exists" });
      }

      const camera = await storage.createCamera(cameraData);
      res.status(201).json(camera);
    } catch (error) {
      res.status(400).json({ message: "Invalid camera data" });
    }
  });

  app.put("/api/cameras/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const camera = await storage.updateCamera(id, updates);
      if (!camera) {
        return res.status(404).json({ message: "Camera not found" });
      }
      
      res.json(camera);
    } catch (error) {
      res.status(400).json({ message: "Failed to update camera" });
    }
  });

  app.delete("/api/cameras/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Stop stream if active
      await streamManager.stopStream(id);
      
      const success = await storage.deleteCamera(id);
      if (!success) {
        return res.status(404).json({ message: "Camera not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete camera" });
    }
  });

  // Stream control routes
  app.post("/api/cameras/:id/stream/start", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await streamManager.startStream(id);
      
      if (!success) {
        return res.status(400).json({ message: "Failed to start stream" });
      }
      
      res.json({ message: "Stream started" });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/cameras/:id/stream/stop", async (req, res) => {
    try {
      const { id } = req.params;
      await streamManager.stopStream(id);
      res.json({ message: "Stream stopped" });
    } catch (error) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Discovery routes
  app.post("/api/discovery/start", async (req, res) => {
    try {
      await cameraDiscovery.startDiscovery();
      res.json({ message: "Discovery started" });
    } catch (error) {
      res.status(500).json({ message: "Failed to start discovery" });
    }
  });

  app.get("/api/discovery/settings", async (req, res) => {
    try {
      const settings = await storage.getDiscoverySettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch discovery settings" });
    }
  });

  app.put("/api/discovery/settings", async (req, res) => {
    try {
      const settingsData = insertDiscoverySettingsSchema.parse(req.body);
      const settings = await storage.updateDiscoverySettings(settingsData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Invalid settings data" });
    }
  });

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on("connection", (ws: WebSocket) => {
    console.log("Client connected to WebSocket");
    
    // Add client to discovery and stream services
    cameraDiscovery.addClient(ws);
    streamManager.addClient(ws);

    ws.on("close", () => {
      console.log("Client disconnected from WebSocket");
    });

    ws.on("error", (error) => {
      console.error("WebSocket error:", error);
    });
  });

  // Start periodic discovery and health checks
  const settings = await storage.getDiscoverySettings();
  if (settings?.isAutoDiscoveryEnabled) {
    setInterval(() => {
      cameraDiscovery.startDiscovery();
    }, settings.discoveryInterval || 30000);

    // Health check every 30 seconds
    setInterval(() => {
      cameraDiscovery.checkCameraHealth();
    }, 30000);
  }

  return httpServer;
}
