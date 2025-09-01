import { Video, Settings, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { GridLayout } from "@/pages/home";

interface TopNavigationProps {
  gridLayout: GridLayout;
  setGridLayout: (layout: GridLayout) => void;
  isConnected: boolean;
  cameraCount: number;
}

export default function TopNavigation({
  gridLayout,
  setGridLayout,
  isConnected,
  cameraCount,
}: TopNavigationProps) {
  const { toast } = useToast();

  const gridOptions: { layout: GridLayout; label: string }[] = [
    { layout: "1x1", label: "1×1" },
    { layout: "2x2", label: "2×2" },
    { layout: "3x3", label: "3×3" },
    { layout: "4x4", label: "4×4" },
    { layout: "8x8", label: "8×8" },
  ];

  const handleSettingsClick = () => {
    toast({
      title: "Settings",
      description: "Settings panel will be implemented soon",
    });
  };

  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Video className="text-primary text-xl" />
            <h1 className="text-xl font-semibold">CCTV Network Monitor</h1>
          </div>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <span 
              className={`status-dot ${isConnected ? 'status-online' : 'status-offline'}`}
              data-testid="status-network"
            />
            <span data-testid="text-network-status">
              {isConnected ? "Network Active" : "Network Disconnected"}
            </span>
            <span>•</span>
            <span data-testid="text-camera-count">{cameraCount} Cameras Detected</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* View Toggle Controls */}
          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">View:</span>
            <div className="inline-flex rounded-md border border-border" role="group">
              {gridOptions.map((option, index) => (
                <Button
                  key={option.layout}
                  data-testid={`button-grid-${option.layout}`}
                  onClick={() => setGridLayout(option.layout)}
                  variant={gridLayout === option.layout ? "default" : "secondary"}
                  size="sm"
                  className={`px-3 py-1.5 text-xs font-medium ${
                    index === 0 ? "rounded-l-md rounded-r-none" :
                    index === gridOptions.length - 1 ? "rounded-r-md rounded-l-none" :
                    "rounded-none"
                  } border-l border-border`}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Discovery Status */}
          <div className="flex items-center space-x-2 px-3 py-1.5 bg-muted rounded-md">
            <div className="status-dot status-streaming discovery-pulse" data-testid="status-discovery" />
            <span className="text-xs font-medium">Auto-Discovery</span>
          </div>

          {/* Settings */}
          <Button
            data-testid="button-settings"
            onClick={handleSettingsClick}
            variant="ghost"
            size="sm"
            className="p-2 hover:bg-muted rounded-md transition-colors"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
