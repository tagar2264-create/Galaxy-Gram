import { q } from './db.js';

let messaging = null;
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    const { initializeApp, cert, getApps } = await import('firebase-admin/app');
    const { getMessaging } = await import('firebase-admin/messaging');
    const app = getApps()[0] || initializeApp({ credential: cert(JSON.parse(raw)) });
    messaging = getMessaging(app);
  }
} catch (error) {
  console.error('Firebase push disabled:', error.message);
}

export async function notifyConversationMembers(conversationId, senderId) {
  if (!messaging) return { sent: 0, configured: false };
  const { rows } = await q(`SELECT token FROM push_devices WHERE user_id IN
    (SELECT user_id FROM conversation_members WHERE conversation_id=$1) AND user_id<>$2`, [conversationId, senderId]);
  const tokens = rows.map(x => x.token);
  if (!tokens.length) return { sent: 0, configured: true };
  try {
    const result = await messaging.sendEachForMulticast({
      tokens,
      notification: { title: 'Новое сообщение в Galaxy', body: 'Откройте приложение, чтобы прочитать сообщение.' },
      data: { conversationId: String(conversationId), type: 'conversation_message' },
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default' } } }
    });
    const invalid = result.responses.map((r, i) => (!r.success && ['messaging/invalid-registration-token', 'messaging/registration-token-not-registered'].includes(r.error?.code) ? tokens[i] : null)).filter(Boolean);
    if (invalid.length) await q('DELETE FROM push_devices WHERE token = ANY($1::text[])', [invalid]);
    return { sent: result.successCount, configured: true };
  } catch (error) {
    console.error('Push delivery failed:', error.message);
    return { sent: 0, configured: true, error: 'delivery_failed' };
  }
}
