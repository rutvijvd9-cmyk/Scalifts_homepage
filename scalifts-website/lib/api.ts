export interface EnquiryPayload {
  formType: 'quick' | 'consultation';
  sourcePage: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  website?: string;
  interest?: string;
  needs?: string[];
  businessType?: string;
  engagement?: string;
  market?: string;
  timeline?: string;
  requirements: string;
}

export interface EnquiryResponse {
  referenceNumber: string;
  leadId: string;
  duplicateDetected: boolean;
  message: string;
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResponse> {
  const res = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Unable to submit enquiry.');
  }
  return data as EnquiryResponse;
}

export async function getHealth(): Promise<{ status: string; env: string }> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Backend unavailable');
  return res.json();
}
