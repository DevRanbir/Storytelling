import { cn } from '../../lib/utils';

export const ProgressiveBlur = ({ className, blurIntensity = 10 }) => {
    return (
        <div className={cn('relative w-full', className)}>
            <div
                style={{
                    backdropFilter: `blur(${blurIntensity}px)`,
                    maskImage: `linear-gradient(to bottom, transparent, black)`,
                    WebkitMaskImage: `linear-gradient(to bottom, transparent, black)`,
                }}
                className="absolute inset-0 w-full h-full"
            />
            {/* Optional: Second layer for smoother gradient if needed, but 1 layer with gradient mask is usually clean */}
        </div>
    );
};
