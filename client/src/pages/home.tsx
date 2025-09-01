import TopNavigation from "@/components/TopNavigation";
import Sidebar from "@/components/Sidebar";
import MainVideoGrid from "@/components/MainVideoGrid";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useCameraDiscovery } from "@/hooks/useCameraDiscovery";
import { useState } from "react";

export type GridLayout = "1x1" | "2x2" | "3x3" | "4x4" | "8x8";

export default function Home() {
  const [gridLayout, setGridLayout] = useState<GridLayout>("2x2");
  const { isConnected } = useWebSocket();
  const { cameras, stats, discoveryProgress } = useCameraDiscovery();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopNavigation
        gridLayout={gridLayout}
        setGridLayout={setGridLayout}
        isConnected={isConnected}
        cameraCount={cameras.length}
      />
      
      <div className="flex min-h-screen">
        <Sidebar
          cameras={cameras}
          stats={stats}
          discoveryProgress={discoveryProgress}
        />
        
        <MainVideoGrid
          gridLayout={gridLayout}
          cameras={cameras.filter(c => c.isStreaming)}
        />
      </div>
    </div>
  );
}
