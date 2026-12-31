'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Modal({ title, description, wide = false, extraWide = false, onClose, children }: {
  title: string;
  description?: string;
  wide?: boolean;
  extraWide?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={`fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[calc(100dvh-2rem)] -translate-y-1/2 overflow-y-auto rounded-xl border bg-popover p-6 ${extraWide ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-lg'}`}
        >
          <Dialog.Title className="pr-10 text-xl font-semibold">{title}</Dialog.Title>
          {description && <Dialog.Description className="mt-1 text-muted-foreground">{description}</Dialog.Description>}
          <Dialog.Close asChild><Button variant="ghost" size="icon" className="absolute right-4 top-4" aria-label="Close"><X /></Button></Dialog.Close>
          <div className="mt-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export interface Question {
  title: string;
  description: string;
  action: string;
  cancel?: string;
  /** Nothing is lost, so the button isn't red. */
  safe?: boolean;
  run: () => unknown;
}

/** Asks before something that can't be undone. */
export function Confirm({ question, onClose }: { question: Question | null; onClose: () => void }) {
  if (!question) return null;
  return (
    <Modal title={question.title} description={question.description} onClose={onClose}>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onClose}>{question.cancel ?? 'Cancel'}</Button>
        <Button variant={question.safe ? 'default' : 'destructive'} onClick={() => { onClose(); void question.run(); }}>{question.action}</Button>
      </div>
    </Modal>
  );
}
