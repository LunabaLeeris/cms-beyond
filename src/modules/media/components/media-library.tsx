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
import { CmsModal } from '@/modules/admin/components/cms-modal';
import { CmsSegmentedControl } from '@/modules/admin/components/cms-primitives';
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
  const [pendingPreviewUrl, setPendingPreviewUrl] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!pendingFile || typeof URL.createObjectURL !== 'function') {
      setPendingPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(pendingFile);
    setPendingPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [pendingFile]);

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

  function closeMediaModal() {
    if (isSubmittingMedia) return;
    setPanelMode('none');
    setPanelErrorMessage(null);
    setPanelFieldErrors({});
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#4B5563]">
          Cloud-style folder storage &bull; Verified raster uploads &amp; external HTTPS images
        </p>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setShowNewFolder(true);
              setFolderError(null);
            }}
            className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38] hover:bg-[#F4F6FA]"
          >
            <FolderPlus className="h-4 w-4" />+ New Folder
          </Button>
          <Button
            type="button"
            onClick={() => openUploadPanel(pendingFile)}
            className="h-9 rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white hover:bg-[#0B1554]"
          >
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
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
            feedback.type === 'success'
              ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#14532D]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2ED45A]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 transition-colors hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 3-Column Cloud Workspace */}
      <div className="grid items-start gap-5 xl:grid-cols-[230px_minmax(0,1fr)_320px]">
        {/* Left Rail: Folders + Storage & Rules */}
        <aside className="flex flex-col gap-4 xl:sticky xl:top-24">
          <div className="flex flex-col gap-1.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between px-1 pb-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
                FOLDERS
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowNewFolder((prev) => !prev);
                  setFolderError(null);
                }}
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA]"
              >
                + New
              </button>
            </div>

            {showNewFolder ? (
              <form
                onSubmit={handleCreateFolder}
                className="mb-2 flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-2.5"
              >
                <Label htmlFor="new-folder-name" className="text-[11px] font-semibold text-[#040A38]">
                  Folder Name
                </Label>
                <Input
                  id="new-folder-name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Robotics Showcase"
                  className="h-8 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                  disabled={isFolderBusy}
                />
                {folderError ? (
                  <p className="text-[11px] font-medium text-[#991B1B]">{folderError}</p>
                ) : null}
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-lg border-[#CBD5E1] bg-white px-2 text-[11px] text-[#040A38]"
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
                    className="h-7 rounded-lg bg-[#040A38] px-2.5 text-[11px] font-semibold text-white hover:bg-[#0B1554]"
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
                'flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors',
                activeFolderId === null
                  ? 'bg-[#040A38] font-semibold text-white'
                  : 'font-medium text-[#040A38] hover:bg-[#F4F6FA]',
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Folder className="h-4 w-4 shrink-0" />
                <span className="truncate">All Media</span>
              </span>
              <span
                className={cn(
                  'font-mono text-[11px] font-semibold',
                  activeFolderId === null ? 'text-white' : 'text-[#64748B]',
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
                    className="flex flex-col gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-2"
                  >
                    <Input
                      aria-label={`Rename ${folder.name}`}
                      value={renameFolderName}
                      onChange={(e) => setRenameFolderName(e.target.value)}
                      className="h-7 rounded-lg border-[#CBD5E1] bg-white text-xs text-[#040A38]"
                      disabled={isFolderBusy}
                    />
                    {folderError ? (
                      <p className="text-[11px] font-medium text-[#991B1B]">{folderError}</p>
                    ) : null}
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-6 rounded-md border-[#CBD5E1] bg-white px-2 text-[11px] text-[#040A38]"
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
                        className="h-6 rounded-md bg-[#040A38] px-2 text-[11px] text-white hover:bg-[#0B1554]"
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
                    'group flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] transition-colors',
                    isActive
                      ? 'bg-[#040A38] font-semibold text-white'
                      : 'font-medium text-[#040A38] hover:bg-[#F4F6FA]',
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
                        isActive ? 'hover:bg-white/15' : 'hover:bg-[#E2E8F0]',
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
                        isActive ? 'hover:bg-white/15' : 'hover:bg-[#FEE2E2] hover:text-[#991B1B]',
                      )}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span
                      className={cn(
                        'ml-1 font-mono text-[11px] font-semibold',
                        isActive ? 'text-white' : 'text-[#64748B]',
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
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
              STORAGE &amp; RULES
            </span>
            <p className="text-[13px] font-bold text-[#040A38]">
              {usedMb} MB <span className="font-medium text-[#64748B]">/ {quotaMb} MB used</span>
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#2ED45A] transition-all"
                style={{ width: `${usedPercent}%` }}
              />
            </div>
            <ul className="space-y-1 text-[11px] leading-4 text-[#4B5563]">
              <li>&bull; .JPG / .PNG / .WEBP / .AVIF only</li>
              <li>&bull; Max 2 MB &bull; Magic-byte check</li>
              <li>&bull; SVG blocked &bull; UUID on disk</li>
              <li>&bull; Rate limit: 20 uploads / 15m</li>
            </ul>
          </div>
        </aside>

        {/* Center Browser */}
        <section className="flex min-w-0 flex-col gap-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-1.5 text-[13px]">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className={cn(
                  'transition-colors hover:underline',
                  activeFolder ? 'font-medium text-[#64748B]' : 'font-bold text-[#040A38]',
                )}
              >
                All Media
              </button>
              {activeFolder ? (
                <>
                  <span className="text-[#CBD5E1]">/</span>
                  <span className="font-bold text-[#040A38]">
                    {activeFolder.name}{' '}
                    <span className="font-mono text-xs font-semibold text-[#64748B]">
                      ({filteredAssets.length})
                    </span>
                  </span>
                </>
              ) : (
                <span className="font-mono text-xs font-semibold text-[#64748B]">
                  ({filteredAssets.length})
                </span>
              )}
            </div>

            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search filename or alt text..."
                className="h-9 rounded-xl border-[#CBD5E1] bg-[#F8FAFC] pl-8 text-xs text-[#040A38] placeholder:text-[#64748B] focus-visible:bg-white focus-visible:ring-[#040A38]/20"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                  viewMode === 'grid'
                    ? 'bg-[#040A38] text-white'
                    : 'text-[#4B5563] hover:bg-white/80 hover:text-[#040A38]',
                )}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                  viewMode === 'list'
                    ? 'bg-[#040A38] text-white'
                    : 'text-[#4B5563] hover:bg-white/80 hover:text-[#040A38]',
                )}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>

          {/* Quick Drag-and-Drop Strip (opens centered Upload Modal) */}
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
              'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3.5 transition-colors',
              isDragging
                ? 'border-[#2ED45A] bg-[#ECFDF5]'
                : 'border-[#CBD5E1] bg-white hover:border-[#040A38]/40',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#040A38]">
                {activeFolder
                  ? `Drop images into "${activeFolder.name}" or launch the upload modal`
                  : 'Drop images here or launch the upload modal'}
              </p>
              <p className="text-[11px] text-[#4B5563]">
                Verified raster images (.JPG, .PNG, .WEBP, .AVIF &le; 2 MB) stored outside public/
                with UUID names.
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
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[11px] font-semibold text-[#040A38] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA]"
              >
                <Link2 className="h-3.5 w-3.5" />+ HTTPS URL
              </button>
              <button
                type="button"
                onClick={() => openUploadPanel()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2ED45A] px-3 text-[11px] font-bold text-[#040A38] transition-colors hover:bg-[#25BA4D]"
              >
                <Upload className="h-3.5 w-3.5" />
                Browse Files
              </button>
            </div>
          </div>

          {/* Assets Grid or List */}
          {filteredAssets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-6 py-12 text-center shadow-xs">
              <p className="text-sm font-bold text-[#040A38]">
                {searchQuery.trim()
                  ? 'No images match your search.'
                  : activeFolder
                    ? `No images in "${activeFolder.name}" yet.`
                    : 'Your media library is empty.'}
              </p>
              <p className="max-w-sm text-xs text-[#4B5563]">
                Upload verified JPEG, PNG, WebP, or AVIF campus photos or save an external HTTPS URL
                to reuse across Hero, Programs, and News &amp; Events.
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openUploadPanel()}
                  className="rounded-full bg-[#040A38] px-4 text-xs font-semibold text-white hover:bg-[#0B1554]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Image
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={openExternalPanel}
                  className="rounded-full border-[#CBD5E1] px-4 text-xs font-semibold text-[#040A38]"
                >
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
                      'flex flex-col gap-2.5 rounded-2xl border p-2.5 text-left transition-all',
                      isSelected
                        ? 'border-[#040A38] bg-[#F8FAFC] ring-2 ring-[#040A38]/15'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:shadow-xs',
                    )}
                  >
                    <SafeImage
                      src={asset.url}
                      alt={asset.altText}
                      placeholderLabel={asset.originalName}
                      className="h-[144px] w-full rounded-xl border border-[#E2E8F0]/80 bg-[#F4F6FA] object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="truncate text-[13px] font-bold text-[#040A38]">
                        {asset.originalName}
                      </span>
                      {isSelected ? (
                        <Badge
                          variant="success"
                          className="shrink-0 font-mono text-[9px] uppercase tracking-[0.06em]"
                        >
                          Selected
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between px-0.5 text-[11px]">
                      <span className="font-mono text-[10px] text-[#64748B]">
                        {formatFileSize(asset.sizeBytes)} &bull;{' '}
                        {formatMimeShort(asset.mimeType, asset.source)}
                      </span>
                      <span
                        className={cn(
                          'font-semibold',
                          asset.usageCount > 0 ? 'text-[#14532D]' : 'text-[#64748B]',
                        )}
                      >
                        {formatUsageLabel(asset.usageCount)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#4B5563]">
                  <tr>
                    <th className="px-4 py-3">File</th>
                    <th className="px-3 py-3">Folder</th>
                    <th className="px-3 py-3">Format / Size</th>
                    <th className="px-4 py-3 text-right">Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredAssets.map((asset) => {
                    const isSelected = asset.id === selectedAssetId;
                    return (
                      <tr
                        key={asset.id}
                        onClick={() => setSelectedAssetId(asset.id)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          isSelected ? 'bg-[#ECFDF5]/60' : 'hover:bg-[#F8FAFC]',
                        )}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <SafeImage
                              src={asset.url}
                              alt={asset.altText}
                              placeholderLabel="Img"
                              className="h-10 w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#040A38]">
                                {asset.originalName}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">{asset.altText}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[#4B5563]">
                          {asset.folderName ?? 'All Media'}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-[#4B5563]">
                          {formatMimeShort(asset.mimeType, asset.source)} &bull;{' '}
                          {formatFileSize(asset.sizeBytes)}
                        </td>
                        <td
                          className={cn(
                            'px-4 py-3 text-right font-semibold',
                            asset.usageCount > 0 ? 'text-[#14532D]' : 'text-[#64748B]',
                          )}
                        >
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

        {/* Right File Details Inspector (Sticky on scroll) */}
        <aside
          aria-label="File Details"
          className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs xl:sticky xl:top-24 xl:max-h-[calc(100vh-7.5rem)] xl:overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h2 className="text-[15px] font-bold tracking-tight text-[#040A38]">File Details</h2>
            {selectedAsset ? (
              <Badge
                variant={selectedAsset.source === 'UPLOAD' ? 'success' : 'secondary'}
                className="font-mono text-[10px] uppercase tracking-[0.06em]"
              >
                {selectedAsset.source === 'UPLOAD' ? 'VERIFIED' : 'EXTERNAL'}
              </Badge>
            ) : null}
          </div>

          {!selectedAsset ? (
            <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#4B5563]">
              Select an image from the library to inspect metadata, edit alt text, move folders, or
              copy its media URL.
            </p>
          ) : (
            <>
              <SafeImage
                src={selectedAsset.url}
                alt={selectedAsset.altText}
                placeholderLabel={selectedAsset.originalName}
                className="h-[156px] w-full rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] object-cover"
              />

              {/* Facts Table */}
              <dl className="flex flex-col gap-2 text-[11px]">
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
                  <dt className="font-medium text-[#64748B]">Folder</dt>
                  <dd className="truncate font-semibold text-[#040A38]">
                    {selectedAsset.folderName ?? 'All Media (Unfiled)'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
                  <dt className="font-medium text-[#64748B]">MIME</dt>
                  <dd className="truncate font-semibold text-[#040A38]">
                    {selectedAsset.source === 'UPLOAD'
                      ? `${selectedAsset.mimeType} (Magic OK)`
                      : 'External HTTPS URL'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
                  <dt className="font-medium text-[#64748B]">Size</dt>
                  <dd className="font-mono font-semibold text-[#040A38]">
                    {formatFileSize(selectedAsset.sizeBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
                  <dt className="font-medium text-[#64748B]">Endpoint</dt>
                  <dd
                    title={selectedAsset.url}
                    className="max-w-[180px] truncate font-mono text-[10px] font-semibold text-[#040A38]"
                  >
                    {selectedAsset.url}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
                  <dt className="font-medium text-[#64748B]">Uploaded By</dt>
                  <dd className="truncate font-semibold text-[#040A38]">
                    {selectedAsset.uploadedByName
                      ? `${selectedAsset.uploadedByName}${selectedAsset.uploadedByRole ? ` (${selectedAsset.uploadedByRole})` : ''}`
                      : 'System'}
                  </dd>
                </div>
              </dl>

              {/* Editable Alt Text + Folder with Explicit Save */}
              <form onSubmit={handleSaveInspector} className="flex flex-col gap-3">
                <div className="space-y-1">
                  <Label htmlFor="inspector-alt" className="text-xs font-semibold text-[#040A38]">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="inspector-alt"
                    value={inspectorAlt}
                    onChange={(e) => setInspectorAlt(e.target.value)}
                    className={cn(
                      'rounded-xl border-[#CBD5E1] bg-white text-xs text-[#040A38]',
                      inspectorFieldErrors.altText && 'border-[#EF4444]',
                    )}
                    disabled={isSavingInspector}
                  />
                  {inspectorFieldErrors.altText ? (
                    <p className="text-xs font-medium text-[#991B1B]">
                      {inspectorFieldErrors.altText}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="inspector-folder"
                    className="text-xs font-semibold text-[#040A38]"
                  >
                    Move to Folder
                  </Label>
                  <select
                    id="inspector-folder"
                    value={inspectorFolderId}
                    onChange={(e) => setInspectorFolderId(e.target.value)}
                    disabled={isSavingInspector}
                    className="flex h-9 w-full rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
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
                      className="flex-1 rounded-full border-[#CBD5E1] bg-white text-xs font-semibold text-[#040A38]"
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
                      className="flex-1 rounded-full bg-[#2ED45A] text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
                      disabled={isSavingInspector}
                    >
                      {isSavingInspector ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                ) : null}
              </form>

              <div className="flex flex-col gap-2 pt-1">
                <Button
                  type="button"
                  className="h-9 w-full rounded-full bg-[#040A38] text-xs font-semibold text-white hover:bg-[#0B1554]"
                  onClick={() => handleCopyUrl(selectedAsset)}
                >
                  {copiedId === selectedAsset.id ? (
                    <>
                      <Check className="h-4 w-4 text-[#2ED45A]" />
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
                  variant="outline"
                  className="h-9 w-full rounded-full border-[#FECACA] bg-white text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                  onClick={() => setDeleteAssetTarget(selectedAsset)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete File ({formatUsageLabel(selectedAsset.usageCount)})
                </Button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Centered Upload / Add External Image Modal */}
      <CmsModal
        open={panelMode !== 'none'}
        onClose={closeMediaModal}
        title={panelMode === 'external' ? 'Add External Image URL' : 'Upload Image'}
        subtitle={
          panelMode === 'external'
            ? 'Register a validated HTTPS image URL into your shared Media Library.'
            : 'Upload a verified raster image (.JPG, .PNG, .WEBP, .AVIF up to 2 MB).'
        }
        ariaLabel={panelMode === 'external' ? 'Add External Image URL' : 'Upload Image'}
        closeLabel="Close upload form"
        size="md"
        footer={
          <>
            <span className="font-mono text-[10px] text-[#64748B]">
              {panelMode === 'upload'
                ? 'Magic-byte verified • SVG blocked'
                : 'Strict HTTPS / HTTP URL validation'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmittingMedia}
                onClick={closeMediaModal}
                className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
              >
                Cancel
              </Button>
              {panelMode === 'upload' ? (
                <Button
                  type="submit"
                  form="media-upload-modal-form"
                  size="sm"
                  disabled={isSubmittingMedia}
                  className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
                >
                  {isSubmittingMedia ? 'Verifying & Uploading...' : 'Upload & Verify'}
                </Button>
              ) : (
                <Button
                  type="submit"
                  form="media-external-modal-form"
                  size="sm"
                  disabled={isSubmittingMedia}
                  className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
                >
                  {isSubmittingMedia ? 'Saving...' : 'Save External Image'}
                </Button>
              )}
            </div>
          </>
        }
      >
        <div className="space-y-5">
          {/* Switch between Upload File & External URL */}
          <CmsSegmentedControl
            ariaLabel="Choose media source"
            size="sm"
            value={panelMode === 'external' ? 'external' : 'upload'}
            onChange={(next) => {
              setPanelMode(next);
              setPanelErrorMessage(null);
              setPanelFieldErrors({});
            }}
            options={[
              { id: 'upload', label: 'Upload File' },
              { id: 'external', label: 'External HTTPS URL' },
            ]}
          />

          {panelMode === 'upload' ? (
            <form
              id="media-upload-modal-form"
              onSubmit={handleUploadSubmit}
              className="space-y-4"
            >
              {/* Drag & Drop Picker Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilePicked(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-5 text-center transition-colors',
                  isDragging
                    ? 'border-[#2ED45A] bg-[#ECFDF5]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#040A38]/40',
                )}
              >
                {pendingPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pendingPreviewUrl}
                    alt={uploadAltText || pendingFile?.name || 'Selected file preview'}
                    className="h-32 w-auto max-w-full rounded-xl border border-[#E2E8F0] object-contain shadow-xs"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#040A38] text-[#2ED45A]">
                    <Upload className="h-5 w-5" />
                  </div>
                )}

                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#040A38]">
                    {pendingFile
                      ? `${pendingFile.name} (${formatFileSize(pendingFile.size)})`
                      : 'Drop a JPEG, PNG, WebP, or AVIF image here'}
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Max 2 MB &bull; Binary magic-byte inspection &bull; Stored safely under UUID
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {pendingFile ? 'Change File' : 'Choose File'}
                </Button>

                {panelFieldErrors.file ? (
                  <p className="text-xs font-medium text-[#991B1B]">{panelFieldErrors.file}</p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="upload-alt" className="text-xs font-semibold text-[#040A38]">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="upload-alt"
                    value={uploadAltText}
                    onChange={(e) => setUploadAltText(e.target.value)}
                    placeholder="Kids testing robotics sensors in studio"
                    className={cn(
                      'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                      panelFieldErrors.altText && 'border-[#EF4444]',
                    )}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.altText ? (
                    <p className="text-xs font-medium text-[#991B1B]">{panelFieldErrors.altText}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="upload-folder" className="text-xs font-semibold text-[#040A38]">
                    Folder
                  </Label>
                  <select
                    id="upload-folder"
                    value={uploadFolderId}
                    onChange={(e) => setUploadFolderId(e.target.value)}
                    disabled={isSubmittingMedia}
                    className="flex h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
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
            </form>
          ) : (
            <form
              id="media-external-modal-form"
              onSubmit={handleExternalSubmit}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ext-url" className="text-xs font-semibold text-[#040A38]">
                    Image URL (https:// or http://)
                  </Label>
                  <Input
                    id="ext-url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className={cn(
                      'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                      panelFieldErrors.externalUrl && 'border-[#EF4444]',
                    )}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.externalUrl ? (
                    <p className="text-xs font-medium text-[#991B1B]">
                      {panelFieldErrors.externalUrl}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ext-name" className="text-xs font-semibold text-[#040A38]">
                    Display Name
                  </Label>
                  <Input
                    id="ext-name"
                    value={externalName}
                    onChange={(e) => setExternalName(e.target.value)}
                    placeholder="campus-robotics-banner.jpg"
                    className={cn(
                      'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                      panelFieldErrors.originalName && 'border-[#EF4444]',
                    )}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.originalName ? (
                    <p className="text-xs font-medium text-[#991B1B]">
                      {panelFieldErrors.originalName}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ext-folder" className="text-xs font-semibold text-[#040A38]">
                    Folder
                  </Label>
                  <select
                    id="ext-folder"
                    value={externalFolderId}
                    onChange={(e) => setExternalFolderId(e.target.value)}
                    disabled={isSubmittingMedia}
                    className="flex h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                  >
                    <option value="">All Media (No Folder)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="ext-alt" className="text-xs font-semibold text-[#040A38]">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="ext-alt"
                    value={externalAltText}
                    onChange={(e) => setExternalAltText(e.target.value)}
                    placeholder="Students collaborating on a hardware circuit project"
                    className={cn(
                      'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                      panelFieldErrors.altText && 'border-[#EF4444]',
                    )}
                    disabled={isSubmittingMedia}
                  />
                  {panelFieldErrors.altText ? (
                    <p className="text-xs font-medium text-[#991B1B]">{panelFieldErrors.altText}</p>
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
            </form>
          )}
        </div>
      </CmsModal>

      {/* Confirm Delete Asset Dialog */}
      <CmsModal
        open={Boolean(deleteAssetTarget)}
        onClose={() => {
          if (!isDeletingAsset) setDeleteAssetTarget(null);
        }}
        title="Delete Media File?"
        ariaLabel="Confirm delete media file"
        size="sm"
        zIndexClass="z-50"
        footer={
          <>
            <span />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isDeletingAsset}
                onClick={() => setDeleteAssetTarget(null)}
                className="rounded-full border-[#CBD5E1] text-xs font-semibold text-[#040A38]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isDeletingAsset}
                onClick={handleConfirmDeleteAsset}
                className="rounded-full bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                {isDeletingAsset ? 'Deleting...' : 'Confirm Delete'}
              </Button>
            </div>
          </>
        }
      >
        {deleteAssetTarget ? (
          <div className="space-y-2.5 text-sm leading-relaxed text-[#4B5563]">
            <p>
              Delete{' '}
              <span className="font-semibold text-[#040A38]">{deleteAssetTarget.originalName}</span>{' '}
              permanently?
            </p>
            {deleteAssetTarget.usageCount > 0 ? (
              <p className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]">
                Warning: This image is currently used in {deleteAssetTarget.usageCount}{' '}
                {deleteAssetTarget.usageCount === 1 ? 'place' : 'places'} on the site. Deleting it
                will automatically clear the image from those items.
              </p>
            ) : null}
          </div>
        ) : null}
      </CmsModal>

      {/* Confirm Delete Folder Dialog */}
      <CmsModal
        open={Boolean(deleteFolderTarget)}
        onClose={() => {
          if (!isFolderBusy) setDeleteFolderTarget(null);
        }}
        title="Delete Folder?"
        ariaLabel="Confirm delete folder"
        size="sm"
        zIndexClass="z-50"
        footer={
          <>
            <span />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isFolderBusy}
                onClick={() => setDeleteFolderTarget(null)}
                className="rounded-full border-[#CBD5E1] text-xs font-semibold text-[#040A38]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isFolderBusy}
                onClick={handleConfirmDeleteFolder}
                className="rounded-full bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                {isFolderBusy ? 'Deleting...' : 'Delete Folder'}
              </Button>
            </div>
          </>
        }
      >
        {deleteFolderTarget ? (
          <p className="text-sm leading-relaxed text-[#4B5563]">
            Remove folder{' '}
            <span className="font-semibold text-[#040A38]">{deleteFolderTarget.name}</span>? Images
            inside this folder will not be deleted and will remain accessible under All Media.
          </p>
        ) : null}
      </CmsModal>
    </div>
  );
}
