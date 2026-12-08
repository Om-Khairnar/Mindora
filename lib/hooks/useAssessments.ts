'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AssessmentRecord } from '@/lib/scoring'

// Convert camelCase (TS) to snake_case (PostgreSQL)
function toDbRecord(record: Partial<AssessmentRecord>) {
  const db: Record<string, unknown> = {}
  if (record.id !== undefined) db.id = record.id
  if (record.caseName !== undefined) db.case_name = record.caseName
  if (record.caseId !== undefined) db.case_id = record.caseId
  if (record.date !== undefined) db.assessment_date = record.date
  if (record.psychologist !== undefined) db.psychologist = record.psychologist
  if (record.scaleId !== undefined) db.scale_id = record.scaleId
  if (record.responses !== undefined) db.responses = record.responses
  if (record.suggestions !== undefined) db.suggestions = record.suggestions
  if (record.note !== undefined) db.note = record.note
  if (record.clinicianNote !== undefined) db.clinician_note = record.clinicianNote
  if (record.analysis !== undefined) db.analysis = record.analysis
  if (record.analysisReviewed !== undefined) db.analysis_reviewed = record.analysisReviewed
  if (record.reportId !== undefined) db.report_id = record.reportId
  if (record.homeopathyHistory !== undefined) db.homeopathy_history = record.homeopathyHistory
  if (record.total !== undefined) db.total = record.total
  if (record.bandLabel !== undefined) db.band_label = record.bandLabel
  if (record.source !== undefined) db.source = record.source
  if (record.savedAt !== undefined) db.saved_at = record.savedAt
  return db
}

// Convert snake_case (PostgreSQL) to camelCase (TS)
function fromDbRecord(db: Record<string, unknown>, scaleCodeMap?: Map<string, string>): AssessmentRecord {
  // Resolve scale UUID to code if map provided
  let scaleId = (db.scale_id as string) ?? 'phq9';
  if (scaleCodeMap && scaleCodeMap.has(scaleId)) {
    scaleId = scaleCodeMap.get(scaleId)!;
  }

  return {
    id: db.id as string,
    caseName: (db.case_name as string) ?? '',
    caseId: (db.case_id as string) ?? '',
    date: (db.assessment_date as string) ?? '',
    psychologist: (db.psychologist as string) ?? '',
    scaleId,
    responses: (db.responses as number[]) ?? [],
    suggestions: (db.suggestions as Record<number, { value: number; confidence: number; evidence: string }>) ?? {},
    note: (db.note as string) ?? '',
    clinicianNote: (db.clinician_note as string) ?? '',
    analysis: (db.analysis as AssessmentRecord['analysis']) ?? null,
    analysisReviewed: (db.analysis_reviewed as boolean) ?? false,
    reportId: (db.report_id as string) ?? '',
    homeopathyHistory: (db.homeopathy_history as AssessmentRecord['homeopathyHistory']) ?? {},
    total: (db.total as number) ?? 0,
    bandLabel: (db.band_label as string) ?? '',
    source: (db.source as 'workspace' | 'self-test') ?? 'workspace',
    savedAt: (db.saved_at as string) ?? new Date().toISOString(),
  }
}

async function ensureOrganization(supabase: ReturnType<typeof createClient>, userId: string) {
  // Check if user already has an organization
  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', userId)
    .single()

  if (profile?.organization_id) {
    return profile.organization_id
  }

  // Call server action to create organization
  const res = await fetch('/api/ensure-org', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })

  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data.organizationId
}

