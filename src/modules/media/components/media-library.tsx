'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Folder,
  FolderPlus,
  Grid2X2,
  Link2,
  List,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { SafeImage } from '@/components/shared/safe-image';
import { cn } from '@/lib/utils';
import type { MediaAssetDTO, MediaFolderDTO, MediaLibrarySnapshot } from '../dal';
import { formatFileSize } from '../schema';

export interface MediaLibraryProps {
  initialSnapshot: MediaLibrarySnapshot;
}

type PanelMode = 'none' | 'upload' | 'external';
type ViewMode = 'grid' | 'list';

function formatMimeShort(mimeType: string, source: 'UPLOAD' | 'EXTERNAL_URL'): string {
  if (source === 'EXTERNAL_URL') return 'EXTERNAL URL';
  if (mimeType === 'image/jpeg') return 'JPEG';
  if (mimeType === 'image/png') return 'PNG';
  if (mimeType === 'image/webp') return 'WEBP';
  if (mimeType === 'image/avif') return 'AVIF';
  return mimeType.toUpperCase();
}

function suggestAltFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  if (!stem) return 'Campus photo';
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

function formatUsageLabel(count: number): string {
  if (count === 0) return 'Unused';
  if (count === 1) return 'Used in 1 place';
  return `Used in ${count} places`;
}

