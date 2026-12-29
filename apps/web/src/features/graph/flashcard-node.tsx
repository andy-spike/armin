import { memo, useEffect, useRef } from "react";
import {
  Handle,
  Position,
  useNodeId,
  useUpdateNodeInternals,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Archive } from "lucide-react";
import { Badge, StateBadge, type ReviewState } from "@/components/ui/badge";
import { FlashcardTypeBadge } from "@/features/cards/flashcard-type-badge";
import type { FlashcardType } from "@armin/core/flashcard-types";
import { cn } from "@/lib/utils";

export type NodeEmphasis = "active" | "connected" | "dimmed" | null;

type CardNodeData = {
  front: string;
  back: string;
  type: FlashcardType;
  state: ReviewState;
  locked: boolean;
  archived: boolean;
  isIsolated: boolean;
  emphasis: NodeEmphasis;
};

export type CardFlowNode = Node<CardNodeData, "card">;

const SIDES: { id: string; position: Position }[] = [
  { id: "top", position: Position.Top },
  { id: "right", position: Position.Right },
  { id: "bottom", position: Position.Bottom },
  { id: "left", position: Position.Left },
];

function CardNodeComponent({ data, selected }: NodeProps<CardFlowNode>) {
  const nodeId = useNodeId();
  const updateNodeInternals = useUpdateNodeInternals();

  const measuredOnce = useRef(false);
  useEffect(() => {
    if (!measuredOnce.current) {
      measuredOnce.current = true;
      return;
    }
    if (nodeId) updateNodeInternals(nodeId);
  }, [nodeId, data.front, data.back, updateNodeInternals]);

  const isActive = selected || data.emphasis === "active";
  const isConnected = data.emphasis === "connected";
  const isDimmed = data.emphasis === "dimmed";

  return (
    <div
      className={cn(
        "group relative w-[240px] overflow-hidden border border-border px-3.5 py-3 transition-[opacity,border-color,box-shadow] duration-150",
        isActive
          ? "border-accent ring-2 ring-accent/30"
          : isConnected
            ? "border-accent/50"
            : "hover:border-border-strong",
        data.locked ? "bg-bg" : "bg-surface",
        isDimmed && "opacity-35",
      )}
    >
      {SIDES.map(({ id, position }) => (
        <Handle key={id} id={id} type="source" position={position} className="card-graph-handle" />
      ))}

      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <StateBadge state={data.state} locked={data.locked} />
        {data.archived && (
          <Badge className="bg-surface-sunken text-muted">
            <Archive className="h-3 w-3" aria-hidden />
            Archived
          </Badge>
        )}
        <FlashcardTypeBadge type={data.type} />
        {data.isIsolated && (
          <span className="text-[0.75rem] font-medium uppercase tracking-wide text-muted">
            Isolated
          </span>
        )}
      </div>

      <p
        className={cn(
          "line-clamp-2 whitespace-pre-wrap break-words text-[0.875rem] font-semibold leading-snug",
          data.locked ? "text-muted" : "text-ink",
        )}
      >
        {data.front}
      </p>
      {data.back && (
        <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words border-t border-border/60 pt-1.5 text-[0.75rem] leading-snug text-muted">
          {data.back}
        </p>
      )}
    </div>
  );
}

export const FlashcardNode = memo(CardNodeComponent);
