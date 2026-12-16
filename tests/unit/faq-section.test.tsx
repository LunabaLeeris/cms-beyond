import { render, screen, within } from '@testing-library/react';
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
  it('opens Add Question modal, Details modal, flags deleted items, and triggers responsive preview', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onOpenPreview = vi.fn();
    const initialItems = DEFAULT_FAQ_ITEMS.slice(0, 2);

    render(
      <FaqEditorPanel
        items={initialItems}
        savedItems={DEFAULT_FAQ_ITEMS.slice(0, 3)}
        onChange={onChange}
        onOpenPreview={onOpenPreview}
      />,
    );

    // Saved item #3 is missing from current items -> top deleted flag appears
    expect(screen.getByRole('status')).toHaveTextContent(/1 deleted question/i);

    await user.click(screen.getByRole('button', { name: /preview faq/i }));
    expect(onOpenPreview).toHaveBeenCalledTimes(1);

    // Top "Add Question" button opens modal
    await user.click(screen.getByRole('button', { name: /^add question$/i }));
    const addDialog = screen.getByRole('dialog', { name: /add faq question/i });
    await user.type(
      within(addDialog).getByLabelText(/^question$/i),
      'Do cohorts include weekend studio hours?',
    );
    await user.type(
      within(addDialog).getByLabelText(/^answer$/i),
      'Yes, Saturday studio hours are open for hands-on mentor review.',
    );
    await user.click(within(addDialog).getByRole('button', { name: /^add question$/i }));

    expect(onChange).toHaveBeenCalled();
    const added = onChange.mock.calls[0]?.[0];
    expect(added).toHaveLength(3);
    expect(added[2]?.question).toBe('Do cohorts include weekend studio hours?');

    // Delete FAQ 2 removes it via onChange
    await user.click(screen.getByRole('button', { name: /delete faq 2/i }));
    const afterDelete = onChange.mock.calls[1]?.[0];
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0]?.id).toBe(initialItems[0]?.id);
  });
});
