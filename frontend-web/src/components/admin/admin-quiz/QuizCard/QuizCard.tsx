"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Pencil, Trash2, Send, Archive, Copy, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateString } from "@/utils/formatting/formatting";
import { useQuizCard } from "./QuizCard.hooks";
import type { QuizCardProps } from "./QuizCard.types";
import { QUIZ_STATUS_LABELS } from "@/resources/admin-quiz/admin-quiz.constants";

const QuizCardComponent = (props: QuizCardProps) => {
  const { onEdit, onDelete, onPublish, onArchive, onClone, onSchedule } = props;
  const { item, difficultyLabel, cardBgColor, cardBorderColor } = useQuizCard(props);

  return (
    <div
      className={cn(
        "rounded-xl border overflow-hidden transition-all hover:shadow-md p-4 flex flex-col h-full gap-3",
        cardBgColor,
        cardBorderColor
      )}
    >
      {/* 1. Title & Description */}
      <div>
        <p className="text-sm font-bold text-[#1a1a1a] line-clamp-1 leading-snug">{item.title}</p>
        <p className="text-xs text-[#656A73] line-clamp-2 mt-1">{item.description}</p>
      </div>

      {/* 2. Info Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant={`difficulty${item.difficulty}`} size="sm">
          {difficultyLabel}
        </Badge>
        <Badge variant={`status${item.status}`} size="sm">
          {QUIZ_STATUS_LABELS[item.status]}
        </Badge>
        <Badge variant="question" size="sm">
          {item.totalQuestions} Questions
        </Badge>
        <Badge className="bg-pink-100 text-pink-500 hover:bg-bg-pink-100/10 border-none px-2 py-0.5 text-[10px] font-bold">
          {item.totalPoints} pts
        </Badge>
        {item.enableForSample && (
          <Badge className="bg-[#8B5CF6]/10 text-[#8B5CF6] hover:bg-[#8B5CF6]/10 border-none px-2 py-0.5 text-[10px] font-bold">
            Sample
          </Badge>
        )}
      </div>

      {/* 3. Tags */}
      {(item.tags || []).length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {(item.tags || []).slice(0, 3).map((tag, index) => (
            <Badge
              key={index}
              variant="outline"
              className="text-[9px] px-2 py-0.5 bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] font-bold"
            >
              {tag}
            </Badge>
          ))}
          {(item.tags || []).length > 3 && (
            <span className="text-[10px] text-[#B4B4B4] font-bold ml-0.5">+{(item.tags || []).length - 3}</span>
          )}
        </div>
      )}

      {/* 4. Dates */}
      <div className="flex flex-col gap-1 text-[10px] text-[#94A3B8] font-medium pt-3 border-t border-[#F1F5F9] mt-auto">
        {item.createdAt && <span>Created: {formatDateString(item.createdAt)}</span>}
        {item.status === "Published" && item.publishedAt && (
          <span>Published: {formatDate(new Date(item.publishedAt), "MM/DD/YYYY")}</span>
        )}
        {item.status === "Draft" && item.publishAt && (
          <span className="text-blue-500 flex items-center gap-1">
            <Calendar className="h-2 w-2" /> Scheduled: {formatDate(new Date(item.publishAt), "MM/DD/YYYY")}
          </span>
        )}
      </div>

      {/* 5. Actions */}
      <div className="flex flex-wrap -mx-4 -mb-4 px-4 py-2 mt-2 gap-2 border-t border-[#F1F5F9]">
        {item.status === "Draft" && (
          <>
            <Button
              variant="actionEdit"
              size="sm"
              className="flex-1 h-8 text-[10px] px-2"
              onClick={() => onEdit?.(item)}
            >
              <Pencil className="h-3 w-3" />
              Edit
            </Button>
            <Button
              variant="actionPublish"
              size="sm"
              className="flex-1 h-8 text-[10px] px-2"
              onClick={() => onPublish?.(item)}
            >
              <Send className="h-3 w-3" />
              Publish
            </Button>
            <Button
              variant="actionSchedule"
              size="sm"
              className="flex-1 h-8 text-[10px] px-2"
              onClick={() => onSchedule?.(item)}
            >
              <Calendar className="h-3 w-3" />
              Schedule
            </Button>
            <Button
              variant="actionDelete"
              size="sm"
              className="flex-1 h-8 text-[10px] px-2"
              onClick={() => onDelete?.(item)}
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </Button>
          </>
        )}
        {item.status === "Published" && (
          <>
            <Button
              variant="actionArchive"
              size="sm"
              className="flex-1 h-8 text-[10px]"
              onClick={() => onArchive?.(item)}
            >
              <Archive className="h-3 w-3" />
              Archive
            </Button>
            <Button variant="actionClone" size="sm" className="flex-1 h-8 text-[10px]" onClick={() => onClone?.(item)}>
              <Copy className="h-3 w-3" />
              Clone
            </Button>
          </>
        )}
        {item.status === "Archived" && (
          <Button variant="actionClone" size="sm" className="flex-1 h-8 text-[10px]" onClick={() => onClone?.(item)}>
            <Copy className="h-3 w-3" />
            Clone
          </Button>
        )}
      </div>
    </div>
  );
};

QuizCardComponent.displayName = "QuizCard";

export const QuizCard = React.memo(QuizCardComponent);
