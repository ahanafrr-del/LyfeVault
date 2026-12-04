"use client"

import { useCallback, useEffect, useState } from "react"
import { supabase } from "./supabase"

export type EmergencyContact = {
  id: string
  name: string
  relation: string
  phone: string
}

export type MedicalReport = {
  id: string
  doctorName: string
  specialization: string
  clinic: string
  date: string
  time: string
  licenseNumber: string
  fileName: string
  notes: string
  createdAt: number
  filePath?: string
  fileUrl?: string
  uploadedByRole?: "patient" | "practitioner"
  doctorMmcId?: string
  dependentId?: string
}

export type DependentProfile = {
  id: string
  name: string
  dob: string
  /** Family relationship type, e.g. "Child" or "Parent". */
  relationship: string
  bloodGroup: string
  allergies: string[]
  conditions: string[]
  medications: string[]
  contacts: EmergencyContact[]
  /** Guardian-assigned login for subsequent minor view-only access. */
  assignedEmail: string
  assignedPassword: string
  /** Strong parental secret code (5-12 chars incl. uppercase, number, special) unlocking edit access on the minor dashboard. */
  parentalSecretCode: string
  /** Physical Card ID printed on the dependent's emergency card. */
  cardId: string
  /** Legacy paired tag identifier. */
  mediTagId: string
}

export type UserProfile = {
  name: string
  dob: string
  bloodGroup: string
  gender: string
  email: string
  password: string
  /** Physical Card/Tag ID printed on the user's card, used for Quick Card login and emergency lookup. */
  cardId: string
  mainProfileId: string
  trialEndsAt: string
  subscriptionStatus: string
  subscriptionPlan: string
  allergies: string[]
  conditions: string[]
  medications: string[]
  contacts: EmergencyContact[]
  reports: MedicalReport[]
  dependents: DependentProfile[]
}

type Result = { ok: boolean; error?: string; message?: string }

type ProfileRow = {
  auth_user_id: string | null
  email: string
  name: string | null
  dob: string | null
  blood_group: string | null
  gender: string | null
  card_id: string | null
  main_profile_id: string | null
  trial_ends_at: string | null
  subscription_status: string | null
  subscription_plan: string | null
  allergies: unknown
  conditions: unknown
  medications: unknown
  contacts: unknown
  updated_at: number | string | null
}

type ReportRow = {
  id: string
  owner_email: string
  doctor_name: string | null
  specialization: string | null
  clinic: string | null
  date: string | null
  time: string | null
  license_number: string | null
  file_name: string | null
  notes: string | null
  created_at: number | string | null
  file_path?: string | null
  uploaded_by_role?: "patient" | "practitioner" | null
  doctor_mmc_id?: string | null
  dependent_id?: string | null
}

type DependentRow = {
  id: string
  owner_email: string
  name: string | null
  dob: string | null
  relationship: string | null
  blood_group: string | null
  allergies: unknown
  conditions: unknown
  medications?: unknown
  contacts: unknown
  assigned_email: string | null
  card_id: string | null
  medi_tag_id: string | null
}

export const SPECIALIZATIONS = [
  "General Medicine",
  "Pediatrics",
  "Cardiology",
  "Dermatology",
  "Orthopedics",
  "Neurology",
  "Gynecology",
  "ENT",
  "Ophthalmology",
  "Emergency Medicine",
] as const

const PILOT_CLINIC_IDS: Record<string, string> = {
  "Der-med Clinic": "MMC-DERM-01",
  "Apollo Hospitals": "MMC-APL-02",
  "Seawoods Hospital": "MMC-SWD-03",
  "Terna Speciality Hospital": "MMC-TRN-04",
  "D Y Patil Hospital": "MMC-DYP-05",
  "Fortis Hiranandani Hospital": "MMC-FTH-06",
  "MGM Hospital": "MMC-MGM-07",
}

export function getPilotRegistrationId(clinic: string): string {
  return PILOT_CLINIC_IDS[clinic] ?? ""
}

