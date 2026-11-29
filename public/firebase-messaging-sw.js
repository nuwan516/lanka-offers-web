/* eslint-disable no-undef */
/* Firebase messaging service worker for web push */
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js')

firebase.initializeApp({
  apiKey: 'AIzaSyAZq1v8ZLTLhOjkeoL_4WvC7Z-ui_8yOug',
  authDomain: 'lanka-offers.firebaseapp.com',
  projectId: 'lanka-offers',
  storageBucket: 'lanka-offers.firebasestorage.app',
  messagingSenderId: '438377891704',
  appId: '1:438377891704:web:760064d249ff5f8090aa8d',
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Lanka Offers'
  const options = {
    body: payload.notification?.body || '',
    icon: '/logo.svg',
    data: payload.data || {},
  }
  self.registration.showNotification(title, options)
})
