"use client";

import { BibleIngestionForm } from "@/components/admin/admin-bible-manager/BibleIngestionForm";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Book } from "lucide-react";

export function BibleManagerPage() {
  return (
    <div className="w-full space-y-4 md:space-y-6 p-4 md:p-6 bg-white min-h-screen">
      {/* Desktop Header */}
      <div className="hidden md:flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SidebarTrigger />
          <div className="flex items-center gap-2">
            <Book width={20} height={20} className="text-black" />
            <h1 className="text-xl font-bold text-black">Bible Manager</h1>
          </div>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="md:hidden space-y-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <Book width={18} height={18} className="text-black" />
          <h1 className="text-lg font-bold text-black">Bible Manager</h1>
        </div>
      </div>

      <div className="max-w-4xl">
        <BibleIngestionForm />
      </div>
    </div>
  );
}