export function recognizeOfficialMmcKydQr(rawValue: string): {
  official: boolean
  registrationNumber?: string
} {
  const trimmed = rawValue.trim()
  if (!trimmed) return { official: false }

  try {
    const url = new URL(trimmed)
    const host = url.hostname.toLowerCase()
    const isOfficialHost =
      host === "kyd.co.in" ||
      host.endsWith(".kyd.co.in") ||
      host === "maharashtramedicalcouncil.org.in" ||
      host.endsWith(".maharashtramedicalcouncil.org.in")

    if (!isOfficialHost) return { official: false }

    const regParam =
      url.searchParams.get("reg") ||
      url.searchParams.get("reg_no") ||
      url.searchParams.get("registration") ||
      url.searchParams.get("mmc") ||
      url.pathname.split("/").filter(Boolean).pop()

    if (!regParam) return { official: false }
    return { official: true, registrationNumber: decodeURIComponent(regParam).trim() }
  } catch {
    return { official: false }
  }
}

export function computeAge(dob: string): number | null {
  const trimmed = dob.trim()
  if (!trimmed) return null
  const birth = new Date(`${trimmed}T00:00:00Z`)
  if (Number.isNaN(birth.getTime())) return null
  const now = new Date()
  let age = now.getUTCFullYear() - birth.getUTCFullYear()
  const monthDiff = now.getUTCMonth() - birth.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age--
  }
  return age
}

export function isChildProfile(dob?: string | null): boolean {
  if (!dob) return false
  const age = computeAge(dob)
  return age !== null && age < 18
}

export function generateParentalCode(length = 8): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ"
  const lower = "abcdefghjkmnpqrstuvwxyz"
  const digits = "23456789"
  const special = "@#$%!"
  const all = upper + lower + digits + special
  const targetLen = Math.min(12, Math.max(5, length))

  const pick = (pool: string) => {
    const bytes = new Uint32Array(1)
    crypto.getRandomValues(bytes)
    return pool[bytes[0] % pool.length]
  }

  const chars = [pick(upper), pick(digits), pick(special), pick(lower)]
  while (chars.length < targetLen) {
    chars.push(pick(all))
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const bytes = new Uint32Array(1)
    crypto.getRandomValues(bytes)
    const j = bytes[0] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }

  return chars.join("")
}

export function validateParentalCode(code: string): { ok: boolean; error?: string } {
  if (typeof code !== "string" || code.length < 5 || code.length > 12) {
    return { ok: false, error: "Secret access code must be 5 to 12 characters long." }
  }
  if (!/[A-Z]/.test(code) || !/\d/.test(code) || !/[^A-Za-z0-9]/.test(code)) {
    return {
      ok: false,
      error: "Include at least one uppercase letter, one number, and one special character.",
    }
  }
  return { ok: true }
}

export function buildEmergencySnapshotUrl(cardId: string, origin?: string): string {
  const normalized = encodeURIComponent(normalizeCardId(cardId))
  const baseOrigin =
    origin ??
    (typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "")
  const cleanOrigin = baseOrigin.replace(/\/+$/, "")
  return cleanOrigin ? `${cleanOrigin}/c/${normalized}` : `/c/${normalized}`
}

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function normalizeCardId(cardId: string): string {
  const trimmed = cardId.trim().toUpperCase()
  if (/^(1[0-9]{3}|2000)$/.test(trimmed)) {
    return `LV-${trimmed}`
  }
  const compact = trimmed.replace(/[^A-Z0-9]/g, "")
  if (compact.startsWith("LV") && compact.length > 2) {
    return `LV-${compact.slice(2)}`
  }
  return trimmed
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : []
}

function asContactsArray(value: unknown): EmergencyContact[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    const contact = (item && typeof item === "object" ? item : {}) as Partial<EmergencyContact>
    return {
      id: String(contact.id ?? ""),
      name: String(contact.name ?? ""),
      relation: String(contact.relation ?? ""),
      phone: String(contact.phone ?? ""),
    }
  })
}

