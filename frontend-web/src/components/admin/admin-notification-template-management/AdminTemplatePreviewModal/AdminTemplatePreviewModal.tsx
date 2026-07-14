"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import type { AdminTemplatePreviewModalProps } from "./AdminTemplatePreviewModal.types";

export function AdminTemplatePreviewModal({ visible, onClose, title, sections }: AdminTemplatePreviewModalProps) {
  return (
    <Dialog open={visible} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col gap-0 p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="font-bevellier">{title}</DialogTitle>
          <DialogDescription className="font-fredoka">Preview of the generated notification</DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 p-6">
          <div className="flex flex-col gap-6">
            {sections.map((section, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider font-bevellier">
                  {section.label}
                </span>
                <div className="bg-muted/50 p-4 rounded-lg whitespace-pre-wrap font-mono text-sm border border-border/50 font-fredoka">
                  {section.isHtml ? <div dangerouslySetInnerHTML={{ __html: section.content }} /> : section.content}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="p-4 border-t flex justify-end shrink-0">
          <Button variant="actionCancel" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
