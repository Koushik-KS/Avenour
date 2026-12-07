import { useEffect, useState } from "react";
import {
  ErrorState,
  LoadingState,
  StatusBanner,
} from "../components/common/StateFeedback";
import { useAvenour } from "../context/AvenourContext";
import { LifestyleForm } from "../features/lifestyle/LifestyleForm";
import { LifestyleHistory } from "../features/lifestyle/LifestyleHistory";
import { avenourApi, extractApiError } from "../services/api";

export function LifestylePage() {
  const { userId, triggerGlobalRefresh } = useAvenour();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [banner, setBanner] = useState(null);

  const loadRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await avenourApi.getLifestyleRecords({ user_id: userId });
      setRecords(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load lifestyle records."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [userId]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setBanner(null);
    try {
      if (editingRecord) {
        await avenourApi.updateLifestyleRecord(editingRecord.id, payload);
        setBanner({
          type: "success",
          message: `Lifestyle record for ${payload.date} updated successfully.`,
        });
        setEditingRecord(null);
      } else {
        await avenourApi.createLifestyleRecord({
          user_id: userId,
          ...payload,
        });
        setBanner({
          type: "success",
          message: `Lifestyle record for ${payload.date} saved to MongoDB.`,
        });
      }
      await loadRecords();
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

  const handleDelete = async (recordId) => {
    setDeletingId(recordId);
    setBanner(null);
    try {
      await avenourApi.deleteLifestyleRecord(recordId);
      if (editingRecord?.id === recordId) {
        setEditingRecord(null);
      }
      setBanner({
        type: "success",
        message: "Lifestyle record deleted.",
      });
      await loadRecords();
      triggerGlobalRefresh();
    } catch (err) {
      setBanner({
        type: "error",
        message: extractApiError(err, "Failed to delete record."),
      });
    } finally {
      setDeletingId(null);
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
        existingDates={records}
        onSelectExistingForDate={(rec) => {
          setEditingRecord(rec);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onSubmit={handleSubmit}
        onCancelEdit={() => setEditingRecord(null)}
        isSubmitting={isSubmitting}
      />

      {loading ? (
        <LoadingState message="Loading saved lifestyle records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRecords} />
      ) : (
        <LifestyleHistory
          records={records}
          onEdit={(rec) => {
            setEditingRecord(rec);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      )}
    </div>
  );
}