function normalizeUser(user: Partial<UserProfile> & { email: string }): UserProfile {
  return {
    name: user.name ?? "",
    dob: user.dob ?? "",
    bloodGroup: user.bloodGroup ?? "",
    gender: user.gender ?? "",
    email: normalizeEmail(user.email),
    password: "",
    cardId: user.cardId ?? "",
    mainProfileId: user.mainProfileId ?? "",
    trialEndsAt: user.trialEndsAt ?? "",
    subscriptionStatus: user.subscriptionStatus ?? "trialing",
    subscriptionPlan: user.subscriptionPlan ?? "",
    allergies: user.allergies ?? [],
    conditions: user.conditions ?? [],
    medications: user.medications ?? [],
    contacts: user.contacts ?? [],
    reports: user.reports ?? [],
    dependents: (user.dependents ?? []).map((dependent) => ({
      ...dependent,
      assignedEmail: normalizeEmail(dependent.assignedEmail ?? ""),
      assignedPassword: dependent.assignedPassword ?? "",
      parentalSecretCode: dependent.parentalSecretCode ?? "",
      cardId: dependent.cardId ?? "",
      allergies: dependent.allergies ?? [],
      conditions: dependent.conditions ?? [],
      medications: dependent.medications ?? [],
      contacts: dependent.contacts ?? [],
    })),
  }
}

function dependentAsUser(parent: UserProfile, dependent: DependentProfile): UserProfile {
  return normalizeUser({
    name: dependent.name,
    dob: dependent.dob,
    bloodGroup: dependent.bloodGroup,
    gender: "",
    email: dependent.assignedEmail || parent.email,
    password: "",
    cardId: dependent.cardId || dependent.mediTagId,
    allergies: dependent.allergies,
    conditions: dependent.conditions,
    medications: dependent.medications,
    contacts: dependent.contacts,
    reports: [],
    dependents: [],
  })
}

function mapDependentRow(row: DependentRow): DependentProfile {
  return {
    id: row.id,
    name: row.name ?? "",
    dob: row.dob ?? "",
    relationship: row.relationship ?? "",
    bloodGroup: row.blood_group ?? "",
    allergies: asStringArray(row.allergies),
    conditions: asStringArray(row.conditions),
    medications: asStringArray(row.medications),
    contacts: asContactsArray(row.contacts),
    assignedEmail: normalizeEmail(row.assigned_email ?? ""),
    assignedPassword: "",
    parentalSecretCode: "",
    cardId: row.card_id ?? "",
    mediTagId: row.medi_tag_id ?? "",
  }
}

function mapReportRow(row: ReportRow): MedicalReport {
  return {
    id: row.id,
    doctorName: row.doctor_name ?? "",
    specialization: row.specialization ?? "",
    clinic: row.clinic ?? "",
    date: row.date ?? "",
    time: row.time ?? "",
    licenseNumber: row.license_number ?? "",
    fileName: row.file_name ?? "",
    notes: row.notes ?? "",
    createdAt: Number(row.created_at ?? 0),
    filePath: row.file_path ?? undefined,
    uploadedByRole: row.uploaded_by_role ?? "patient",
    doctorMmcId: row.doctor_mmc_id ?? undefined,
    dependentId: row.dependent_id ?? undefined,
  }
}

