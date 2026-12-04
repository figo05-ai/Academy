interface ToolIconProps {
    tool: { slug: string; title?: string; logoUrl?: string | null };
    size?: number;
}

export default function ToolIcon({ tool, size = 28 }: ToolIconProps) {
    if (tool.logoUrl) {
        return (
            <img
                src={tool.logoUrl}
                alt={tool.title || tool.slug}
                width={size}
                height={size}
                style={{
                    objectFit: "contain",
                    maxWidth: "100%",
                    maxHeight: "100%",
                }}
            />
        );
    }

    if (tool.slug === "autocad") {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <polygon points="12 2 2 22 8.5 22 10.5 17 13.5 17 15.5 22 22 22 12 2" />
                <line x1="10.5" y1="17" x2="13.5" y2="17" />
            </svg>
        );
    }
    if (tool.slug === "sketchup") {
        return (
            <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
        );
    }
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
            <path d="M4 7.5l8 4.5 8-4.5" />
            <path d="M12 12v9" />
        </svg>
    );
}
