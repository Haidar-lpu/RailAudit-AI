-- DropForeignKey
ALTER TABLE "complaint_assignments" DROP CONSTRAINT "complaint_assignments_complaintId_fkey";

-- DropForeignKey
ALTER TABLE "complaint_status_history" DROP CONSTRAINT "complaint_status_history_complaintId_fkey";

-- DropIndex
DROP INDEX "complaints_complaintNumber_idx";

-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "aiClassificationReasoning" TEXT,
ADD COLUMN     "aiConfidenceScore" DOUBLE PRECISION,
ADD COLUMN     "aiPredictedCategory" "ComplaintCategory";

-- AddForeignKey
ALTER TABLE "complaint_assignments" ADD CONSTRAINT "complaint_assignments_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaint_status_history" ADD CONSTRAINT "complaint_status_history_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Correction 1: Partial Unique Index
-- Guarantees that at most one active assignment exists per complaint in PostgreSQL.
CREATE UNIQUE INDEX "complaint_assignments_single_active_per_complaint"
ON "complaint_assignments"("complaintId")
WHERE "isActive" = true;

-- Correction 2: Status History Immutability Trigger
-- Enforces true database-level append-only protection against any UPDATE or DELETE operations.
CREATE OR REPLACE FUNCTION prevent_complaint_status_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'ComplaintStatusHistory records are immutable and cannot be updated.';
  ELSIF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'ComplaintStatusHistory records are immutable and cannot be deleted.';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_complaint_status_history_immutability
BEFORE UPDATE OR DELETE ON "complaint_status_history"
FOR EACH ROW
EXECUTE FUNCTION prevent_complaint_status_history_mutation();
