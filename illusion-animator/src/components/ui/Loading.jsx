import { useEffect, useRef } from "react";
import lottie from "lottie-web";
import animationData from "../../assets/Create.json";

export default function Loading({ className = "", size = 200 }) {
  const containerRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      // Clean up previous instance just in case
      if (animRef.current) {
        animRef.current.destroy();
      }

      animRef.current = lottie.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        animationData: animationData, // Using the imported JSON directly
      });

      // Cleanup on unmount
      return () => {
        if (animRef.current) {
          animRef.current.destroy();
          animRef.current = null;
        }
      };
    }
  }, []); // Empty dependency array ensures run once on mount

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div 
        ref={containerRef} 
        style={{ width: size, height: size }} 
      />
    </div>
  );
}

export function FullPageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <Loading size={300} />
    </div>
  );
}