async function fetchFullProfileByEmail(
  email: string,
  authUserId?: string,
): Promise<{ row: ProfileRow; profile: UserProfile } | null> {
  const key = normalizeEmail(email)
  if (!key && !authUserId) return null

  const profileQuery = supabase
    .from("profiles")
    .select(
      "auth_user_id,email,name,dob,blood_group,gender,card_id,main_profile_id,trial_ends_at,subscription_status,subscription_plan,allergies,conditions,medications,contacts,updated_at",
    )
  const { data: profileData, error: profileError } = authUserId
    ? await profileQuery.eq("auth_user_id", authUserId).maybeSingle()
    : await profileQuery.eq("email", key).maybeSingle()

  if (profileError) throw new Error(profileError.message)
  if (!profileData && authUserId && key) {
    return fetchFullProfileByEmail(key)
  }
  if (!profileData) return null

  const row = profileData as ProfileRow
  const ownerKey = normalizeEmail(row.email || key)

  const [{ data: reportsData, error: reportsError }, { data: dependentsData, error: dependentsError }] = await Promise.all([
    supabase
      .from("medical_reports")
      .select(
        "id,owner_email,doctor_name,specialization,clinic,date,time,license_number,file_name,notes,created_at,file_path,uploaded_by_role,doctor_mmc_id,dependent_id",
      )
      .eq("owner_email", ownerKey)
      .order("created_at", { ascending: false }),
    supabase
      .from("dependents")
      .select(
        "id,owner_email,name,dob,relationship,blood_group,allergies,conditions,medications,contacts,assigned_email,card_id,medi_tag_id",
      )
      .eq("owner_email", ownerKey),
  ])

  if (reportsError) throw new Error(reportsError.message)
  if (dependentsError) throw new Error(dependentsError.message)

  const mappedReports = (reportsData ?? []).map((item) => mapReportRow(item as ReportRow))
  const signedReports = await Promise.all(
    mappedReports.map(async (report) => {
      if (!report.filePath) return report
      const { data } = await supabase.storage.from("medical-reports").createSignedUrl(report.filePath, 300)
      return { ...report, fileUrl: data?.signedUrl }
    }),
  )

  const profile = normalizeUser({
    name: row.name ?? "",
    dob: row.dob ?? "",
    bloodGroup: row.blood_group ?? "",
    gender: row.gender ?? "",
    email: row.email,
    password: "",
    cardId: row.card_id ?? "",
    mainProfileId: row.main_profile_id ?? "",
    trialEndsAt: row.trial_ends_at ?? "",
    subscriptionStatus: row.subscription_status ?? "trialing",
    subscriptionPlan: row.subscription_plan ?? "",
    allergies: asStringArray(row.allergies),
    conditions: asStringArray(row.conditions),
    medications: asStringArray(row.medications),
    contacts: asContactsArray(row.contacts),
    reports: signedReports,
    dependents: (dependentsData ?? []).map((item) => mapDependentRow(item as DependentRow)),
  })

  return { row, profile }
}

async function loadOrCreateAuthenticatedProfile(user: {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}): Promise<UserProfile | null> {
  const email = normalizeEmail(user.email ?? "")
  if (!email) return null

  const { data: linkedRow, error: linkedError } = await supabase
    .from("dependents")
    .select(
      "id,owner_email,name,dob,relationship,blood_group,allergies,conditions,medications,contacts,assigned_email,card_id,medi_tag_id",
    )
    .eq("assigned_email", email)
    .maybeSingle()
  if (linkedError) throw new Error(linkedError.message)
  if (linkedRow) {
    const dependent = mapDependentRow(linkedRow as DependentRow)
    const { data: linkedReports, error: linkedReportsError } = await supabase
      .from("medical_reports")
      .select(
        "id,owner_email,doctor_name,specialization,clinic,date,time,license_number,file_name,notes,created_at,file_path,uploaded_by_role,doctor_mmc_id,dependent_id",
      )
      .eq("dependent_id", dependent.id)
      .order("created_at", { ascending: false })
    if (linkedReportsError) throw new Error(linkedReportsError.message)
    const reports = await Promise.all(
      (linkedReports ?? []).map(async (item) => {
        const report = mapReportRow(item as ReportRow)
        if (!report.filePath) return report
        const { data } = await supabase.storage.from("medical-reports").createSignedUrl(report.filePath, 300)
        return { ...report, fileUrl: data?.signedUrl }
      }),
    )
    return { ...dependentAsUser({ email } as UserProfile, dependent), reports }
  }

  const existing = await fetchFullProfileByEmail(email, user.id)
  if (existing) return existing.profile

  return null
}

async function syncDependentsToSupabase(ownerEmail: string, dependents: DependentProfile[]): Promise<void> {
  const key = normalizeEmail(ownerEmail)
  const { data: existingRows, error: fetchError } = await supabase
    .from("dependents")
    .select("id")
    .eq("owner_email", key)

  if (fetchError) throw new Error(fetchError.message)

  const keepIds = new Set(dependents.map((d) => d.id))
  const removeIds = (existingRows ?? [])
    .map((r) => String((r as { id: string }).id))
    .filter((id) => !keepIds.has(id))

  if (removeIds.length > 0) {
    const { error: deleteError } = await supabase.from("dependents").delete().in("id", removeIds)
    if (deleteError) throw new Error(deleteError.message)
  }

  if (dependents.length > 0) {
    for (const dependent of dependents) {
      const { error: updateError } = await supabase
        .from("dependents")
        .update({
          name: dependent.name,
          dob: dependent.dob,
          relationship: dependent.relationship,
          blood_group: dependent.bloodGroup,
          allergies: dependent.allergies,
          conditions: dependent.conditions,
          medications: dependent.medications,
          contacts: dependent.contacts,
          card_id: dependent.cardId || null,
          medi_tag_id: dependent.mediTagId,
        })
        .eq("id", dependent.id)
        .eq("owner_email", key)
      if (updateError) throw new Error(updateError.message)
    }
  }
}

