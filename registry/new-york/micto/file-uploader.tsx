"use client";

/**
 * @title File Uploader
 * @description A drag-and-drop file uploader supporting local file queues and async remote uploads.
 * @categories react, component
 */
import {
  FileText,
  FileSpreadsheet,
  FileArchive,
  File,
  X,
  AlertCircle,
  CheckCircle2,
  Camera,
  Upload,
} from "lucide-react";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FileStatus {
  file: File;
  progress: number;
  status: "idle" | "uploading" | "success" | "error";
  error?: string;
  url?: string;
}

export interface FileUploaderProps {
  /** Mode A: Local Form State Array of Files */
  value?: File[];
  /** Fired when local state files are added or deleted */
  onChange?: (files: File[]) => void;

  /** Mode B: Perform actual upload and report progress (0 to 100) */
  onUpload?: (
    file: File,
    onProgress: (progress: number) => void,
  ) => Promise<string>;
  /** Fired after successful remote uploads, returning the list of remote URLs */
  onUploadComplete?: (urls: string[]) => void;

  /** Edit Mode: Pre-existing file URLs from server/database */
  initialUrls?: string[];
  /** Callback fired when a pre-existing file URL is removed */
  onRemoveInitial?: (url: string) => void;

  /** Constraints */
  multiple?: boolean;
  maxFiles?: number;
  maxSize?: number; // In megabytes (MB)
  accept?: string[]; // MIME types or extension globs e.g. ["image/*", "application/pdf"]

  /** Visual Settings */
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  variant?: "default" | "avatar";
  /** Fallback initials to show in avatar mode if no image is present */
  fallbackInitials?: string;
}

