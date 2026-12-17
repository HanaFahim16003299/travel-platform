'use client';
// CommentItem component: Mohamed Hesham (display),
// Joumana Hozayen (BL2: edit and delete my comment BLG-07, report a comment GEN-09)
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { AuthorLink } from '@/components/blog/AuthorLink';
import { AdminHideButton } from '@/components/admin/AdminHideButton';
import { ReportButton } from '@/components/blog/ReportButton';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { deleteComment, editComment, MAX_COMMENT_LENGTH } from '@/lib/blog-interactions';
import { formatDate } from '@/lib/format-date';
import { useAction } from '@/lib/use-action';
import type { BlogComment } from '@/types/blog';

interface CommentItemProps {
  comment: BlogComment;
}

export function CommentItem({ comment }: CommentItemProps) {
  const { user } = useAuth();
  const { run, pending } = useAction();
  // The text shown. It changes after a successful edit.
  const [content, setContent] = useState(comment.content);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  // A deleted comment simply disappears from the list.
  if (deleted) return null;

  const isMine = !!user && !!comment.author?.id && comment.author.id === user._id;

  function startEditing() {
    setDraft(content);
    setFieldError(undefined);
    setServerError(null);
    setEditing(true);
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      setFieldError('A comment cannot be empty.');
      return;
    }
    if (text.length > MAX_COMMENT_LENGTH) {
      setFieldError(`A comment can be at most ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }
    setFieldError(undefined);
    setServerError(null);
    await run(
      async () => {
        const updated = await editComment(comment._id, text);
        setContent(updated.content ?? text);
        setEditing(false);
      },
      { success: 'Comment updated', onError: setServerError, refresh: false },
    );
  }

  async function confirmDeletion() {
    const ok = await run(() => deleteComment(comment._id), { success: 'Comment deleted', refresh: false });
    setConfirmDelete(false);
    if (ok) setDeleted(true);
  }

  return (
    <li className="flex flex-col gap-2 rounded-card border border-gray-200 p-4">
      <p className="text-sm text-muted-500">
        <AuthorLink author={comment.author} /> on{' '}
        <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
        {comment.hidden && <span className="ml-2 text-danger-600">(hidden by a moderator)</span>}
      </p>

      {editing ? (
        <form onSubmit={saveEdit} noValidate className="flex flex-col gap-2">
          <TextAreaField
            label="Edit your comment"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            error={fieldError}
            hint={`${draft.length} / ${MAX_COMMENT_LENGTH}`}
          />
          <FormError message={serverError} />
          <div className="flex gap-2">
            <Button type="submit" size="small" isLoading={pending}>
              Save
            </Button>
            <Button size="small" variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        // Plain text: React escapes it, and pre-line keeps the author's line breaks.
        <p className="whitespace-pre-line wrap-break-word">{content}</p>
      )}

      {!editing && user && (
        <div className="flex flex-wrap gap-2">
          {isMine ? (
            <>
              <Button size="small" variant="ghost" onClick={startEditing}>
                Edit
              </Button>
              <Button size="small" variant="ghost" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            </>
          ) : (
            <>
              <ReportButton target="comments" id={comment._id} />
              <AdminHideButton type="comment" id={comment._id} />
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this comment?"
        message="Your comment will be removed. This cannot be undone."
        confirmLabel="Delete"
        isLoading={pending}
        onConfirm={confirmDeletion}
        onCancel={() => setConfirmDelete(false)}
      />
    </li>
  );
}
