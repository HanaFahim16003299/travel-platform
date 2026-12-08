// AuthorLink component: Mohamed Hesham
import { TextLink } from '@/components/ui/TextLink';
import { getAuthorName } from '@/lib/author-name';
import type { PostAuthor } from '@/types/blog';

interface AuthorLinkProps {
  author: PostAuthor | null | undefined;
}

// Plain text when the author has no id (deleted or deactivated user), so there is no dead link.
export function AuthorLink({ author }: AuthorLinkProps) {
  const name = getAuthorName(author);
  if (!author?.id) return <span className="wrap-break-word">{name}</span>;

  return (
    <TextLink href={`/authors/${encodeURIComponent(author.id)}`} className="wrap-break-word">
      {name}
    </TextLink>
  );
}