const getFileKey = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`;

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
};

const validateFileType = (file: File, acceptList?: string[]) => {
  if (!acceptList || acceptList.length === 0) {
    return true;
  }

  return acceptList.some((pattern) => {
    if (pattern.endsWith("/*")) {
      const typeGroup = pattern.split("/")[0];
      return file.type.startsWith(`${typeGroup}/`);
    }

    if (pattern.startsWith(".")) {
      return file.name.toLowerCase().endsWith(pattern.toLowerCase());
    }

    return file.type === pattern;
  });
};

function renderFileIcon(file: File) {
  const type = file.type;

  if (
    type.includes("sheet") ||
    type.includes("excel") ||
    type.includes("csv")
  ) {
    return (
      <FileSpreadsheet
        className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      />
    );
  }

  if (
    type.includes("zip") ||
    type.includes("tar") ||
    type.includes("rar") ||
    type.includes("compressed")
  ) {
    return (
      <FileArchive
        className="size-5 shrink-0 text-amber-600 dark:text-amber-400"
        aria-hidden="true"
      />
    );
  }

  if (
    type.includes("pdf") ||
    type.includes("word") ||
    type.includes("text")
  ) {
    return (
      <FileText
        className="size-5 shrink-0 text-blue-600 dark:text-blue-400"
        aria-hidden="true"
      />
    );
  }

  return (
    <File
      className="size-5 shrink-0 text-muted-foreground"
      aria-hidden="true"
    />
  );
}

const EMPTY_FILES: File[] = [];
const EMPTY_URLS: string[] = [];
const EMPTY_ACCEPT: string[] = [];

export function FileUploader({
  value = EMPTY_FILES,
  onChange,
  onUpload,
  onUploadComplete,
  initialUrls = EMPTY_URLS,
  onRemoveInitial,
  multiple = false,
  maxFiles = 10,
  maxSize = 5,
  accept = EMPTY_ACCEPT,
  placeholder = "Drag & drop files here, or click to browse",
  className,
  disabled = false,
  variant = "default",
  fallbackInitials,
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = React.useState(false);
  const [localQueue, setLocalQueue] = React.useState<
    Record<string, FileStatus>
  >({});
  const [errors, setErrors] = React.useState<string[]>([]);
  const [previewUrls, setPreviewUrls] = React.useState<Record<string, string>>(
    {},
  );

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const previewUrlsRef = React.useRef<Record<string, string>>({});
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      Object.values(previewUrlsRef.current).forEach((url) =>
        URL.revokeObjectURL(url),
      );
      previewUrlsRef.current = {};
    };
  }, []);

  const serializedInitialUrls = initialUrls.join(",");
  const [removedState, setRemovedState] = React.useState<{
    key: string;
    urls: string[];
  }>({ key: serializedInitialUrls, urls: [] });

  const markInitialRemoved = React.useCallback(
    (url: string) => {
      setRemovedState((prev) => {
        const current = prev.key === serializedInitialUrls ? prev.urls : [];
        if (current.includes(url)) return prev;
        return { key: serializedInitialUrls, urls: [...current, url] };
      });
    },
    [serializedInitialUrls],
  );

  const localInitialUrls = React.useMemo(() => {
    const removedSet =
      removedState.key === serializedInitialUrls
        ? new Set(removedState.urls)
        : new Set<string>();
    return initialUrls.filter((url) => !removedSet.has(url));
  }, [initialUrls, removedState, serializedInitialUrls]);

  const activeQueue = React.useMemo(() => {
    if (!onUpload) {
      return value.map((file) => {
        const key = getFileKey(file);
        const item: FileStatus = { file, progress: 0, status: "idle" };
        return [key, item] as [string, FileStatus];
      });
    }

    return Object.entries(localQueue);
  }, [localQueue, value, onUpload]);

  React.useEffect(() => {
    const activeKeys = new Set(activeQueue.map(([key]) => key));
    const current = previewUrlsRef.current;
    const next: Record<string, string> = { ...current };
    let changed = false;

    for (const key of Object.keys(current)) {
      if (!activeKeys.has(key)) {
        const url = current[key];
        if (url) URL.revokeObjectURL(url);
        delete next[key];
        changed = true;
      }
    }

    for (const [key, item] of activeQueue) {
      if (item.file.type.startsWith("image/") && !next[key]) {
        next[key] = URL.createObjectURL(item.file);
        changed = true;
      }
    }

    if (changed) {
      previewUrlsRef.current = next;
      setPreviewUrls(next);
    }
  }, [activeQueue]);

  const isAvatar = variant === "avatar";
  const actualMultiple = isAvatar ? false : multiple;
  const actualMaxFiles = isAvatar ? 1 : maxFiles;

  const handleFiles = async (fileList: FileList) => {
    if (disabled) return;

    setErrors([]);

    const incomingFiles = Array.from(fileList);
    const validIncoming: File[] = [];
    const newErrors: string[] = [];

    const currentCount =
      (onUpload ? Object.keys(localQueue).length : value.length) +
      localInitialUrls.length;

    if (!actualMultiple && incomingFiles.length > 1) {
      newErrors.push(
        "Multi-selection is disabled. Only a single file is allowed.",
      );
      setErrors(newErrors);
      return;
    }

    if (
      actualMultiple &&
      currentCount + incomingFiles.length > actualMaxFiles
    ) {
      newErrors.push(
        `Maximum file limit exceeded. You can only upload up to ${actualMaxFiles} files.`,
      );
      setErrors(newErrors);
      return;
    }

    incomingFiles.forEach((file) => {
      if (!validateFileType(file, accept)) {
        newErrors.push(
          `"${file.name}" has an unsupported file extension or type.`,
        );
        return;
      }

      if (file.size / 1024 / 1024 > maxSize) {
        newErrors.push(
          `"${file.name}" exceeds the maximum ${maxSize}MB size limit.`,
        );
        return;
      }

      validIncoming.push(file);
    });

    if (newErrors.length > 0) {
      setErrors(newErrors);
    }

    if (validIncoming.length === 0) return;

    if (!onUpload) {
      if (actualMultiple) {
        const mergedFiles = [...value, ...validIncoming].slice(
          0,
          actualMaxFiles,
        );
        onChange?.(mergedFiles);
      } else {
        const firstIncoming = validIncoming[0];
        if (firstIncoming) {
          onChange?.([firstIncoming]);
        }

        const removedUrl = localInitialUrls[0];
        if (removedUrl) {
          markInitialRemoved(removedUrl);
          onRemoveInitial?.(removedUrl);
        }
      }

      return;
    }

    const newStatuses: Record<string, FileStatus> = actualMultiple
      ? { ...localQueue }
      : {};
    const uploadPromises: Promise<string | undefined>[] = [];

    if (!actualMultiple) {
      const removedUrl = localInitialUrls[0];
      if (removedUrl) {
        markInitialRemoved(removedUrl);
        onRemoveInitial?.(removedUrl);
      }
    }

    validIncoming.forEach((file) => {
      const key = getFileKey(file);
      newStatuses[key] = {
        file,
        progress: 0,
        status: "uploading",
      };

      const promise = onUpload(file, (progress) => {
        if (!mountedRef.current) return;
        setLocalQueue((prev) => {
          const entry = prev[key];
          if (!entry) return prev;
          return {
            ...prev,
            [key]: { ...entry, progress },
          };
        });
      })
        .then((url) => {
          if (mountedRef.current) {
            setLocalQueue((prev) => {
              const entry = prev[key];
              if (!entry) return prev;
              return {
                ...prev,
                [key]: {
                  ...entry,
                  progress: 100,
                  status: "success" as const,
                  url,
                },
              };
            });
          }
          return url;
        })
        .catch((err) => {
          if (mountedRef.current) {
            setLocalQueue((prev) => {
              const entry = prev[key];
              if (!entry) return prev;
              return {
                ...prev,
                [key]: {
                  ...entry,
                  status: "error" as const,
                  error:
                    err instanceof Error ? err.message : "Upload failed.",
                },
              };
            });
          }
          return undefined;
        });

      uploadPromises.push(promise);
    });

    setLocalQueue(newStatuses);

    const completedUrls = (await Promise.all(uploadPromises)).filter(
      (url): url is string => typeof url === "string",
    );

    if (mountedRef.current && completedUrls.length > 0) {
      onUploadComplete?.(completedUrls);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (disabled || !e.dataTransfer.files) return;
    void handleFiles(e.dataTransfer.files);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void handleFiles(e.target.files);
    }
    e.target.value = "";
  };

  const removeFile = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (onUpload) {
      setLocalQueue((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } else {
      onChange?.(value.filter((f) => getFileKey(f) !== key));
    }
  };

  const handleRemoveAvatar = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (onUpload) {
      const firstKey = Object.keys(localQueue)[0];
      if (firstKey) {
        setLocalQueue((prev) => {
          const next = { ...prev };
          delete next[firstKey];
          return next;
        });
      }
    } else {
      onChange?.([]);
    }

    const removedUrl = localInitialUrls[0];
    if (removedUrl) {
      markInitialRemoved(removedUrl);
      onRemoveInitial?.(removedUrl);
    }
  };

  const triggerBrowse = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  if (variant === "avatar") {
    const firstItemEntry = activeQueue[0];
    const firstKey = firstItemEntry ? firstItemEntry[0] : undefined;
    const firstItem = firstItemEntry ? firstItemEntry[1] : undefined;
    const localAvatarUrl = firstKey ? previewUrls[firstKey] : undefined;
    const isUploading = firstItem?.status === "uploading";
    const progress = firstItem?.progress || 0;

    const avatarUrl =
      localAvatarUrl ||
      (localInitialUrls.length > 0 ? localInitialUrls[0] : undefined);
    const initials = fallbackInitials?.trim().substring(0, 2).toUpperCase();

    return (
      <div className={cn("flex flex-col items-center gap-3", className)}>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          disabled={disabled || isUploading}
          accept={accept.join(",")}
          onChange={handleFileInputChange}
          aria-label="Upload profile image"
        />

        <div className="relative flex items-center justify-center">
          {isUploading && (
            <svg
              viewBox="0 0 96 96"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 size-full scale-102 -rotate-90"
            >
              <circle
                cx="48"
                cy="48"
                r="45"
                className="stroke-muted/30"
                strokeWidth="3"
                fill="transparent"
              />
              <circle
                cx="48"
                cy="48"
                r="45"
                className="stroke-primary transition-[stroke-dashoffset] duration-300"
                strokeWidth="3"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 45}
                strokeDashoffset={2 * Math.PI * 45 * (1 - progress / 100)}
                strokeLinecap="round"
              />
            </svg>
          )}

          <div
            role="button"
            aria-label="Upload profile image"
            aria-disabled={disabled || isUploading || undefined}
            tabIndex={disabled || isUploading ? -1 : 0}
            onClick={isUploading ? undefined : triggerBrowse}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !isUploading) {
                e.preventDefault();
                triggerBrowse();
              }
            }}
            className={cn(
              "group relative flex size-24 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-muted-foreground/30 bg-muted/40 outline-hidden transition-[border-color,background-color,transform] hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isDragging && "scale-95 border-primary bg-primary/5",
              (disabled || isUploading) &&
                "cursor-not-allowed opacity-60 hover:border-muted-foreground/30",
            )}
            onDragOver={isUploading ? undefined : handleDragOver}
            onDragLeave={isUploading ? undefined : handleDragLeave}
            onDrop={isUploading ? undefined : handleDrop}
          >
            {avatarUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl}
                  alt="Profile preview"
                  className="size-full object-cover transition-transform group-hover:scale-105"
                />
                {!disabled && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <Camera className="mb-0.5 size-5 text-white" aria-hidden="true" />
                    <span className="text-[9px] font-bold tracking-wider text-white uppercase">
                      Change
                    </span>
                  </div>
                )}
              </>
            ) : isUploading ? (
              <div className="z-10 flex animate-pulse flex-col items-center justify-center gap-0.5 motion-reduce:animate-none">
                <span className="font-mono text-xs font-bold tabular-nums text-primary">
                  {progress}%
                </span>
                <span className="text-[9px] font-semibold tracking-tight text-muted-foreground uppercase">
                  Uploading
                </span>
              </div>
            ) : (
              <div className="flex size-full items-center justify-center bg-primary/10 font-semibold text-primary transition-colors duration-200 group-hover:bg-primary/15">
                {initials ? (
                  <span className="text-xl font-bold tracking-tight text-primary">
                    {initials}
                  </span>
                ) : (
                  <Camera
                    className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>
            )}
          </div>

          {avatarUrl && !disabled && !isUploading && (
            <button
              type="button"
              aria-label="Remove profile image"
              onClick={handleRemoveAvatar}
              className="absolute -top-1 -right-1 z-30 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-md transition-transform hover:scale-110 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-hidden active:scale-95"
              title="Remove profile image"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>

        {errors.length > 0 && (
          <p
            role="alert"
            className="mt-1 line-clamp-2 max-w-[150px] text-center text-[10px] font-semibold text-destructive"
          >
            {errors[0]}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple={actualMultiple}
        disabled={disabled}
        accept={accept.join(",")}
        onChange={handleFileInputChange}
        aria-label="Upload files"
      />

      <div
        role="button"
        aria-label={placeholder}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onClick={triggerBrowse}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerBrowse();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/20 bg-muted/20 px-6 py-10 text-center outline-hidden transition-[border-color,background-color,transform] hover:border-primary/50 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          isDragging && "scale-[0.99] border-primary bg-primary/5",
          disabled &&
            "cursor-not-allowed opacity-50 hover:border-muted-foreground/20 hover:bg-muted/20",
        )}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="pb-2">
            <Upload
              aria-hidden="true"
              className={cn(
                "size-6 text-muted-foreground transition-transform duration-300",
                isDragging && "-translate-y-1 text-primary",
              )}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-foreground">{placeholder}</p>
            <p className="text-xs text-muted-foreground">
              Max file size:{" "}
              <span className="font-semibold tabular-nums text-foreground/80">
                {maxSize}MB
              </span>{" "}
              •{" "}
              {accept.length > 0 ? (
                <span>
                  Allowed:{" "}
                  {accept
                    .map((a) =>
                      a
                        .replace("image/", "")
                        .replace("application/", "")
                        .toUpperCase(),
                    )
                    .join(", ")}
                </span>
              ) : (
                <span>Any file type</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-1 rounded-lg border border-destructive/10 bg-destructive/5 p-3.5"
        >
          {errors.map((err, i) => (
            <div
              key={`${err}-${i}`}
              className="flex items-start gap-2 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {(activeQueue.length > 0 || localInitialUrls.length > 0) && (
        <div className="divide-y overflow-hidden rounded-xl border bg-background shadow-xs">
          {localInitialUrls.map((url, idx) => {
            const fileName =
              url.substring(url.lastIndexOf("/") + 1) || `file-${idx}`;
            const isImage = /\.(jpeg|jpg|gif|png|webp|svg)/i.test(url);

            return (
              <div
                key={`initial-${url}-${idx}`}
                className="flex items-center gap-3.5 bg-muted/5 p-3.5 transition-colors hover:bg-muted/10"
              >
                {isImage ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={fileName}
                      className="size-10 shrink-0 rounded-lg border object-cover"
                    />
                  </>
                ) : (
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                    <FileText className="size-5" aria-hidden="true" />
                  </div>
                )}

                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-medium text-foreground">
                    {fileName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Server Asset
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Badge
                    variant="secondary"
                    className="border-emerald-500/15 bg-emerald-500/10 px-2 py-0.5 text-[10px] tracking-wider text-emerald-700 uppercase dark:text-emerald-400"
                  >
                    Saved
                  </Badge>

                  {!disabled && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${fileName}`}
                      className="size-7 rounded-md p-0 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
                      onClick={() => {
                        markInitialRemoved(url);
                        onRemoveInitial?.(url);
                      }}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

          {activeQueue.map(([key, item]) => {
            const isUploading = item.status === "uploading";
            const isSuccess = item.status === "success";
            const isError = item.status === "error";
            const isImage = item.file.type.startsWith("image/");
            const previewUrl = isImage ? previewUrls[key] : undefined;

            return (
              <div
                key={key}
                className="flex flex-col p-3.5 transition-colors hover:bg-muted/10"
              >
                <div className="flex items-center gap-3.5">
                  {isImage && previewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt={item.file.name}
                        className="size-10 shrink-0 rounded-lg border object-cover"
                      />
                    </>
                  ) : (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted">
                      {renderFileIcon(item.file)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.file.name}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {isUploading && (
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-primary">
                        {item.progress}%
                      </span>
                    )}

                    {isSuccess && (
                      <CheckCircle2
                        className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}

                    {isError && (
                      <div className="flex shrink-0 items-center gap-1.5 text-destructive">
                        <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
                        <span className="hidden max-w-[120px] truncate text-[11px] font-semibold sm:inline">
                          {item.error}
                        </span>
                      </div>
                    )}

                    {!disabled && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${item.file.name}`}
                        className="size-7 rounded-md p-0 text-muted-foreground/70 hover:bg-muted hover:text-foreground"
                        onClick={(e) => removeFile(key, e)}
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>

                {isUploading && (
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-1 animate-pulse rounded-full bg-primary transition-[width] duration-150 motion-reduce:animate-none"
                      style={{
                        width: `${item.progress}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
