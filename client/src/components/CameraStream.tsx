import { useState, useRef, useEffect } from "react";
import { Maximize, Video, Camera as CameraIcon, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { Camera } from "@shared/schema";

interface CameraStreamProps {
  camera: Camera;
}

export default function CameraStream({ camera }: CameraStreamProps) {
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(camera.isRecording);

  useEffect(() => {
    if (camera.streamUrl && videoRef.current) {
      // For HLS streams, you would typically use HLS.js
      // For now, we'll show a placeholder
      console.log(`Loading stream: ${camera.streamUrl}`);
    }
  }, [camera.streamUrl]);

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
        setIsFullscreen(false);
      } else {
        videoRef.current.requestFullscreen();
        setIsFullscreen(true);
      }
    }
  };

  const handleRecord = () => {
    setIsRecording(!isRecording);
    toast({
      title: isRecording ? "Recording Stopped" : "Recording Started",
      description: `Camera ${camera.name} is ${isRecording ? "no longer" : "now"} recording`,
    });
  };

  const handleSnapshot = () => {
    toast({
      title: "Snapshot Captured",
      description: `Snapshot saved for ${camera.name}`,
    });
  };

  return (
    <div 
      className="camera-stream rounded-lg border border-border overflow-hidden group"
      data-testid={`camera-stream-${camera.id}`}
    >
      <div className="relative w-full h-full">
        {camera.streamUrl ? (
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            autoPlay
            muted
            playsInline
            data-testid={`video-${camera.id}`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
            <div className="text-center">
              <Video className="h-8 w-8 text-muted-foreground mb-2 mx-auto" />
              <div className="text-sm text-muted-foreground">Connecting to stream...</div>
            </div>
          </div>
        )}
        
        {/* Camera overlay controls */}
        <div className="camera-overlay">
          <div className="absolute top-3 left-3 flex items-center space-x-2">
            <span 
              className={`status-dot ${camera.isStreaming ? 'status-streaming' : 'status-offline'}`}
              data-testid={`overlay-status-${camera.id}`}
            />
            <span 
              className="text-sm font-medium text-white drop-shadow"
              data-testid={`overlay-name-${camera.id}`}
            >
              {camera.name}
            </span>
          </div>
          
          <div className="absolute top-3 right-3">
            <Button
              data-testid={`button-fullscreen-${camera.id}`}
              onClick={handleFullscreen}
              variant="ghost"
              size="sm"
              className="p-1.5 bg-black/50 hover:bg-black/70 rounded transition-colors text-white"
            >
              <Maximize className="h-3 w-3" />
            </Button>
          </div>
          
          <div className="absolute bottom-3 left-3 text-xs text-white/80 drop-shadow">
            <div data-testid={`overlay-resolution-${camera.id}`}>{camera.resolution}</div>
            <div data-testid={`overlay-fps-${camera.id}`}>{camera.fps} FPS</div>
          </div>
          
          <div className="absolute bottom-3 right-3 flex items-center space-x-2">
            {isRecording && (
              <div className="flex items-center space-x-1 px-2 py-1 bg-red-500/80 rounded text-white text-xs">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <span>REC</span>
              </div>
            )}
            <Button
              data-testid={`button-record-${camera.id}`}
              onClick={handleRecord}
              variant="ghost"
              size="sm"
              className="p-1.5 bg-black/50 hover:bg-black/70 rounded transition-colors text-white"
            >
              {isRecording ? (
                <Square className="h-3 w-3" />
              ) : (
                <div className="w-3 h-3 border-2 border-white rounded-full" />
              )}
            </Button>
            <Button
              data-testid={`button-snapshot-${camera.id}`}
              onClick={handleSnapshot}
              variant="ghost"
              size="sm"
              className="p-1.5 bg-black/50 hover:bg-black/70 rounded transition-colors text-white"
            >
              <CameraIcon className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
