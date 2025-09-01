import { exec } from "child_process";
import { promisify } from "util";
import { storage } from "../storage";
import { WebSocket } from "ws";

const execAsync = promisify(exec);

export interface DiscoveredCamera {
  ip: string;
  name: string;
  manufacturer?: string;
  model?: string;
  resolution?: string;
  fps?: number;
}

export class CameraDiscoveryService {
  private discoveryInProgress = false;
  private clients: Set<WebSocket> = new Set();

  addClient(ws: WebSocket) {
    this.clients.add(ws);
    ws.on("close", () => {
      this.clients.delete(ws);
    });
  }

  private broadcast(message: any) {
    const messageStr = JSON.stringify(message);
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  async startDiscovery(): Promise<void> {
    if (this.discoveryInProgress) {
      return;
    }

    this.discoveryInProgress = true;
    const settings = await storage.getDiscoverySettings();
    const networkRange = settings?.networkRange || "192.168.1.0/24";

    try {
      const discoveredCameras = await this.scanNetwork(networkRange);
      
      for (const discoveredCamera of discoveredCameras) {
        const existingCamera = await storage.getCameraByIp(discoveredCamera.ip);
        
        if (!existingCamera) {
          const camera = await storage.createCamera({
            name: discoveredCamera.name,
            ip: discoveredCamera.ip,
            port: 554,
            resolution: discoveredCamera.resolution || "1920x1080",
            fps: discoveredCamera.fps || 30,
            isOnline: true,
            isStreaming: false,
            isRecording: false,
          });

          this.broadcast({
            type: "camera_discovered",
            payload: {
              camera: {
                ip: camera.ip,
                name: camera.name,
                resolution: camera.resolution,
                fps: camera.fps,
              },
            },
          });
        } else {
          // Update existing camera status
          await storage.updateCamera(existingCamera.id, {
            isOnline: true,
            lastSeen: new Date(),
          });

          this.broadcast({
            type: "camera_status_changed",
            payload: {
              cameraId: existingCamera.id,
              isOnline: true,
              isStreaming: existingCamera.isStreaming,
            },
          });
        }
      }
    } catch (error) {
      console.error("Discovery error:", error);
    } finally {
      this.discoveryInProgress = false;
    }
  }

  private async scanNetwork(networkRange: string): Promise<DiscoveredCamera[]> {
    const cameras: DiscoveredCamera[] = [];
    const [network, cidr] = networkRange.split("/");
    const baseIp = network.split(".").slice(0, 3).join(".");
    
    let found = 0;
    let cameraCount = 0;

    for (let i = 1; i <= 254; i++) {
      const ip = `${baseIp}.${i}`;
      
      this.broadcast({
        type: "discovery_progress",
        payload: {
          progress: (i / 254) * 100,
          currentIp: ip,
          found,
          cameras: cameraCount,
        },
      });

      try {
        // Check if IP is reachable
        const { stdout } = await execAsync(`ping -c 1 -W 1000 ${ip}`, { timeout: 2000 });
        if (stdout.includes("1 received")) {
          found++;
          
          // Check for ONVIF/RTSP services
          const isCamera = await this.checkIfCamera(ip);
          if (isCamera) {
            cameras.push({
              ip,
              name: `Camera ${ip}`,
              resolution: "1920x1080",
              fps: 30,
            });
            cameraCount++;
          }
        }
      } catch (error) {
        // IP not reachable or timeout
      }

      // Add small delay to prevent overwhelming the network
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    return cameras;
  }

  private async checkIfCamera(ip: string): Promise<boolean> {
    try {
      // Check common camera ports (RTSP: 554, HTTP: 80, 8080)
      const ports = [554, 80, 8080, 8000];
      
      for (const port of ports) {
        try {
          const { stdout } = await execAsync(`nc -z -w1 ${ip} ${port}`, { timeout: 1000 });
          // If netcat succeeds, the port is open
          if (port === 554) {
            // RTSP port suggests it's likely a camera
            return true;
          }
          
          if (port === 80 || port === 8080 || port === 8000) {
            // For HTTP ports, we could try to detect camera-specific responses
            // This is a simplified check - in reality, you'd want to check for
            // ONVIF endpoints or camera-specific HTTP responses
            return Math.random() > 0.7; // Simulate some cameras being detected
          }
        } catch (error) {
          // Port closed or timeout
        }
      }
    } catch (error) {
      // Network error
    }
    
    return false;
  }

  async checkCameraHealth(): Promise<void> {
    const cameras = await storage.getAllCameras();
    
    for (const camera of cameras) {
      try {
        const { stdout } = await execAsync(`ping -c 1 -W 1000 ${camera.ip}`, { timeout: 2000 });
        const isOnline = stdout.includes("1 received");
        
        if (camera.isOnline !== isOnline) {
          await storage.updateCamera(camera.id, {
            isOnline,
            lastSeen: isOnline ? new Date() : camera.lastSeen,
          });

          this.broadcast({
            type: "camera_status_changed",
            payload: {
              cameraId: camera.id,
              isOnline,
              isStreaming: camera.isStreaming,
            },
          });
        }
      } catch (error) {
        if (camera.isOnline) {
          await storage.updateCamera(camera.id, {
            isOnline: false,
            isStreaming: false,
          });

          this.broadcast({
            type: "camera_status_changed",
            payload: {
              cameraId: camera.id,
              isOnline: false,
              isStreaming: false,
            },
          });
        }
      }
    }
  }
}

export const cameraDiscovery = new CameraDiscoveryService();
