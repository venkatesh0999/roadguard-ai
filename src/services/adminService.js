import { isSupabaseConfigured, supabase } from '../config/supabase';
import { localStore, uid } from './localStore';
import { uploadRoadImage } from './reportService';
import { sanitizeText } from '../utils/sanitize';

export async function getAllReportsAdmin() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('reports')
      .select('*, profiles:user_id(full_name, email)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  const users = localStore.getUsers();
  return localStore
    .getReports()
    .map((r) => {
      const u = users.find((x) => x.id === r.user_id);
      return {
        ...r,
        profiles: u ? { full_name: u.full_name, email: u.email } : null,
      };
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function updateReportStatusAdmin({
  reportId,
  adminId,
  newStatus,
  remarks = '',
  rejectionReason = '',
}) {
  const cleanRemarks = sanitizeText(remarks, 1000);
  const cleanReason = sanitizeText(rejectionReason, 1000);
  const now = new Date().toISOString();

  if (isSupabaseConfigured) {
    const { data: current, error: fetchErr } = await supabase
      .from('reports')
      .select('report_status, user_id, report_code, title')
      .eq('id', reportId)
      .single();
    if (fetchErr) throw new Error(fetchErr.message);

    const patch = {
      report_status: newStatus,
      admin_remarks: cleanRemarks || undefined,
      rejection_reason: newStatus === 'Rejected' ? cleanReason : '',
      verified_at: newStatus === 'Verified' ? now : undefined,
      resolved_at: newStatus === 'Resolved' ? now : undefined,
    };
    Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);

    const { data: updated, error: updErr } = await supabase
      .from('reports')
      .update(patch)
      .eq('id', reportId)
      .select()
      .single();
    if (updErr) throw new Error(updErr.message);

    await supabase.from('report_updates').insert({
      report_id: reportId,
      updated_by: adminId,
      previous_status: current.report_status,
      new_status: newStatus,
      remarks:
        newStatus === 'Rejected'
          ? `Rejected: ${cleanReason || cleanRemarks || 'No reason provided.'}`
          : cleanRemarks || `Status updated to ${newStatus}.`,
    });

    await supabase.from('notifications').insert({
      user_id: current.user_id,
      report_id: reportId,
      title: `Status Update: ${current.report_code}`,
      message: `Your report "${current.title}" is now "${newStatus}".${
        cleanRemarks ? ` Remark: ${cleanRemarks}` : ''
      }${newStatus === 'Rejected' && cleanReason ? ` Reason: ${cleanReason}` : ''}`,
      type:
        newStatus === 'Resolved'
          ? 'success'
          : newStatus === 'Rejected'
          ? 'error'
          : newStatus === 'Repair in Progress'
          ? 'repair'
          : 'status_update',
    });

    return updated;
  }

  // Local preview mode
  const reports = localStore.getReports();
  const idx = reports.findIndex((r) => r.id === reportId);
  if (idx === -1) throw new Error('Report not found.');
  const prev = reports[idx].report_status;
  reports[idx] = {
    ...reports[idx],
    report_status: newStatus,
    admin_remarks: cleanRemarks || reports[idx].admin_remarks,
    rejection_reason: newStatus === 'Rejected' ? cleanReason : reports[idx].rejection_reason,
    verified_at: newStatus === 'Verified' ? now : reports[idx].verified_at,
    resolved_at: newStatus === 'Resolved' ? now : reports[idx].resolved_at,
    updated_at: now,
  };
  localStore.setReports(reports);

  const updates = localStore.getUpdates();
  updates.push({
    id: uid(),
    report_id: reportId,
    updated_by: adminId,
    previous_status: prev,
    new_status: newStatus,
    remarks:
      newStatus === 'Rejected'
        ? `Rejected: ${cleanReason || cleanRemarks || 'No reason provided.'}`
        : cleanRemarks || `Status updated to ${newStatus}.`,
    created_at: now,
  });
  localStore.setUpdates(updates);

  const notifs = localStore.getNotifications();
  notifs.unshift({
    id: uid(),
    user_id: reports[idx].user_id,
    report_id: reportId,
    title: `Status Update: ${reports[idx].report_code}`,
    message: `Your report "${reports[idx].title}" is now "${newStatus}".${
      cleanRemarks ? ` Remark: ${cleanRemarks}` : ''
    }`,
    type: newStatus === 'Resolved' ? 'success' : newStatus === 'Rejected' ? 'error' : 'status_update',
    is_read: false,
    created_at: now,
  });
  localStore.setNotifications(notifs);

  return reports[idx];
}

export async function getAllRepairRecordsAdmin() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('repair_records')
      .select('*, reports:report_id(id, report_code, title, severity, report_status, image_url, address, city, latitude, longitude)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  const reports = localStore.getReports();
  return localStore
    .getRepairs()
    .map((rp) => ({
      ...rp,
      reports: reports.find((r) => r.id === rp.report_id) || null,
    }))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function upsertRepairRecord({
  reportId,
  adminId,
  assignedTeam,
  supervisorName,
  estimatedCompletion,
  repairStatus,
  repairNotes,
  beforeImageFile,
  afterImageFile,
  existingRecord,
}) {
  let beforeUrl = existingRecord?.before_image_url || '';
  let afterUrl = existingRecord?.after_image_url || '';

  if (beforeImageFile) {
    beforeUrl = await uploadRoadImage(beforeImageFile, adminId, 'repair-images');
  }
  if (afterImageFile) {
    afterUrl = await uploadRoadImage(afterImageFile, adminId, 'repair-images');
  }

  const now = new Date().toISOString();
  const payload = {
    report_id: reportId,
    assigned_team: sanitizeText(assignedTeam, 160),
    supervisor_name: sanitizeText(supervisorName || '', 120),
    estimated_completion: estimatedCompletion || null,
    repair_status: repairStatus || 'Scheduled',
    repair_notes: sanitizeText(repairNotes || '', 1500),
    before_image_url: beforeUrl,
    after_image_url: afterUrl,
    completed_at: repairStatus === 'Completed' ? now : existingRecord?.completed_at || null,
    created_by: adminId,
  };

  if (isSupabaseConfigured) {
    let saved;
    if (existingRecord?.id) {
      const { data, error } = await supabase
        .from('repair_records')
        .update(payload)
        .eq('id', existingRecord.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      saved = data;
    } else {
      const { data, error } = await supabase
        .from('repair_records')
        .insert(payload)
        .select()
        .single();
      if (error) throw new Error(error.message);
      saved = data;
    }

    if (repairStatus === 'In Progress') {
      await updateReportStatusAdmin({
        reportId,
        adminId,
        newStatus: 'Repair in Progress',
        remarks: `Assigned to ${payload.assigned_team}.`,
      });
    } else if (repairStatus === 'Completed') {
      await updateReportStatusAdmin({
        reportId,
        adminId,
        newStatus: 'Resolved',
        remarks: `Repair completed by ${payload.assigned_team}.`,
      });
    }
    return saved;
  }

  const repairs = localStore.getRepairs();
  let saved;
  if (existingRecord?.id) {
    const idx = repairs.findIndex((r) => r.id === existingRecord.id);
    if (idx !== -1) {
      repairs[idx] = { ...repairs[idx], ...payload, updated_at: now };
      saved = repairs[idx];
    }
  } else {
    saved = { ...payload, id: uid(), created_at: now, updated_at: now };
    repairs.unshift(saved);
  }
  localStore.setRepairs(repairs);

  if (repairStatus === 'In Progress') {
    await updateReportStatusAdmin({
      reportId,
      adminId,
      newStatus: 'Repair in Progress',
      remarks: `Assigned to ${payload.assigned_team}.`,
    });
  } else if (repairStatus === 'Completed') {
    await updateReportStatusAdmin({
      reportId,
      adminId,
      newStatus: 'Resolved',
      remarks: `Repair completed by ${payload.assigned_team}.`,
    });
  }

  return saved;
}

export async function getAllUsersAdmin() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, phone, city, role, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  return localStore.getUsers().map(({ password_hash, salt, ...safe }) => safe);
}
