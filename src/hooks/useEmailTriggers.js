// src/hooks/useEmailTriggers.js
// ─────────────────────────────────────────────────────────────────────────────
// DROP-IN HOOK — import and call initEmailTriggers(user, userProfile) once
// inside CustomerDashboard.jsx useEffect
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useEffect } from 'react'
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import emailjs from '@emailjs/browser'
import { computeUserStatus } from '../ai/userStatus'
import { buildDay3Email, buildDay7Email, buildDay14Email, buildInactivityEmail, buildProductInterestEmail, getScrollDepthEmail, getTimeSpentEmail } from '../ai/marketingCopy'
import { getPurchasedPolicies } from '../firebase/firestore'

const EMAILJS_SERVICE_ID = 'service_n7mx59n'
const EMAILJS_TEMPLATE_ID = 'template_q17vqyq'
const EMAILJS_PUBLIC_KEY = 'h8aFcNKUWZTN8_R4O'

// ─── Helper: send one email via EmailJS ──────────────────────────────────────
async function sendEmail({ toEmail, toName, subject, message }) {
    try {
        await emailjs.send(
            EMAILJS_SERVICE_ID,
            EMAILJS_TEMPLATE_ID,
            { to_email: toEmail, to_name: toName, name: toName, subject, message },
            EMAILJS_PUBLIC_KEY
        )
        console.log(`📧 Email sent: ${subject}`)
        return true
    } catch (err) {
        console.error('❌ EmailJS error:', err)
        return false
    }
}

