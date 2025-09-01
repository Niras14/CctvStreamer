import CameraStream from "./CameraStream";
import type { Camera } from "@shared/schema";
import { GridLayout } from "@/pages/home";

interface MainVideoGridProps {
  gridLayout: GridLayout;
  cameras: Camera[];
}

export default function MainVideoGrid({ gridLayout, cameras }: MainVideoGridProps) {
  const gridClass = `grid-${gridLayout}`;

  return (
    <main className="flex-1 p-6 overflow-hidden">
      <div className={`grid ${gridClass} gap-4 h-full`} data-testid="video-grid">
        {cameras.map((camera) => (
          <CameraStream key={camera.id} camera={camera} />
        ))}
        
        {/* Fill empty slots with placeholder */}
        {cameras.length === 0 && (
          <div className="camera-stream rounded-lg border border-border overflow-hidden flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl text-muted-foreground mb-2">📹</div>
              <div className="text-sm text-muted-foreground">
                No cameras streaming
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Start discovery to find cameras
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
