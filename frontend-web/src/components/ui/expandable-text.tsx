"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ExpandableTextProps extends React.HTMLAttributes<HTMLDivElement> {
  text: string;
  maxLines?: number;
}

export function ExpandableText({ text, maxLines = 2, className, ...props }: ExpandableTextProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [isTruncated, setIsTruncated] = React.useState(false);
  const textRef = React.useRef<HTMLParagraphElement>(null);

  React.useLayoutEffect(() => {
    if (textRef.current) {
      setIsTruncated(textRef.current.scrollHeight > textRef.current.clientHeight);
    }
  }, [text]);

  return (
    <div className={cn("flex flex-col items-start", className)} {...props}>
      <p
        ref={textRef}
        className={cn("text-sm", !isExpanded && `line-clamp-${maxLines}`)}
        style={
          !isExpanded
            ? { WebkitLineClamp: maxLines, display: "-webkit-box", WebkitBoxOrient: "vertical", overflow: "hidden" }
            : undefined
        }
      >
        {text}
      </p>
      {(isTruncated || isExpanded) && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[11px] font-semibold text-blue-500 mt-1 hover:underline"
        >
          {isExpanded ? "Show Less" : "Show More"}
        </button>
      )}
    </div>
  );
}
