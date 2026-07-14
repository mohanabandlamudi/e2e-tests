"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Bell } from "lucide-react";
import { SpiritFoodTemplatesTab } from "./SpiritFoodTemplatesTab";
import { AuthTemplatesTab } from "./AuthTemplatesTab";

export function NotificationTemplateManagerPage() {
  const [activeTab, setActiveTab] = useState<string>("auth");

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SidebarTrigger />
          <div className="flex items-center gap-2">
            <Bell width={20} height={20} className="text-black" />
            <h1 className="text-xl font-bold">Notification Template Manager</h1>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1">
        <TabsList variant="adminPrimary" className="self-start">
          <TabsTrigger variant="adminQuaternary" value="auth">
            Auth Templates
          </TabsTrigger>
          <TabsTrigger variant="adminQuaternary" value="spiritFood">
            Spirit Food Templates
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 mt-4 relative bg-white border border-[#EBEBF0] rounded-2xl overflow-hidden p-3 shadow-sm">
          <TabsContent value="auth" className="flex-1 mt-0">
            <AuthTemplatesTab />
          </TabsContent>
          <TabsContent value="spiritFood" className="flex-1 mt-0">
            <SpiritFoodTemplatesTab />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
