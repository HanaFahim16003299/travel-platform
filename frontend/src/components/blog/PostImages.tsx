// PostImages component: Mohamed Hesham
import Image from 'next/image';
import type { PostImage } from '@/types/blog';

interface PostImagesProps {
  images: PostImage[];
  // Used in the alt text, so screen readers know which post a photo belongs to.
  title: string;
}

export function PostImages({ images, title }: PostImagesProps) {
  if (images.length === 0) return null;

  // A single photo uses the full width of the post; several share two columns.
  const columns = images.length > 1 ? 'sm:grid-cols-2' : '';

  return (
    <ul className={`grid grid-cols-1 gap-4 ${columns}`}>
      {images.map((image, index) => (
        <li key={image.id} className="relative aspect-video overflow-hidden rounded-card bg-gray-100">
          {/* Paths like /uploads/x.png are same-origin: next.config.ts proxies them to the backend. */}
          <Image
            src={image.url}
            alt={`Photo ${index + 1} from "${title}"`}
            fill
            sizes="(min-width: 768px) 736px, 100vw"
            className="object-cover"
          />
        </li>
      ))}
    </ul>
  );
}
