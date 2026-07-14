"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { AdminTemplateEditFormProps } from "./AdminTemplateEditForm.types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";

export function AdminTemplateEditForm({
  isOpen,
  onClose,
  title,
  showSubject,
  isSubjectRequired,
  subjectLabel = "Subject",
  subjectPlaceholder = "Subject",
  subject: initialSubject = "",
  body: initialBody = "",
  placeholders,
  requiredPlaceholders,
  onSave,
  isLoading,
}: AdminTemplateEditFormProps) {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSave = () => {
    onSave({ subject, body });
  };

  const handleInsert = (token: string) => {
    if (textareaRef.current) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const newBody = body.substring(0, start) + token + body.substring(end);
      setBody(newBody);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(start + token.length, start + token.length);
        }
      }, 0);
    } else {
      setBody((prev) => prev + token);
    }
  };

  const isSaveDisabled = isLoading || !body || (showSubject && isSubjectRequired && !subject);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[450px] p-0 flex flex-col">
        <SheetHeader className="px-6 bg-white sticky top-0 z-10 space-y-1 py-4 border-b">
          <div className="flex flex-row items-center justify-between">
            <div>
              <SheetTitle className="text-xl font-bold text-black font-bevellier">{title}</SheetTitle>
              <SheetDescription className="text-sm font-semibold text-[#656A73] font-fredoka">
                Edit the template contents below.
              </SheetDescription>
            </div>
            {/* <Button variant="outline" size="sm" onClick={handlePreview} disabled={!body} className="gap-2 shrink-0">
              <Eye className="w-4 h-4" />
              Preview Template
            </Button> */}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="px-4 py-4 space-y-6">
            {showSubject && (
              <div className="grid gap-2">
                <Label className="font-bevellier">
                  {subjectLabel} {isSubjectRequired && <span className="text-red-500">*</span>}
                </Label>
                <Input
                  className="font-fredoka"
                  placeholder={subjectPlaceholder}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
            )}

            <div className="grid gap-2">
              <Label className="font-bevellier">
                Body <span className="text-red-500">*</span>
              </Label>
              <Textarea
                ref={textareaRef}
                placeholder="Template body..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="min-h-[250px] resize-y font-fredoka"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label className="font-bevellier">Available Placeholders</Label>
              <div className="flex flex-col gap-2">
                {Object.entries(placeholders).length === 0 ? (
                  <span className="text-sm text-muted-foreground font-medium bg-muted/50 p-3 rounded-lg font-fredoka">
                    No placeholders available.
                  </span>
                ) : (
                  Object.entries(placeholders).map(([token, desc]) => (
                    <div
                      key={token}
                      className="flex flex-col bg-[#F9FAFB] border border-[#EBEBF0] rounded-lg p-3 gap-2 transition-colors hover:bg-slate-50"
                    >
                      <div className="flex flex-row items-center justify-between gap-4">
                        <div className="flex flex-row items-center gap-1 flex-wrap">
                          <span className="font-mono font-bold text-[13px] text-primary bg-primary/10 px-2 py-0.5 rounded-md shrink-0 border border-primary/20">
                            {token}
                          </span>
                          {requiredPlaceholders.includes(token) && (
                            <span className="text-red-500 font-bold text-sm">*</span>
                          )}
                        </div>
                        <div className="flex flex-row gap-1.5 shrink-0">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="h-7 px-2.5 text-[11px] font-bold"
                            onClick={() => handleInsert(token)}
                          >
                            Insert
                          </Button>
                        </div>
                      </div>
                      {desc && <span className="text-xs text-muted-foreground font-medium font-fredoka">{desc}</span>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </ScrollArea>

        <SheetFooter className="p-4 bg-white border-t flex flex-row justify-end gap-3 sticky bottom-0">
          <SheetClose asChild>
            <Button variant="actionCancel" disabled={isLoading} className="flex-1">
              Cancel
            </Button>
          </SheetClose>
          <Button variant="actionSubmit" onClick={handleSave} disabled={isSaveDisabled} className="flex-1">
            {isLoading ? "Saving..." : "Save"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
