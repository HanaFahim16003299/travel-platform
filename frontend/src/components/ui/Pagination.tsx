'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  limit?: number;
  /** Provide either getHref (for URL-driven pages) or onPageChange (for client state). */
  getHref?: (page: number) => string;
  onPageChange?: (page: number) => void;
}

const navClass =
  'inline-flex h-9 items-center justify-center rounded-card border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 ' +
  'transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

const activeClass =
  'inline-flex h-9 min-w-9 items-center justify-center rounded-card bg-primary-600 px-3 text-sm font-semibold text-white';

function getPageNumbers(current: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit = 10,
  getHref,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(page, totalPages);
  const startItem = total !== undefined ? Math.min((page - 1) * limit + 1, total) : null;
  const endItem = total !== undefined ? Math.min(page * limit, total) : null;

  const renderControl = (targetPage: number, label: string, disabled: boolean, isCurrent = false) => {
    if (isCurrent) {
      return (
        <span key={`p-${targetPage}`} aria-current="page" className={activeClass}>
          {label}
        </span>
      );
    }
    if (disabled) {
      return (
        <span
          key={`disabled-${label}`}
          aria-disabled="true"
          className={`${navClass} cursor-not-allowed opacity-45 hover:bg-white`}
        >
          {label}
        </span>
      );
    }
    if (getHref) {
      return (
        <Link key={`link-${label}-${targetPage}`} href={getHref(targetPage)} className={navClass}>
          {label}
        </Link>
      );
    }
    return (
      <Button
        key={`btn-${label}-${targetPage}`}
        variant="secondary"
        size="small"
        onClick={() => onPageChange?.(targetPage)}
      >
        {label}
      </Button>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-2"
    >
      <p className="text-sm text-muted-500">
        {startItem !== null && endItem !== null && total !== undefined
          ? `Showing ${startItem}–${endItem} of ${total}`
          : `Page ${page} of ${totalPages}`}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        {renderControl(Math.max(1, page - 1), 'Previous', page <= 1)}
        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`el-${idx}`} className="px-1 text-sm text-muted-500">
              …
            </span>
          ) : (
            renderControl(entry, String(entry), false, entry === page)
          ),
        )}
        {renderControl(Math.min(totalPages, page + 1), 'Next', page >= totalPages)}
      </div>
    </nav>
  );
}