// ─── Helper: get/create trigger state doc in Firestore ───────────────────────
async function getTriggerState(uid) {
    const ref = doc(db, 'emailTriggers', uid)
    const snap = await getDoc(ref)
    if (snap.exists()) return { ref, data: snap.data() }
    // First time — create empty state
    const initial = {
        uid,
        welcomeSent: false,
        firstLoginAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        day3Sent: false,
        day7Sent: false,
        day14Sent: false,
        inactivityReminderSent: false,
        lastInactivityCheck: new Date().toISOString(),
        productViewCounts: {},       // { productName: count }
        productEmailSentFor: [],     // product names already emailed
        scrollDepthEmailSent: false,
        scrollDepth75Reached: false,
        timeSpentEmailSent: false,
        totalTimeSpentSeconds: 0,
    }
    await setDoc(ref, initial)
    return { ref, data: initial }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 1 — TIME-BASED (Day 3, Day 7, Day 14 after first login)
// ─────────────────────────────────────────────────────────────────────────────
async function checkTimeTriggers(user, userProfile, state, ref) {
    const firstName = userProfile?.displayName?.split(' ')[0] || 'there'
    const email = user.email
    const firstLogin = new Date(state.firstLoginAt)
    const now = new Date()
    const daysSince = Math.floor((now - firstLogin) / (1000 * 60 * 60 * 24))

    const updates = {}

    // Get user status and generate appropriate email
    const purchasedPolicies = await getPurchasedPolicies(user.uid)
    const lifeEvents = userProfile?.detectedLifeEvents || []
    const status = computeUserStatus(userProfile, purchasedPolicies, lifeEvents)

    if (daysSince >= 3 && !state.day3Sent) {
        const { subject, body } = buildDay3Email(firstName, status)
        await sendEmail({
            toEmail: email, toName: firstName,
            subject,
            message: body,
        })
        updates.day3Sent = true
    }

    if (daysSince >= 7 && !state.day7Sent) {
        const { subject, body } = buildDay7Email(firstName, status)
        await sendEmail({
            toEmail: email, toName: firstName,
            subject,
            message: body,
        })
        updates.day7Sent = true
    }

    if (daysSince >= 14 && !state.day14Sent) {
        const { subject, body } = buildDay14Email(firstName, status)
        await sendEmail({
            toEmail: email, toName: firstName,
            subject,
            message: body,
        })
        updates.day14Sent = true
    }

    if (Object.keys(updates).length > 0) {
        await updateDoc(ref, updates)
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 2 — INACTIVITY (7 days since last login)
// ─────────────────────────────────────────────────────────────────────────────
async function checkInactivityTrigger(user, userProfile, state, ref) {
    const firstName = userProfile?.displayName?.split(' ')[0] || 'there'
    const lastLogin = new Date(state.lastLoginAt)
    const now = new Date()
    const daysSince = Math.floor((now - lastLogin) / (1000 * 60 * 60 * 24))

    // Get user status and generate appropriate email
    const purchasedPolicies = await getPurchasedPolicies(user.uid)
    const lifeEvents = userProfile?.detectedLifeEvents || []
    const status = computeUserStatus(userProfile, purchasedPolicies, lifeEvents)

    // Update lastLoginAt on every visit
    await updateDoc(ref, {
        lastLoginAt: new Date().toISOString(),
        inactivityReminderSent: daysSince >= 7 ? state.inactivityReminderSent : false, // reset if they came back
    })

    if (daysSince >= 7 && !state.inactivityReminderSent) {
        const { subject, body } = buildInactivityEmail(firstName, status)
        await sendEmail({
            toEmail: user.email, toName: firstName,
            subject,
            message: body,
        })
        await updateDoc(ref, { inactivityReminderSent: true })
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 3 — BEHAVIOR-BASED (product viewed 3+ times)
// ─────────────────────────────────────────────────────────────────────────────
export async function trackProductViewAndEmail(user, userProfile, productName, productType) {
    if (!user?.email) return
    const firstName = userProfile?.displayName?.split(' ')[0] || 'there'

    const { ref, data: state } = await getTriggerState(user.uid)

    const purchasedPolicies = await getPurchasedPolicies(user.uid)
    const lifeEvents = userProfile?.detectedLifeEvents || []
    const status = computeUserStatus(userProfile, purchasedPolicies, lifeEvents)

    const currentCount = (state.productViewCounts?.[productName] || 0) + 1
    const alreadySent = state.productEmailSentFor?.includes(productName)

    await updateDoc(ref, {
        [`productViewCounts.${productName}`]: currentCount,
    })

    if (currentCount >= 3 && !alreadySent) {
        const { subject, body } = buildProductInterestEmail(firstName, status, productName, productType)
        await sendEmail({ toEmail: user.email, toName: firstName, subject, message: body })
        await updateDoc(ref, {
            productEmailSentFor: [...(state.productEmailSentFor || []), productName],
        })
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRIGGER 4 — SCROLL DEPTH + TIME SPENT
// ─────────────────────────────────────────────────────────────────────────────
export function useScrollAndTimeTrigger(user, userProfile) {
    const scrollEmailSentRef = useRef(false)
    const timeEmailSentRef = useRef(false)
    const sessionStartRef = useRef(Date.now())
    const totalTimeRef = useRef(0)

    useEffect(() => {
        if (!user?.email) return

        // ── Scroll depth tracker ──────────────────────────────────────
        const handleScroll = async () => {
            if (scrollEmailSentRef.current) return

            const scrollTop = window.scrollY || document.documentElement.scrollTop
            const docHeight = document.documentElement.scrollHeight - window.innerHeight
            const scrollPct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0

            if (scrollPct >= 75) {
                scrollEmailSentRef.current = true
                const firstName = userProfile?.displayName?.split(' ')[0] || 'there'

                try {
                    const { ref, data: state } = await getTriggerState(user.uid)
                    if (!state.scrollDepthEmailSent) {
                        const { subject, body } = getScrollDepthEmail(firstName)
                        await sendEmail({
                            toEmail: user.email, toName: firstName,
                            subject,
                            message: body,
                        })
                        await updateDoc(ref, { scrollDepthEmailSent: true })
                    }
                } catch (err) {
                    console.error('Scroll trigger error:', err)
                }
            }
        }

        window.addEventListener('scroll', handleScroll, { passive: true })

        // ── Time spent tracker (email after 3 min = 180s) ─────────────
        const timeInterval = setInterval(async () => {
            if (timeEmailSentRef.current) return

            const sessionSeconds = Math.floor((Date.now() - sessionStartRef.current) / 1000)
            totalTimeRef.current = sessionSeconds

            if (sessionSeconds >= 10) { // 3 minutes
                timeEmailSentRef.current = true
                const firstName = userProfile?.displayName?.split(' ')[0] || 'there'

                try {
                    const { ref, data: state } = await getTriggerState(user.uid)
                    if (!state.timeSpentEmailSent) {
                        const { subject, body } = getTimeSpentEmail(firstName)
                        await sendEmail({
                            toEmail: user.email, toName: firstName,
                            subject,
                            message: body,
                        })
                        await updateDoc(ref, { timeSpentEmailSent: true })
                    }
                } catch (err) {
                    console.error('Time trigger error:', err)
                }
            }
        }, 15000) // check every 15 seconds

        return () => {
            window.removeEventListener('scroll', handleScroll)
            clearInterval(timeInterval)
        }
    }, [user, userProfile])
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT — call this once in CustomerDashboard useEffect
// ─────────────────────────────────────────────────────────────────────────────
export async function initEmailTriggers(user, userProfile) {
    if (!user?.uid || !user?.email) return

    try {
        const { ref, data: state } = await getTriggerState(user.uid)
        await checkTimeTriggers(user, userProfile, state, ref)
        await checkInactivityTrigger(user, userProfile, state, ref)
        console.log('✅ Email triggers checked')
    } catch (err) {
        console.error('❌ Email trigger error:', err)
    }
}