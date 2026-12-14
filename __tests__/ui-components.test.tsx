import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';

describe('shadcn UI components', () => {
  it('renders Button variants and triggers click handlers when enabled', () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button onClick={onClick}>Save task</Button>
        <Button variant="outline" disabled>
          Disabled
        </Button>
      </div>
    );

    const activeBtn = screen.getByRole('button', { name: 'Save task' });
    fireEvent.click(activeBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabledBtn = screen.getByRole('button', { name: 'Disabled' });
    expect(disabledBtn).toBeDisabled();
  });

  it('renders Badge variants with expected text', () => {
    render(
      <div>
        <Badge variant="coral">Bug</Badge>
        <Badge variant="mint">Active</Badge>
      </div>
    );

    expect(screen.getByText('Bug')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('supports controlled Input, Textarea, and Radix Checkbox toggling', () => {
    function FormHarness() {
      const [checked, setChecked] = useState(false);
      const [text, setText] = useState('');
      const [notes, setNotes] = useState('');

      return (
        <div>
          <Input aria-label="Task title" value={text} onChange={(e) => setText(e.target.value)} />
          <Textarea aria-label="Task notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <Checkbox
            aria-label="Done"
            checked={checked}
            onCheckedChange={(val) => setChecked(Boolean(val))}
          />
          <span data-testid="checked-state">{checked ? 'yes' : 'no'}</span>
        </div>
      );
    }

    render(<FormHarness />);

    const input = screen.getByLabelText('Task title');
    fireEvent.change(input, { target: { value: 'Ship Vitest suite' } });
    expect(input).toHaveValue('Ship Vitest suite');

    const textarea = screen.getByLabelText('Task notes');
    fireEvent.change(textarea, { target: { value: 'Covers UI + Context' } });
    expect(textarea).toHaveValue('Covers UI + Context');

    const checkbox = screen.getByRole('checkbox', { name: 'Done' });
    expect(screen.getByTestId('checked-state')).toHaveTextContent('no');
    fireEvent.click(checkbox);
    expect(screen.getByTestId('checked-state')).toHaveTextContent('yes');
  });

  it('renders Dialog when open and closes on Escape', () => {
    function DialogHarness() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create project</DialogTitle>
              <DialogDescription>Configure project details.</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
    }

    render(<DialogHarness />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create project')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('toggles Popover open on click and closes on Escape', () => {
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Switch workspace</Button>
        </PopoverTrigger>
        <PopoverContent>
          <span>Acme Dev Lab</span>
        </PopoverContent>
      </Popover>
    );

    expect(screen.queryByText('Acme Dev Lab')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Switch workspace' }));
    expect(screen.getByText('Acme Dev Lab')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Acme Dev Lab')).not.toBeInTheDocument();
  });
});

describe('Avatar component', () => {
  it('renders bundled local avatar image and falls back to initials on error', () => {
    render(<Avatar memberId="maya" size="md" />);

    const img = screen.getByAltText('Maya Lin');
    expect(img).toBeInTheDocument();

    fireEvent.error(img);
    expect(screen.getByText('ML')).toBeInTheDocument();
  });
});
