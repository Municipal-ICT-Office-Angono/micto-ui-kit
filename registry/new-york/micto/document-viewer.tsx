"use client";

/**
 * @title DocumentViewer
 * @description A responsive, composable document viewing component system for PDFs and images.
 * @categories react, component, viewer
 */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Printer,
  Maximize2,
  Minimize2,
  FileText,
  PanelRight,
  PanelLeft,
  X,
} from "lucide-react";

export type DocumentType = "pdf" | "image" | "unsupported";

interface DocumentViewerContextValue {
  url: string;
  title?: string;
  scale: number;
  setScale: React.Dispatch<React.SetStateAction<number>>;
  rotation: number;
  setRotation: React.Dispatch<React.SetStateAction<number>>;
  isFullscreen: boolean;
  setIsFullscreen: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarPosition: "left" | "right";
  fileType: DocumentType;
  isDialog?: boolean;
  onDownload?: () => void;
  onPrint?: () => void;
}

const DocumentViewerContext = React.createContext<DocumentViewerContextValue>({
  url: "",
  title: "",
  scale: 1,
  setScale: () => {},
  rotation: 0,
  setRotation: () => {},
  isFullscreen: false,
  setIsFullscreen: () => {},
  sidebarOpen: true,
  setSidebarOpen: () => {},
  sidebarPosition: "right",
  fileType: "pdf",
});

export interface DocumentViewerProps extends React.HTMLAttributes<HTMLDivElement> {
  url: string;
  title?: string;
  initialScale?: number;
  sidebarPosition?: "left" | "right";
  isDialog?: boolean;
  onDownload?: () => void;
  onPrint?: () => void;
}

