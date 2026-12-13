'use client';
// Create / edit post editor (BLG-01, BLG-04, BLG-08, BLG-10): Joumana Hozayen (BL2)
// Without a post it creates one; with a post it edits it.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { ImageUploader } from '@/components/shared/ImageUploader';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api';
import {
  createPost,
  deletePostImage,
  MAX_BODY_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MAX_TITLE_LENGTH,
  parseTags,
  updatePost,
  uploadPostImage,
  type PostStatus,
} from '@/lib/blog-interactions';
import { errorMessage } from '@/lib/itinerary-format';
import type { Post, PostImage } from '@/types/blog';

const MAX_IMAGES = 5;

interface PostEditorProps {
  // Leave it out to write a new post.
  post?: Post;
}

interface FieldErrors {
  title?: string;
  body?: string;
  tags?: string;
}

// Same rules as the backend, so the user gets a quick answer before anything is sent.
function validate(title: string, body: string, tags: string[]): FieldErrors {
  const errors: FieldErrors = {};
  if (!title.trim()) errors.title = 'Give your post a title.';
  else if (title.trim().length > MAX_TITLE_LENGTH) errors.title = `At most ${MAX_TITLE_LENGTH} characters.`;
  if (!body.trim()) errors.body = 'Write something in your post.';
  else if (body.trim().length > MAX_BODY_LENGTH) errors.body = `At most ${MAX_BODY_LENGTH} characters.`;
  if (tags.length > MAX_TAGS) errors.tags = `At most ${MAX_TAGS} tags.`;
  else if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) errors.tags = `Each tag can be at most ${MAX_TAG_LENGTH} characters.`;
  return errors;
}

export function PostEditor({ post }: PostEditorProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = post !== undefined;

  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [tagText, setTagText] = useState(post?.tags.join(', ') ?? '');
  const [existingImages, setExistingImages] = useState<PostImage[]>(post?.images ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  // Which button is busy: 'draft', 'published', or null.
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const [imageToRemove, setImageToRemove] = useState<PostImage | null>(null);
  const [removingImage, setRemovingImage] = useState(false);

  // A session that ended sends the user to log in and back here.
  function handleError(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return true;
    }
    setServerError(errorMessage(error));
    return false;
  }

  async function save(status: PostStatus) {
    setServerError(null);
    const tags = parseTags(tagText);
    const found = validate(title, body, tags);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(status);
    try {
      const input = { title: title.trim(), body: body.trim(), tags, status };
      // 1. Save the text. A new post needs an id before it can have images.
      const saved = isEdit ? await updatePost(post._id, input) : await createPost(input);

      // 2. Upload the new images one by one.
      for (const file of newFiles) {
        try {
          await uploadPostImage(saved._id, file);
        } catch (error) {
          showToast(`${file.name} was not uploaded: ${errorMessage(error)}`, 'error');
        }
      }

      showToast(status === 'published' ? 'Post published' : 'Draft saved', 'success');
      // 3. A published post opens its public page. A draft is private, and the public
      //    post page is cached for everyone, so drafts go back to "My posts".
      router.push(status === 'published' ? `/blog/${saved._id}` : '/blog/mine');
      router.refresh();
    } catch (error) {
      handleError(error);
      setSaving(null);
    }
  }

  async function removeImage() {
    if (!post || !imageToRemove) return;
    setRemovingImage(true);
    try {
      await deletePostImage(post._id, imageToRemove.id);
      setExistingImages((list) => list.filter((image) => image.id !== imageToRemove.id));
      showToast('Image removed', 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setRemovingImage(false);
      setImageToRemove(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Enter in the title field publishes nothing by accident: it saves a draft.
    event.preventDefault();
    void save('draft');
  }

  const busy = saving !== null;
  const roomForImages = MAX_IMAGES - existingImages.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <Input
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={MAX_TITLE_LENGTH}
        error={errors.title}
        hint={`${title.length} / ${MAX_TITLE_LENGTH}`}
      />

      <TextAreaField
        label="Your story"
        rows={12}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={MAX_BODY_LENGTH}
        error={errors.body}
        hint={`${body.length} / ${MAX_BODY_LENGTH}`}
      />

      <Input
        label="Tags"
        value={tagText}
        onChange={(event) => setTagText(event.target.value)}
        placeholder="paris, food, budget"
        error={errors.tags}
        hint={`Separate tags with commas. Up to ${MAX_TAGS} tags.`}
      />

      {existingImages.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Current images</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {existingImages.map((image) => (
              <li key={image.id} className="flex flex-col gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- images come from the backend /uploads proxy */}
                <img src={image.url} alt={image.filename} className="h-28 w-full rounded-card object-cover" />
                <Button size="small" variant="ghost" onClick={() => setImageToRemove(image)} disabled={busy}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {roomForImages > 0 ? (
        <ImageUploader
          label="Add images"
          maxFiles={roomForImages}
          files={newFiles}
          onChange={setNewFiles}
          disabled={busy}
        />
      ) : (
        <p className="text-sm text-muted-500">This post already has {MAX_IMAGES} images, the maximum.</p>
      )}

      <FormError message={serverError} />

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => void save('published')} isLoading={saving === 'published'} disabled={busy}>
          {isEdit && post.status === 'published' ? 'Save changes' : 'Publish'}
        </Button>
        <Button type="submit" variant="secondary" isLoading={saving === 'draft'} disabled={busy}>
          {isEdit && post.status === 'published' ? 'Move back to drafts' : 'Save as draft'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={busy}>
          Cancel
        </Button>
      </div>

      <ConfirmDialog
        open={imageToRemove !== null}
        title="Remove this image?"
        message="The image will be deleted from your post. This cannot be undone."
        confirmLabel="Remove"
        isLoading={removingImage}
        onConfirm={removeImage}
        onCancel={() => setImageToRemove(null)}
      />
    </form>
  );
}
