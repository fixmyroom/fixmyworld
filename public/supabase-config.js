// supabase-config.js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

// Replace with your actual Supabase project values
const SUPABASE_URL = 'https://ztsfvbsyakuxdtosyaum.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp0c2Z2YnN5YWt1eGR0b3N5YXVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYzNjk4MDcsImV4cCI6MjA3MTk0NTgwN30.Jl_3DUKfnW38o0kk-NFGv-beiUmEMYOjiAt0gqvoutQ'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

/**
 * Auth helpers
 */

// Get current logged-in user
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

// Sign out
export async function signOutUser() {
  const { error } = await supabase.auth.signOut()
  if (error) console.error('Sign out error:', error.message)
}

/**
 * Login user with email/password
 */
export async function loginUser(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data.user
}

/**
 * Signup new user and save to 'users' table
 */
export async function signupUser(email, password, role = '') {
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw error

  const user = data.user
  if (!user) throw new Error('User not created')

  const { error: dbError } = await supabase
    .from('users')
    .insert([{ id: user.id, email, role, profileComplete: false, createdAt: new Date().toISOString() }])
  if (dbError) throw dbError

  return user
}

/**
 * Get user profile from Supabase table
 */
export async function getUserProfile(uid) {
  const { data, error } = await supabase.from('users').select('*').eq('id', uid).single()
  if (error) throw error
  return data
}

/**
 * Update user profile
 */
export async function updateUserProfile(uid, profileData) {
  const { data, error } = await supabase.from('users').update(profileData).eq('id', uid)
  if (error) throw error
  return data
}

/**
 * Realtime locations (Supabase table 'locations')
 */

// Save/update live location
export async function updateLocation(uid, lat, lng, role, online = true) {
  const { data, error } = await supabase
    .from('locations')
    .upsert([{ id: uid, lat, lng, role, online, updatedAt: new Date().toISOString() }])
  if (error) console.error('Location update error:', error.message)
  return data
}

// Listen to live locations (real-time)
export function subscribeLocations(callback) {
  const channel = supabase
    .channel('locations')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'locations' }, payload => callback(payload))
    .subscribe()
  return channel
}
