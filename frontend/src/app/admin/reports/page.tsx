// Admin reports page: Mohamed Elhamy (AD2)
'use client';

import { useEffect, useState } from 'react';
import { AdminHideButton } from '@/components/admin/AdminHideButton';
import { ReportReviewModal } from '@/components/admin/ReportReviewModal';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import { getReportedContent, listReports, reviewReport } from '@/lib/admin-oversight';
import { errorMessage } from '@/lib/itinerary-format';
import { useToast } from '@/components/ui/Toast';
import type {
  ContentReport,
  ReportAction,
  ReportStatus,
  ReportTargetType,
  ReportedContent,
} from '@/types/admin-oversight';

const statusLabels: Record<ReportStatus, string> = {
  pending: 'Pending',
  dismissed: 'Dismissed',
  content_hidden: 'Hidden',
  content_deleted: 'Deleted',
};

const statusBadgeClasses: Record<ReportStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  dismissed: 'bg-gray-100 text-gray-800',
  content_hidden: 'bg-orange-100 text-orange-800',
  content_deleted: 'bg-red-100 text-red-800',
};

const targetTypeLabels: Record<ReportTargetType, string> = {
  post: 'Post',
  comment: 'Comment',
  review: 'Review',
  itinerary: 'Itinerary',
};

function reportPreview(target: ReportedContent | null): string {
  if (!target) return 'Content no longer exists';

  const text = ['title', 'body', 'content', 'comment', 'description']
    .map((key) => target[key])
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .join(' — ');
  const rating = typeof target.rating === 'number' ? `Rating: ${target.rating}/5` : '';
  const preview = [text, rating].filter(Boolean).join(' — ');
  if (!preview) return 'No text preview available';
  return preview.length > 240 ? `${preview.slice(0, 237)}...` : preview;
}