type AuthData = {
  name: string
  email: string
  password: string
  dob: string
  cardId?: string
  parentalMasterKey?: string
  bloodGroup?: string
  gender?: string
}

const PARENTAL_KEY_ITERATIONS = 310_000

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function hashParentalKey(key: string, saltHex: string): Promise<string> {
  const salt = Uint8Array.from(saltHex.match(/.{1,2}/g) ?? [], (byte) => Number.parseInt(byte, 16))
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), "PBKDF2", false, ["deriveBits"])
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PARENTAL_KEY_ITERATIONS, hash: "SHA-256" },
    material,
    256,
  )
  return bytesToHex(new Uint8Array(bits))
}

export type StoreApi = {
  ready: boolean
  currentUser: UserProfile | null
  emergencyProfile: UserProfile | null
  register: (data: AuthData) => Promise<Result>
  signup: (data: AuthData) => Promise<Result>
  login: (email: string, password: string) => Promise<Result>
  loginByCard: (cardId: string, password: string) => Promise<Result>
  loginWithPasskey: () => Promise<Result>
  registerPasskey: () => Promise<Result>
  verifyParentalMasterKey: (key: string) => Promise<boolean>
  /** Looks up a registered user or dependent by physical Card/Tag ID. */
  getUserByCardId: (cardId: string) => Promise<UserProfile | null>
  requestPasswordReset: (email: string) => Promise<Result>
  getDependentByEmail: (email: string) => Promise<DependentProfile | null>
  logout: () => Promise<void>
  addReport: (report: Omit<MedicalReport, "id" | "createdAt">) => Promise<void>
  updateProfile: (partial: Partial<UserProfile>) => Promise<void>
  addDependent: (data: Omit<DependentProfile, "id" | "mediTagId">) => Promise<void>
  updateDependent: (id: string, partial: Partial<Omit<DependentProfile, "id">>) => Promise<void>
  removeDependent: (id: string) => Promise<void>
}

