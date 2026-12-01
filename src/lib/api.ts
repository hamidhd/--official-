import type { FireExtinguisher, HealthStatus, InspectionRecord } from '@/types/extinguisher';

function getApiBase(): string {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${normalized}/api`;
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiBase()}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let errorMessage = `خطای سرور (${response.status})`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) {
        errorMessage = payload.error;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export async function fetchExtinguishers(): Promise<FireExtinguisher[]> {
  return requestJson<FireExtinguisher[]>('/extinguishers');
}

export async function createExtinguisher(
  data: Partial<FireExtinguisher>
): Promise<FireExtinguisher> {
  return requestJson<FireExtinguisher>('/extinguishers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateExtinguisher(
  id: string,
  data: Partial<FireExtinguisher>
): Promise<FireExtinguisher> {
  return requestJson<FireExtinguisher>(`/extinguishers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteExtinguisher(id: string): Promise<{ deletedId: string }> {
  return requestJson<{ deletedId: string }>(`/extinguishers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function submitInspection(payload: {
  extinguisherId: string;
  inspection: InspectionRecord;
  healthStatus: HealthStatus;
  healthDescription: string;
}): Promise<{ inspection: InspectionRecord; extinguisher: FireExtinguisher }> {
  return requestJson<{ inspection: InspectionRecord; extinguisher: FireExtinguisher }>(
    '/inspections',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function rechargeExtinguisher(
  id: string,
  payload: {
    chargeDate: string;
    nextRechargeDate: string;
    vendor: string;
    notes: string;
  }
): Promise<FireExtinguisher> {
  return requestJson<FireExtinguisher>(`/extinguishers/${encodeURIComponent(id)}/recharge`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkRechargeExtinguishers(payload: {
  ids: string[];
  chargeDate: string;
  nextRechargeDate: string;
  vendor: string;
  notes: string;
}): Promise<FireExtinguisher[]> {
  return requestJson<FireExtinguisher[]>('/extinguishers/bulk-recharge', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkUpdateHealth(payload: {
  ids: string[];
  healthStatus: HealthStatus;
  healthDescription: string;
}): Promise<FireExtinguisher[]> {
  return requestJson<FireExtinguisher[]>('/extinguishers/bulk-health', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkDeleteExtinguishers(ids: string[]): Promise<{ deletedIds: string[] }> {
  return requestJson<{ deletedIds: string[] }>('/extinguishers/bulk-delete', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
}

export async function resetExtinguishersDatabase(): Promise<FireExtinguisher[]> {
  return requestJson<FireExtinguisher[]>('/extinguishers/reset', {
    method: 'POST',
  });
}