function formatReviewedReportDate(iso: string | null | undefined): string {
  return iso ? formatDate(iso) : '—';
}

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState<ReportStatus>('pending');
  const [targetTypeFilter, setTargetTypeFilter] = useState<'' | ReportTargetType>('');
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewingReport, setReviewingReport] = useState<ContentReport | null>(null);
  const [reviewAction, setReviewAction] = useState<ReportAction | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [viewingReport, setViewingReport] = useState<ContentReport | null>(null);
  const [viewContent, setViewContent] = useState<ReportedContent | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listReports({
      status: statusFilter,
      targetType: targetTypeFilter || undefined,
      page,
      limit: 10,
    })
      .then((response) => {
        if (!active) return;
        setReports(response.data);
        setMeta(response.meta);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Failed to load reports.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, targetTypeFilter, page, reloadCount]);

  const reloadReports = () => {
    setLoading(true);
    setError(null);
    setReloadCount((count) => count + 1);
  };

  const closeReviewModal = () => {
    if (actionLoading) return;
    setReviewingReport(null);
    setReviewAction(null);
    setAdminNote('');
  };

  const openReviewModal = (report: ContentReport, action: ReportAction) => {
    setReviewingReport(report);
    setReviewAction(action);
    setAdminNote('');
  };

  const handleReview = async () => {
    if (!reviewingReport || !reviewAction) return;
    setActionLoading(true);
    try {
      await reviewReport(reviewingReport._id, {
        action: reviewAction,
        adminNote: adminNote.trim() || undefined,
      });
      showToast('Report reviewed successfully.', 'success');
      setReviewingReport(null);
      setReviewAction(null);
      setAdminNote('');
      reloadReports();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        showToast('Already reviewed', 'error');
        setReviewingReport(null);
        setReviewAction(null);
        setAdminNote('');
        reloadReports();
      } else if (err instanceof ApiError && err.status === 404) {
        showToast('Content no longer exists', 'error');
        setReviewingReport(null);
        setReviewAction(null);
        setAdminNote('');
        reloadReports();
      } else {
        showToast(errorMessage(err), 'error');
      }
    } finally {
      setActionLoading(false);
    }
  };

  const openContent = async (report: ContentReport) => {
    setViewingReport(report);
    setViewContent(null);
    setViewError(null);
    setViewLoading(true);
    try {
      const content = await getReportedContent(report.targetType, report.targetId);
      setViewContent(content);
    } catch (err) {
      setViewError(
        err instanceof ApiError && err.status === 404
          ? 'Content no longer exists'
          : errorMessage(err),
      );
    } finally {
      setViewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-card border border-gray-200 bg-white p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="report-status-filter" className="text-sm font-medium">
            Status
          </label>
          <select
            id="report-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setLoading(true);
              setError(null);
              setStatusFilter(event.target.value as ReportStatus);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="report-target-filter" className="text-sm font-medium">
            Content type
          </label>
          <select
            id="report-target-filter"
            value={targetTypeFilter}
            onChange={(event) => {
              setLoading(true);
              setError(null);
              setTargetTypeFilter(event.target.value as '' | ReportTargetType);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All content types</option>
            {Object.entries(targetTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState variant="skeleton" rows={5} label="Loading reports..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reloadReports} />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports found"
          message="There are no reports matching the selected filters."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <article
              key={report._id}
              className="rounded-card border border-gray-200 bg-white p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                    {targetTypeLabels[report.targetType]}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses[report.status]}`}
                  >
                    {statusLabels[report.status]}
                  </span>
                </div>
                <time dateTime={report.createdAt} className="text-sm text-muted-500">
                  Reported {formatDate(report.createdAt)}
                </time>
              </div>

              <p className="mt-4 whitespace-pre-wrap text-sm text-gray-900">{report.reason}</p>
              <div className="mt-3 text-sm text-muted-500">
                Reporter ID: <span className="font-mono">{report.reporter}</span>
              </div>
              <div className="mt-3 rounded-card bg-gray-50 p-3">
                <p className="mb-1 text-xs font-semibold uppercase text-muted-500">Content preview</p>
                <p className="whitespace-pre-wrap break-words text-sm text-gray-700">
                  {reportPreview(report.target)}
                </p>
              </div>

              {report.status === 'pending' ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => openReviewModal(report, 'dismiss')}
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => openReviewModal(report, 'hide')}
                  >
                    Hide content
                  </Button>
                  <Button
                    variant="danger"
                    size="small"
                    onClick={() => openReviewModal(report, 'delete')}
                  >
                    Delete content
                  </Button>
                  <Button
                    variant="ghost"
                    size="small"
                    onClick={() => void openContent(report)}
                  >
                    View content
                  </Button>
                </div>
              ) : (
                <div className="mt-4 space-y-1 border-t border-gray-100 pt-3 text-sm text-muted-500">
                  <p>Reviewed {formatReviewedReportDate(report.reviewedAt)}</p>
                  {report.adminNote && <p>Admin note: {report.adminNote}</p>}
                  <Button
                    variant="ghost"
                    size="small"
                    onClick={() => void openContent(report)}
                    className="mt-1"
                  >
                    View content
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        limit={meta.limit}
        onPageChange={(nextPage) => {
          setLoading(true);
          setError(null);
          setPage(nextPage);
        }}
      />

      <ReportReviewModal
        action={reviewAction}
        targetType={reviewingReport?.targetType ?? null}
        adminNote={adminNote}
        loading={actionLoading}
        onAdminNoteChange={setAdminNote}
        onClose={closeReviewModal}
        onConfirm={() => void handleReview()}
      />

      <Modal
        open={viewingReport !== null}
        title={viewingReport ? `Reported ${targetTypeLabels[viewingReport.targetType]}` : 'Reported content'}
        onClose={() => setViewingReport(null)}
      >
        {viewLoading ? (
          <LoadingState label="Loading content..." />
        ) : viewError ? (
          <p role="alert" className="text-sm text-danger-600">
            {viewError}
          </p>
        ) : viewContent ? (
          <div className="flex flex-col gap-3">
            <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-card bg-gray-50 p-3 text-xs text-gray-800">
              {JSON.stringify(viewContent, null, 2)}
            </pre>
            {/* GEN-10: hide directly, for example after a report was dismissed. */}
            {viewingReport && viewContent.hidden !== true && (
              <div className="flex justify-end">
                <AdminHideButton type={viewingReport.targetType} id={viewingReport.targetId} />
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
