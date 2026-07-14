"use client";

import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, Eye } from "lucide-react";

import type { AdminTemplateCardProps } from "./AdminTemplateCard.types";

export function AdminTemplateCard({ title, subject, body, onEdit, onPreview, isLoading }: AdminTemplateCardProps) {
  return (
    <Card className="flex flex-col h-full bg-white border border-[#EBEBF0] rounded-xl overflow-hidden">
      <CardContent className="p-4 flex flex-col flex-1 gap-4">
        <CardTitle className="text-[20px] font-bold text-black font-bevellier">{title}</CardTitle>

        {subject !== undefined && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] font-semibold text-[#4B5563] font-fredoka">Subject</span>
            <div className="bg-[#F9FAFB] border border-[#EBEBF0] rounded-lg p-3">
              <span className="text-[14px] line-clamp-2 text-[#111827] font-fredoka">{subject || "No subject"}</span>
            </div>
          </div>
        )}
        <div className="flex flex-col gap-1.5 flex-1">
          <span className="text-[14px] font-semibold text-[#4B5563] font-fredoka">Body</span>
          <div className="bg-[#F9FAFB] border border-[#EBEBF0] rounded-lg p-3 flex-1">
            <span className="text-[14px] line-clamp-4 text-[#111827] font-fredoka">{body || "No body content"}</span>
          </div>
        </div>
      </CardContent>

      <div className="px-4 py-3 flex flex-row items-center justify-between mt-auto">
        <span className="text-xs font-medium text-[#6B7280]">
          {/* {updatedAt && `Last updated ${format(new Date(updatedAt), "MMM d, yyyy")}`} */}
        </span>
        <div className="flex flex-row gap-2">
          {onPreview && (
            <Button
              variant="outline"
              size="sm"
              onClick={onPreview}
              disabled={isLoading}
              className="h-8 text-[11px] font-bold gap-1.5 px-3"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </Button>
          )}
          <Button
            variant="actionEdit"
            size="sm"
            onClick={onEdit}
            disabled={isLoading}
            className="h-8 text-[11px] font-bold gap-1.5 px-3"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </Button>
        </div>
      </div>
    </Card>
  );
}
