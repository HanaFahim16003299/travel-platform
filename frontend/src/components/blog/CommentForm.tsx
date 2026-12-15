'use client';
// Add-comment form (BLG-05): Joumana Hozayen (BL2)
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { CommentItem } from '@/components/blog/CommentItem';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { addComment, MAX_COMMENT_LENGTH } from '@/lib/blog-interactions';
import { useAction } from '@/lib/use-action';
import type { BlogComment } from '@/types/blog';

interface CommentFormProps {
  postId: string;
}

export function CommentForm({ postId }: CommentFormProps) {
  const { user } = useAuth();
  const { run, pending } = useAction();
  const [content, setContent] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  // Comments written on this visit. The list below the post loads only once,
  // so we show new ones here right away.
  const [justPosted, setJustPosted] = useState<BlogComment[]>([]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    // Same rules as the backend, checked first so the user gets a quick answer.
    const text = content.trim();
    if (!text) {
      setFieldError('Write something before posting.');
      return;
    }
    if (text.length > MAX_COMMENT_LENGTH) {
      setFieldError(`A comment can be at most ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }
    setFieldError(undefined);

    const ok = await run(
      async () => {
                const comment = await addComment(postId, text);
        // POST /comments answers without the author's name, so we add it from the logged-in user.
        const author = user ? { id: user._id, firstName: user.firstName, lastName: user.lastName } : null;
        setJustPosted((list) => [...list, { ...comment, author: comment.author ?? author }]);
      },
      { success: 'Comment posted', onError: setServerError, refresh: false },
    );
    if (ok) setContent('');
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <TextAreaField
          label="Add a comment"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          error={fieldError}
          hint={`${content.length} / ${MAX_COMMENT_LENGTH}`}
        />
        <FormError message={serverError} />
        <Button type="submit" isLoading={pending} className="w-fit">
          Post comment
        </Button>
      </form>

      {justPosted.length > 0 && (
        <ol aria-label="Your new comments" className="flex flex-col gap-3">
          {justPosted.map((comment) => (
            <CommentItem key={comment._id} comment={comment} />
          ))}
        </ol>
      )}
    </div>
  );
}
