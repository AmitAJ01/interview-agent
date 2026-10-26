import * as React from "react";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { AppHeader } from "@/components/dashboard/app-header";
import { WorkspaceProvider } from "@/components/dashboard/workspace-context";
import { CreateJDModal } from "@/components/dashboard/create-jd-modal";
import { EditJDModal } from "@/components/dashboard/edit-jd-modal";
import { DeleteJDModal } from "@/components/dashboard/delete-jd-modal";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkspaceProvider>
      <div className="flex h-screen w-full overflow-hidden bg-slate-950 text-slate-100 antialiased">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex shrink-0">
          <AppSidebar />
        </div>

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <AppHeader />
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>

        {/* Global Workspace Modals */}
        <CreateJDModal />
        <EditJDModal />
        <DeleteJDModal />
      </div>
    </WorkspaceProvider>
  );
}
