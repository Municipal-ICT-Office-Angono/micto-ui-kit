"use client";

import { PageHeader } from "@/components/micto/page-header"
import { Users } from "lucide-react"

// --- Main Demo ----------------------------------------------------------------
export default function PageHeaderDemo() {
  return (
    <div className="flex items-center justify-center p-8 w-full">

      {/* -- Complete header -- */}
      <section className="w-full">
        <div className="space-y-1">
          <h3 className="text-sm font-bold">Complete Header</h3>
          <p className="text-xs text-muted-foreground">
            Icon · Header title · Header description ·
          </p>
        </div>

        <div className="border-1 p-6 rounded-sm mt-3 mb-9">
          <PageHeader
            icon={Users}
            title="User Management"
            description="Manage your system users and permissions"
            className="max-w-[400px]"
          />
        </div>
      </section>
    </div>
  )
}