export function useStore(): StoreApi {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser()
        if (error || !user) {
          if (active) {
            setCurrentUser(null)
            setReady(true)
          }
          return
        }
        const profile = await loadOrCreateAuthenticatedProfile(user)
        if (active) {
          setCurrentUser(profile)
          setReady(true)
        }
      } catch {
        if (active) {
          setCurrentUser(null)
          setReady(true)
        }
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const register: StoreApi["register"] = useCallback(async (data) => {
    const email = normalizeEmail(data.email)
    const password = data.password
    const dob = data.dob?.trim() ?? ""
    const age = computeAge(dob)
    const customCardId = data.cardId ? normalizeCardId(data.cardId) : ""

    if (!email || !password) return { ok: false, error: "Email and password are required." }
    if (!dob || age === null || age < 0) return { ok: false, error: "Enter a valid date of birth." }
    if (password.length < 6) return { ok: false, error: "Choose a password with at least 6 characters." }

    if (customCardId) {
      if (!/^LV-(1[0-9]{3}|2000)$/.test(customCardId)) {
        return { ok: false, error: "Choose a Card ID from LV-1000 through LV-2000." }
      }
      const { data: isCardIdAvailable, error: availabilityError } = await supabase.rpc("is_card_id_available", {
        check_card_id: customCardId,
      })
      if (availabilityError || typeof isCardIdAvailable !== "boolean") {
        return { ok: false, error: availabilityError?.message || "Card ID availability could not be verified. Try again." }
      }
      if (!isCardIdAvailable) return { ok: false, error: "That Card ID is already claimed. Choose another one." }
    }

    const trialStartedAt = new Date()
    const trialEndsAt = new Date(trialStartedAt)
    trialEndsAt.setUTCMonth(trialEndsAt.getUTCMonth() + 6)
    if (trialEndsAt.getUTCDate() !== trialStartedAt.getUTCDate()) trialEndsAt.setUTCDate(0)

    const profile = normalizeUser({
      ...data,
      email,
      password: "",
      cardId: "",
      allergies: [],
      conditions: [],
      medications: [],
      contacts: [],
      reports: [],
      dependents: [],
    })

    try {
      const metadata: Record<string, unknown> = {
        name: profile.name,
        dob: profile.dob,
        blood_group: profile.bloodGroup,
        gender: profile.gender,
        main_profile_id: `LV-PROF-${String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, "0")}`,
        trial_ends_at: trialEndsAt.toISOString(),
        subscription_status: "trialing",
        health_data_consent: true,
        consent_version: "2026-11-25",
      }
      if (customCardId) {
        metadata.custom_card_id = customCardId
      }

      const { data: authData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
          data: metadata,
        },
      })

      if (error) {
        const message = error.message.toLowerCase()
        if (message.includes("already registered") || message.includes("already been registered")) {
          return { ok: false, error: "This email is already registered. Try signing in instead." }
        }
        return { ok: false, error: error.message }
      }
      if (!authData.user) return { ok: false, error: "Account creation returned no user. Try again." }

      let authenticatedUser = authData.user
      if (!authData.session) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError || !signInData.session || !signInData.user) {
          return {
            ok: false,
            error:
              signInError?.message ||
              "Could not sign in immediately after sign-up. Confirm 'Confirm email' is disabled in Supabase Auth and try again.",
          }
        }
        authenticatedUser = signInData.user
      }

      const savedProfile = await loadOrCreateAuthenticatedProfile(authenticatedUser)
      if (!savedProfile) {
        return {
          ok: false,
          error: "Account created, but profile row was not found in 'profiles'. Check the auth trigger on auth.users.",
        }
      }
      setCurrentUser(savedProfile)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) }
    }
  }, [])

  const login: StoreApi["login"] = useCallback(async (email, password) => {
    const key = normalizeEmail(email)
    if (!key || !password) return { ok: false, error: "Email and password are required." }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: key, password })
      if (error) return { ok: false, error: "Email or password is incorrect." }
      if (!data.user) return { ok: false, error: "Email or password is incorrect." }

      const profile = await loadOrCreateAuthenticatedProfile(data.user)
      if (!profile) {
        await supabase.auth.signOut()
        return { ok: false, error: "Your account profile could not be loaded. Contact support." }
      }
      setCurrentUser(profile)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Could not sign in." }
    }
  }, [])

  const loginByCard: StoreApi["loginByCard"] = useCallback(async (cardId, password) => {
    const target = normalizeCardId(cardId)
    if (!target) return { ok: false, error: "Enter your Card/Tag ID." }
    if (!password) return { ok: false, error: "Enter your password." }

    if (!/^LV-(1[0-9]{3}|2000)$/.test(target)) {
      return { ok: false, error: "Enter a Card ID from LV-1000 to LV-2000." }
    }

    try {
      const response = await fetch("/api/auth/card-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId: target, password }),
      })
      const result = (await response.json()) as {
        error?: string
        session?: { access_token: string; refresh_token: string }
      }
      if (!response.ok || !result.session) {
        return { ok: false, error: result.error ?? "Card ID or password is incorrect." }
      }
      const { data, error } = await supabase.auth.setSession(result.session)
      if (error || !data.user) return { ok: false, error: "Card ID or password is incorrect." }
      const profile = await loadOrCreateAuthenticatedProfile(data.user)
      if (!profile) {
        await supabase.auth.signOut()
        return { ok: false, error: "Your account profile could not be loaded. Contact support." }
      }
      setCurrentUser(profile)
      return { ok: true }
    } catch {
      return { ok: false, error: "Card/Tag ID or password is incorrect." }
    }
  }, [])

  const loginWithPasskey: StoreApi["loginWithPasskey"] = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.signInWithPasskey()
      if (error || !data.user) {
        return { ok: false, error: error?.message ?? "Passkey sign-in could not be completed." }
      }
      const profile = await loadOrCreateAuthenticatedProfile(data.user)
      if (!profile) {
        await supabase.auth.signOut()
        return { ok: false, error: "Your account profile could not be loaded. Contact support." }
      }
      setCurrentUser(profile)
      return { ok: true }
    } catch {
      return { ok: false, error: "Passkey sign-in is unavailable. Enable Passkeys in Supabase Auth settings and try again." }
    }
  }, [])

  const registerPasskey: StoreApi["registerPasskey"] = useCallback(async () => {
    try {
      const { error } = await supabase.auth.registerPasskey()
      if (error) return { ok: false, error: error.message }
      return { ok: true, message: "Passkey added to this account." }
    } catch {
      return { ok: false, error: "Passkey setup is unavailable. Enable Passkeys in Supabase Auth settings and try again." }
    }
  }, [])

  const verifyParentalMasterKey: StoreApi["verifyParentalMasterKey"] = useCallback(async (key) => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (
      error ||
      !user ||
      typeof user.user_metadata?.parental_master_key_salt !== "string" ||
      typeof user.user_metadata?.parental_master_key_hash !== "string"
    ) {
      return false
    }
    try {
      const candidate = await hashParentalKey(key, user.user_metadata.parental_master_key_salt)
      return candidate === user.user_metadata.parental_master_key_hash
    } catch {
      return false
    }
  }, [])

  const getUserByCardId: StoreApi["getUserByCardId"] = useCallback(async (cardId) => {
    const target = normalizeCardId(cardId)
    if (!target) return null
    try {
      const { data, error } = await supabase.rpc("emergency_lookup_card", { p_card_id: target })
      if (error || !data || typeof data !== "object") return null
      const record = data as Record<string, unknown>
      return normalizeUser({
        name: String(record.name ?? ""),
        dob: String(record.dob ?? ""),
        bloodGroup: String(record.blood_group ?? ""),
        gender: String(record.gender ?? ""),
        email: "",
        password: "",
        cardId: String(record.card_id ?? target),
        allergies: asStringArray(record.allergies),
        conditions: asStringArray(record.conditions),
        medications: asStringArray(record.medications),
        contacts: asContactsArray(record.contacts),
        reports: [],
        dependents: [],
      })
    } catch {
      return null
    }
  }, [])

  const updateStoredProfile = useCallback(async (update: (profile: UserProfile) => UserProfile) => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    const email = normalizeEmail(user?.email ?? "")
    if (authError || !email) throw new Error("Sign in to update your profile.")

    const { data: linkedRow, error: linkedError } = await supabase
      .from("dependents")
      .select(
        "id,owner_email,name,dob,relationship,blood_group,allergies,conditions,medications,contacts,assigned_email,card_id,medi_tag_id",
      )
      .eq("assigned_email", email)
      .maybeSingle()
    if (linkedError) throw new Error(linkedError.message)
    if (linkedRow) {
      const linkedProfile = dependentAsUser({ email } as UserProfile, mapDependentRow(linkedRow as DependentRow))
      const updatedDependent = normalizeUser(update(linkedProfile))
      const { error } = await supabase.rpc("update_linked_dependent_profile", {
        p_data: {
          blood_group: updatedDependent.bloodGroup,
          allergies: updatedDependent.allergies,
          conditions: updatedDependent.conditions,
          medications: updatedDependent.medications,
          contacts: updatedDependent.contacts,
        },
      })
      if (error) throw new Error(error.message)
      setCurrentUser(updatedDependent)
      return
    }

    const loaded = await fetchFullProfileByEmail(email, user?.id)
    if (!loaded) throw new Error("Your profile could not be found.")
    const updated = normalizeUser(update(loaded.profile))

    const profileQuery = supabase.from("profiles").update({
      name: updated.name,
      dob: updated.dob,
      blood_group: updated.bloodGroup,
      gender: updated.gender,
      allergies: updated.allergies,
      conditions: updated.conditions,
      medications: updated.medications,
      contacts: updated.contacts,
      updated_at: Date.now(),
    })
    const { error: profileUpdateError } = user?.id
      ? await profileQuery.eq("auth_user_id", user.id)
      : await profileQuery.eq("email", email)

    if (profileUpdateError) throw new Error(profileUpdateError.message)

    await syncDependentsToSupabase(email, updated.dependents)

    const refreshed = await fetchFullProfileByEmail(email, user?.id)
    setCurrentUser(refreshed ? refreshed.profile : updated)
  }, [])

  const requestPasswordReset: StoreApi["requestPasswordReset"] = useCallback(async (email) => {
    const key = normalizeEmail(email)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) {
      return { ok: false, error: "Enter a valid email address." }
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(key, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      })
      if (error) return { ok: false, error: "If an account exists for this email, recovery instructions will be sent." }
      return { ok: true }
    } catch {
      return { ok: false, error: "If an account exists for this email, recovery instructions will be sent." }
    }
  }, [])

  const getDependentByEmail: StoreApi["getDependentByEmail"] = useCallback(
    async (email) => {
      const key = normalizeEmail(email)
      if (!key) return null
      const localMatch = currentUser?.dependents.find((d) => normalizeEmail(d.assignedEmail) === key)
      if (localMatch) return localMatch
      const { data, error } = await supabase
        .from("dependents")
        .select(
          "id,owner_email,name,dob,relationship,blood_group,allergies,conditions,medications,contacts,assigned_email,card_id,medi_tag_id",
        )
        .eq("assigned_email", key)
        .maybeSingle()
      if (error || !data) return null
      return mapDependentRow(data as DependentRow)
    },
    [currentUser],
  )

  const logout: StoreApi["logout"] = useCallback(async () => {
    await supabase.auth.signOut()
    setCurrentUser(null)
  }, [])

  const addReport: StoreApi["addReport"] = useCallback(
    async (report) => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()
      const email = normalizeEmail(user?.email ?? "")
      if (authError || !email) throw new Error("Sign in to add a medical report.")

      const newReport: MedicalReport = {
        ...report,
        id: uid(),
        createdAt: Date.now(),
      }

      const { error } = await supabase.from("medical_reports").insert({
        id: newReport.id,
        owner_email: email,
        doctor_name: newReport.doctorName,
        specialization: newReport.specialization,
        clinic: newReport.clinic,
        date: newReport.date,
        time: newReport.time,
        license_number: newReport.licenseNumber,
        file_name: newReport.fileName,
        notes: newReport.notes,
        created_at: newReport.createdAt,
        file_path: newReport.filePath ?? null,
        uploaded_by_role: newReport.uploadedByRole ?? "patient",
        doctor_mmc_id: newReport.doctorMmcId ?? null,
        dependent_id: newReport.dependentId ?? null,
      })
      if (error) throw new Error(error.message)

      const refreshed = await fetchFullProfileByEmail(email, user?.id)
      if (refreshed) setCurrentUser(refreshed.profile)
    },
    [],
  )

  const updateProfile: StoreApi["updateProfile"] = useCallback(
    async (partial) => {
      await updateStoredProfile((profile) => ({ ...profile, ...partial }))
    },
    [updateStoredProfile],
  )

  const addDependent: StoreApi["addDependent"] = useCallback(
    async (data) => {
      const created: DependentProfile = {
        ...data,
        id: uid(),
        cardId: data.cardId ? normalizeCardId(data.cardId) : "",
        mediTagId: data.mediTagId || uid(),
      }
      await updateStoredProfile((profile) => ({
        ...profile,
        dependents: [...profile.dependents, created],
      }))
    },
    [updateStoredProfile],
  )

  const updateDependent: StoreApi["updateDependent"] = useCallback(
    async (id, partial) => {
      await updateStoredProfile((profile) => ({
        ...profile,
        dependents: profile.dependents.map((d) =>
          d.id === id
            ? {
                ...d,
                ...partial,
                cardId: partial.cardId !== undefined ? normalizeCardId(partial.cardId) : d.cardId,
              }
            : d,
        ),
      }))
    },
    [updateStoredProfile],
  )

  const removeDependent: StoreApi["removeDependent"] = useCallback(
    async (id) => {
      await updateStoredProfile((profile) => ({
        ...profile,
        dependents: profile.dependents.filter((d) => d.id !== id),
      }))
    },
    [updateStoredProfile],
  )

  return {
    ready,
    currentUser,
    emergencyProfile: currentUser,
    register,
    signup: register,
    login,
    loginByCard,
    loginWithPasskey,
    registerPasskey,
    verifyParentalMasterKey,
    getUserByCardId,
    requestPasswordReset,
    getDependentByEmail,
    logout,
    addReport,
    updateProfile,
    addDependent,
    updateDependent,
    removeDependent,
  }
}
