-- DropForeignKey
ALTER TABLE "complaint_status_history" DROP CONSTRAINT "complaint_status_history_changedById_fkey";

-- AddForeignKey
ALTER TABLE "complaint_status_history" ADD CONSTRAINT "complaint_status_history_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
