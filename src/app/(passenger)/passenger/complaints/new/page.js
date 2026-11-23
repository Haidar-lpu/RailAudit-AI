'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/common/PageHeader';
import Card, { CardContent } from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileText,
  Train,
  Camera,
  X,
  ArrowRight,
  Eye,
  Store,
} from 'lucide-react';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINTS_FEATURE_CONFIG,
} from '@/features/complaints/index.js';

export default function NewComplaintPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  // Form state
  const [formData, setFormData] = useState({
    trainNumber: '',
    trainName: '',
    pnr: '',
    journeyDate: new Date().toISOString().split('T')[0],
    stationName: '',
    coachNumber: '',
    seatNumber: '',
    foodItem: '',
    category: '',
    complaintDescription: '',
    vendorId: '',
  });

  // Attached files with preview URLs
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdComplaint, setCreatedComplaint] = useState(null);

  // Fetch active vendors on mount for optional selection
  useEffect(() => {
    async function fetchVendors() {
      try {
        const res = await fetch('/api/vendors');
        if (res.ok) {
          const data = await res.json();
          setVendors(data.vendors || []);
        }
      } catch (err) {
        console.error('Failed to load vendors:', err);
      }
    }
    fetchVendors();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleFileChange = (e) => {
    if (!e.target.files) return;
    const incomingFiles = Array.from(e.target.files);

    if (selectedFiles.length + incomingFiles.length > COMPLAINTS_FEATURE_CONFIG.maxUploadImages) {
      setErrorMessage(`You can upload at most ${COMPLAINTS_FEATURE_CONFIG.maxUploadImages} images.`);
      return;
    }

    const validNewFiles = [];
    for (const file of incomingFiles) {
      // Validate file size
      if (file.size > COMPLAINTS_FEATURE_CONFIG.maxUploadSizeBytes) {
        setErrorMessage(`'${file.name}' exceeds the 5MB file size limit.`);
        return;
      }

      // Validate MIME type
      if (!COMPLAINTS_FEATURE_CONFIG.allowedMimeTypes.includes(file.type.toLowerCase())) {
        setErrorMessage(`'${file.name}' is not an accepted image format (JPEG, PNG, WebP).`);
        return;
      }

      validNewFiles.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setSelectedFiles((prev) => [...prev, ...validNewFiles]);
    setErrorMessage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (indexToRemove) => {
    setSelectedFiles((prev) => {
      const removed = prev[indexToRemove];
      if (removed?.previewUrl) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return prev.filter((_, idx) => idx !== indexToRemove);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    // Client-side quick checks
    if (!formData.trainNumber.trim()) {
      setErrorMessage('Train number is required.');
      return;
    }
    if (!formData.stationName.trim()) {
      setErrorMessage('Station or journey location is required.');
      return;
    }
    if (!formData.foodItem.trim()) {
      setErrorMessage('Food item name is required.');
      return;
    }
    if (!formData.category) {
      setErrorMessage('Please select a complaint category.');
      return;
    }
    if (formData.complaintDescription.trim().length < 10) {
      setErrorMessage('Please provide a detailed description (at least 10 characters).');
      return;
    }
    if (formData.pnr && !/^\d{10}$/.test(formData.pnr.trim())) {
      setErrorMessage('PNR must be a 10-digit number if provided.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append('trainNumber', formData.trainNumber.trim());
      payload.append('trainName', formData.trainName.trim());
      payload.append('pnr', formData.pnr.trim());
      payload.append('journeyDate', formData.journeyDate);
      payload.append('stationName', formData.stationName.trim());
      payload.append('coachNumber', formData.coachNumber.trim());
      payload.append('seatNumber', formData.seatNumber.trim());
      payload.append('foodItem', formData.foodItem.trim());
      payload.append('category', formData.category);
      payload.append('complaintDescription', formData.complaintDescription.trim());
      if (formData.vendorId) {
        payload.append('vendorId', formData.vendorId);
      }

      // Append evidence files
      for (const item of selectedFiles) {
        payload.append('images', item.file);
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        body: payload,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit complaint.');
      }

      setCreatedComplaint(data.complaint);
    } catch (err) {
      setErrorMessage(err.message || 'An error occurred while submitting your complaint.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success view
  if (createdComplaint) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4">
        <Card className="text-center p-8 space-y-6 border-emerald-200 shadow-md">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <Badge variant="success" size="md">Official Grievance Registered</Badge>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Reference #{createdComplaint.complaintNumber}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Your food quality grievance has been officially registered in the Railway Audit Platform. Audit Officers have been notified for immediate pantry inspection.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-left space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[11px]">Train &amp; Journey:</span>
                <span className="font-semibold text-slate-800">
                  {createdComplaint.trainNumber} {createdComplaint.trainName ? `(${createdComplaint.trainName})` : ''}
                </span>
                <span className="text-slate-500 block text-[11px]">
                  Coach: {createdComplaint.coachNumber || 'N/A'} | Seat: {createdComplaint.seatNumber || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Food Item &amp; Category:</span>
                <span className="font-semibold text-slate-800">{createdComplaint.foodItem}</span>
                <span className="text-slate-500 block text-[11px]">
                  {COMPLAINT_CATEGORY_LABELS[createdComplaint.category] || createdComplaint.category}
                </span>
              </div>
            </div>
            {createdComplaint.images && createdComplaint.images.length > 0 && (
              <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-railway-800" />
                <span>{createdComplaint.images.length} photographic evidence attached.</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link href={`/passenger/complaints/${createdComplaint.id}`}>
              <Button variant="primary" size="md" icon={Eye} className="w-full sm:w-auto">
                View Complaint Details
              </Button>
            </Link>
            <Link href="/passenger/complaints">
              <Button variant="outline" size="md" className="w-full sm:w-auto">
                My Complaints List
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const categorySelectOptions = [
    { value: '', label: '-- Select Grievance Category --' },
    ...COMPLAINT_CATEGORIES.map((cat) => ({
      value: cat,
      label: COMPLAINT_CATEGORY_LABELS[cat] || cat,
    })),
  ];

  const vendorSelectOptions = [
    { value: '', label: '-- Select Catering Vendor (If Known) --' },
    ...vendors.map((v) => ({
      value: v.id,
      label: `${v.vendorName} (${v.station})`,
    })),
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="File a Food Quality & Hygiene Complaint"
        description="Submit accurate details regarding your meal. Photographic evidence directly assists field audit officers with immediate onboard inspections."
      />

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6">
            {errorMessage && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* 1. Journey & Train Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Train className="w-4 h-4 text-railway-800" />
                <span>Journey &amp; Booking Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Train Number *"
                  name="trainNumber"
                  placeholder="e.g. 12951 or 12004"
                  value={formData.trainNumber}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                />
                <Input
                  label="Train Name"
                  name="trainName"
                  placeholder="e.g. Mumbai Rajdhani Express"
                  value={formData.trainName}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="10-Digit PNR Number (Optional)"
                  name="pnr"
                  placeholder="e.g. 4218903412"
                  value={formData.pnr}
                  onChange={handleChange}
                  maxLength={10}
                  disabled={isSubmitting}
                  helperText="10-digit number from IRCTC ticket"
                />
                <Input
                  label="Journey Date *"
                  name="journeyDate"
                  type="date"
                  value={formData.journeyDate}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Station / Journey Section *"
                  name="stationName"
                  placeholder="e.g. New Delhi (NDLS)"
                  value={formData.stationName}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                />
                <Input
                  label="Coach Number"
                  name="coachNumber"
                  placeholder="e.g. B4 or A1"
                  value={formData.coachNumber}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                <Input
                  label="Berth / Seat Number"
                  name="seatNumber"
                  placeholder="e.g. 32"
                  value={formData.seatNumber}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* 2. Food Item & Grievance Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <FileText className="w-4 h-4 text-railway-800" />
                <span>Food Item &amp; Grievance Issue</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Food Item Name *"
                  name="foodItem"
                  placeholder="e.g. Standard Veg Thali, Egg Biryani, Rail Neer"
                  value={formData.foodItem}
                  onChange={handleChange}
                  required
                  disabled={isSubmitting}
                />
                <Select
                  label="Complaint Category *"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  options={categorySelectOptions}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <Select
                label="Catering Vendor / Base Kitchen (Optional)"
                name="vendorId"
                value={formData.vendorId}
                onChange={handleChange}
                options={vendorSelectOptions}
                disabled={isSubmitting}
                helperText="Leave empty if vendor name is not printed on packaging or bill"
              />

              <Textarea
                label="Detailed Description of the Grievance *"
                name="complaintDescription"
                placeholder="Explain the taste, smell, foreign objects, hygiene issues, or vendor misconduct in detail..."
                rows={4}
                value={formData.complaintDescription}
                onChange={handleChange}
                required
                disabled={isSubmitting}
                helperText="Provide specific details to assist audit officers during inspection."
              />
            </div>

            <hr className="border-slate-100" />

            {/* 3. Photographic Evidence Upload */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-railway-800" />
                  <span>Attach Food Photographs (Max 5 Images)</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  {selectedFiles.length} / 5 Attached
                </span>
              </div>

              {selectedFiles.length < COMPLAINTS_FEATURE_CONFIG.maxUploadImages && (
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-railway-600 transition-colors bg-slate-50/50">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <UploadCloud className="w-8 h-8 text-slate-400" />
                    <div className="text-xs text-slate-600">
                      <label htmlFor="image-files-input" className="cursor-pointer font-bold text-railway-800 hover:underline">
                        Upload food photo
                      </label>
                      <span className="text-slate-400"> or drag and drop</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      JPEG, PNG, or WebP up to 5 MB each
                    </p>
                    <input
                      id="image-files-input"
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleFileChange}
                      className="sr-only"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              )}

              {/* Upload Previews */}
              {selectedFiles.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
                  {selectedFiles.map((item, index) => (
                    <div
                      key={index}
                      className="relative group rounded-lg border border-slate-200 overflow-hidden bg-slate-100 aspect-square"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`Evidence ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(index)}
                        disabled={isSubmitting}
                        className="absolute top-1.5 right-1.5 p-1 bg-slate-900/70 text-white rounded-full hover:bg-red-600 transition-colors"
                        title="Remove image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-white truncate text-center">
                        {(item.file.size / 1024).toFixed(0)} KB
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Form Actions */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
              <p className="text-xs text-slate-400">
                Official grievance record under Railway Quality Protocol.
              </p>
              <div className="flex gap-3 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Uploading &amp; Registering...
                    </span>
                  ) : (
                    <>
                      Submit Official Complaint
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
