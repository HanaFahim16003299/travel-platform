// Blog types: Mohamed Hesham
import type { Paginated } from '@/lib/api';

// The generated api.d.ts has no response bodies, so these are written from the backend source.

// Fields are missing when the user no longer exists; comments use id null for a deactivated user.
export interface PostAuthor {
  id?: string | null;
  firstName?: string;
  lastName?: string;
}

// One row of a post list. Summaries carry no tags and no images.
export interface PostSummary {
  _id: string;
  title: string;
  author?: PostAuthor | null;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  // First 200 characters of the body.
  excerpt: string;
}

export interface PostImage {
  id: string;
  // Path on the backend, e.g. "/uploads/photo.jpg".
  url: string;
  filename: string;
}

export interface Post {
  _id: string;
  title: string;
  // Plain text, never HTML.
  body: string;
  tags: string[];
  images: PostImage[];
  authorId: string;
  status: string;
  hidden: boolean;
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  author: PostAuthor | null;
}

export interface BlogComment {
  _id: string;
  content: string;
  hidden: boolean;
  author: PostAuthor | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthorProfile {
  id: string;
  firstName: string;
  lastName: string;
  joinedAt: string;
}

export interface ItinerarySummary {
  _id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string | null;
  dayCount: number;
}

// One page number drives both lists.
export interface AuthorPage {
  author: AuthorProfile;
  posts: Paginated<PostSummary>;
  itineraries: Paginated<ItinerarySummary>;
}
