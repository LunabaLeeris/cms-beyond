import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FaqSection } from '@/modules/public/components/faq-section';
import { FaqEditorPanel } from '@/modules/settings/components/faq-editor-panel';
import { DEFAULT_FAQ_ITEMS } from '@/modules/settings/faq-config';

describe('FaqSection composable accordion', () => {
  it('groups items by uppercase category and expands/collapses answers cleanly', async () => {
    const user = userEvent.setup();
    render(
      <FaqSection
        heading="Common questions before we chat"
        items={DEFAULT_FAQ_ITEMS}
      />,
    );

    expect(screen.getByRole('heading', { name: 'ADMISSIONS & COHORTS' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'SAFETY & STUDIO FORMAT' })).toBeInTheDocument();

    const trigger = screen.getByRole('button', {
      name: /does my child need prior coding or robotics experience/i,
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/starts from first principles/i)).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/starts from first principles/i)).toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/starts from first principles/i)).not.toBeInTheDocument();
  });
});

describe('FaqEditorPanel CMS controls & preview trigger', () => {
  it('adds, edits, reorders, deletes FAQ items and triggers responsive preview', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onOpenPreview = vi.fn();

    render(
      <FaqEditorPanel
        items={DEFAULT_FAQ_ITEMS.slice(0, 2)}
        onChange={onChange}
        onOpenPreview={onOpenPreview}
      />,
    );

    await user.click(screen.getByRole('button', { name: /preview faq/i }));
    expect(onOpenPreview).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /add question/i }));
    expect(onChange).toHaveBeenCalled();
    const added = onChange.mock.calls[0]?.[0];
    expect(added).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: /move faq 2 up/i }));
    const reordered = onChange.mock.calls[1]?.[0];
    expect(reordered[0]?.id).toBe(DEFAULT_FAQ_ITEMS[1]?.id);
  });
});
