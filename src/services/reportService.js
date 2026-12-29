import { isSupabaseConfigured, supabase } from '../config/supabase';
import { localStore, uid, generateReportCode } from './localStore';
import { compressImage, fileToDataUrl } from '../utils/image';
import { calculateDistanceMeters, isValidLatitude, isValidLongitude } from '../utils/geo';
import { sanitizeText } from '../utils/sanitize';

export async function uploadRoadImage(file, userId, bucket = 'road-images', onProgress) {
  if (!file) return '';
  onProgress?.(15);
  const compressed = await compressImage(file);
  onProgress?.(45);

  if (isSupabaseConfigured) {
    const ext = compressed.name.split('.').pop() || 'jpg';
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(filePath, compressed, {
      cacheControl: '3600',
      upsert: false,
      contentType: compressed.type,
    });
    if (error) throw new Error(`Image upload failed: ${error.message}`);
    onProgress?.(85);
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    onProgress?.(100);
    return data.publicUrl;
  }

  // Local preview mode: store compressed data URL (keep small for localStorage limits)
  const small = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.65 });
  const dataUrl = await fileToDataUrl(small);
  onProgress?.(100);
  return dataUrl;
}

export async function createReport({ userId, payload, imageFile, onProgress }) {
  if (!isValidLatitude(payload.latitude) || !isValidLongitude(payload.longitude)) {
    throw new Error('Valid GPS coordinates (latitude and longitude) are required. Never guess coordinates.');
  }

  let imageUrl = payload.image_url || '';
  if (imageFile) {
    imageUrl = await uploadRoadImage(imageFile, userId, 'road-images', onProgress);
  }

  const record = {
    user_id: userId,
    title: sanitizeText(payload.title, 160),
    description: sanitizeText(payload.description, 2000),
    category: payload.category,
    severity: payload.severity,
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    address: sanitizeText(payload.address, 400),
    landmark: sanitizeText(payload.landmark || '', 200),
    city: sanitizeText(payload.city || '', 120),
    image_url: imageUrl,
    detection_status: payload.detection_status || 'Manual',
    detection_metadata: payload.detection_metadata || null,
    report_status: 'Submitted',
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('reports').insert(record).select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  // Local preview mode
  const now = new Date().toISOString();
  const report = {
    ...record,
    id: uid(),
    report_code: generateReportCode(),
    admin_remarks: '',
    rejection_reason: '',
    verified_at: null,
    resolved_at: null,
    created_at: now,
    updated_at: now,
  };
  const reports = localStore.getReports();
  reports.unshift(report);
  localStore.setReports(reports);

  const updates = localStore.getUpdates();
  updates.unshift({
    id: uid(),
    report_id: report.id,
    updated_by: userId,
    previous_status: null,
    new_status: 'Submitted',
    remarks: 'Report submitted by citizen (local preview).',
    created_at: now,
  });
  localStore.setUpdates(updates);

  const notifs = localStore.getNotifications();
  notifs.unshift({
    id: uid(),
    user_id: userId,
    report_id: report.id,
    title: `Report Submitted: ${report.report_code}`,
    message: `Your report "${report.title}" has been saved and queued for review.`,
    type: 'success',
    is_read: false,
    created_at: now,
  });
  localStore.setNotifications(notifs);

  return report;
}

export async function getUserReports(userId) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  return localStore
    .getReports()
    .filter((r) => r.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function getPublicReports() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('get_public_reports');
    if (error) throw new Error(error.message);
    return data || [];
  }
  return localStore
    .getReports()
    .filter((r) => r.report_status !== 'Rejected')
    .map(({ user_id, admin_remarks, rejection_reason, ...pub }) => pub);
}

export async function getReportById(reportId) {
  if (isSupabaseConfigured) {
    const { data: report, error } = await supabase
      .from('reports')
      .select('*')
      .eq('id', reportId)
      .single();
    if (error) throw new Error(error.message);

    const [{ data: updates }, { data: repairs }, { data: feedback }] = await Promise.all([
      supabase
        .from('report_updates')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: true }),
      supabase
        .from('repair_records')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: false }),
      supabase
        .from('repair_feedback')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: false }),
    ]);

    return {
      report,
      updates: updates || [],
      repairs: repairs || [],
      feedback: feedback || [],
    };
  }

  const report = localStore.getReports().find((r) => r.id === reportId);
  if (!report) throw new Error('Report not found or you do not have access.');
  const updates = localStore
    .getUpdates()
    .filter((u) => u.report_id === reportId)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const repairs = localStore
    .getRepairs()
    .filter((rp) => rp.report_id === reportId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const feedback = localStore.getFeedback().filter((fb) => fb.report_id === reportId);
  return { report, updates, repairs, feedback };
}

export async function findNearbyDuplicateReports(lat, lng, radiusMeters = 100) {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return [];
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('find_nearby_reports', {
      p_lat: Number(lat),
      p_lng: Number(lng),
      p_radius_meters: radiusMeters,
    });
    if (error) return [];
    return data || [];
  }
  return localStore
    .getReports()
    .filter((r) => !['Rejected', 'Resolved'].includes(r.report_status))
    .map((r) => ({
      id: r.id,
      report_code: r.report_code,
      title: r.title,
      category: r.category,
      severity: r.severity,
      report_status: r.report_status,
      latitude: r.latitude,
      longitude: r.longitude,
      distance_meters: calculateDistanceMeters(Number(lat), Number(lng), r.latitude, r.longitude),
      created_at: r.created_at,
    }))
    .filter((r) => r.distance_meters <= radiusMeters)
    .sort((a, b) => a.distance_meters - b.distance_meters)
    .slice(0, 5);
}

export async function submitRepairFeedback({ reportId, userId, rating, isFixed, comment }) {
  const payload = {
    report_id: reportId,
    user_id: userId,
    rating: Number(rating),
    is_fixed: Boolean(isFixed),
    comment: sanitizeText(comment || '', 1000),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('repair_feedback').insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  const fb = localStore.getFeedback();
  const exists = fb.some((f) => f.report_id === reportId && f.user_id === userId);
  if (exists) throw new Error('You have already submitted feedback for this repair.');
  const item = { ...payload, id: uid(), created_at: new Date().toISOString() };
  fb.unshift(item);
  localStore.setFeedback(fb);
  return item;
}

export async function getPublicRepairShowcase() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('get_public_repair_showcase');
    if (error) return [];
    return data || [];
  }
  const repairs = localStore.getRepairs();
  const reports = localStore.getReports();
  return repairs
    .filter((rp) => rp.after_image_url)
    .map((rp) => {
      const r = reports.find((x) => x.id === rp.report_id && x.report_status === 'Resolved');
      if (!r) return null;
      return {
        report_id: r.id,
        report_code: r.report_code,
        title: r.title,
        city: r.city,
        category: r.category,
        severity: r.severity,
        before_image_url: rp.before_image_url || r.image_url,
        after_image_url: rp.after_image_url,
        completed_at: rp.completed_at,
      };
    })
    .filter(Boolean)
    .slice(0, 6);
}
