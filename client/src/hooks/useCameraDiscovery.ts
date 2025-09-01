import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useWebSocket } from "./useWebSocket";
import { useToast } from "./use-toast";
import type { Camera } from "@shared/schema";

export function useCameraDiscovery() {
  const queryClient = useQueryClient();
  const { lastMessage } = useWebSocket();
  const { toast } = useToast();
  
  const [discoveryProgress, setDiscoveryProgress] = useState<{
    progress: number;
    currentIp: string;
    found: number;
    cameras: number;
  } | null>(null);

  // Fetch cameras
  const { data: cameras = [], isLoading } = useQuery<Camera[]>({
    queryKey: ["/api/cameras"],
    refetchInterval: 10000, // Refetch every 10 seconds
  });

  // Calculate stats
  const stats = {
    online: cameras.filter(c => c.isOnline).length,
    offline: cameras.filter(c => !c.isOnline).length,
    streaming: cameras.filter(c => c.isStreaming).length,
  };

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage) return;

    switch (lastMessage.type) {
      case "camera_discovered":
        queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
        toast({
          title: "Camera Discovered",
          description: `Found ${lastMessage.payload.camera.name} at ${lastMessage.payload.camera.ip}`,
        });
        break;

      case "camera_status_changed":
        queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
        break;

      case "discovery_progress":
        setDiscoveryProgress(lastMessage.payload);
        break;

      case "stream_started":
        queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
        break;

      case "stream_stopped":
        queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
        break;
    }
  }, [lastMessage, queryClient, toast]);

  return {
    cameras,
    stats,
    discoveryProgress,
    isLoading,
  };
}