export function useAssessments() {
  const [records, setRecords] = useState<AssessmentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()
  const mountedRef = useRef(true)
  const fetchRecordsRef = useRef<(() => Promise<void>) | null>(null)

  const fetchRecords = useCallback(async () => {
    if (!mountedRef.current) return
    try {
      // Fetch assessments with scale codes
      const { data: assessments, error } = await supabase
        .from('assessments')
        .select(`
          *,
          scales!inner(code)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Build UUID -> code map from joined scales
      const scaleCodeMap = new Map<string, string>();
      (assessments || []).forEach(a => {
        if (a.scales?.code && a.scale_id) {
          scaleCodeMap.set(a.scale_id, a.scales.code);
        }
      });

      if (mountedRef.current) {
        // Convert snake_case DB fields to camelCase TS fields
        const converted = (assessments || []).map(db => fromDbRecord(db, scaleCodeMap))
        setRecords(converted)
        setLoading(false)
      }
    } catch (e) {
      if (mountedRef.current) {
        setError(e instanceof Error ? e.message : 'Failed to fetch records')
        setLoading(false)
      }
    }
  }, [supabase])

  // Keep fetchRecordsRef updated
  useEffect(() => {
    fetchRecordsRef.current = fetchRecords
  }, [fetchRecords])

  // Initial load + realtime subscription
  useEffect(() => {
    mountedRef.current = true
    let cancelled = false

    const load = async () => {
      try {
        const { data: assessments, error } = await supabase
          .from('assessments')
          .select(`
            *,
            scales!inner(code)
          `)
          .order('created_at', { ascending: false })

        if (error) throw error

        // Build UUID -> code map from joined scales
        const scaleCodeMap = new Map<string, string>();
        (assessments || []).forEach(a => {
          if (a.scales?.code && a.scale_id) {
            scaleCodeMap.set(a.scale_id, a.scales.code);
          }
        });

        if (!cancelled && mountedRef.current) {
          // Convert snake_case DB fields to camelCase TS fields
          const converted = (assessments || []).map(db => fromDbRecord(db, scaleCodeMap))
          setRecords(converted)
          setLoading(false)
        }
      } catch (e) {
        if (!cancelled && mountedRef.current) {
          setError(e instanceof Error ? e.message : 'Failed to fetch records')
          setLoading(false)
        }
      }
    }

    load()

    // Subscribe to realtime changes
    const channel = supabase
      .channel('assessments_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'assessments' },
        () => {
          if (mountedRef.current && !cancelled) {
            fetchRecordsRef.current?.()
          }
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      mountedRef.current = false
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const addRecord = async (record: Omit<AssessmentRecord, 'id' | 'created_at' | 'updated_at'>) => {
    // Get current user for RLS-required fields
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    let organizationId: string

    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single()

    if (profile?.organization_id) {
      organizationId = profile.organization_id
    } else {
      // Auto-create organization if missing (for existing users)
      organizationId = await ensureOrganization(supabase, user.id)
    }

    // Resolve scale code (e.g. 'phq9') to UUID
    const { data: scale } = await supabase
      .from('scales')
      .select('id')
      .eq('code', record.scaleId)
      .eq('is_active', true)
      .single()

    if (!scale?.id) throw new Error(`Scale not found: ${record.scaleId}`)

    const dbRecord = {
      ...toDbRecord(record),
      clinician_id: user.id,
      organization_id: organizationId,
      scale_id: scale.id, // Override with UUID
    }

    const { data, error } = await supabase
      .from('assessments')
      .insert(dbRecord)
      .select()
      .single()

    if (error) throw error
    return data
  }

  const updateRecord = async (id: string, updates: Partial<AssessmentRecord>) => {
    const { data, error } = await supabase
      .from('assessments')
      .update({ ...toDbRecord(updates), updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  const deleteRecords = async (ids: string[]) => {
    const { error } = await supabase
      .from('assessments')
      .delete()
      .in('id', ids)

    if (error) throw error
  }

  const importRecords = async (incoming: AssessmentRecord[]) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single()

    if (!profile?.organization_id) throw new Error('User has no organization')

    // Resolve all scale codes to UUIDs
    const scaleCodes = [...new Set(incoming.map(r => r.scaleId))]
    const { data: scales } = await supabase
      .from('scales')
      .select('id, code')
      .in('code', scaleCodes)
      .eq('is_active', true)

    const scaleIdMap = new Map(scales?.map(s => [s.code, s.id]) || [])

    const { data: existing } = await supabase
      .from('assessments')
      .select('id')
      .in('id', incoming.map(r => r.id))

    const existingIds = new Set(existing?.map(r => r.id) || [])
    const fresh = incoming.filter(r => !existingIds.has(r.id))

    if (fresh.length > 0) {
      const { error } = await supabase
        .from('assessments')
        .insert(fresh.map(r => {
          const scaleUuid = scaleIdMap.get(r.scaleId)
          if (!scaleUuid) throw new Error(`Scale not found: ${r.scaleId}`)
          return {
            ...toDbRecord(r),
            clinician_id: user.id,
            organization_id: profile.organization_id,
            scale_id: scaleUuid,
          }
        }))

      if (error) throw error
    }

    return fresh.length
  }

  return {
    records,
    loading,
    error,
    refetch: fetchRecords,
    addRecord,
    updateRecord,
    deleteRecords,
    importRecords,
  }
}

export function useProfile() {
  const [profile, setProfile] = useState<{ display_name: string; role: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    let mounted = true
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user && mounted) {
        supabase
          .from('profiles')
          .select('display_name, role')
          .eq('id', user.id)
          .single()
          .then(({ data }) => {
            if (mounted) {
              setProfile(data)
              setLoading(false)
            }
          })
      } else if (mounted) {
        setLoading(false)
      }
    })
    return () => { mounted = false }
  }, [supabase])

  return { profile, loading }
}