export function MediaLibrary({ initialSnapshot }: MediaLibraryProps) {
  const router = useRouter();
  const [folders, setFolders] = React.useState<MediaFolderDTO[]>(initialSnapshot.folders);
  const [assets, setAssets] = React.useState<MediaAssetDTO[]>(initialSnapshot.assets);
  const [totalAssetCount, setTotalAssetCount] = React.useState(initialSnapshot.totalAssetCount);
  const [totalBytes, setTotalBytes] = React.useState(initialSnapshot.totalBytes);
  const quotaBytes = initialSnapshot.quotaBytes;

  const [activeFolderId, setActiveFolderId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [viewMode, setViewMode] = React.useState<ViewMode>('grid');
  const [selectedAssetId, setSelectedAssetId] = React.useState<string | null>(
    initialSnapshot.assets[0]?.id ?? null,
  );

  // Page-level feedback banner
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Folder create / rename / delete state
  const [showNewFolder, setShowNewFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState('');
  const [folderError, setFolderError] = React.useState<string | null>(null);
  const [isFolderBusy, setIsFolderBusy] = React.useState(false);
  const [renamingFolderId, setRenamingFolderId] = React.useState<string | null>(null);
  const [renameFolderName, setRenameFolderName] = React.useState('');
  const [deleteFolderTarget, setDeleteFolderTarget] = React.useState<MediaFolderDTO | null>(null);

  // Upload & External URL panel state
  const [panelMode, setPanelMode] = React.useState<PanelMode>('none');
  const [isDragging, setIsDragging] = React.useState(false);
  const [pendingFile, setPendingFile] = React.useState<File | null>(null);
  const [uploadAltText, setUploadAltText] = React.useState('');
  const [uploadFolderId, setUploadFolderId] = React.useState<string>('');
  const [externalUrl, setExternalUrl] = React.useState('');
  const [externalName, setExternalName] = React.useState('');
  const [externalAltText, setExternalAltText] = React.useState('');
  const [externalFolderId, setExternalFolderId] = React.useState<string>('');
  const [panelErrorMessage, setPanelErrorMessage] = React.useState<string | null>(null);
  const [panelFieldErrors, setPanelFieldErrors] = React.useState<Record<string, string>>({});
  const [isSubmittingMedia, setIsSubmittingMedia] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Right inspector draft state (explicit Save Changes)
  const selectedAsset = React.useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId],
  );
  const [inspectorAlt, setInspectorAlt] = React.useState(selectedAsset?.altText ?? '');
  const [inspectorFolderId, setInspectorFolderId] = React.useState<string>(
    selectedAsset?.folderId ?? '',
  );
  const [inspectorErrorMessage, setInspectorErrorMessage] = React.useState<string | null>(null);
  const [inspectorFieldErrors, setInspectorFieldErrors] = React.useState<Record<string, string>>({});
  const [isSavingInspector, setIsSavingInspector] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [deleteAssetTarget, setDeleteAssetTarget] = React.useState<MediaAssetDTO | null>(null);
  const [isDeletingAsset, setIsDeletingAsset] = React.useState(false);

  // Sync inspector draft whenever selected asset changes
  React.useEffect(() => {
    setInspectorAlt(selectedAsset?.altText ?? '');
    setInspectorFolderId(selectedAsset?.folderId ?? '');
    setInspectorErrorMessage(null);
    setInspectorFieldErrors({});
  }, [selectedAsset?.id, selectedAsset?.altText, selectedAsset?.folderId]);

  const activeFolder = React.useMemo(
    () => (activeFolderId ? folders.find((f) => f.id === activeFolderId) ?? null : null),
    [folders, activeFolderId],
  );

  const filteredAssets = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      if (activeFolderId && asset.folderId !== activeFolderId) return false;
      if (!q) return true;
      return (
        asset.originalName.toLowerCase().includes(q) ||
        asset.altText.toLowerCase().includes(q) ||
        (asset.folderName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [assets, activeFolderId, searchQuery]);

  const inspectorIsDirty = Boolean(
    selectedAsset &&
      (inspectorAlt !== selectedAsset.altText ||
        (inspectorFolderId || null) !== selectedAsset.folderId),
  );

  async function refreshSnapshot(preferredSelectedId?: string | null) {
    const res = await fetch('/api/v1/admin/media', { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as MediaLibrarySnapshot;
    setFolders(data.folders);
    setAssets(data.assets);
    setTotalAssetCount(data.totalAssetCount);
    setTotalBytes(data.totalBytes);

    if (preferredSelectedId) {
      setSelectedAssetId(preferredSelectedId);
    } else if (selectedAssetId && !data.assets.some((a) => a.id === selectedAssetId)) {
      setSelectedAssetId(data.assets[0]?.id ?? null);
    }
    router.refresh();
  }

  function openUploadPanel(file?: File | null) {
    setPanelMode('upload');
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
    setUploadFolderId(activeFolderId ?? '');
    if (file) {
      setPendingFile(file);
      setUploadAltText(suggestAltFromFilename(file.name));
    }
  }

  function openExternalPanel() {
    setPanelMode('external');
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
    setExternalFolderId(activeFolderId ?? '');
  }

  function handleFilePicked(file: File | undefined) {
    if (!file) return;
    setPendingFile(file);
    setUploadAltText(suggestAltFromFilename(file.name));
    setUploadFolderId(activeFolderId ?? '');
    setPanelMode('upload');
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
  }

  async function handleUploadSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
    setFeedback(null);

    if (!pendingFile) {
      setPanelErrorMessage('Please choose an image file first.');
      setPanelFieldErrors({ file: 'Select a JPEG, PNG, WebP, or AVIF image to upload' });
      return;
    }

    setIsSubmittingMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', pendingFile);
      formData.append('altText', uploadAltText.trim());
      if (uploadFolderId) {
        formData.append('folderId', uploadFolderId);
      }

      const res = await fetch('/api/v1/admin/media', {
        method: 'POST',
        body: formData,
      });

      const payload = (await res.json().catch(() => null)) as {
        asset?: MediaAssetDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.asset) {
        const nextErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        setPanelFieldErrors(nextErrors);
        setPanelErrorMessage(payload?.error?.message ?? 'Upload failed.');
        return;
      }

      const uploaded = payload.asset;
      setPendingFile(null);
      setUploadAltText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setPanelMode('none');
      await refreshSnapshot(uploaded.id);
      setFeedback({
        type: 'success',
        text: `Uploaded and verified "${uploaded.originalName}" (${uploaded.mimeType}).`,
      });
    } catch {
      setPanelErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmittingMedia(false);
    }
  }

  async function handleExternalSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
    setFeedback(null);
    setIsSubmittingMedia(true);

    try {
      const res = await fetch('/api/v1/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          externalUrl: externalUrl.trim(),
          originalName: externalName.trim(),
          altText: externalAltText.trim(),
          folderId: externalFolderId || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        asset?: MediaAssetDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.asset) {
        const nextErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        setPanelFieldErrors(nextErrors);
        setPanelErrorMessage(payload?.error?.message ?? 'Failed to add external image URL.');
        return;
      }

      const created = payload.asset;
      setExternalUrl('');
      setExternalName('');
      setExternalAltText('');
      setPanelMode('none');
      await refreshSnapshot(created.id);
      setFeedback({
        type: 'success',
        text: `Added external image "${created.originalName}" to the library.`,
      });
    } catch {
      setPanelErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmittingMedia(false);
    }
  }

  async function handleCreateFolder(event: React.FormEvent) {
    event.preventDefault();
    setFolderError(null);
    setIsFolderBusy(true);
    try {
      const res = await fetch('/api/v1/admin/media/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim() }),
      });

      const payload = (await res.json().catch(() => null)) as {
        folder?: MediaFolderDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.folder) {
        setFolderError(
          payload?.error?.details?.[0]?.message ??
            payload?.error?.message ??
            'Could not create folder.',
        );
        return;
      }

      setNewFolderName('');
      setShowNewFolder(false);
      await refreshSnapshot();
      setActiveFolderId(payload.folder.id);
      setFeedback({ type: 'success', text: `Created folder "${payload.folder.name}".` });
    } catch {
      setFolderError('Unable to reach the server.');
    } finally {
      setIsFolderBusy(false);
    }
  }

  async function handleRenameFolder(folderId: string) {
    setFolderError(null);
    setIsFolderBusy(true);
    try {
      const res = await fetch(`/api/v1/admin/media/folders/${folderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameFolderName.trim() }),
      });

      const payload = (await res.json().catch(() => null)) as {
        folder?: MediaFolderDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.folder) {
        setFolderError(
          payload?.error?.details?.[0]?.message ??
            payload?.error?.message ??
            'Could not rename folder.',
        );
        return;
      }

      setRenamingFolderId(null);
      setRenameFolderName('');
      await refreshSnapshot();
      setFeedback({ type: 'success', text: `Renamed folder to "${payload.folder.name}".` });
    } catch {
      setFolderError('Unable to reach the server.');
    } finally {
      setIsFolderBusy(false);
    }
  }

  async function handleConfirmDeleteFolder() {
    if (!deleteFolderTarget) return;
    setIsFolderBusy(true);
    try {
      const res = await fetch(`/api/v1/admin/media/folders/${deleteFolderTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Failed to delete folder.' });
        return;
      }
      const deletedName = deleteFolderTarget.name;
      if (activeFolderId === deleteFolderTarget.id) {
        setActiveFolderId(null);
      }
      setDeleteFolderTarget(null);
      await refreshSnapshot();
      setFeedback({
        type: 'success',
        text: `Deleted folder "${deletedName}". Its files remain available in All Media.`,
      });
    } finally {
      setIsFolderBusy(false);
    }
  }

  async function handleSaveInspector(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedAsset) return;
    setInspectorErrorMessage(null);
    setInspectorFieldErrors({});
    setFeedback(null);
    setIsSavingInspector(true);

    try {
      const res = await fetch(`/api/v1/admin/media/${selectedAsset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          altText: inspectorAlt.trim(),
          folderId: inspectorFolderId || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        asset?: MediaAssetDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.asset) {
        const nextErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          nextErrors[d.field] = d.message;
        }
        setInspectorFieldErrors(nextErrors);
        setInspectorErrorMessage(payload?.error?.message ?? 'Failed to save changes.');
        return;
      }

      await refreshSnapshot(payload.asset.id);
      setFeedback({
        type: 'success',
        text: `Saved details for "${payload.asset.originalName}".`,
      });
    } catch {
      setInspectorErrorMessage('Unable to reach the server.');
    } finally {
      setIsSavingInspector(false);
    }
  }

  async function handleConfirmDeleteAsset() {
    if (!deleteAssetTarget) return;
    setIsDeletingAsset(true);
    try {
      const res = await fetch(`/api/v1/admin/media/${deleteAssetTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setFeedback({ type: 'error', text: 'Failed to delete media file.' });
        return;
      }
      const deletedName = deleteAssetTarget.originalName;
      setDeleteAssetTarget(null);
      await refreshSnapshot();
      setFeedback({ type: 'success', text: `Deleted "${deletedName}" from the media library.` });
    } finally {
      setIsDeletingAsset(false);
    }
  }

  async function handleCopyUrl(asset: MediaAssetDTO) {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId((prev) => (prev === asset.id ? null : prev)), 2000);
    } catch {
      setFeedback({ type: 'error', text: 'Clipboard copy is unavailable in this browser.' });
    }
  }

  const usedMb = (totalBytes / (1024 * 1024)).toFixed(1);
  const quotaMb = Math.round(quotaBytes / (1024 * 1024));
  const usedPercent = Math.min(100, Math.max(totalBytes > 0 ? 4 : 0, (totalBytes / quotaBytes) * 100));

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600">
          Cloud-style folder storage • Raster-verified uploads &amp; validated external URLs
        </p>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setShowNewFolder(true);
              setFolderError(null);
            }}
          >
            <FolderPlus className="h-4 w-4" />+ New Folder
          </Button>
          <Button type="button" onClick={() => openUploadPanel(pendingFile)}>
            <Upload className="h-4 w-4" />
            Upload Image
          </Button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm',
            feedback.type === 'success'
              ? 'border-zinc-400 bg-zinc-50 text-zinc-900'
              : 'border-red-300 bg-red-50 text-red-900',
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 3-Column Cloud Workspace */}
      <div className="grid items-start gap-5 xl:grid-cols-[220px_minmax(0,1fr)_310px]">
        {/* Left Rail: Folders + Storage & Rules */}
        <aside className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-3.5">
            <div className="flex items-center justify-between px-1 pb-1.5">
              <span className="text-[10px] font-bold tracking-wider text-zinc-500">FOLDERS</span>
              <button
                type="button"
                onClick={() => {
                  setShowNewFolder((prev) => !prev);
                  setFolderError(null);
                }}
                className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-100"
              >
                + New
              </button>
            </div>

            {showNewFolder ? (
              <form
                onSubmit={handleCreateFolder}
                className="mb-2 flex flex-col gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-2.5"
              >
                <Label htmlFor="new-folder-name" className="text-[11px] font-semibold">
                  Folder Name
                </Label>
                <Input
                  id="new-folder-name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Robotics Showcase"
                  className="h-8 bg-white text-xs"
                  disabled={isFolderBusy}
                />
                {folderError ? (
                  <p className="text-[11px] font-medium text-red-700">{folderError}</p>
                ) : null}
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => {
                      setShowNewFolder(false);
                      setFolderError(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-7 px-2.5 text-[11px]"
                    disabled={isFolderBusy}
                  >
                    Create
                  </Button>
                </div>
              </form>
            ) : null}

            {/* All Media */}
            <button
              type="button"
              onClick={() => setActiveFolderId(null)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                activeFolderId === null
                  ? 'bg-zinc-900 font-semibold text-white'
                  : 'font-medium text-zinc-900 hover:bg-zinc-100',
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Folder className="h-4 w-4 shrink-0" />
                <span className="truncate">All Media</span>
              </span>
              <span
                className={cn(
                  'text-[11px] font-semibold',
                  activeFolderId === null ? 'text-white' : 'text-zinc-500',
                )}
              >
                {totalAssetCount}
              </span>
            </button>

            {/* Folder Items */}
            {folders.map((folder) => {
              const isActive = activeFolderId === folder.id;
              const isRenaming = renamingFolderId === folder.id;

              if (isRenaming) {
                return (
                  <div
                    key={folder.id}
                    className="flex flex-col gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 p-2"
                  >
                    <Input
                      aria-label={`Rename ${folder.name}`}
                      value={renameFolderName}
                      onChange={(e) => setRenameFolderName(e.target.value)}
                      className="h-7 bg-white text-xs"
                      disabled={isFolderBusy}
                    />
                    {folderError ? (
                      <p className="text-[11px] font-medium text-red-700">{folderError}</p>
                    ) : null}
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => {
                          setRenamingFolderId(null);
                          setFolderError(null);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="h-6 px-2 text-[11px]"
                        disabled={isFolderBusy}
                        onClick={() => handleRenameFolder(folder.id)}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={folder.id}
                  className={cn(
                    'group flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                    isActive
                      ? 'bg-zinc-900 font-semibold text-white'
                      : 'font-medium text-zinc-900 hover:bg-zinc-100',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(folder.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <Folder className="h-4 w-4 shrink-0" />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Rename folder ${folder.name}`}
                      onClick={() => {
                        setRenamingFolderId(folder.id);
                        setRenameFolderName(folder.name);
                        setFolderError(null);
                      }}
                      className={cn(
                        'hidden rounded p-0.5 group-hover:inline-flex',
                        isActive ? 'hover:bg-zinc-700' : 'hover:bg-zinc-200',
                      )}
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete folder ${folder.name}`}
                      onClick={() => setDeleteFolderTarget(folder)}
                      className={cn(
                        'hidden rounded p-0.5 group-hover:inline-flex',
                        isActive ? 'hover:bg-zinc-700' : 'hover:bg-zinc-200',
                      )}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span
                      className={cn(
                        'ml-1 text-[11px] font-semibold',
                        isActive ? 'text-white' : 'text-zinc-500',
                      )}
                    >
                      {folder.assetCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Storage & Rules Card */}
          <div className="flex flex-col gap-2 rounded-xl border border-zinc-300 bg-zinc-100 p-3.5">
            <span className="text-[10px] font-bold tracking-wider text-zinc-500">
              STORAGE &amp; RULES
            </span>
            <p className="text-[13px] font-bold text-zinc-900">
              {usedMb} MB / {quotaMb} MB used
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full rounded-full bg-zinc-900 transition-all"
                style={{ width: `${usedPercent}%` }}
              />
            </div>
            <ul className="space-y-0.5 text-[11px] leading-4 text-zinc-600">
              <li>• .JPG / .PNG / .WEBP / .AVIF only</li>
              <li>• Max 2 MB • Magic-byte check</li>
              <li>• SVG blocked • UUID on disk</li>
              <li>• Rate limit: 20 uploads / 15m</li>
            </ul>
          </div>
        </aside>

        {/* Center Browser */}
        <section className="flex min-w-0 flex-col gap-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-[13px]">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className={cn(
                  'font-medium hover:underline',
                  activeFolder ? 'text-zinc-500' : 'font-bold text-zinc-900',
                )}
              >
                All Media
              </button>
              {activeFolder ? (
                <>
                  <span className="text-zinc-400">/</span>
                  <span className="font-bold text-zinc-900">
                    {activeFolder.name} ({filteredAssets.length})
                  </span>
                </>
              ) : (
                <span className="text-zinc-500">({filteredAssets.length})</span>
              )}
            </div>

            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search filename or alt text..."
                className="h-9 bg-white pl-8 text-xs"
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold',
                  viewMode === 'grid'
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100',
                )}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold',
                  viewMode === 'list'
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100',
                )}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>

          {/* Upload Dropzone Bar */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) handleFilePicked(dropped);
            }}
            className={cn(
              'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed px-4 py-3.5 transition-colors',
              isDragging
                ? 'border-zinc-900 bg-zinc-200'
                : 'border-zinc-500 bg-zinc-100',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-zinc-900">
                {activeFolder
                  ? `Drop images into '${activeFolder.name}' folder or upload directly`
                  : 'Drop images into All Media or choose a folder below'}
              </p>
              <p className="text-[11px] text-zinc-500">
                Server verifies binary magic bytes (.JPG, .PNG, .WEBP, .AVIF ≤ 2 MB) and stores
                under UUID outside public/.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                aria-label="Choose image file to upload"
                onChange={(e) => handleFilePicked(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={openExternalPanel}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-50"
              >
                <Link2 className="h-3.5 w-3.5" />+ HTTPS URL
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-900 hover:bg-zinc-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Browse Files
              </button>
            </div>
          </div>

          {/* Inline Upload Form Panel */}
          {panelMode === 'upload' ? (
            <form
              onSubmit={handleUploadSubmit}
              className="flex flex-col gap-3 rounded-xl border border-zinc-500 bg-white p-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
                <h2 className="text-sm font-bold text-zinc-900">Upload Verified Raster Image</h2>
                <button
                  type="button"
                  aria-label="Close upload form"
                  onClick={() => {
                    setPanelMode('none');
                    setPanelErrorMessage(null);
                    setPanelFieldErrors({});
                  }}
                  className="rounded border border-zinc-300 p-1 text-zinc-700 hover:bg-zinc-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-semibold">Selected File</Label>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs">
                    <span className="truncate font-medium text-zinc-900">
                      {pendingFile
                        ? `${pendingFile.name} (${formatFileSize(pendingFile.size)})`
                        : 'No file selected yet'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {pendingFile ? 'Change File' : 'Choose File'}
                    </Button>
                  </div>
                  {panelFieldErrors.file ? (
                    <p className="text-xs font-medium text-red-700">{panelFieldErrors.file}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="upload-alt" className="text-xs font-semibold">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="upload-alt"
                    value={uploadAltText}
                    onChange={(e) => setUploadAltText(e.target.value)}
                    placeholder="Kids testing robotics sensors in studio"
                    className={cn(panelFieldErrors.altText && 'border-red-500')}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.altText ? (
                    <p className="text-xs font-medium text-red-700">{panelFieldErrors.altText}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="upload-folder" className="text-xs font-semibold">
                    Folder
                  </Label>
                  <select
                    id="upload-folder"
                    value={uploadFolderId}
                    onChange={(e) => setUploadFolderId(e.target.value)}
                    disabled={isSubmittingMedia}
                    className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                  >
                    <option value="">All Media (No Folder)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <FormErrorSummary
                message={panelErrorMessage}
                fieldErrors={panelFieldErrors}
                fieldLabels={{ file: 'Image File', altText: 'Alt Text', folderId: 'Folder' }}
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmittingMedia}
                  onClick={() => setPanelMode('none')}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmittingMedia}>
                  {isSubmittingMedia ? 'Verifying & Uploading...' : 'Upload & Verify'}
                </Button>
              </div>
            </form>
          ) : null}

          {/* Inline External HTTPS URL Panel */}
          {panelMode === 'external' ? (
            <form
              onSubmit={handleExternalSubmit}
              className="flex flex-col gap-3 rounded-xl border border-zinc-500 bg-white p-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
                <h2 className="text-sm font-bold text-zinc-900">Add External Image URL</h2>
                <button
                  type="button"
                  aria-label="Close external URL form"
                  onClick={() => {
                    setPanelMode('none');
                    setPanelErrorMessage(null);
                    setPanelFieldErrors({});
                  }}
                  className="rounded border border-zinc-300 p-1 text-zinc-700 hover:bg-zinc-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="ext-url" className="text-xs font-semibold">
                    Image URL (https:// or http://)
                  </Label>
                  <Input
                    id="ext-url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className={cn(panelFieldErrors.externalUrl && 'border-red-500')}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.externalUrl ? (
                    <p className="text-xs font-medium text-red-700">
                      {panelFieldErrors.externalUrl}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ext-name" className="text-xs font-semibold">
                    Display Name
                  </Label>
                  <Input
                    id="ext-name"
                    value={externalName}
                    onChange={(e) => setExternalName(e.target.value)}
                    placeholder="campus-robotics-banner.jpg"
                    className={cn(panelFieldErrors.originalName && 'border-red-500')}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.originalName ? (
                    <p className="text-xs font-medium text-red-700">
                      {panelFieldErrors.originalName}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="ext-folder" className="text-xs font-semibold">
                    Folder
                  </Label>
                  <select
                    id="ext-folder"
                    value={externalFolderId}
                    onChange={(e) => setExternalFolderId(e.target.value)}
                    disabled={isSubmittingMedia}
                    className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900"
                  >
                    <option value="">All Media (No Folder)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="ext-alt" className="text-xs font-semibold">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="ext-alt"
                    value={externalAltText}
                    onChange={(e) => setExternalAltText(e.target.value)}
                    placeholder="Students collaborating on a hardware circuit project"
                    className={cn(panelFieldErrors.altText && 'border-red-500')}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.altText ? (
                    <p className="text-xs font-medium text-red-700">{panelFieldErrors.altText}</p>
                  ) : null}
                </div>
              </div>

              <FormErrorSummary
                message={panelErrorMessage}
                fieldErrors={panelFieldErrors}
                fieldLabels={{
                  externalUrl: 'Image URL',
                  originalName: 'Display Name',
                  altText: 'Alt Text',
                  folderId: 'Folder',
                }}
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSubmittingMedia}
                  onClick={() => setPanelMode('none')}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmittingMedia}>
                  {isSubmittingMedia ? 'Saving...' : 'Save External Image'}
                </Button>
              </div>
            </form>
          ) : null}

          {/* Assets Grid or List */}
          {filteredAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-zinc-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-zinc-900">
                {searchQuery.trim()
                  ? 'No images match your search.'
                  : activeFolder
                    ? `No images in "${activeFolder.name}" yet.`
                    : 'Your media library is empty.'}
              </p>
              <p className="max-w-sm text-xs text-zinc-500">
                Upload verified JPEG, PNG, WebP, or AVIF campus photos or save an external HTTPS URL
                to reuse across Hero, Programs, and News &amp; Events.
              </p>
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" onClick={() => openUploadPanel()}>
                  <Upload className="h-3.5 w-3.5" />
                  Upload Image
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={openExternalPanel}>
                  <Link2 className="h-3.5 w-3.5" />+ HTTPS URL
                </Button>
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {filteredAssets.map((asset) => {
                const isSelected = asset.id === selectedAssetId;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedAssetId(asset.id)}
                    className={cn(
                      'flex flex-col gap-2 rounded-xl border p-2.5 text-left transition-colors',
                      isSelected
                        ? 'border-2 border-zinc-700 bg-zinc-100'
                        : 'border-zinc-300 bg-white hover:bg-zinc-50',
                    )}
                  >
                    <SafeImage
                      src={asset.url}
                      alt={asset.altText}
                      placeholderLabel={asset.originalName}
                      className="h-[140px] w-full"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-bold text-zinc-900">
                        {asset.originalName}
                      </span>
                      {isSelected ? (
                        <Badge variant="default" className="shrink-0 text-[10px]">
                          Selected
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-500">
                        {formatFileSize(asset.sizeBytes)} •{' '}
                        {formatMimeShort(asset.mimeType, asset.source)}
                      </span>
                      <span className="font-medium text-zinc-900">
                        {formatUsageLabel(asset.usageCount)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-zinc-300 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-300 bg-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-3 py-2.5">File</th>
                    <th className="px-3 py-2.5">Folder</th>
                    <th className="px-3 py-2.5">Format / Size</th>
                    <th className="px-3 py-2.5 text-right">Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {filteredAssets.map((asset) => {
                    const isSelected = asset.id === selectedAssetId;
                    return (
                      <tr
                        key={asset.id}
                        onClick={() => setSelectedAssetId(asset.id)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isSelected ? 'bg-zinc-100' : 'hover:bg-zinc-50',
                        )}
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <SafeImage
                              src={asset.url}
                              alt={asset.altText}
                              placeholderLabel="Img"
                              className="h-9 w-12 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-zinc-900">
                                {asset.originalName}
                              </p>
                              <p className="truncate text-[11px] text-zinc-500">{asset.altText}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-zinc-600">
                          {asset.folderName ?? 'All Media'}
                        </td>
                        <td className="px-3 py-2.5 text-zinc-600">
                          {formatMimeShort(asset.mimeType, asset.source)} •{' '}
                          {formatFileSize(asset.sizeBytes)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-medium text-zinc-900">
                          {formatUsageLabel(asset.usageCount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right File Details Inspector */}
        <aside
          aria-label="File Details"
          className="flex flex-col gap-3.5 rounded-xl border border-zinc-300 bg-zinc-100 p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-zinc-900">File Details</h2>
            {selectedAsset ? (
              <Badge variant="outline" className="border-zinc-500 bg-white text-[11px]">
                {selectedAsset.source === 'UPLOAD' ? 'VERIFIED' : 'EXTERNAL'}
              </Badge>
            ) : null}
          </div>

          {!selectedAsset ? (
            <p className="rounded-lg border border-zinc-300 bg-white p-4 text-xs text-zinc-500">
              Select an image from the library to inspect metadata, edit alt text, move folders, or
              copy its media URL.
            </p>
          ) : (
            <>
              <SafeImage
                src={selectedAsset.url}
                alt={selectedAsset.altText}
                placeholderLabel={selectedAsset.originalName}
                className="h-[150px] w-full"
              />

              {/* Facts Table */}
              <dl className="flex flex-col gap-2 text-[11px]">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-300 pb-1.5">
                  <dt className="font-medium text-zinc-500">Folder</dt>
                  <dd className="truncate font-semibold text-zinc-900">
                    {selectedAsset.folderName ?? 'All Media (Unfiled)'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-zinc-300 pb-1.5">
                  <dt className="font-medium text-zinc-500">MIME</dt>
                  <dd className="truncate font-semibold text-zinc-900">
                    {selectedAsset.source === 'UPLOAD'
                      ? `${selectedAsset.mimeType} (Magic OK)`
                      : 'External HTTPS URL'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-zinc-300 pb-1.5">
                  <dt className="font-medium text-zinc-500">Size</dt>
                  <dd className="font-semibold text-zinc-900">
                    {formatFileSize(selectedAsset.sizeBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-zinc-300 pb-1.5">
                  <dt className="font-medium text-zinc-500">Endpoint</dt>
                  <dd
                    title={selectedAsset.url}
                    className="max-w-[180px] truncate font-mono text-[10px] font-semibold text-zinc-900"
                  >
                    {selectedAsset.url}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-zinc-300 pb-1.5">
                  <dt className="font-medium text-zinc-500">Uploaded By</dt>
                  <dd className="truncate font-semibold text-zinc-900">
                    {selectedAsset.uploadedByName
                      ? `${selectedAsset.uploadedByName}${selectedAsset.uploadedByRole ? ` (${selectedAsset.uploadedByRole})` : ''}`
                      : 'System'}
                  </dd>
                </div>
              </dl>

              {/* Editable Alt Text + Folder with Explicit Save */}
              <form onSubmit={handleSaveInspector} className="flex flex-col gap-3">
                <div className="space-y-1">
                  <Label htmlFor="inspector-alt" className="text-xs font-semibold">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="inspector-alt"
                    value={inspectorAlt}
                    onChange={(e) => setInspectorAlt(e.target.value)}
                    className={cn('bg-white text-xs', inspectorFieldErrors.altText && 'border-red-500')}
                    disabled={isSavingInspector}
                  />
                  {inspectorFieldErrors.altText ? (
                    <p className="text-xs font-medium text-red-700">
                      {inspectorFieldErrors.altText}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="inspector-folder" className="text-xs font-semibold">
                    Move to Folder
                  </Label>
                  <select
                    id="inspector-folder"
                    value={inspectorFolderId}
                    onChange={(e) => setInspectorFolderId(e.target.value)}
                    disabled={isSavingInspector}
                    className="flex h-9 w-full rounded-md border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900"
                  >
                    <option value="">All Media (Unfiled)</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                </div>

                <FormErrorSummary
                  message={inspectorErrorMessage}
                  fieldErrors={inspectorFieldErrors}
                  fieldLabels={{ altText: 'Alt Text', folderId: 'Folder' }}
                />

                {inspectorIsDirty ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="flex-1 bg-white"
                      disabled={isSavingInspector}
                      onClick={() => {
                        setInspectorAlt(selectedAsset.altText);
                        setInspectorFolderId(selectedAsset.folderId ?? '');
                        setInspectorErrorMessage(null);
                        setInspectorFieldErrors({});
                      }}
                    >
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="flex-1"
                      disabled={isSavingInspector}
                    >
                      {isSavingInspector ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                ) : null}
              </form>

              <Button
                type="button"
                className="w-full"
                onClick={() => handleCopyUrl(selectedAsset)}
              >
                {copiedId === selectedAsset.id ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied Media URL
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Media URL
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full text-zinc-800 hover:bg-zinc-200"
                onClick={() => setDeleteAssetTarget(selectedAsset)}
              >
                <Trash2 className="h-4 w-4" />
                Delete File ({formatUsageLabel(selectedAsset.usageCount)})
              </Button>
            </>
          )}
        </aside>
      </div>

      {/* Confirm Delete Asset Dialog */}
      {deleteAssetTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete media file"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-400 bg-white p-5 shadow-lg">
            <h3 className="text-base font-bold text-zinc-900">Delete Media File?</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Delete <span className="font-semibold text-zinc-900">{deleteAssetTarget.originalName}</span>{' '}
              permanently?
              {deleteAssetTarget.usageCount > 0 ? (
                <span className="mt-1 block font-medium text-zinc-900">
                  Warning: This image is currently used in {deleteAssetTarget.usageCount}{' '}
                  {deleteAssetTarget.usageCount === 1 ? 'place' : 'places'} on the site. Deleting
                  it will automatically remove the image from those items.
                </span>
              ) : null}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isDeletingAsset}
                onClick={() => setDeleteAssetTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isDeletingAsset}
                onClick={handleConfirmDeleteAsset}
              >
                {isDeletingAsset ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Delete Folder Dialog */}
      {deleteFolderTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete folder"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-400 bg-white p-5 shadow-lg">
            <h3 className="text-base font-bold text-zinc-900">Delete Folder?</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Remove folder{' '}
              <span className="font-semibold text-zinc-900">{deleteFolderTarget.name}</span>? Images
              inside this folder will not be deleted and will remain accessible under All Media.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isFolderBusy}
                onClick={() => setDeleteFolderTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isFolderBusy}
                onClick={handleConfirmDeleteFolder}
              >
                {isFolderBusy ? 'Deleting...' : 'Delete Folder'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
