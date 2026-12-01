"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getNavData } from "./docs-sidebar";
import { DocsSearch } from "./docs-search";
import { ModeToggle } from "./mode-toggle";

export function DocsNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="flex h-16 items-center px-4 md:px-8">
        <div className="mr-8 flex items-center gap-2.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex aspect-square size-6 items-center justify-center rounded-[4px] bg-primary text-primary-foreground">
              <Command className="size-3.5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-tight">MICTO</span>
              <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-widest leading-none">UI KIT</span>
            </div>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-end gap-1.5 md:gap-4">
          <div className="w-auto md:flex-none">
            <DocsSearch />
          </div>
          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild className="size-9 h-9 w-9">
              <Link
                href="https://github.com/Municipal-ICT-Office-Angono/micto-ui-kit"
                target="_blank"
                rel="noreferrer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-4"
                  aria-hidden="true"
                >
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
                <span className="sr-only">GitHub</span>
              </Link>
            </Button>
            <ModeToggle />
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="size-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-5/6 sm:w-[320px] overflow-y-auto p-6">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-left">
                  <div className="flex aspect-square size-6 items-center justify-center rounded-[4px] bg-primary text-primary-foreground">
                    <Command className="size-3.5" />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="text-sm font-bold tracking-tight text-left">MICTO</span>
                    <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-widest leading-none text-left">UI KIT</span>
                  </div>
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Navigation menu for mobile devices.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-8 flex flex-col gap-8 pb-10 px-1">
                {getNavData().map((section) => (
                  <div key={section.title} className="flex flex-col gap-3">
                    <h4 className="px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground/50">
                      {section.title}
                    </h4>
                    <div className="flex flex-col gap-1">
                      {section.items?.map((item) => {
                        const isActive = pathname === item.url;
                        return (
                          <Link
                            key={item.url}
                            href={item.url}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "flex h-10 items-center px-3.5 text-sm font-medium transition-colors hover:text-foreground rounded-lg",
                              isActive
                                ? "bg-muted text-foreground font-semibold"
                                : "text-muted-foreground/70 hover:bg-muted/50"
                            )}
                          >
                            {item.title}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
