import { Plus, RefreshCw, Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Camera } from "@shared/schema";

interface SidebarProps {
  cameras: Camera[];
  stats: {
    online: number;
    offline: number;
    streaming: number;
  };
  discoveryProgress: {
    progress: number;
    currentIp: string;
    found: number;
    cameras: number;
  } | null;
}

export default function Sidebar({ cameras, stats, discoveryProgress }: SidebarProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const startDiscoveryMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/discovery/start"),
    onSuccess: () => {
      toast({
        title: "Discovery Started",
        description: "Scanning network for CCTV cameras...",
      });
    },
    onError: () => {
      toast({
        title: "Discovery Failed",
        description: "Failed to start camera discovery",
        variant: "destructive",
      });
    },
  });

  const toggleStreamMutation = useMutation({
    mutationFn: ({ cameraId, action }: { cameraId: string; action: "start" | "stop" }) =>
      apiRequest("POST", `/api/cameras/${cameraId}/stream/${action}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
    },
    onError: () => {
      toast({
        title: "Stream Error",
        description: "Failed to toggle camera stream",
        variant: "destructive",
      });
    },
  });

  const deleteCameraMutation = useMutation({
    mutationFn: (cameraId: string) => apiRequest("DELETE", `/api/cameras/${cameraId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cameras"] });
      toast({
        title: "Camera Removed",
        description: "Camera has been removed from monitoring",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to remove camera",
        variant: "destructive",
      });
    },
  });

  const handleRefreshDiscovery = () => {
    startDiscoveryMutation.mutate();
  };

  const handleAddCameraManually = () => {
    toast({
      title: "Add Camera",
      description: "Manual camera addition will be implemented soon",
    });
  };

  const handleToggleStream = (camera: Camera) => {
    const action = camera.isStreaming ? "stop" : "start";
    toggleStreamMutation.mutate({ cameraId: camera.id, action });
  };

  const handleRemoveCamera = (cameraId: string) => {
    deleteCameraMutation.mutate(cameraId);
  };

  return (
    <aside className="w-80 bg-card border-r border-border flex flex-col">
      {/* Camera Management Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Camera Management</h2>
          <Button
            data-testid="button-refresh-discovery"
            onClick={handleRefreshDiscovery}
            variant="ghost"
            size="sm"
            className="p-1.5 hover:bg-muted rounded-md transition-colors"
            disabled={startDiscoveryMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 ${startDiscoveryMutation.isPending ? "animate-spin" : ""}`} />
          </Button>
        </div>
        
        {/* Discovery Status Panel */}
        <div className="bg-muted rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Network Scanning</span>
            <span className="text-xs text-muted-foreground" data-testid="text-discovery-progress">
              {discoveryProgress?.currentIp || "Idle"}
            </span>
          </div>
          <Progress 
            value={discoveryProgress?.progress || 0} 
            className="w-full h-2"
            data-testid="progress-discovery"
          />
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span data-testid="text-found-devices">Found: {discoveryProgress?.found || 0} devices</span>
            <span data-testid="text-found-cameras">CCTV: {discoveryProgress?.cameras || 0} cameras</span>
          </div>
        </div>

        {/* Add Camera Manually */}
        <Button
          data-testid="button-add-camera"
          onClick={handleAddCameraManually}
          variant="outline"
          className="w-full flex items-center justify-center space-x-2 p-2 border border-dashed border-border rounded-lg hover:bg-muted transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="text-sm">Add Camera Manually</span>
        </Button>
      </div>

      {/* Camera List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-2">
          {cameras.map((camera) => (
            <div
              key={camera.id}
              className="bg-muted rounded-lg p-3 hover:bg-muted/80 transition-colors cursor-pointer"
              data-testid={`camera-card-${camera.id}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span 
                    className={`status-dot ${
                      camera.isOnline 
                        ? camera.isStreaming 
                          ? 'status-streaming' 
                          : 'status-online'
                        : 'status-offline'
                    }`}
                    data-testid={`status-${camera.id}`}
                  />
                  <span className="text-sm font-medium" data-testid={`name-${camera.id}`}>
                    {camera.name}
                  </span>
                </div>
                <div className="flex items-center space-x-1">
                  <Button
                    data-testid={`button-toggle-stream-${camera.id}`}
                    onClick={() => handleToggleStream(camera)}
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-background rounded transition-colors"
                    disabled={!camera.isOnline || toggleStreamMutation.isPending}
                  >
                    {camera.isStreaming ? 
                      <Eye className="h-3 w-3" /> : 
                      <EyeOff className="h-3 w-3" />
                    }
                  </Button>
                  <Button
                    data-testid={`button-remove-camera-${camera.id}`}
                    onClick={() => handleRemoveCamera(camera.id)}
                    variant="ghost"
                    size="sm"
                    className="p-1 hover:bg-background rounded transition-colors text-destructive"
                    disabled={deleteCameraMutation.isPending}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex justify-between">
                  <span>IP:</span>
                  <span data-testid={`ip-${camera.id}`}>{camera.ip}</span>
                </div>
                {camera.isOnline ? (
                  <>
                    <div className="flex justify-between">
                      <span>Resolution:</span>
                      <span data-testid={`resolution-${camera.id}`}>{camera.resolution}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>FPS:</span>
                      <span data-testid={`fps-${camera.id}`}>{camera.fps}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-destructive">Connection Failed</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Stats */}
      <div className="p-4 border-t border-border">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-semibold text-primary" data-testid="stat-online">
              {stats.online}
            </div>
            <div className="text-xs text-muted-foreground">Online</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-destructive" data-testid="stat-offline">
              {stats.offline}
            </div>
            <div className="text-xs text-muted-foreground">Offline</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-green-500" data-testid="stat-streaming">
              {stats.streaming}
            </div>
            <div className="text-xs text-muted-foreground">Streaming</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
