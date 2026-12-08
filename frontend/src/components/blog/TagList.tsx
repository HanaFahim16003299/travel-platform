// TagList component: Mohamed Hesham
import { TextLink } from '@/components/ui/TextLink';

interface TagListProps {
  tags: string[];
}

export function TagList({ tags }: TagListProps) {
  if (tags.length === 0) return null;

  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag} className="max-w-full">
          {/* wrap-anywhere lets a 30-character tag without spaces break inside the chip. */}
          <TextLink
            href={`/blog/tags/${encodeURIComponent(tag)}`}
            className="block rounded-full bg-primary-50 px-3 py-1 text-sm wrap-anywhere"
          >
            {tag}
          </TextLink>
        </li>
      ))}
    </ul>
  );
}
