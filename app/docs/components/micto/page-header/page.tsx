import * as React from "react";
import { CodeBlock } from "@/components/code-block";
import { InstallCommandTabs } from "@/components/install-command-tabs";
import { Badge } from "@/components/ui/badge";
import { ComponentPreview } from "@/components/component-preview";
import { getCode, highlightCode } from "@/lib/get-code";
import { DocsHeader } from "@/components/docs-header";
import { DocsSectionHeading } from "@/components/docs-section-heading";
import { PropsTable } from "@/components/props-table";
import PageHeaderDemo from "@/registry/new-york/example/page-header-demo";

const installCommands = [
  {
    label: "pnpm",
    value: "pnpm dlx shadcn@latest add https://micto-ui-kit.misangono.net/r/micto/page-header.json",
  },
  {
    label: "npm",
    value: "npx shadcn@latest add https://micto-ui-kit.misangono.net/r/micto/page-header.json",
  },
];

const usageCode = `import { PageHeader } from "@/components/micto/page-header"

{/* Implementation */}
export default function Example() {
  return (
    <PageHeader 
      title="Page Header"
      description="A header component for pages"
      icon={Icon}
      metaTitle="Meta Title" //optional, display header title if not provided
      metaDescription="Meta Description" //optional, display header description if not provided
      className="className"
    >
  )
}`;

const presentationProps = [
  {
    name: "title",
    type: "string",
    default: "-",
    description: "The header title for the component or page.",
  },
  {
    name: "description",
    type: "string",
    default: "undefined",
    description: "Secondary text providing additional context.",
  },
  {
    name: "metaTitle",
    type: "string",
    default: "<header title>",
    description: "The meta title for the page.",
  },
  {
    name: "metaDescription",
    type: "string",
    default: "<header description>",
    description: "The meta description for the page.",
  },
  {
    name: "className",
    type: "string",
    default: "-",
    description: "Custom CSS classes for styling.",
  },
];

export default async function PageHeaderPage() {
  const previewRawCode = getCode("registry/new-york/example/page-header-demo.tsx");
  const previewHtml = await highlightCode(previewRawCode);
  const usageHtml = await highlightCode(usageCode, "tsx");

  const headerBadges = (
    <>
      <Badge variant="secondary" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider">
        React
      </Badge>
      <Badge variant="outline" className="rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wider border-primary/20 bg-primary/5 text-primary font-medium">
        Micto
      </Badge>
    </>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-12 pb-20 mt-8">
      <DocsHeader
        title="Page Header"
        description="A header component for pages"
        badges={headerBadges}
      />

      <div className="space-y-16">
        <section className="space-y-6">
          <DocsSectionHeading
            title="Interactive Demo"
            description="Basic usage and styling of the Page Header component."
          />
          <ComponentPreview code={previewRawCode} html={previewHtml}>
            <PageHeaderDemo />
          </ComponentPreview>
        </section>

        <section className="space-y-6">
          <DocsSectionHeading
            title="Installation"
            description="Install via the shadcn CLI."
          />
          <div className="rounded-xl border bg-muted/40 p-1">
            <InstallCommandTabs commands={installCommands} defaultValue="pnpm" />
          </div>
        </section>

        <section className="space-y-6">
          <DocsSectionHeading
            title="Usage"
            description="How to use the component in your application."
          />
          <div className="overflow-hidden rounded-xl border">
            <CodeBlock code={usageCode} html={usageHtml} language="tsx" />
          </div>
        </section>


        <section className="space-y-6">
          <DocsSectionHeading
            title="Properties"
            description="Available props for the Page Header component."
          />
          <PropsTable data={presentationProps} />
        </section>

      </div>
    </div>
  );
}
