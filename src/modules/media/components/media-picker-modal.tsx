'use client';

import * as React from 'react';
import { Folder, Image as ImageIcon, Link2, Search, Upload, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormErrorSummary } from '@/components/shared/form-error-summary';
import { SafeImage } from '@/components/shared/safe-image';
import { isSafeUrl } from '@/lib/validation/url';
import { cn } from '@/lib/utils';
import type { MediaAssetDTO, MediaFolderDTO, MediaLibrarySnapshot } from '../dal';
import { formatFileSize } from '../schema';

export interface MediaPickerSelection {
  url: string;
  altText: string;
}

export interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (selection: MediaPickerSelection) => void;
  defaultFolderSlug?: string;
  title?: string;
  initialUrl?: string;
  initialAltText?: string;
}

type PickerTab = 'library' | 'upload' | 'url';

function suggestAltFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  if (!stem) return 'Campus photo';
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

function suggestNameFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const segment = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    return segment.slice(0, 80) || 'external-campus-image';
  } catch {
    return 'external-campus-image';
  }
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  defaultFolderSlug,
  title = 'Select or Upload Image',
  initialUrl = '',
  initialAltText = '',
}: MediaPickerModalProps) {
  const [activeTab, setActiveTab] = React.useState<PickerTab>('library');
  const [folders, setFolders] = React.useState<MediaFolderDTO[]>([]);
  const [assets, setAssets] = React.useState<MediaAssetDTO[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = React.useState(false);
  const [libraryLoadError, setLibraryLoadError] = React.useState<string | null>(null);

  // Library tab state
  const [folderFilterId, setFolderFilterId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedAssetId, setSelectedAssetId] = React.useState<string | null>(null);

  // Upload tab state
  const [pendingFile, setPendingFile] = React.useState<File | null>(null);
  const [uploadAlt, setUploadAlt] = React.useState('');
  const [uploadFolderId, setUploadFolderId] = React.useState<string>('');
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // External URL tab state
  const [externalUrl, setExternalUrl] = React.useState(initialUrl);
  const [externalAlt, setExternalAlt] = React.useState(initialAltText);
  const [externalName, setExternalName] = React.useState('');
  const [externalFolderId, setExternalFolderId] = React.useState<string>('');
  const [saveExternalToLibrary, setSaveExternalToLibrary] = React.useState(true);

  // Shared submit/validation state
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setActiveTab('library');
    setErrorMessage(null);
    setFieldErrors({});
    setLibraryLoadError(null);
    setSearchQuery('');
    setPendingFile(null);
    setUploadAlt('');
    setExternalUrl(
      initialUrl.startsWith('https://') || initialUrl.startsWith('http://') ? initialUrl : '',
    );
    setExternalAlt(initialAltText);
    setExternalName('');

    async function loadLibrary() {
      setIsLoadingLibrary(true);
      try {
        const res = await fetch('/api/v1/admin/media', { cache: 'no-store' });
        if (!res.ok) {
          if (!cancelled) setLibraryLoadError('Could not load Media Library.');
          return;
        }
        const data = (await res.json()) as MediaLibrarySnapshot;
        if (cancelled) return;

        setFolders(data.folders);
        setAssets(data.assets);

        const defaultFolder = defaultFolderSlug
          ? data.folders.find((f) => f.slug === defaultFolderSlug)
          : null;
        setFolderFilterId(null);
        setUploadFolderId(defaultFolder?.id ?? '');
        setExternalFolderId(defaultFolder?.id ?? '');

        const preselected = data.assets.find((a) => a.url === initialUrl);
        setSelectedAssetId(preselected?.id ?? data.assets[0]?.id ?? null);
      } catch {
        if (!cancelled) setLibraryLoadError('Unable to reach the Media Library API.');
      } finally {
        if (!cancelled) setIsLoadingLibrary(false);
      }
    }

    void loadLibrary();
    return () => {
      cancelled = true;
    };
  }, [open, defaultFolderSlug, initialUrl, initialAltText]);

  const filteredAssets = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      if (folderFilterId && asset.folderId !== folderFilterId) return false;
      if (!q) return true;
      return (
        asset.originalName.toLowerCase().includes(q) ||
        asset.altText.toLowerCase().includes(q) ||
        (asset.folderName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [assets, folderFilterId, searchQuery]);

  const selectedAsset = React.useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId],
  );

  if (!open) return null;

  function handleConfirmLibrarySelection() {
    if (!selectedAsset) return;
    onSelect({ url: selectedAsset.url, altText: selectedAsset.altText });
    onClose();
  }

  function handleFilePicked(file: File | undefined) {
    if (!file) return;
    setPendingFile(file);
    setUploadAlt(suggestAltFromFilename(file.name));
    setErrorMessage(null);
    setFieldErrors({});
  }

  async function handleUploadAndUse(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!pendingFile) {
      setErrorMessage('Select an image file to upload.');
      setFieldErrors({ file: 'Choose a JPEG, PNG, WebP, or AVIF image (max 2 MB)' });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', pendingFile);
      formData.append('altText', uploadAlt.trim());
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
        setFieldErrors(nextErrors);
        setErrorMessage(payload?.error?.message ?? 'Image upload failed.');
        return;
      }

      onSelect({ url: payload.asset.url, altText: payload.asset.altText });
      onClose();
    } catch {
      setErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleUseExternalUrl(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedUrl = externalUrl.trim();
    const trimmedAlt = externalAlt.trim();
    const nextErrors: Record<string, string> = {};

    if (
      !trimmedUrl ||
      !isSafeUrl(trimmedUrl) ||
      (!trimmedUrl.startsWith('https://') && !trimmedUrl.startsWith('http://'))
    ) {
      nextErrors.externalUrl = 'Enter a valid https:// or http:// image URL';
    }
    if (trimmedAlt.length < 2) {
      nextErrors.altText = 'Alt text must be at least 2 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMessage('Please fix the highlighted image URL fields.');
      return;
    }

    if (!saveExternalToLibrary) {
      onSelect({ url: trimmedUrl, altText: trimmedAlt });
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/v1/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          externalUrl: trimmedUrl,
          originalName: externalName.trim() || suggestNameFromUrl(trimmedUrl),
          altText: trimmedAlt,
          folderId: externalFolderId || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        asset?: MediaAssetDTO;
        error?: { message?: string; details?: Array<{ field: string; message: string }> };
      } | null;

      if (!res.ok || !payload?.asset) {
        const apiErrors: Record<string, string> = {};
        for (const d of payload?.error?.details ?? []) {
          apiErrors[d.field] = d.message;
        }
        setFieldErrors(apiErrors);
        setErrorMessage(payload?.error?.message ?? 'Failed to save external URL.');
        return;
      }

      onSelect({ url: payload.asset.url, altText: payload.asset.altText });
      onClose();
    } catch {
      setErrorMessage('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040A38]/55 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#040A38]">{title}</h2>
            <p className="text-xs text-[#4B5563]">
              Choose from your Media Library, upload a verified raster image, or enter an external
              HTTPS URL.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close media picker"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#4B5563] transition-colors hover:border-[#040A38] hover:bg-[#F4F6FA] hover:text-[#040A38]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Mode Tabs */}
        <div
          role="tablist"
          aria-label="Image source options"
          className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3"
        >
          {(
            [
              { id: 'library', label: 'Media Library', icon: ImageIcon },
              { id: 'upload', label: 'Upload Image', icon: Upload },
              { id: 'url', label: 'External URL', icon: Link2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage(null);
                  setFieldErrors({});
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[#040A38] text-white'
                    : 'border border-[#CBD5E1] bg-white text-[#4B5563] hover:border-[#040A38] hover:text-[#040A38]',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Tab 1: Media Library */}
          {activeTab === 'library' ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search images by filename or alt text..."
                    className="h-9 rounded-xl border-[#CBD5E1] bg-[#F8FAFC] pl-8 text-xs text-[#040A38] focus-visible:bg-white"
                  />
                </div>
              </div>

              {/* Folder Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFolderFilterId(null)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                    folderFilterId === null
                      ? 'bg-[#040A38] text-white'
                      : 'border border-[#E2E8F0] bg-[#F4F6FA] text-[#4B5563] hover:border-[#040A38] hover:text-[#040A38]',
                  )}
                >
                  <Folder className="h-3 w-3" />
                  All Media ({assets.length})
                </button>
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setFolderFilterId(folder.id)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                      folderFilterId === folder.id
                        ? 'bg-[#040A38] text-white'
                        : 'border border-[#E2E8F0] bg-[#F4F6FA] text-[#4B5563] hover:border-[#040A38] hover:text-[#040A38]',
                    )}
                  >
                    <Folder className="h-3 w-3" />
                    {folder.name} ({folder.assetCount})
                  </button>
                ))}
              </div>

              {isLoadingLibrary ? (
                <p className="py-10 text-center text-xs text-[#4B5563]">Loading Media Library...</p>
              ) : libraryLoadError ? (
                <p role="alert" className="py-6 text-center text-xs font-medium text-[#991B1B]">
                  {libraryLoadError}
                </p>
              ) : filteredAssets.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center">
                  <p className="text-sm font-bold text-[#040A38]">
                    No images found in this folder.
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Switch to Upload Image or External URL to add your first campus photo.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveTab('upload')}
                      className="rounded-full bg-[#040A38] px-4 text-xs text-white hover:bg-[#0B1554]"
                    >
                      Upload Image
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveTab('url')}
                      className="rounded-full border-[#CBD5E1] px-4 text-xs text-[#040A38]"
                    >
                      Use External URL
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-3">
                  {filteredAssets.map((asset) => {
                    const isSelected = asset.id === selectedAssetId;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => setSelectedAssetId(asset.id)}
                        className={cn(
                          'flex flex-col gap-1.5 rounded-xl border p-2 text-left transition-all',
                          isSelected
                            ? 'border-[#040A38] bg-[#F8FAFC] ring-2 ring-[#040A38]/15'
                            : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]',
                        )}
                      >
                        <SafeImage
                          src={asset.url}
                          alt={asset.altText}
                          placeholderLabel={asset.originalName}
                          className="h-24 w-full rounded-lg border border-[#E2E8F0]/80 bg-[#F4F6FA] object-cover"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-semibold text-[#040A38]">
                            {asset.originalName}
                          </span>
                          {isSelected ? (
                            <Badge variant="success" className="px-1.5 py-0 font-mono text-[9px]">
                              Selected
                            </Badge>
                          ) : null}
                        </div>
                        <span className="truncate font-mono text-[10px] text-[#64748B]">
                          {formatFileSize(asset.sizeBytes)} &bull; {asset.folderName ?? 'All Media'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* Tab 2: Upload New Image */}
          {activeTab === 'upload' ? (
            <form id="picker-upload-form" onSubmit={handleUploadAndUse} className="space-y-4">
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
                  'flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed p-6 text-center transition-colors',
                  isDragging
                    ? 'border-[#2ED45A] bg-[#ECFDF5]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#040A38]/40',
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#040A38] text-[#2ED45A]">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-[#040A38]">
                  {pendingFile
                    ? `${pendingFile.name} (${formatFileSize(pendingFile.size)})`
                    : 'Drop a JPEG, PNG, WebP, or AVIF image here'}
                </p>
                <p className="text-xs text-[#4B5563]">
                  Max 2 MB &bull; Server-verified magic bytes &bull; SVG blocked
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  aria-label="Choose raster image to upload"
                  onChange={(e) => handleFilePicked(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {pendingFile ? 'Change File' : 'Browse Computer'}
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="picker-upload-alt" className="text-xs font-semibold text-[#040A38]">
                    Alt Text (Required)
                  </Label>
                  <Input
                    id="picker-upload-alt"
                    value={uploadAlt}
                    onChange={(e) => setUploadAlt(e.target.value)}
                    placeholder="Describe this image for screen readers"
                    className={cn(
                      'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                      fieldErrors.altText && 'border-[#EF4444]',
                    )}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.altText ? (
                    <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.altText}</p>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="picker-upload-folder"
                    className="text-xs font-semibold text-[#040A38]"
                  >
                    Save into Folder
                  </Label>
                  <select
                    id="picker-upload-folder"
                    value={uploadFolderId}
                    onChange={(e) => setUploadFolderId(e.target.value)}
                    disabled={isSubmitting}
                    className="flex h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                  >
                    <option value="">All Media (No Folder)</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <FormErrorSummary
                message={errorMessage}
                fieldErrors={fieldErrors}
                fieldLabels={{ file: 'Image File', altText: 'Alt Text', folderId: 'Folder' }}
              />
            </form>
          ) : null}

          {/* Tab 3: External URL */}
          {activeTab === 'url' ? (
            <form id="picker-url-form" onSubmit={handleUseExternalUrl} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="picker-ext-url" className="text-xs font-semibold text-[#040A38]">
                      External Image URL (https:// or http://)
                    </Label>
                    <Input
                      id="picker-ext-url"
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className={cn(
                        'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                        fieldErrors.externalUrl && 'border-[#EF4444]',
                      )}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.externalUrl ? (
                      <p className="text-xs font-medium text-[#991B1B]">
                        {fieldErrors.externalUrl}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="picker-ext-alt" className="text-xs font-semibold text-[#040A38]">
                      Alt Text (Required)
                    </Label>
                    <Input
                      id="picker-ext-alt"
                      value={externalAlt}
                      onChange={(e) => setExternalAlt(e.target.value)}
                      placeholder="Students building robotics prototypes in campus lab"
                      className={cn(
                        'rounded-xl border-[#CBD5E1] text-sm text-[#040A38]',
                        fieldErrors.altText && 'border-[#EF4444]',
                      )}
                      disabled={isSubmitting}
                    />
                    {fieldErrors.altText ? (
                      <p className="text-xs font-medium text-[#991B1B]">{fieldErrors.altText}</p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[#040A38]">Preview</span>
                  <SafeImage
                    src={externalUrl.trim() || null}
                    alt={externalAlt || 'External URL Preview'}
                    placeholderLabel="URL Preview"
                    className="h-[116px] w-full rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] object-cover"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#040A38]">
                <input
                  type="checkbox"
                  checked={saveExternalToLibrary}
                  onChange={(e) => setSaveExternalToLibrary(e.target.checked)}
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-[#CBD5E1] accent-[#040A38]"
                />
                Also save this URL to the Media Library for reuse across pages
              </label>

              {saveExternalToLibrary ? (
                <div className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F4F6FA] p-3.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label
                      htmlFor="picker-ext-name"
                      className="text-xs font-semibold text-[#040A38]"
                    >
                      Library Display Name (Optional)
                    </Label>
                    <Input
                      id="picker-ext-name"
                      value={externalName}
                      onChange={(e) => setExternalName(e.target.value)}
                      placeholder="campus-hero-photo.jpg"
                      className="rounded-lg border-[#CBD5E1] bg-white text-sm text-[#040A38]"
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="picker-ext-folder"
                      className="text-xs font-semibold text-[#040A38]"
                    >
                      Folder
                    </Label>
                    <select
                      id="picker-ext-folder"
                      value={externalFolderId}
                      onChange={(e) => setExternalFolderId(e.target.value)}
                      disabled={isSubmitting}
                      className="flex h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#040A38] focus:border-[#040A38] focus:outline-none focus:ring-2 focus:ring-[#040A38]/15"
                    >
                      <option value="">All Media (No Folder)</option>
                      {folders.map((folder) => (
                        <option key={folder.id} value={folder.id}>
                          {folder.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              <FormErrorSummary
                message={errorMessage}
                fieldErrors={fieldErrors}
                fieldLabels={{
                  externalUrl: 'External Image URL',
                  altText: 'Alt Text',
                  originalName: 'Display Name',
                  folderId: 'Folder',
                }}
              />
            </form>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
          <span className="truncate pr-3 text-xs text-[#4B5563]">
            {activeTab === 'library' && selectedAsset
              ? `Selected: ${selectedAsset.originalName}`
              : 'Remember to save the parent form after inserting your image.'}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-9 rounded-full border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#040A38] hover:border-[#040A38]"
            >
              Cancel
            </Button>
            {activeTab === 'library' ? (
              <Button
                type="button"
                size="sm"
                disabled={!selectedAsset}
                onClick={handleConfirmLibrarySelection}
                className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                Use Selected Image
              </Button>
            ) : activeTab === 'upload' ? (
              <Button
                type="submit"
                form="picker-upload-form"
                size="sm"
                disabled={isSubmitting}
                className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                {isSubmitting ? 'Uploading...' : 'Upload & Use Image'}
              </Button>
            ) : (
              <Button
                type="submit"
                form="picker-url-form"
                size="sm"
                disabled={isSubmitting}
                className="h-9 rounded-full bg-[#2ED45A] px-5 text-xs font-bold text-[#040A38] hover:bg-[#25BA4D]"
              >
                {isSubmitting ? 'Saving...' : 'Use External URL'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
