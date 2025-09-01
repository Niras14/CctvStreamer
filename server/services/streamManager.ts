import { spawn, ChildProcess } from "child_process";
import { storage } from "../storage";
import { WebSocket } from "ws";

export class StreamManager {
  private activeStreams: Map<string, ChildProcess> = new Map();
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

  async startStream(cameraId: string): Promise<boolean> {
    const camera = await storage.getCamera(cameraId);
    if (!camera || !camera.isOnline) {
      return false;
    }

    if (this.activeStreams.has(cameraId)) {
      return true; // Already streaming
    }

    try {
      // Construct RTSP URL
      const rtspUrl = this.constructRtspUrl(camera);
      
      // Start FFmpeg process to convert RTSP to HLS
      const ffmpegProcess = spawn("ffmpeg", [
        "-i", rtspUrl,
        "-c:v", "libx264",
        "-c:a", "aac",
        "-preset", "ultrafast",
        "-tune", "zerolatency",
        "-f", "hls",
        "-hls_time", "1",
        "-hls_list_size", "3",
        "-hls_flags", "delete_segments",
        `-dist/streams/${cameraId}.m3u8`
      ]);

      ffmpegProcess.on("error", (error) => {
        console.error(`FFmpeg error for camera ${cameraId}:`, error);
        this.stopStream(cameraId);
      });

      ffmpegProcess.on("exit", (code) => {
        console.log(`FFmpeg process for camera ${cameraId} exited with code ${code}`);
        this.activeStreams.delete(cameraId);
        this.updateCameraStreamingStatus(cameraId, false);
      });

      this.activeStreams.set(cameraId, ffmpegProcess);
      await this.updateCameraStreamingStatus(cameraId, true);

      this.broadcast({
        type: "stream_started",
        payload: {
          cameraId,
          streamUrl: `/streams/${cameraId}.m3u8`,
        },
      });

      return true;
    } catch (error) {
      console.error(`Failed to start stream for camera ${cameraId}:`, error);
      return false;
    }
  }

  async stopStream(cameraId: string): Promise<void> {
    const ffmpegProcess = this.activeStreams.get(cameraId);
    if (ffmpegProcess) {
      ffmpegProcess.kill("SIGTERM");
      this.activeStreams.delete(cameraId);
      await this.updateCameraStreamingStatus(cameraId, false);

      this.broadcast({
        type: "stream_stopped",
        payload: {
          cameraId,
        },
      });
    }
  }

  private constructRtspUrl(camera: any): string {
    const { ip, port, username, password } = camera;
    const auth = username && password ? `${username}:${password}@` : "";
    return `rtsp://${auth}${ip}:${port}/stream1`;
  }

  private async updateCameraStreamingStatus(cameraId: string, isStreaming: boolean): Promise<void> {
    await storage.updateCamera(cameraId, {
      isStreaming,
      streamUrl: isStreaming ? `/streams/${cameraId}.m3u8` : undefined,
    });

    const camera = await storage.getCamera(cameraId);
    if (camera) {
      this.broadcast({
        type: "camera_status_changed",
        payload: {
          cameraId,
          isOnline: camera.isOnline,
          isStreaming,
        },
      });
    }
  }

  async stopAllStreams(): Promise<void> {
    const promises = Array.from(this.activeStreams.keys()).map(cameraId => 
      this.stopStream(cameraId)
    );
    await Promise.all(promises);
  }
}

export const streamManager = new StreamManager();
