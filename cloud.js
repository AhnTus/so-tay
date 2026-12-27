// Đăng nhập Google và nối sổ với Firestore. Ai được vào sổ do firestore.rules quyết định.
import * as fb from './firebase-sdk.js';
import { firebaseConfig } from './firebase-config.js';

const $ = id => document.getElementById(id);
const say = (text, canLogin = false) => { $('gmsg').textContent = text; $('in').hidden = !canLogin; };

const wrapSnap = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
const code = e => ({ code: { 'permission-denied': 'invalid_argument', 'resource-exhausted': 'quota_exceeded' }[e?.code] || 'unavailable' });

// Mất mạng thì Firestore giữ mục mới trên máy và tự gửi sau, nên không chờ mãi.
const send = p => Promise.race([
  p.catch(e => { throw code(e); }),
  new Promise(done => setTimeout(done, 8000)),
]);

function makeDb(store) {
  const live = { includeMetadataChanges: true };
  return {
    doc(path) {
      const ref = fb.doc(store, path);
      return {
        set: d => send(fb.setDoc(ref, d)),
        update: d => send(fb.updateDoc(ref, d)),
        delete: () => send(fb.deleteDoc(ref)),
        onSnapshot: (next, error) => fb.onSnapshot(ref, live, s => next(wrapSnap(s)), e => error(code(e))),
      };
    },
    collection: path => ({
      onSnapshot: (next, error) => fb.onSnapshot(fb.collection(store, path), live,
        q => next({ docs: q.docs.map(wrapSnap), metadata: q.metadata }), e => error(code(e))),
    }),
  };
}

// Thông báo của trình duyệt, hiện khi trang đang mở ở tab khác hoặc bị thu nhỏ.
if ('Notification' in window && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  window.soTayPush = {
    state: () => Notification.permission,
    ask: () => Notification.requestPermission(),
    async show(text) {
      if (Notification.permission !== 'granted' || !document.hidden) return;
      const sw = await navigator.serviceWorker.ready;
      sw.showNotification('Sổ tay của chúng mình', { body: text, icon: 'icon.png', tag: 'so-tay', renotify: true });
    },
  };
}

function start() {
  if (!firebaseConfig.apiKey) return say('Sổ chưa được nối với Firebase.');
  const app = fb.initializeApp(firebaseConfig);
  const auth = fb.getAuth(app);
  auth.languageCode = 'vi';
  const store = fb.initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }),
  });
  const db = makeDb(store);
  let opened = false;

  $('in').onclick = async () => {
    try {
      const google = new fb.GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      await fb.signInWithPopup(auth, google);
    } catch (e) {
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
      say({
        'auth/unauthorized-domain': 'Địa chỉ web này chưa được thêm vào Authorized domains của Firebase.',
        'auth/popup-blocked': 'Trình duyệt đang chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên rồi thử lại.',
        'auth/operation-not-allowed': 'Đăng nhập Google chưa được bật trong Firebase.',
      }[e.code] || 'Chưa đăng nhập được. Mở trang bằng Chrome hoặc Safari rồi thử lại.', true);
    }
  };

  // Đăng xuất thì xoá luôn bản sao dữ liệu trên máy.
  $('out').onclick = async () => {
    try { localStorage.removeItem('sotay-me'); } catch {}
    await fb.signOut(auth);
    try { await fb.terminate(store); await fb.clearIndexedDbPersistence(store); } catch {}
    location.reload();
  };

  fb.onAuthStateChanged(auth, async user => {
    if (!user) { if (!opened) say('Đăng nhập bằng Gmail của một trong hai bạn để mở sổ.', true); return; }
    if (opened) return;
    say('Đang mở sổ…');
    try {
      await fb.getDocFromServer(fb.doc(store, 'meta/settings'));
    } catch (e) {
      if (e.code === 'permission-denied') {
        await fb.signOut(auth);
        return say(`${user.email} không có trong danh sách được mở sổ này.`, true);
      }
    }
    opened = true;
    $('gate').hidden = true;
    $('out').hidden = false;
    window.soTayReady(db);
  });
}
start();
