import { useEffect, useState } from "react";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import {
  ErrorState,
  LoadingState,
  StatusBanner,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { LifestyleForm } from "../features/lifestyle/LifestyleForm";
import { LifestyleHistory } from "../features/lifestyle/LifestyleHistory";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { avenourApi, extractApiError } from "../services/api";

export function LifestylePage() {
  useDocumentTitle("Lifestyle Integration");
  const { triggerGlobalRefresh } = useAvenour();
  const [records, setRecords] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadRecords = async (cat = categoryFilter) => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (cat) params.category = cat;
      const data = await avenourApi.getLifestyleRecords(params);
      setRecords(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load lifestyle records."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords(categoryFilter);
  }, [categoryFilter]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setBanner(null);
    try {
      if (editingRecord) {
        await avenourApi.updateLifestyleRecord(editingRecord.id, payload);
        setBanner({
          type: "success",
          message: "Lifestyle record updated in MongoDB.",
        });
        setEditingRecord(null);
      } else {
        await avenourApi.createLifestyleRecord(payload);
        setBanner({
          type: "success",
          message: "Lifestyle record saved to MongoDB.",
        });
      }
      await loadRecords(categoryFilter);
      triggerGlobalRefresh();
      return true;
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Could not save lifestyle record."),
      });
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setBanner(null);
    try {
      await avenourApi.deleteLifestyleRecord(deleteTarget.id);
      if (editingRecord?.id === deleteTarget.id) {
        setEditingRecord(null);
      }
      setDeleteTarget(null);
      setBanner({
        type: "success",
        message: "Lifestyle record deleted.",
      });
      await loadRecords(categoryFilter);
      triggerGlobalRefresh();
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Failed to delete record."),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <StatusBanner
          type={banner.type}
          message={banner.message}
          onDismiss={() => setBanner(null)}
        />
      )}

      <LifestyleForm
        editingRecord={editingRecord}
        onSubmit={handleSubmit}
        onCancelEdit={() => setEditingRecord(null)}
        isSubmitting={isSubmitting}
      />

      {loading ? (
        <LoadingState message="Loading saved lifestyle records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadRecords(categoryFilter)} />
      ) : (
        <LifestyleHistory
          records={records}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          onEdit={(rec) => {
            setEditingRecord(rec);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onRequestDelete={(rec) => setDeleteTarget(rec)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lifestyle Record"
        message={`Delete this ${deleteTarget?.category?.replace("_", " ")} record from ${deleteTarget?.recorded_at?.replace("T", " ")}? This cannot be undone.`}
        confirmLabel="Delete Record"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