function detectFileType(url: string): DocumentType {
  const lower = url.toLowerCase();
  if (
    lower.startsWith("data:application/pdf") ||
    /\.pdf(\?|#|$)/i.test(lower)
  ) {
    return "pdf";
  }
  return "image";
}

export const DocumentViewer = React.forwardRef<
  HTMLDivElement,
  DocumentViewerProps
>(
  (
    {
      className,
      url,
      title,
      initialScale = 1,
      sidebarPosition = "right",
      isDialog = false,
      onDownload,
      onPrint,
      children,
      ...props
    },
    ref,
  ) => {
    const [scale, setScale] = React.useState(initialScale);
    const [rotation, setRotation] = React.useState(0);
    const [isFullscreen, setIsFullscreen] = React.useState(false);
    const [sidebarOpen, setSidebarOpen] = React.useState(!isDialog);

    React.useEffect(() => {
      if (!isFullscreen) return;

      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && !isDialog) {
          setIsFullscreen(false);
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }, [isFullscreen, isDialog]);

    const fileType = React.useMemo(() => detectFileType(url), [url]);

    const contextValue = React.useMemo(
      () => ({
        url,
        title,
        scale,
        setScale,
        rotation,
        setRotation,
        isFullscreen,
        setIsFullscreen,
        sidebarOpen,
        setSidebarOpen,
        sidebarPosition,
        fileType,
        isDialog,
        onDownload,
        onPrint,
      }),
      [
        url,
        title,
        scale,
        rotation,
        isFullscreen,
        sidebarOpen,
        sidebarPosition,
        fileType,
        isDialog,
        onDownload,
        onPrint,
      ],
    );

    return (
      <DocumentViewerContext.Provider value={contextValue}>
        <div
          ref={ref}
          className={cn(
            "relative flex min-h-[500px] flex-col overflow-hidden rounded-xl border bg-background text-foreground shadow-sm",
            isFullscreen &&
              "fixed inset-0 z-50 h-screen w-screen overscroll-contain rounded-none border-0",
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </DocumentViewerContext.Provider>
    );
  },
);
DocumentViewer.displayName = "DocumentViewer";

export interface DocumentViewerToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  showZoom?: boolean;
  showRotate?: boolean;
  showFullscreen?: boolean;
  showSidebarToggle?: boolean;
  actions?: React.ReactNode;
}

export const DocumentViewerToolbar = React.forwardRef<
  HTMLDivElement,
  DocumentViewerToolbarProps
>(
  (
    {
      className,
      showZoom = true,
      showRotate = true,
      showFullscreen,
      showSidebarToggle = true,
      actions,
      ...props
    },
    ref,
  ) => {
    const {
      title,
      scale,
      setScale,
      setRotation,
      isFullscreen,
      setIsFullscreen,
      sidebarOpen,
      setSidebarOpen,
      sidebarPosition,
      fileType,
      isDialog,
      onDownload,
      onPrint,
    } = React.useContext(DocumentViewerContext);

    const handleZoomIn = () => setScale((s) => Math.min(3, s + 0.25));
    const handleZoomOut = () => setScale((s) => Math.max(0.5, s - 0.25));
    const handleResetZoom = () => setScale(1);
    const handleRotateCw = () => setRotation((r) => (r + 90) % 360);

    const effectiveShowFullscreen = showFullscreen ?? !isDialog;

    return (
      <TooltipProvider>
        <div
          ref={ref}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-4 py-2.5 select-none",
            className,
          )}
          {...props}
        >
          <div className="flex min-w-0 items-center gap-3">
            {showSidebarToggle && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Toggle info panel"
                    aria-expanded={sidebarOpen}
                    className="size-8 px-0 text-muted-foreground hover:text-foreground"
                    onClick={() => setSidebarOpen((open) => !open)}
                  >
                    {sidebarPosition === "left" ? (
                      <PanelLeft className="size-4" aria-hidden="true" />
                    ) : (
                      <PanelRight className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Toggle Info Panel</TooltipContent>
              </Tooltip>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <FileText
                className="size-4.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              {title && (
                <span className="max-w-[200px] truncate text-xs font-bold sm:max-w-xs">
                  {title}
                </span>
              )}
              <Badge
                variant="secondary"
                className="px-1.5 py-0.5 font-mono text-[10px] font-medium"
              >
                {fileType.toUpperCase()}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {actions && (
              <div className="mr-2 flex items-center gap-1.5">{actions}</div>
            )}

            {showZoom && fileType === "image" && (
              <div className="flex items-center rounded-md border border-border/60 bg-background p-0.5 shadow-xs">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Zoom out"
                      className="size-7 px-0"
                      onClick={handleZoomOut}
                    >
                      <ZoomOut className="size-3.5" aria-hidden="true" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Zoom Out</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Reset zoom (${Math.round(scale * 100)}%)`}
                      className="h-7 px-2 font-mono text-[11px] tabular-nums"
                      onClick={handleResetZoom}
                    >
                      {Math.round(scale * 100)}%
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Reset Zoom</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Zoom in"
                      className="size-7 px-0"
                      onClick={handleZoomIn}
                    >
                      <ZoomIn className="size-3.5" aria-hidden="true" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Zoom In</TooltipContent>
                </Tooltip>
              </div>
            )}

            {showRotate && fileType === "image" && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="Rotate 90 degrees"
                    className="size-8 px-0"
                    onClick={handleRotateCw}
                  >
                    <RotateCw className="size-3.5" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Rotate 90°</TooltipContent>
              </Tooltip>
            )}

            {onDownload && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="Download file"
                    className="size-8 px-0"
                    onClick={onDownload}
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Download File</TooltipContent>
              </Tooltip>
            )}

            {onPrint && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label="Print document"
                    className="size-8 px-0"
                    onClick={onPrint}
                  >
                    <Printer className="size-3.5" aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Print Document</TooltipContent>
              </Tooltip>
            )}

            {effectiveShowFullscreen && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={
                      isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
                    }
                    className="size-8 px-0"
                    onClick={() => setIsFullscreen((f) => !f)}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </TooltipContent>
              </Tooltip>
            )}

            {isDialog && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <DialogClose asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-1 size-8 px-0 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" aria-hidden="true" />
                      <span className="sr-only">Close</span>
                    </Button>
                  </DialogClose>
                </TooltipTrigger>
                <TooltipContent side="bottom">Close Viewer</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </TooltipProvider>
    );
  },
);
DocumentViewerToolbar.displayName = "DocumentViewerToolbar";

export const DocumentViewerCanvas = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  const { url, title, scale, rotation, fileType } = React.useContext(
    DocumentViewerContext,
  );

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex min-h-[400px] flex-1 items-center justify-center overflow-auto bg-muted/10 p-6",
        className,
      )}
      {...props}
    >
      {fileType === "pdf" ? (
        <object
          data={url}
          type="application/pdf"
          className="h-full min-h-[500px] w-full rounded-lg border border-border/40 shadow-sm"
        >
          <div className="flex h-[500px] flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-muted/20 p-6 text-center">
            <FileText
              className="mb-2 size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mb-1 text-sm font-medium text-muted-foreground">
              PDF Preview Fallback
            </p>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary underline hover:text-primary/80"
            >
              Open Document Directly
            </a>
          </div>
        </object>
      ) : (
        <div
          className="relative flex items-center justify-center transition-transform duration-300 ease-out"
          style={{ transform: `scale(${scale})` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={title ? `${title} preview` : "Document preview"}
            style={{ transform: `rotate(${rotation}deg)` }}
            className="max-h-[70vh] max-w-full rounded-lg border border-border/40 bg-background object-contain shadow-md transition-transform duration-300 ease-out"
          />
        </div>
      )}
    </div>
  );
});
DocumentViewerCanvas.displayName = "DocumentViewerCanvas";

export interface DocumentViewerSidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string;
}

export const DocumentViewerSidebar = React.forwardRef<
  HTMLDivElement,
  DocumentViewerSidebarProps
>(({ className, width = "w-80", children, ...props }, ref) => {
  const { sidebarOpen, sidebarPosition } = React.useContext(
    DocumentViewerContext,
  );

  if (!sidebarOpen) return null;

  return (
    <div
      ref={ref}
      className={cn(
        "flex min-h-0 shrink-0 flex-col overflow-y-auto border-border/60 bg-background p-6 shadow-xs transition-[width,opacity] duration-200 ease-in-out md:h-full md:max-h-full",
        sidebarPosition === "left"
          ? "order-first border-r"
          : "order-last border-l",
        width,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});
DocumentViewerSidebar.displayName = "DocumentViewerSidebar";

export interface DocumentViewerDialogProps {
  trigger: React.ReactNode;
  url: string;
  title?: string;
  children: React.ReactNode;
}

export function DocumentViewerDialog({
  trigger,
  url,
  title,
  children,
}: DocumentViewerDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="flex h-[92vh] w-[1400px]! max-w-[92vw] flex-col overflow-hidden rounded-xl border-border/60 bg-background p-0 shadow-xl sm:max-w-[92vw]"
      >
        <DialogTitle className="sr-only">
          {title ?? "Document Viewer Modal"}
        </DialogTitle>
        <DocumentViewer
          url={url}
          title={title}
          isDialog
          className="h-full rounded-none border-0 shadow-none"
        >
          {children}
        </DocumentViewer>
      </DialogContent>
    </Dialog>
  );
}
